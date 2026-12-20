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
	"strings"
	"sync/atomic"
	"testing"
)

// TestWriteLifecycle 核对预览、失效和二次确认。
func TestWriteLifecycle(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("AppData", t.TempDir())
	var count atomic.Int32
	var version atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/api/v1/accessories/snapshot":
			fmt.Fprintf(w, `{"code":0,"data":{"items":[{"id":1,"spec_size":"M3×6","quantity":%d}]}}`, version.Load()+10)
		case "/api/v1/accessories/1/adjust-stock", "/api/v1/accessories/batch-delete":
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
	t.Setenv("FV_URL", server.URL)
	req := func(input string, args ...string) (any, error) { return run(args, strings.NewReader(input)) }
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
	del, e := req("", "accessory-delete", "--id", "1")
	if e != nil {
		t.Fatal(e)
	}
	raw, _ := json.Marshal(del)
	if _, e = req(string(raw), "apply", "--input", "-"); e == nil {
		t.Fatal("未拦截删除")
	}
	if count.Load() != 1 {
		t.Fatal("写入次数异常")
	}
	if _, e = req(string(raw), "apply", "--input", "-", "--confirm-delete"); e != nil {
		t.Fatal(e)
	}
	if count.Load() != 2 {
		t.Fatal("未按确认删除")
	}
	if _, e = req("", "filaments"); e == nil {
		t.Fatal("未识别 404")
	}
	if !matches("M3x6 304", "M3 × 6", "304") || matches("M3*6", "M3×8") {
		t.Fatal("规格筛选错误")
	}
}
