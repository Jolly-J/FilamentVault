// Package model 定义系统核心领域实体、DTO 与统一接口响应结构。
// 文件职责：定义品牌、材质、产品系列、购买渠道等字典选项实体与健康检查 DTO。
// 所属模块：backend/internal/model
// 依赖边界：纯数据结构定义，禁止引入 HTTP 框架或数据库依赖。
package model

// OptionCategory 定义可自定义字典的分类枚举。
const (
	OptionCategoryBrand    = "brand"
	OptionCategoryMaterial = "material"
	OptionCategorySeries   = "series"
	OptionCategoryChannel  = "channel"
)

// CustomOption 表示用户或系统维护的品牌、材质、系列或购买渠道选项。
type CustomOption struct {
	ID             int64  `json:"id"`
	Category       string `json:"category"` // brand / material / series / channel
	Value          string `json:"value"`
	ParentMaterial string `json:"parent_material,omitempty"` // 仅 series 使用
	Source         string `json:"source"`                    // official / custom
	SortOrder      int    `json:"sort_order"`
	CreatedAt      string `json:"created_at"`
}

// CreateOptionRequest 新增自定义字典选项的请求体。
type CreateOptionRequest struct {
	Category       string `json:"category" binding:"required"`
	Value          string `json:"value" binding:"required"`
	ParentMaterial string `json:"parent_material"`
}

// CreateBrandRequest 为 AI 通道专用的自定义品牌名称新增请求体。
type CreateBrandRequest struct {
	Brand string `json:"brand" binding:"required"`
}

// HealthStatus 表示健康检查接口返回的服务与数据库状态。
type HealthStatus struct {
	AppName   string `json:"app_name"`
	Version   string `json:"version"`
	Status    string `json:"status"`
	Database  string `json:"database"`
	Timestamp string `json:"timestamp"`
}
