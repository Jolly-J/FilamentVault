// Package model 提供耗材库功能。
// 文件职责：定义整盒入库、核对明细及一次性回执。
// 所属模块：backend/internal/model
// 依赖边界：仅定义 JSON 契约。
package model

// BoxInput 表示整盒共有属性，未填金额只入库，零元会生成采购。
type BoxInput struct {
	Name         string `json:"name"`
	Category     string `json:"category"`
	Material     string `json:"material_finish"`
	Unit         string `json:"unit"`
	Location     string `json:"location"`
	Lines        string `json:"lines"`
	TotalPrice   string `json:"total_price"`
	PurchaseDate string `json:"purchase_date"`
	Channel      string `json:"channel"`
}

// BoxLine 保存独立规格的库存变更，预览时新规格的 ID 为零。
type BoxLine struct {
	Spec     string `json:"spec_size"`
	ItemID   int64  `json:"item_id"`
	Before   int    `json:"before"`
	Quantity int    `json:"quantity"`
	After    int    `json:"after"`
}

// BoxPlan 表示一次预览或提交回执。价格用整数分保存，不向不同规格分摊。
type BoxPlan struct {
	RequestID string    `json:"request_id"`
	Input     BoxInput  `json:"input"`
	Rows      []BoxLine `json:"rows"`
	Total     int       `json:"total_qty"`
	Cents     *int64    `json:"total_cents"`
	Revision  string    `json:"revision"`
}
