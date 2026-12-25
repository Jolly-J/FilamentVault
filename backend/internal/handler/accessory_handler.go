// Package handler 负责 HTTP 请求解析、参数校验与统一响应输出。
// 文件职责：处理五金/配件规格、库存微调、补货入库与采购账单维护 HTTP 请求。
// 所属模块：backend/internal/handler
// 依赖边界：仅允许调用 AccessoryService 与 model，严禁直接访问数据库或 repository。
package handler

import (
	"encoding/json"
	"io"
	"net/http"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/service"
)

// AccessoryHandler 封装配件库与采购记录控制器。
type AccessoryHandler struct {
	svc service.AccessoryService
}

// NewAccessoryHandler 创建配件库控制器实例。
func NewAccessoryHandler(svc service.AccessoryService) *AccessoryHandler {
	return &AccessoryHandler{svc: svc}
}

func (h *AccessoryHandler) GetSnapshot(c *gin.Context) {
	snap, err := h.svc.GetSnapshot(c.Request.Context())
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *AccessoryHandler) CreateItem(c *gin.Context) {
	var req model.CreateAccessoryRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "配件参数格式错误", &req)))
		return
	}
	createdID, snap, err := h.svc.CreateItem(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(gin.H{
		"created_item_id": createdID,
		"snapshot":        snap,
	}))
}

func (h *AccessoryHandler) UpdateItem(c *gin.Context) {
	itemID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	var req model.UpdateAccessoryRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "配件更新参数格式错误", &req)))
		return
	}
	snap, err := h.svc.UpdateItem(c.Request.Context(), itemID, req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

// UndoStock 按操作编号撤销，数量由服务端核对原始记录。
func (h *AccessoryHandler) UndoStock(c *gin.Context) {
	id, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	snap, err := h.svc.UndoStock(c.Request.Context(), id)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

// AdjustStock 记录领用与盘点。
func (h *AccessoryHandler) AdjustStock(c *gin.Context) {
	itemID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	var req model.AdjustAccessoryStockRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "库存调整参数格式错误", &req)))
		return
	}
	snap, err := h.svc.AdjustStock(c.Request.Context(), itemID, req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *AccessoryHandler) DeleteItems(c *gin.Context) {
	var req model.AccessoryBatchIDsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, "请提供至少一个有效配件 ID"))
		return
	}
	snap, err := h.svc.DeleteItems(c.Request.Context(), req.ItemIDs)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *AccessoryHandler) AddBatch(c *gin.Context) {
	var req model.AddAccessoryBatchRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "补货记录参数格式错误", &req)))
		return
	}
	snap, err := h.svc.AddBatch(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *AccessoryHandler) UpdateBatch(c *gin.Context) {
	batchID, ok := parseIDParam(c, "id")
	if !ok {
		return
	}
	var req model.UpdateAccessoryBatchRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.NewErrorResponse(model.CodeInvalidParam, formatBindError(err, "配件批次参数格式错误", &req)))
		return
	}
	snap, err := h.svc.UpdateBatch(c.Request.Context(), batchID, req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, model.NewSuccessResponse(snap))
}

func (h *AccessoryHandler) DeleteBatch(c *gin.Context) {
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

// readBox 限制请求大小，禁止未知字段静默丢失（例如 AI 拼错材质字段）。
func readBox(c *gin.Context, out any) bool {
	d := json.NewDecoder(http.MaxBytesReader(c.Writer, c.Request.Body, 256<<10))
	d.DisallowUnknownFields()
	if d.Decode(out) != nil || d.Decode(new(any)) != io.EOF {
		c.JSON(400, model.NewErrorResponse(model.CodeInvalidParam, "请检查整盒请求格式和字段名称"))
		return false
	}
	return true
}

// PreviewBox 只读取库存，返回待核对明细。
func (h *AccessoryHandler) PreviewBox(c *gin.Context) {
	var req model.BoxInput
	if !readBox(c, &req) {
		return
	}
	plan, err := h.svc.PreviewBox(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(200, model.NewSuccessResponse(plan))
}

// CommitBox 只接受原始核对结果，响应中包含当前完整快照。
func (h *AccessoryHandler) CommitBox(c *gin.Context) {
	var req model.BoxPlan
	if !readBox(c, &req) {
		return
	}
	receipt, err := h.svc.CommitBox(c.Request.Context(), req)
	if err != nil {
		writeServiceError(c, err)
		return
	}
	snap, err := h.svc.GetSnapshot(c.Request.Context())
	if err != nil {
		writeServiceError(c, err)
		return
	}
	c.JSON(200, model.NewSuccessResponse(gin.H{"receipt": receipt, "snapshot": snap}))
}
