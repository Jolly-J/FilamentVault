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
	"net/url"
	"os"
	"strings"
	"time"
)

const usage = `fv <命令> --url http://127.0.0.1:18080 [--input 文件或 -] [--id 编号] [--search 关键词]
也可使用 FV_URL 指定耗材库服务根地址。所有数据命令输出 JSON。
查询  status | filaments | accessories | purchases | catalog | stats | backup
预览  box | accessory-add | restock | adjust --id N | filament-add | purchase
      open --id N | deplete --id N | accessory-delete --id N | filament-delete --id N
提交  apply --input 预览文件 [--confirm-delete]
写操作只接受与目标服务一致的预览。整盒提交支持用同一份预览重试。
示例  echo '{"name":"杯头螺丝","material_finish":"304","lines":"M3×6、8、10 各50颗","total_price":"29.90"}' | fv box --input -
`

type client struct {
	base string
	http *http.Client
}

func main() {
	if len(os.Args) < 2 || os.Args[1] == "help" || os.Args[1] == "--help" {
		fmt.Print(usage)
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
	flags := flag.NewFlagSet("fv", flag.ContinueOnError)
	flags.SetOutput(io.Discard)
	base := flags.String("url", os.Getenv("FV_URL"), "服务根地址")
	path := flags.String("input", "", "JSON 文件，- 为标准输入")
	search := flags.String("search", "", "查询条件")
	id := flags.Int64("id", 0, "目标编号")
	confirm := flags.Bool("confirm-delete", false, "明确确认删除")
	if err := flags.Parse(args[1:]); err != nil {
		return nil, err
	}
	if flags.NArg() != 0 {
		return nil, errors.New("存在无效参数，请查看 fv help")
	}
	u, err := url.Parse(strings.TrimRight(*base, "/"))
	if err != nil || u.Hostname() == "" || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" || (u.Scheme != "http" && u.Scheme != "https") {
		return nil, errors.New("请用 --url 或 FV_URL 指定完整服务根地址，禁止附带路径和凭据")
	}
	c := client{u.String(), &http.Client{Timeout: 20 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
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
		if len(raw) == 0 || len(raw) > 1<<20 || raw[0] != '{' || !json.Valid(raw) {
			return nil, errors.New("输入须为一个 JSON 对象，最大 1 MiB")
		}
	}
	if op == "apply" && *id == 0 && *search == "" {
		var p plan
		if err = strict(raw, &p); err != nil {
			return nil, err
		}
		return c.apply(p, *confirm)
	}
	if *confirm {
		return nil, errors.New("只有 apply 删除预览可以使用 --confirm-delete")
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
	req, err := http.NewRequest(method, c.base+"/api/v1"+path, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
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
	if res.StatusCode != 200 || *reply.Code != 0 {
		return fmt.Errorf("%s HTTP %d：%s", path, res.StatusCode, reply.Message)
	}
	if len(reply.Data) == 0 || string(reply.Data) == "null" {
		return errors.New("服务未返回数据")
	}
	return json.Unmarshal(reply.Data, dst)
}
