// Package webui 负责在单文件便携打包时内嵌并托管 React 前端静态产物。
// 文件职责：通过 go:embed 挂载编译后的前端 dist 目录与 SPA 路由回退，源码态未打包时自动跳过。
// 所属模块：backend/internal/webui
// 依赖边界：仅依赖 Go 标准库与 Gin，静态托管不覆盖 /api/* 路由。
package webui

import (
	"embed"
	"io/fs"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
)

//go:embed all:dist
var distFS embed.FS

// RegisterRoutes 在存在内嵌前端构建产物（dist/index.html）时挂载静态文件服务与 SPA Fallback。
func RegisterRoutes(engine *gin.Engine) {
	sub, err := fs.Sub(distFS, "dist")
	if err != nil {
		return
	}
	indexBytes, err := fs.ReadFile(sub, "index.html")
	if err != nil {
		// 源码开发或 Docker 独立前后端分离部署时，dist 下仅含 .gitkeep，此处保持无操作。
		return
	}

	fileServer := http.FileServer(http.FS(sub))
	engine.NoRoute(func(c *gin.Context) {
		reqPath := c.Request.URL.Path
		if strings.HasPrefix(reqPath, "/api/") {
			c.JSON(http.StatusNotFound, model.NewErrorResponse(model.CodeNotFound, "接口不存在"))
			return
		}

		cleanPath := strings.TrimPrefix(reqPath, "/")
		if cleanPath != "" {
			if info, statErr := fs.Stat(sub, cleanPath); statErr == nil && !info.IsDir() {
				fileServer.ServeHTTP(c.Writer, c.Request)
				return
			}
		}

		c.Data(http.StatusOK, "text/html; charset=utf-8", indexBytes)
	})
}
