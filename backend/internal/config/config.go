// Package config 提供服务端运行时配置加载与部署形态识别能力。
// 文件职责：自动识别 Docker/NAS 容器与桌面便携形态，确定端口、数据库路径及浏览器自启策略。
// 所属模块：backend/internal/config
// 依赖边界：仅依赖 Go 标准库，禁止引入业务或数据库依赖。
package config

import (
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

// Config 定义后端服务启动所需的全部运行参数。
type Config struct {
	RuntimeMode string // docker 或 desktop
	Addr        string // Docker 模式固定监听地址，例如 ":8080"
	DefaultPort int    // 桌面便携模式优先端口，默认 8080
	DBPath      string // SQLite 数据库文件路径
	GinMode     string // debug / release / test
	AllowOrigin string // 跨域允许来源
	NoBrowser   bool   // 禁止桌面模式自动打开浏览器（用于调试/脚本验收）
}

// Load 自动探测部署环境并加载运行配置。
func Load() Config {
	mode := DetectRuntimeMode()
	addr := getEnvOrDefault("APP_ADDR", ":8080")
	defaultPort := parsePortFromAddr(addr, 8080)

	dbPath := os.Getenv("APP_DB_PATH")
	if dbPath == "" {
		if mode == "docker" {
			dbPath = "/data/filament_vault.db"
		} else {
			dbPath = resolveDesktopDBPath()
		}
	}

	noBrowserEnv := strings.ToLower(strings.TrimSpace(os.Getenv("APP_NO_BROWSER")))
	return Config{
		RuntimeMode: mode,
		Addr:        addr,
		DefaultPort: defaultPort,
		DBPath:      dbPath,
		GinMode:     getEnvOrDefault("GIN_MODE", "release"),
		AllowOrigin: getEnvOrDefault("APP_ALLOW_ORIGIN", "*"),
		NoBrowser:   noBrowserEnv == "true" || noBrowserEnv == "1",
	}
}

// DetectRuntimeMode 自动识别当前程序运行在 Docker/NAS 容器内还是本地电脑桌面环境中。
func DetectRuntimeMode() string {
	if explicit := strings.ToLower(strings.TrimSpace(os.Getenv("APP_RUNTIME_MODE"))); explicit == "docker" || explicit == "desktop" {
		return explicit
	}
	if _, err := os.Stat("/.dockerenv"); err == nil {
		return "docker"
	}
	if cgroup, err := os.ReadFile("/proc/1/cgroup"); err == nil {
		text := string(cgroup)
		if strings.Contains(text, "docker") || strings.Contains(text, "containerd") || strings.Contains(text, "kubepods") {
			return "docker"
		}
	}
	if os.Getenv("container") != "" || os.Getenv("CONTAINER") != "" {
		return "docker"
	}
	return "desktop"
}

// resolveDesktopDBPath 确保双clickable便携版在 Mac/Win 下将数据保存在程序同级 data/ 目录中。
func resolveDesktopDBPath() string {
	exe, err := os.Executable()
	if err == nil {
		exeDir := filepath.Dir(exe)
		tempDir := filepath.Clean(os.TempDir())
		// 开发期使用 go run 时临时二进制落在系统 Temp 目录，此时回退至当前工作目录。
		if !strings.HasPrefix(filepath.Clean(exeDir), tempDir) && !strings.Contains(exeDir, "go-build") {
			return filepath.Join(exeDir, "data", "filament_vault.db")
		}
	}
	return filepath.Join(".", "data", "filament_vault.db")
}

func parsePortFromAddr(addr string, fallback int) int {
	if idx := strings.LastIndex(addr, ":"); idx >= 0 && idx+1 < len(addr) {
		if p, err := strconv.Atoi(addr[idx+1:]); err == nil && p > 0 && p <= 65535 {
			return p
		}
	}
	return fallback
}

func getEnvOrDefault(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
