// Package model 提供耗材库功能。
// 文件职责：定义 AI 接入配置和不包含凭证的访问记录。
// 所属模块：backend/internal/model
// 依赖边界：仅定义 JSON 契约。
package model

// AIStatus 仅用于本机设置页。权限、连接配置和实际调用分开显示。
type AIStatus struct {
	Paired      bool      `json:"paired"`
	Pending     bool      `json:"pending"`
	Connected   bool      `json:"connected"`
	NeedsRepair bool      `json:"needs_repair,omitempty"`
	Mode        string    `json:"mode"`
	Available   bool      `json:"available"`
	CLI         string    `json:"cli,omitempty"`
	Events      []AIEvent `json:"events"`
}

// AIEvent 只记录动作、时间和结果，不保存凭据、库存或输入内容。
type AIEvent struct {
	Time    string `json:"time"`
	Action  string `json:"action"`
	Success bool   `json:"success"`
}
