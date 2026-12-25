// Package main 提供耗材库功能。
// 文件职责：用本机模拟服务验证 CLI 预览、请求去重、快照冲突和查询。
// 所属模块：backend/cmd/fv
// 依赖边界：只通过 HTTP API 操作库存，禁止打开数据库。
package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"

	"filament-vault/backend/internal/aiconnect"
)

// TestWriteLifecycle 核对预览、失效和禁止删除。
func TestWriteLifecycle(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("AppData", t.TempDir())
	var count atomic.Int32
	var version atomic.Int32
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer "+strings.Repeat("t", 36) {
			t.Error("缺少认证")
		}
		switch r.URL.Path {
		case "/api/v1/ai/accessories/snapshot":
			fmt.Fprintf(w, `{"code":0,"data":{"items":[{"id":1,"spec_size":"M3×6","quantity":%d}]}}`, version.Load()+10)
		case "/api/v1/ai/accessories/1/adjust-stock":
			if r.Method != "POST" {
				t.Error(r.Method)
			}
			count.Add(1)
			fmt.Fprint(w, `{"code":0,"data":{"items":[]}}`)
		default:
			http.Error(w, "unknown", 404)
		}
	}))
	defer server.Close()
	file := filepath.Join(t.TempDir(), "profile")
	if err := aiconnect.Write(file, aiconnect.Profile{Address: server.URL, Cert: server.Certificate().Raw}); err != nil {
		t.Fatal(err)
	}
	if _, err := runWithProfile([]string{"status"}, strings.NewReader(""), file); err == nil {
		t.Fatal("无密钥不应连接")
	}
	if err := aiconnect.StoreKey(file, strings.Repeat("t", 36)); err != nil {
		t.Fatal(err)
	}
	req := func(input string, args ...string) (any, error) {
		return runWithProfile(args, strings.NewReader(input), file)
	}
	for _, raw := range []string{`{"mode":"set"}`, `{"mode":"set","quantity":null}`, `{"mode":"delta","delat":12}`} {
		if _, err := req(raw, "adjust", "--id", "1", "--input", "-"); err == nil {
			t.Fatalf("未拒绝 %s", raw)
		}
	}
	draft := func() string {
		p, e := req(`{"mode":"delta","delta":-1}`, "adjust", "--id", "1", "--input", "-")
		if e != nil {
			t.Fatal(e)
		}
		raw, _ := json.Marshal(p)
		return string(raw)
	}
	a, b := draft(), draft()
	if count.Load() != 0 {
		t.Fatal("预览写入")
	}
	if _, e := req(strings.Replace(a, "-1", "-2", 1), "apply", "--input", "-"); e == nil {
		t.Fatal("篡改未拒绝")
	}
	if _, e := req(a, "apply", "--input", "-"); e != nil {
		t.Fatal(e)
	}
	if _, e := req(a, "apply", "--input", "-"); e == nil {
		t.Fatal("重复提交")
	}
	version.Add(1)
	if _, e := req(b, "apply", "--input", "-"); e == nil {
		t.Fatal("库存变化未拒绝")
	}
	if _, e := req("", "accessory-delete", "--id", "1"); e == nil {
		t.Fatal("不应允许删除")
	}
	if count.Load() != 1 {
		t.Fatal("写入次数异常")
	}
	if _, e := req("", "filaments"); e == nil {
		t.Fatal("未识别 404")
	}
	if !matches("M3x6 304", "M3 × 6", "304") || matches("M3*6", "M3×8") {
		t.Fatal("规格筛选错误")
	}
}

// TestFilamentAddValidation 核对新购线材在预览阶段即校验必填色系 color_family。
func TestFilamentAddValidation(t *testing.T) {
	missing := plan{
		Target:    "https://127.0.0.1/api/v1/ai#0123456789abcdef",
		Operation: "filament-add",
		Body:      json.RawMessage(`{"brand":"示例","material":"PLA","series":"PLA Matte","color_name":"黑","color_hex":"#000000","quantity":2}`),
	}
	if err := missing.validate(); err == nil || !strings.Contains(err.Error(), "color_family") {
		t.Fatalf("缺少 color_family 应在预览阶段拦截，实际 err=%v", err)
	}

	valid := plan{
		Target:    "https://127.0.0.1/api/v1/ai#0123456789abcdef",
		Operation: "filament-add",
		Body:      json.RawMessage(`{"brand":"示例","material":"PLA","series":"PLA Matte","color_name":"黑","color_hex":"#000000","color_family":"黑色系","quantity":2}`),
	}
	if err := valid.validate(); err != nil {
		t.Fatalf("完整新购线材参数应通过预览校验，实际 err=%v", err)
	}
}
