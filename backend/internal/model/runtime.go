// Package model 定义系统核心领域实体、DTO 与统一接口响应结构。
// 文件职责：定义双形态运行环境信息（Docker/NAS vs 本地便携桌面版）及局域网访问开关 DTO。
// 所属模块：backend/internal/model
// 依赖边界：纯数据结构定义，禁止引入 HTTP 框架或系统网络依赖。
package model

// 运行形态常量：docker 表示容器/NAS 模式，desktop 表示双击即跑的本地便携模式。
const (
	RuntimeModeDocker  = "docker"
	RuntimeModeDesktop = "desktop"
)

// RuntimeInfo 描述后端当前的运行环境、监听端口、局域网访问状态及可达地址列表。
type RuntimeInfo struct {
	RuntimeMode      string   `json:"runtime_mode"`       // docker / desktop
	LanAccessEnabled bool     `json:"lan_access_enabled"` // 仅 desktop 模式可热切换
	Port             int      `json:"port"`               // 当前实际监听端口
	LocalURL         string   `json:"local_url"`          // 本机访问地址，如 http://127.0.0.1:8080
	LanURLs          []string `json:"lan_urls"`           // 开启局域网访问时的本机局域网 URL 列表
	DataDir          string   `json:"data_dir"`           // 当前 SQLite 数据所在目录
}

// UpdateLanAccessRequest 切换桌面便携版局域网访问开关的请求体。
type UpdateLanAccessRequest struct {
	Enabled bool `json:"enabled"`
}
