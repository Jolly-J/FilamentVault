// Package handler 负责 HTTP 请求解析、参数校验与统一响应输出。
// 文件职责：处理 6 品牌标准色库查询、GitHub 检查/同步预览、本地 JSON 导入导出及自定义色卡维护请求。
// 所属模块：backend/internal/handler
// 依赖边界：仅允许调用 service 与 model，严禁直接访问数据库或发起外部请求。
package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/service"
)

// CatalogHandler 封装官方色库同步与自定义维护控制器。
type CatalogHandler struct {
	svc service.CatalogService
}

// NewCatalogHandler 创建色库控制器实例。
func NewCatalogHandler(svc service.CatalogService) *CatalogHandler {
	return &CatalogHandler{svc: svc}
}

func (h *CatalogHandler) GetState(c *gin.Context) {
	state, err := h.svc.GetState(c.Request.Context())
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(state))
}

func (h *CatalogHandler) CheckRemote(c *gin.Context) {
	var req model.CatalogSyncRequest
	_ = c.ShouldBindJSON(&req)
	preview, err := h.svc.CheckRemoteUpdate(c.Request.Context(), req.SourceURL)
	if err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, err.Error()))
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(preview))
}

func (h *CatalogHandler) ApplySync(c *gin.Context) {
	var req model.CatalogSyncRequest
	_ = c.ShouldBindJSON(&req)
	res, err := h.svc.ApplyRemoteSync(c.Request.Context(), req.SourceURL)
	if err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, err.Error()))
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(res))
}

func (h *CatalogHandler) ImportBundle(c *gin.Context) {
	var bundle model.CatalogBundle
	if err := c.ShouldBindJSON(&bundle); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, "导入文件格式无效，请上传标准色库导出 JSON"))
		return
	}
	res, err := h.svc.ImportBundle(c.Request.Context(), bundle)
	if err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, err.Error()))
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(res))
}

func (h *CatalogHandler) ExportBundle(c *gin.Context) {
	includeCustom := c.DefaultQuery("include_custom", "true") != "false"
	bundle, err := h.svc.ExportBundle(c.Request.Context(), includeCustom)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(bundle))
}

func (h *CatalogHandler) CreateCustomColor(c *gin.Context) {
	var req model.CreateCatalogColorRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "自定义色卡参数不完整", &req)))
		return
	}
	created, err := h.svc.CreateCustomColor(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(created))
}

// CreateCustomColors 批量新增自定义色卡，供 AI 通道一次录入多条色卡使用。
func (h *CatalogHandler) CreateCustomColors(c *gin.Context) {
	var req model.BatchCreateCatalogColorsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "批量自定义色卡参数不完整", &req)))
		return
	}
	created, err := h.svc.CreateCustomColors(c.Request.Context(), req.Items)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(gin.H{
		"created": created,
		"count":   len(created),
	}))
}

func (h *CatalogHandler) UpdateColor(c *gin.Context) {
	id, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	var req model.UpdateCatalogColorRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "色卡修改参数格式错误", &req)))
		return
	}
	if err := h.svc.UpdateColor(c.Request.Context(), id, req); err != nil {
		writeServiceError(c, err)
		return
	}
	state, err := h.svc.GetState(c.Request.Context())
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(state))
}

func (h *CatalogHandler) DeleteOrHideColor(c *gin.Context) {
	id, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	if err := h.svc.DeleteOrHideColor(c.Request.Context(), id); err != nil {
		writeServiceError(c, err)
		return
	}
	state, err := h.svc.GetState(c.Request.Context())
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(state))
}

func (h *CatalogHandler) RestoreDefaults(c *gin.Context) {
	state, err := h.svc.RestoreOfficialDefaults(c.Request.Context())
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(state))
}
