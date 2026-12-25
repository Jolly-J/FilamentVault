// Package handler 负责 HTTP 请求解析、参数校验与统一响应输出。
// 文件职责：将 Gin / validator 参数绑定错误转换为指向具体 JSON 字段名的可读中文提示。
// 所属模块：backend/internal/handler
// 依赖边界：纯错误格式化辅助函数，不依赖 service 或 repository。
package handler

import (
	"errors"
	"reflect"
	"strings"

	"github.com/go-playground/validator/v10"
)

// formatBindError 将参数绑定失败转换为具体字段名提示，避免调用方仅看到泛化的格式错误。
func formatBindError(err error, fallback string, req any) string {
	var ve validator.ValidationErrors
	if !errors.As(err, &ve) || len(ve) == 0 {
		return fallback
	}

	var missing []string
	var invalid []string
	seenMissing := make(map[string]struct{})
	seenInvalid := make(map[string]struct{})

	for _, fe := range ve {
		name := jsonFieldName(req, fe.StructField())
		if fe.Tag() == "required" {
			if _, ok := seenMissing[name]; !ok {
				seenMissing[name] = struct{}{}
				missing = append(missing, name)
			}
			continue
		}
		if _, ok := seenInvalid[name]; !ok {
			seenInvalid[name] = struct{}{}
			invalid = append(invalid, name)
		}
	}

	var parts []string
	if len(missing) > 0 {
		parts = append(parts, "缺少必填字段 "+strings.Join(missing, "、"))
	}
	if len(invalid) > 0 {
		parts = append(parts, "字段格式或取值不符合要求："+strings.Join(invalid, "、"))
	}
	if len(parts) == 0 {
		return fallback
	}
	return strings.Join(parts, "；")
}

// jsonFieldName 根据 Go 结构体字段名反查对应的 json tag，确保提示与接口契约一致。
func jsonFieldName(req any, structField string) string {
	if req == nil {
		return structField
	}
	t := reflect.TypeOf(req)
	for t.Kind() == reflect.Pointer {
		t = t.Elem()
	}
	if t.Kind() != reflect.Struct {
		return structField
	}
	if f, ok := t.FieldByName(structField); ok {
		tag := strings.Split(f.Tag.Get("json"), ",")[0]
		if tag != "" && tag != "-" {
			return tag
		}
	}
	return structField
}
