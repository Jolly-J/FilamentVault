// Package model 定义系统核心领域实体、DTO 与统一接口响应结构。
// 文件职责：定义五金/配件规格、采购补货批次、快照及全部请求 DTO。
// 所属模块：backend/internal/model
// 依赖边界：纯数据结构定义，禁止引入 HTTP 框架或数据库依赖。
package model

// AccessoryItem 表示一种独立规格的 3D 打印五金件或工具耗材（如 M3×10 杯头螺丝、D6×2 钕磁铁）。
type AccessoryItem struct {
	ID                int64  `json:"id"`
	Category          string `json:"category"`            // 配件分类，如 螺丝与紧固件 / 热熔螺母 / 磁铁
	Name              string `json:"name"`                // 品名，如 内六角杯头螺丝
	SpecSize          string `json:"spec_size"`           // 核心规格尺寸，如 M3×10 / D6×2 / 0.4mm
	MaterialFinish    string `json:"material_finish"`     // 材质或性能属性，如 304不锈钢 / 黄铜 / N52
	Unit              string `json:"unit"`                // 计数单位，默认 颗
	Quantity          int    `json:"quantity"`            // 当前剩余库存数量（>= 0）
	LowStockThreshold int    `json:"low_stock_threshold"` // 低库存预警阈值，0 表示关闭预警
	Location          string `json:"location"`            // 收纳位置，如 A盒-3格 / 抽屉2-左
	PurchaseURL       string `json:"purchase_url"`        // 复购商品链接或店铺备注
	Notes             string `json:"notes"`               // 规格备注
	CreatedAt         string `json:"created_at"`
	UpdatedAt         string `json:"updated_at"`
}

// AccessoryBatch 表示针对某配件的单次采购/补货记录（记录整单总价）。
type AccessoryBatch struct {
	ID           int64    `json:"id"`
	ItemID       int64    `json:"item_id"`
	PurchaseDate string   `json:"purchase_date"`
	Channel      string   `json:"channel"`
	Quantity     int      `json:"quantity"`
	TotalPrice   *float64 `json:"total_price"` // null 代表未记价，统计总花销时自动跳过
	Currency     string   `json:"currency"`
	Notes        string   `json:"notes"`
	CreatedAt    string   `json:"created_at"`
	UpdatedAt    string   `json:"updated_at"`
}

// AccessoryEvent 保存实际库存变化，撤销时间为空表示仍计入历史。
type AccessoryEvent struct {
	ID        int64  `json:"id"`
	ItemID    int64  `json:"item_id"`
	Name      string `json:"name"`
	Spec      string `json:"spec_size"`
	Unit      string `json:"unit"`
	Mode      string `json:"mode"`
	Before    int    `json:"before_qty"`
	After     int    `json:"after_qty"`
	CreatedAt string `json:"created_at"`
	UndoneAt  string `json:"undone_at"`
	CanUndo   bool   `json:"can_undo"`
}

// AccessorySnapshot 为前端返回全量配件规格与采购补货历史快照。
type AccessorySnapshot struct {
	Events       []AccessoryEvent `json:"stock_events"`
	AdjustmentID int64            `json:"adjustment_id,omitempty"`
	StockBoxes   []BoxPlan        `json:"stock_boxes"` // 仅入库，不能混入已记账采购
	Boxes        []BoxPlan        `json:"boxes"`
	Items        []AccessoryItem  `json:"items"`
	Batches      []AccessoryBatch `json:"batches"`
}

// CreateAccessoryRequest 新增配件规格（可选同时记录首批采购账单）的请求体。
type CreateAccessoryRequest struct {
	Category          string   `json:"category" binding:"required"`
	Name              string   `json:"name" binding:"required"`
	SpecSize          string   `json:"spec_size"`
	MaterialFinish    string   `json:"material_finish"`
	Unit              string   `json:"unit"`
	Quantity          int      `json:"quantity" binding:"min=0"`
	LowStockThreshold int      `json:"low_stock_threshold" binding:"min=0"`
	Location          string   `json:"location"`
	PurchaseURL       string   `json:"purchase_url"`
	Notes             string   `json:"notes"`
	RecordPurchase    bool     `json:"record_purchase"`
	PurchaseDate      string   `json:"purchase_date"`
	Channel           string   `json:"channel"`
	PurchaseQuantity  int      `json:"purchase_quantity"`
	TotalPrice        *float64 `json:"total_price"`
	BatchNotes        string   `json:"batch_notes"`
}

// UpdateAccessoryRequest 更新配件规格档案与当前盘点库存的请求体。
type UpdateAccessoryRequest struct {
	Category          string `json:"category" binding:"required"`
	Name              string `json:"name" binding:"required"`
	SpecSize          string `json:"spec_size"`
	MaterialFinish    string `json:"material_finish"`
	Unit              string `json:"unit"`
	Quantity          int    `json:"quantity" binding:"min=0"`
	LowStockThreshold int    `json:"low_stock_threshold" binding:"min=0"`
	Location          string `json:"location"`
	PurchaseURL       string `json:"purchase_url"`
	Notes             string `json:"notes"`
}

// AdjustAccessoryStockRequest 快捷领用扣减（delta）或直接盘点设值（set）的请求体。
type AdjustAccessoryStockRequest struct {
	Mode     string `json:"mode" binding:"required"` // delta / set
	Delta    int    `json:"delta"`
	Quantity int    `json:"quantity" binding:"min=0"`
}

// AddAccessoryBatchRequest 为已有配件新增补货记录并自动累加库存的请求体。
type AddAccessoryBatchRequest struct {
	ItemID       int64    `json:"item_id" binding:"required,min=1"`
	PurchaseDate string   `json:"purchase_date"`
	Channel      string   `json:"channel"`
	Quantity     int      `json:"quantity" binding:"required,min=1"`
	TotalPrice   *float64 `json:"total_price"`
	Notes        string   `json:"notes"`
}

// UpdateAccessoryBatchRequest 编辑历史采购记录的请求体（不反向修改当前库存）。
type UpdateAccessoryBatchRequest struct {
	PurchaseDate string   `json:"purchase_date"`
	Channel      string   `json:"channel"`
	Quantity     int      `json:"quantity" binding:"required,min=1"`
	TotalPrice   *float64 `json:"total_price"`
	Notes        string   `json:"notes"`
}

// AccessoryBatchIDsRequest 批量删除配件规格的 ID 列表请求体。
type AccessoryBatchIDsRequest struct {
	ItemIDs []int64 `json:"item_ids" binding:"required,min=1"`
}
