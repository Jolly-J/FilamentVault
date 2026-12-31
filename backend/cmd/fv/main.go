// Package main 提供耗材库功能。
// 文件职责：解析 fv 命令、约束目标服务并统一 JSON 输出。
// 所属模块：backend/cmd/fv
// 依赖边界：只通过 HTTP API 操作库存，禁止打开数据库。
package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"filament-vault/backend/internal/aiconnect"
	"filament-vault/backend/internal/version"
)

const usage = `fv version        输出当前构建版本信息
fv ai connect     请求本机系统授权，批准后自动配置 API Key
fv ai guide       读取本机操作技能
fv ai <命令> [--input 文件或 -] [--id 编号] [--search 关键词]
查询  status | filaments | accessories | purchases | catalog | stats | backup
预览  box | accessory-add | restock | adjust --id N | filament-add | purchase
      filament-update --id N | catalog-add | catalog-update --id N | brand-add
      open --id N | deplete --id N
提交  apply --input 预览文件
所有业务命令均需密钥，不暴露删除或系统设置。整盒提交可使用同一预览重试。
`

type client struct {
	token string
	base  string
	http  *http.Client
}

func main() {
	if len(os.Args) < 2 || os.Args[1] == "help" || os.Args[1] == "--help" {
		fmt.Print(usage)
		return
	}
	if len(os.Args) == 2 && (os.Args[1] == "version" || os.Args[1] == "--version") {
		_ = json.NewEncoder(os.Stdout).Encode(map[string]string{
			"version":    version.Version,
			"commit":     version.Commit,
			"build_time": version.BuildTime,
		})
		return
	}
	result, err := run(os.Args[1:], os.Stdin)
	if err != nil {
		_ = json.NewEncoder(os.Stderr).Encode(map[string]string{"error": err.Error()})
		os.Exit(1)
	}
	if err = json.NewEncoder(os.Stdout).Encode(result); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run(args []string, stdin io.Reader) (any, error) {
	if len(args) > 0 && args[0] == "ai" {
		args = args[1:]
	}
	if len(args) == 0 {
		args = []string{"status"}
	}
	cli, guide, err := aiconnect.Bundle()
	if err != nil {
		return nil, err
	}
	if args[0] == "guide" && len(args) == 1 {
		data, e := os.ReadFile(guide)
		if e != nil {
			return nil, errors.New("未找到配套 SKILL.md")
		}
		return map[string]string{"skill": string(data)}, nil
	}
	file, err := aiconnect.Path(cli)
	if err != nil {
		return nil, err
	}
	return runWithProfile(args, stdin, file)
}

func runWithProfile(args []string, stdin io.Reader, file string) (any, error) {
	flags := flag.NewFlagSet("fv", flag.ContinueOnError)
	flags.SetOutput(io.Discard)

	path := flags.String("input", "", "JSON 文件，- 为标准输入")
	search := flags.String("search", "", "查询条件")
	id := flags.Int64("id", 0, "目标编号")

	if err := flags.Parse(args[1:]); err != nil {
		return nil, err
	}
	if flags.NArg() != 0 {
		return nil, errors.New("存在无效参数，请查看 fv help")
	}
	profile, err := aiconnect.Read(file)
	if err != nil {
		return nil, err
	}
	transport, err := aiconnect.Transport(profile)
	if err != nil {
		return nil, err
	}
	defer transport.CloseIdleConnections()
	c := client{base: profile.Address, http: &http.Client{Transport: transport, Timeout: 20 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
	if args[0] == "connect" && len(args) == 1 {
		return c.connect(file)
	}
	c.token, err = aiconnect.LoadKey(file)
	if err != nil {
		return nil, err
	}
	op := args[0]
	var raw []byte
	if *path != "" {
		if *path != "-" {
			f, e := os.Open(*path)
			if e != nil {
				return nil, e
			}
			defer f.Close()
			stdin = f
		}
		raw, err = io.ReadAll(io.LimitReader(stdin, 1<<20+1))
		if err != nil {
			return nil, err
		}
		raw = bytes.TrimSpace(raw)
		if len(raw) == 0 || len(raw) > 1<<20 || (raw[0] != '{' && raw[0] != '[') || !json.Valid(raw) {
			return nil, errors.New("输入须为有效 JSON 对象或数组，最大 1 MiB")
		}
	}
	if op == "apply" && *id == 0 && *search == "" {
		var p plan
		if err = strict(raw, &p); err != nil {
			return nil, err
		}
		return c.apply(p)
	}
	if _, ok := operations[op]; ok && *search == "" {
		return c.preview(op, *id, raw)
	}
	if *id != 0 || raw != nil {
		return nil, errors.New("该命令不支持 --id 或 --input")
	}
	return c.query(op, *search)
}

func strict(raw []byte, dst any) error {
	d := json.NewDecoder(bytes.NewReader(raw))
	d.DisallowUnknownFields()
	return d.Decode(dst)
}

// 所有操作通过版本化 HTTP 接口，旧服务的 404、HTML 和业务错误均需明确失败。
func (c client) call(method, path string, body []byte, dst any) error {
	if c.token == "" && path != "/pair" {
		return errors.New("未配置 API Key")
	}
	prefix := "/api/v1/ai"
	req, err := http.NewRequest(method, c.base+prefix+path, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	if path == "/pair" {
		req.Header.Set("X-FV-Pair", "1")
	} else {
		req.Header.Set("Authorization", "Bearer "+c.token)
	}
	res, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	var reply struct {
		Code    *int            `json:"code"`
		Message string          `json:"message"`
		Data    json.RawMessage `json:"data"`
	}
	if err = json.NewDecoder(res.Body).Decode(&reply); err != nil || reply.Code == nil {
		return fmt.Errorf("%s HTTP %d，响应无效，请检查服务和版本", path, res.StatusCode)
	}
	if res.StatusCode == http.StatusUnauthorized {
		return errKeyExpired
	}
	if res.StatusCode != 200 || *reply.Code != 0 {
		return fmt.Errorf("%s HTTP %d：%s", path, res.StatusCode, reply.Message)
	}
	if len(reply.Data) == 0 || string(reply.Data) == "null" {
		return errors.New("服务未返回数据")
	}
	return json.Unmarshal(reply.Data, dst)
}

var errKeyExpired = errors.New("API Key 已失效，请先检查本机设置，再由用户决定是否重新配对")

// connect 不把密钥交给模型。首次申请在本机弹出系统窗口，已连通时复用现有授权。
func (c client) connect(file string) (any, error) {
	if key, err := aiconnect.LoadKey(file); err == nil {
		c.token = key
		if err = c.call("GET", "/health", nil, new(json.RawMessage)); err == nil {
			return map[string]bool{"connected": true}, nil
		}
		if !errors.Is(err, errKeyExpired) {
			return nil, err
		}
		c.token = ""
	}
	c.http.Timeout = 100 * time.Second
	var reply struct {
		Key string `json:"api_key"`
	}
	if err := c.call("POST", "/pair", nil, &reply); err != nil {
		return nil, err
	}
	if err := aiconnect.StoreKey(file, reply.Key); err != nil {
		return nil, errors.New("API Key 未能保存，请在设置中撤销后重试")
	}
	c.token = reply.Key
	if err := c.call("GET", "/health", nil, new(json.RawMessage)); err != nil {
		return nil, err
	}
	return map[string]bool{"connected": true}, nil
}
