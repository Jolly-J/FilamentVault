// Package main 提供耗材库功能。
// 文件职责：验证密钥发放、客户端保存、重复连接和证书不匹配时停止。
// 所属模块：backend/cmd/fv
// 依赖边界：只通过 HTTP API 操作库存，禁止打开数据库。
package main

import (
	"crypto/tls"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync/atomic"
	"testing"

	"filament-vault/backend/internal/aiconnect"
)

// TestPairCLI 全程使用临时目录和模拟授权服务，不接触实际密钥。
func TestPairCLI(t *testing.T) {
	key := "fv_" + strings.Repeat("k", 43)
	var attempts atomic.Int32
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.TLS == nil || r.TLS.Version != tls.VersionTLS13 {
			t.Error("未用 TLS 1.3")
		}
		switch r.URL.Path {
		case "/api/v1/ai/pair":
			if r.Header.Get("X-FV-Pair") != "1" || r.Header.Get("Authorization") != "" {
				t.Error("配对请求错误")
			}
			if attempts.Add(1) == 1 {
				w.WriteHeader(403)
				fmt.Fprint(w, `{"code":40301,"message":"拒绝"}`)
				return
			}
			fmt.Fprintf(w, `{"code":0,"data":{"api_key":"%s"}}`, key)
		case "/api/v1/ai/health":
			if r.Header.Get("Authorization") != "Bearer "+key {
				t.Error("密钥未使用")
			}
			fmt.Fprint(w, `{"code":0,"data":{"status":"ok"}}`)
		default:
			t.Error("请求了其他入口")
		}
	}))
	defer server.Close()
	file := filepath.Join(t.TempDir(), "client")
	prof := aiconnect.Profile{Address: server.URL, Cert: server.Certificate().Raw}
	if err := aiconnect.Write(file, prof); err != nil {
		t.Fatal(err)
	}
	call := func(op string) (any, error) { return runWithProfile([]string{op}, strings.NewReader(""), file) }
	if _, e := call("connect"); e == nil {
		t.Fatal("拒绝后误判成功")
	}
	if _, e := call("status"); e == nil {
		t.Fatal("拒绝后不应访问")
	}
	for range 2 {
		result, e := call("connect")
		if e != nil {
			t.Fatal(e)
		}
		out, _ := json.Marshal(result)
		if strings.Contains(string(out), key) {
			t.Fatal("命令行暴露密钥")
		}
	}
	if attempts.Load() != 2 {
		t.Fatal("已有授权不应重复弹窗")
	}
	if info, e := os.Stat(file + ".key"); e != nil || (runtime.GOOS != "windows" && info.Mode().Perm()&0077 != 0) {
		t.Fatal("私有文件权限错误")
	}
	if _, e := runWithProfile([]string{"status", "--url", server.URL}, strings.NewReader(""), file); e == nil {
		t.Fatal("不能更改凭证目标")
	}
	ln, other, e := aiconnect.Listen()
	if e != nil {
		t.Fatal(e)
	}
	defer ln.Close()
	prof.Cert = other.Cert
	if err := aiconnect.Write(file, prof); err != nil {
		t.Fatal(err)
	}
	if _, e := call("status"); e == nil {
		t.Fatal("不应信任其他实例")
	}
}
