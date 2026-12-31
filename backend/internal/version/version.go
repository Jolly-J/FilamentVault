// Package version 集中维护应用构建期版本与数据库结构版本常量。
// 文件职责：提供可通过 Go -ldflags 注入的应用版本号、提交短哈希、构建时间与 Schema 版本。
// 所属模块：backend/internal/version
// 依赖边界：零外部依赖，可供 database、service 与 cmd 包单向引用。
package version

// Version、Commit、BuildTime 由构建脚本通过 -ldflags "-X ..." 注入；本地开发保留默认回退值。
var (
	Version   = "0.4.0-dev"
	Commit    = "dev"
	BuildTime = ""
)

// SchemaVersion 为当前后端支持的 SQLite 数据库结构版本。
const SchemaVersion = 4
