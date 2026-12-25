// Package handler 负责 HTTP 请求解析、参数校验与统一响应输出。
// 文件职责：验证参数绑定错误能够准确定位缺失或非法的 JSON 字段名。
// 所属模块：backend/internal/handler
// 依赖边界：仅测试 handler 层参数绑定与错误格式化行为。
package handler

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
)

func TestCreateSpecMissingColorFamilyReturnsFieldName(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	h := NewVaultHandler(nil)
	r.POST("/specs", h.CreateSpecWithBatch)

	body := `{"brand":"示例","material":"PLA","series":"PLA Matte","color_name":"黑","color_hex":"#000000","quantity":2}`
	req := httptest.NewRequest(http.MethodPost, "/specs", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("期望 400，实际 %d", w.Code)
	}
	var resp model.APIResponse
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("响应 JSON 解析失败: %v", err)
	}
	if resp.Message != "缺少必填字段 color_family" {
		t.Fatalf("期望提示包含缺失字段 color_family，实际 %q", resp.Message)
	}
}

func TestCreateSpecMalformedJSONFallsBack(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	h := NewVaultHandler(nil)
	r.POST("/specs", h.CreateSpecWithBatch)

	req := httptest.NewRequest(http.MethodPost, "/specs", strings.NewReader("{bad-json"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("期望 400，实际 %d", w.Code)
	}
	var resp model.APIResponse
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("响应 JSON 解析失败: %v", err)
	}
	if resp.Message != "请求体参数格式错误" {
		t.Fatalf("期望回退默认提示，实际 %q", resp.Message)
	}
}
