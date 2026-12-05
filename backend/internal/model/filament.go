// Package model 定义系统核心领域实体、DTO 与统一接口响应结构。
// 文件职责：定义耗材规格、采购批次、快照聚合并行请求 DTO。
// 所属模块：backend/internal/model
// 依赖边界：纯数据结构定义，严格对齐「耗材规格 → 采购批次 → 库存状态」领域模型。
package model

// FilamentSpec 表示一种独立规格的 3D 打印耗材（对应首页一张独立色卡）。
type FilamentSpec struct {
	ID              int64  `json:"id"`
	Brand           string `json:"brand"`            // 品牌，如 Bambu Lab / R3D
	Material        string `json:"material"`         // 材质，如 PLA / PETG / ABS / TPU
	Series          string `json:"series"`           // 产品系列，如 PLA Basic / PLA Matte
	ColorName       string `json:"color_name"`       // 颜色名称，如 可可棕
	OfficialCode    string `json:"official_code"`    // 官方色号（可选）
	ColorHex        string `json:"color_hex"`        // 颜色 HEX，用于色卡渲染
	ColorFamily     string `json:"color_family"`     // 色系归类
	ColorAppearance string `json:"color_appearance"` // 色彩外观：solid / matte / transparent / silk / multicolor
	NominalWeightG  int    `json:"nominal_weight_g"` // 单卷标称规格（克），默认 1000
	Notes           string `json:"notes"`            // 规格备注
	CreatedAt       string `json:"created_at"`
	UpdatedAt       string `json:"updated_at"`
}

// PurchaseBatch 表示针对某一耗材规格的单次采购批次及其卷数状态分布。
type PurchaseBatch struct {
	ID            int64    `json:"id"`
	SpecID        int64    `json:"spec_id"`
	PurchaseDate  string   `json:"purchase_date"`
	Channel       string   `json:"channel"`
	Quantity      int      `json:"quantity"`
	UnitPrice     *float64 `json:"unit_price"`
	Currency      string   `json:"currency"`
	Packaging     string   `json:"packaging"`
	UnopenedCount int      `json:"unopened_count"`
	OpenedCount   int      `json:"opened_count"`
	DepletedCount int      `json:"depleted_count"`
	Notes         string   `json:"notes"`
	CreatedAt     string   `json:"created_at"`
	UpdatedAt     string   `json:"updated_at"`
}

// VaultSnapshot 为前端初始化返回的全库快照（规格 + 批次 + 字典选项）。
type VaultSnapshot struct {
	Specs   []FilamentSpec  `json:"specs"`
	Batches []PurchaseBatch `json:"batches"`
	Options []CustomOption  `json:"options"`
}

// CreateFilamentRequest 新增耗材规格并同时记录首笔采购批次的请求体。
type CreateFilamentRequest struct {
	Brand           string   `json:"brand" binding:"required"`
	Material        string   `json:"material" binding:"required"`
	Series          string   `json:"series"`
	ColorName       string   `json:"color_name" binding:"required"`
	OfficialCode    string   `json:"official_code"`
	ColorHex        string   `json:"color_hex" binding:"required"`
	ColorFamily     string   `json:"color_family" binding:"required"`
	ColorAppearance string   `json:"color_appearance"`
	NominalWeightG  int      `json:"nominal_weight_g"`
	SpecNotes       string   `json:"spec_notes"`
	PurchaseDate    string   `json:"purchase_date"`
	Channel         string   `json:"channel"`
	Quantity        int      `json:"quantity" binding:"required,min=1"`
	UnitPrice       *float64 `json:"unit_price"`
	Packaging       string   `json:"packaging"`
	InitialStatus   string   `json:"initial_status"` // unopened / opened
	BatchNotes      string   `json:"batch_notes"`
}

// UpdateSpecRequest 更新耗材规格档案信息的请求体。
type UpdateSpecRequest struct {
	Brand           string `json:"brand" binding:"required"`
	Material        string `json:"material" binding:"required"`
	Series          string `json:"series"`
	ColorName       string `json:"color_name" binding:"required"`
	OfficialCode    string `json:"official_code"`
	ColorHex        string `json:"color_hex" binding:"required"`
	ColorFamily     string `json:"color_family" binding:"required"`
	ColorAppearance string `json:"color_appearance"`
	NominalWeightG  int    `json:"nominal_weight_g"`
	Notes           string `json:"notes"`
}

// AddBatchRequest 为既有耗材规格追加一笔采购批次的请求体。
type AddBatchRequest struct {
	SpecID        int64    `json:"spec_id" binding:"required,min=1"`
	PurchaseDate  string   `json:"purchase_date"`
	Channel       string   `json:"channel"`
	Quantity      int      `json:"quantity" binding:"required,min=1"`
	UnitPrice     *float64 `json:"unit_price"`
	Packaging     string   `json:"packaging"`
	InitialStatus string   `json:"initial_status"`
	Notes         string   `json:"notes"`
}

// UpdateBatchRequest 修正单笔采购批次卷数、价格或备注的请求体。
type UpdateBatchRequest struct {
	PurchaseDate  string   `json:"purchase_date"`
	Channel       string   `json:"channel"`
	UnitPrice     *float64 `json:"unit_price"`
	Packaging     string   `json:"packaging"`
	UnopenedCount int      `json:"unopened_count" binding:"min=0"`
	OpenedCount   int      `json:"opened_count" binding:"min=0"`
	DepletedCount int      `json:"depleted_count" binding:"min=0"`
	Notes         string   `json:"notes"`
}

// BatchIDsRequest 批量操作规格（批量耗尽、批量删除）的 ID 列表请求体。
type BatchIDsRequest struct {
	SpecIDs []int64 `json:"spec_ids" binding:"required,min=1"`
}
