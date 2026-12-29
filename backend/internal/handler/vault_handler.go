// Package handler 负责 HTTP 请求解析、参数校验与统一响应输出。
// 文件职责：处理耗材规格、采购批次、拆封/耗尽状态流转与字典维护 HTTP 请求。
// 所属模块：backend/internal/handler
// 依赖边界：仅允许调用 service 与 model，严禁直接访问数据库或 repository。
package handler

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
	"filament-vault/backend/internal/service"
)

// VaultHandler 封装耗材与批次管理控制器。
type VaultHandler struct {
	svc service.VaultService
}

// NewVaultHandler 创建耗材库控制器实例。
func NewVaultHandler(svc service.VaultService) *VaultHandler {
	return &VaultHandler{svc: svc}
}

func (h *VaultHandler) GetSnapshot(c *gin.Context) {
	snap, err := h.svc.GetSnapshot(c.Request.Context())
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) CreateSpecWithBatch(c *gin.Context) {
	var req model.CreateFilamentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "请求体参数格式错误", &req)))
		return
	}
	createdID, snap, err := h.svc.CreateSpecWithBatch(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(gin.H{
		"created_spec_id": createdID,
		"snapshot":        snap,
	}))
}

func (h *VaultHandler) UpdateSpec(c *gin.Context) {
	specID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	var req model.UpdateSpecRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "规格信息参数格式错误", &req)))
		return
	}
	snap, err := h.svc.UpdateSpec(c.Request.Context(), specID, req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) AddBatch(c *gin.Context) {
	var req model.AddBatchRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "采购批次参数格式错误", &req)))
		return
	}
	snap, err := h.svc.AddBatch(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) UpdateBatch(c *gin.Context) {
	batchID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	var req model.UpdateBatchRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "批次更新参数格式错误", &req)))
		return
	}
	snap, err := h.svc.UpdateBatch(c.Request.Context(), batchID, req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) DeleteBatch(c *gin.Context) {
	batchID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	snap, err := h.svc.DeleteBatch(c.Request.Context(), batchID)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) OpenOneSpool(c *gin.Context) {
	specID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	snap, err := h.svc.OpenOneSpool(c.Request.Context(), specID)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) DepleteOneSpool(c *gin.Context) {
	specID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	snap, err := h.svc.DepleteOneSpool(c.Request.Context(), specID)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) MarkSpecsDepleted(c *gin.Context) {
	var req model.BatchIDsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, "请提供至少一个有效规格 ID"))
		return
	}
	snap, err := h.svc.MarkSpecsDepleted(c.Request.Context(), req.SpecIDs)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) DeleteSpecs(c *gin.Context) {
	var req model.BatchIDsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, "请提供至少一个有效规格 ID"))
		return
	}
	snap, err := h.svc.DeleteSpecs(c.Request.Context(), req.SpecIDs)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) AddOption(c *gin.Context) {
	var req model.CreateOptionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "字典选项参数不完整", &req)))
		return
	}
	snap, err := h.svc.AddOption(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

// AddBrandOption 仅允许向 brand 分类写入自定义品牌字典，供 AI 通道收窄权限使用。
func (h *VaultHandler) AddBrandOption(c *gin.Context) {
	var req model.CreateBrandRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "品牌名称参数不完整", &req)))
		return
	}
	snap, err := h.svc.AddOption(c.Request.Context(), model.CreateOptionRequest{
		Category: model.OptionCategoryBrand,
		Value:    req.Brand,
	})
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *VaultHandler) DeleteOption(c *gin.Context) {
	optionID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	snap, err := h.svc.DeleteOption(c.Request.Context(), optionID)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func parseIDParam(c *gin.Context, name string) (int64, bool) {
	val, err := strconv.ParseInt(c.Param(name), 10, 64)
	if err != nil || val <= 0 {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, "无效的 ID 参数"))
		return 0, false
	}
	return val, true
}

func writeServiceError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrInvalidInput):
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, err.Error()))
	case errors.Is(err, repository.ErrSpecNotFound),
		errors.Is(err, repository.ErrBatchNotFound),
		errors.Is(err, repository.ErrOptionNotFound),
		errors.Is(err, repository.ErrCatalogColorNotFound),
		errors.Is(err, repository.ErrAccessoryNotFound),
		errors.Is(err, repository.ErrAccessoryBatchNotFound):
		c.JSON(http.StatusNotFound, model.NewErrorResponse(model.CodeNotFound, err.Error()))
	case errors.Is(err, service.ErrBoxConflict),
		errors.Is(err, repository.ErrNoUnopenedSpool),
		errors.Is(err, repository.ErrNoAvailableSpools),
		errors.Is(err, repository.ErrUndoExpired),
		errors.Is(err, repository.ErrNegativeStock),
		errors.Is(err, service.ErrDockerLanUnsupported):
		c.JSON(http.StatusConflict, model.NewErrorResponse(model.CodeStateConflict, err.Error()))
	default:
		c.JSON(http.StatusInternalServerError, model.NewErrorResponse(model.CodeInternalError, err.Error()))
	}
}
