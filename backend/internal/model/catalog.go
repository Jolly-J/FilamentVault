// Package model 定义系统核心领域实体、DTO 与统一接口响应结构。
// 文件职责：定义多品牌标准官方色库、本地自定义色卡以及 GitHub 在线/离线同步预览与结果 DTO。
// 所属模块：backend/internal/model
// 依赖边界：纯数据结构定义，禁止引入 HTTP 框架、数据库或网络依赖。
package model

// CatalogColor 表示色库中的单条颜色记录（区分 official 官方同步与 custom 用户自定义）。
type CatalogColor struct {
	ID             int64  `json:"id"`
	CatalogKey     string `json:"catalog_key"`     // 全局唯一稳定键，如 r3d:PLA-1-1-1-1
	BrandSlug      string `json:"brand_slug"`      // 品牌目录标识，如 r3d、bambu-lab
	Brand          string `json:"brand"`           // 显示品牌名，如 R3D、Bambu Lab
	Material       string `json:"material"`        // 材质大类，如 PLA、PETG
	Series         string `json:"series"`          // 产品系列或色区（保留厂家原貌，可选）
	Finish         string `json:"finish"`          // 质感补充说明（如 哑光、透明、丝绸，可选）
	Name           string `json:"name"`            // 颜色名称
	OfficialCode   string `json:"official_code"`   // 官方色号（无则为空）
	Hex            string `json:"hex"`             // 标准 #RRGGBB 色值
	Appearance     string `json:"appearance"`      // 推断外观：solid / matte / transparent / silk / multicolor
	Source         string `json:"source"`          // 来源：official / custom
	UserOverridden bool   `json:"user_overridden"` // 用户是否手动修改过该官方颜色（修改后同步跳过覆写）
	Hidden         bool   `json:"hidden"`          // 用户是否手动隐藏该官方颜色
	Deprecated     bool   `json:"deprecated"`      // 官方新版中是否已下架（仅做软标记，不影响已有库存）
	UpdatedAt      string `json:"updated_at"`
}

// CatalogBrandMeta 描述 manifest.json 中单个品牌色库文件索引。
type CatalogBrandMeta struct {
	Slug    string `json:"slug"`
	Brand   string `json:"brand"`
	File    string `json:"file"`
	Count   int    `json:"count"`
	Version string `json:"version"`
}

// CatalogManifest 描述根目录 catalog/manifest.json 的标准总索引。
type CatalogManifest struct {
	SchemaVersion int                `json:"schema_version"`
	Version       string             `json:"version"`
	UpdatedAt     string             `json:"updated_at"`
	Brands        []CatalogBrandMeta `json:"brands"`
}

// CatalogRawColor 表示单个品牌 JSON 文件中的原始颜色条目。
type CatalogRawColor struct {
	ID           string `json:"id"`
	Material     string `json:"material"`
	Series       string `json:"series,omitempty"`
	Finish       string `json:"finish,omitempty"`
	OfficialCode string `json:"official_code,omitempty"`
	Name         string `json:"name"`
	Hex          string `json:"hex"`
	Appearance   string `json:"appearance,omitempty"`
}

// CatalogBrandFile 表示 catalog/brands/<slug>.json 文件结构。
type CatalogBrandFile struct {
	Slug      string            `json:"slug"`
	Brand     string            `json:"brand"`
	Version   string            `json:"version"`
	Materials []string          `json:"materials,omitempty"`
	Colors    []CatalogRawColor `json:"colors"`
}

// CatalogBundle 聚合一次完整同步/导入导出所需的索引与全部品牌文件。
type CatalogBundle struct {
	Manifest CatalogManifest    `json:"manifest"`
	Brands   []CatalogBrandFile `json:"brands"`
}

// CatalogBrandSummary 用于设置页按品牌展示统计数字。
type CatalogBrandSummary struct {
	BrandSlug     string `json:"brand_slug"`
	Brand         string `json:"brand"`
	OfficialCount int    `json:"official_count"`
	CustomCount   int    `json:"custom_count"`
	VisibleCount  int    `json:"visible_count"`
}

// CatalogState 为前端设置页与表单选色器返回的完整色库状态。
type CatalogState struct {
	Version    string                `json:"version"`
	SourceURL  string                `json:"source_url"`
	LastSynced string                `json:"last_synced"`
	Summaries  []CatalogBrandSummary `json:"summaries"`
	Colors     []CatalogColor        `json:"colors"`
}

// CatalogSyncPreview 返回远程检查更新或本地导入前的差异统计，让用户先确认再同步。
type CatalogSyncPreview struct {
	RemoteVersion      string   `json:"remote_version"`
	CurrentVersion     string   `json:"current_version"`
	NewColors          int      `json:"new_colors"`
	UpdatedColors      int      `json:"updated_colors"`
	DeprecatedColors   int      `json:"deprecated_colors"`
	SkippedUserEdited  int      `json:"skipped_user_edited"`
	NewBrands          []string `json:"new_brands"`
	NewMaterials       []string `json:"new_materials"`
	TotalIncomingCount int      `json:"total_incoming_count"`
}

// CatalogSyncResult 返回执行无损合并后的实际结果及最新色库状态。
type CatalogSyncResult struct {
	Preview CatalogSyncPreview `json:"preview"`
	State   CatalogState       `json:"state"`
}

// CatalogSyncRequest 指定在线检查或执行同步时使用的源地址。
type CatalogSyncRequest struct {
	SourceURL string `json:"source_url"`
}

// CreateCatalogColorRequest 为用户手工添加自定义品牌色卡的请求体。
type CreateCatalogColorRequest struct {
	Brand        string `json:"brand" binding:"required"`
	Material     string `json:"material" binding:"required"`
	Series       string `json:"series"`
	Finish       string `json:"finish"`
	Name         string `json:"name" binding:"required"`
	OfficialCode string `json:"official_code"`
	Hex          string `json:"hex" binding:"required"`
	Appearance   string `json:"appearance"`
}

// BatchCreateCatalogColorsRequest 为批量添加自定义色卡的请求体（单次最多 200 条）。
type BatchCreateCatalogColorsRequest struct {
	Items []CreateCatalogColorRequest `json:"items" binding:"required,min=1,max=200,dive"`
}

// UpdateCatalogColorRequest 为修改色库颜色属性或显隐状态的请求体。
type UpdateCatalogColorRequest struct {
	Name         *string `json:"name"`
	Hex          *string `json:"hex"`
	Series       *string `json:"series"`
	Finish       *string `json:"finish"`
	OfficialCode *string `json:"official_code"`
	Appearance   *string `json:"appearance"`
	Hidden       *bool   `json:"hidden"`
}
