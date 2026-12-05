// Package handler 负责 HTTP 请求解析、参数校验与统一响应输出。
// 文件职责：处理运行时部署形态查询（Docker/NAS vs 桌面便携版）及局域网访问开关切换。
// 所属模块：backend/internal/handler
// 依赖边界：仅允许调用 RuntimeService 与 model。
package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/service"
)

// RuntimeHandler 封装双形态运行环境与局域网开关控制器。
type RuntimeHandler struct {
	svc service.RuntimeService
}

// NewRuntimeHandler 创建运行环境控制器实例。
func NewRuntimeHandler(svc service.RuntimeService) *RuntimeHandler {
	return &RuntimeHandler{svc: svc}
}

func (h *RuntimeHandler) GetInfo(c *gin.Context) {
	info := h.svc.GetRuntimeInfo(c.Request.Context())
	c.JSON(http.StatusOK, model.NewSuccessResponse(info))
}

func (h *RuntimeHandler) SetLanAccess(c *gin.Context) {
	var req model.UpdateLanAccessRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, "请提供有效的开关状态 enabled"))
		return
	}
	info, err := h.svc.SetLanAccess(c.Request.Context(), req.Enabled)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(info))
}
