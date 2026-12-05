// Package handler 负责 HTTP 请求解析、参数校验与统一响应输出。
// 文件职责：处理 GET /api/v1/health 健康检查请求。
// 所属模块：backend/internal/handler
// 依赖边界：仅允许调用 service 与 model，严禁直接访问数据库或 repository。
package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/service"
)

// HealthHandler 封装健康检查相关 HTTP 处理器。
type HealthHandler struct {
	svc service.HealthService
}

// NewHealthHandler 创建健康检查控制器实例。
func NewHealthHandler(svc service.HealthService) *HealthHandler {
	return &HealthHandler{svc: svc}
}

// Check 返回后端服务与 SQLite 数据库连通状态，用于前端探活与 Docker 健康检查。
func (h *HealthHandler) Check(c *gin.Context) {
	status, err := h.svc.Check(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, model.APIResponse{
			Code:    model.CodeInternalError,
			Message: "数据库连接异常",
			Data:    status,
		})
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(status))
}
