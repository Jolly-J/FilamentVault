// Package main 提供耗材库功能。
// 文件职责：验证 filament-update、catalog-add（单条与批量）、catalog-update 与 brand-add 的预览对比和提交流程。
// 所属模块：backend/cmd/fv
// 依赖边界：通过本机模拟 HTTPS 服务验证 CLI 行为，不触碰真实数据库。
package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"filament-vault/backend/internal/aiconnect"
)

func TestCatalogBrandAndUpdateFlows(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("AppData", t.TempDir())

	var gotMethods []string
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/api/v1/ai/vault/snapshot":
			fmt.Fprint(w, `{"code":0,"data":{"specs":[{"id":5,"brand":"SUNLU","material":"ABS","series":"ABS","color_name":"灰","color_hex":"#7F7E83","color_family":"绿色系","color_appearance":"solid","nominal_weight_g":1000}],"batches":[],"options":[]}}`)
		case r.Method == http.MethodPut && r.URL.Path == "/api/v1/ai/specs/5":
			gotMethods = append(gotMethods, "PUT /specs/5")
			fmt.Fprint(w, `{"code":0,"data":{"specs":[],"batches":[],"options":[]}}`)
		case r.Method == http.MethodGet && r.URL.Path == "/api/v1/ai/catalog":
			fmt.Fprint(w, `{"code":0,"data":{"version":"1","colors":[{"id":9,"brand":"遇果","material":"PLA","name":"浅灰","hex":"#999999","appearance":"solid","source":"custom"}]}}`)
		case r.Method == http.MethodPost && r.URL.Path == "/api/v1/ai/catalog/colors/batch":
			gotMethods = append(gotMethods, "POST /catalog/colors/batch")
			fmt.Fprint(w, `{"code":0,"data":{"count":2,"created":[]}}`)
		case r.Method == http.MethodPut && r.URL.Path == "/api/v1/ai/catalog/colors/9":
			gotMethods = append(gotMethods, "PUT /catalog/colors/9")
			fmt.Fprint(w, `{"code":0,"data":{"version":"1","colors":[]}}`)
		case r.Method == http.MethodPost && r.URL.Path == "/api/v1/ai/brands":
			gotMethods = append(gotMethods, "POST /brands")
			fmt.Fprint(w, `{"code":0,"data":{"specs":[],"batches":[],"options":[]}}`)
		default:
			http.Error(w, "unknown "+r.Method+" "+r.URL.Path, http.StatusNotFound)
		}
	}))
	defer server.Close()

	file := filepath.Join(t.TempDir(), "profile")
	if err := aiconnect.Write(file, aiconnect.Profile{Address: server.URL, Cert: server.Certificate().Raw}); err != nil {
		t.Fatal(err)
	}
	if err := aiconnect.StoreKey(file, strings.Repeat("k", 36)); err != nil {
		t.Fatal(err)
	}
	req := func(input string, args ...string) (any, error) {
		return runWithProfile(args, strings.NewReader(input), file)
	}

	// 1. filament-update 生成 before/after 差异并走 PUT /specs/5
	p1, err := req(`{"color_family":"灰色系"}`, "filament-update", "--id", "5", "--input", "-")
	if err != nil {
		t.Fatalf("filament-update 预览失败: %v", err)
	}
	plan1 := p1.(plan)
	if plan1.Changes["color_family"].Before != "绿色系" || plan1.Changes["color_family"].After != "灰色系" {
		t.Fatalf("filament-update 差异不符合预期: %+v", plan1.Changes)
	}
	raw1, _ := json.Marshal(plan1)
	if _, err := req(string(raw1), "apply", "--input", "-"); err != nil {
		t.Fatalf("filament-update 提交失败: %v", err)
	}

	// 2. catalog-add 支持数组批量提交
	batchInput := `[{"brand":"遇果","material":"PLA","name":"浅灰","hex":"#888888"},{"brand":"遇果","material":"PLA","name":"象牙白","hex":"#F6F4EE"}]`
	p2, err := req(batchInput, "catalog-add", "--input", "-")
	if err != nil {
		t.Fatalf("catalog-add 批量预览失败: %v", err)
	}
	raw2, _ := json.Marshal(p2)
	if _, err := req(string(raw2), "apply", "--input", "-"); err != nil {
		t.Fatalf("catalog-add 批量提交失败: %v", err)
	}

	// 3. catalog-update 生成 before/after 差异并走 PUT /catalog/colors/9
	p3, err := req(`{"hex":"#808080"}`, "catalog-update", "--id", "9", "--input", "-")
	if err != nil {
		t.Fatalf("catalog-update 预览失败: %v", err)
	}
	plan3 := p3.(plan)
	if plan3.Changes["hex"].Before != "#999999" || plan3.Changes["hex"].After != "#808080" {
		t.Fatalf("catalog-update 差异不符合预期: %+v", plan3.Changes)
	}
	raw3, _ := json.Marshal(plan3)
	if _, err := req(string(raw3), "apply", "--input", "-"); err != nil {
		t.Fatalf("catalog-update 提交失败: %v", err)
	}

	// 4. brand-add 写入品牌字典
	p4, err := req(`{"brand":"遇果"}`, "brand-add", "--input", "-")
	if err != nil {
		t.Fatalf("brand-add 预览失败: %v", err)
	}
	raw4, _ := json.Marshal(p4)
	if _, err := req(string(raw4), "apply", "--input", "-"); err != nil {
		t.Fatalf("brand-add 提交失败: %v", err)
	}

	expected := "PUT /specs/5,POST /catalog/colors/batch,PUT /catalog/colors/9,POST /brands"
	if strings.Join(gotMethods, ",") != expected {
		t.Fatalf("期望调用序列 %s，实际 %s", expected, strings.Join(gotMethods, ","))
	}
}
