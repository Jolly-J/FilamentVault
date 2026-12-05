// Package model 定义系统核心领域实体、DTO 与统一接口响应结构。
// 文件职责：定义统一 API JSON 响应结构及状态码常量。
// 所属模块：backend/internal/model
// 依赖边界：纯数据结构定义，禁止引入 HTTP 框架或数据库依赖。
package model

// 业务状态码约定：0 表示成功，非 0 表示具体业务或参数错误。
const (
	CodeOK             = 0
	CodeInvalidParam   = 40001
	CodeNotFound       = 40401
	CodeStateConflict  = 40901
	CodeInternalError  = 50001
)

// APIResponse 所有后端接口统一返回的标准信封格式。
type APIResponse struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Data    any    `json:"data,omitempty"`
}

// NewSuccessResponse 构造成功响应。
func NewSuccessResponse(data any) APIResponse {
	return APIResponse{
		Code:    CodeOK,
		Message: "ok",
		Data:    data,
	}
}

// NewErrorResponse 构造错误响应。
func NewErrorResponse(code int, message string) APIResponse {
	return APIResponse{
		Code:    code,
		Message: message,
	}
}
