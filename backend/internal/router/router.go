// Package router 负责 Gin 引擎初始化、全局中间件装配与路由表注册。
// 文件职责：集中注册全部 /api/v1 接口路由及桌面便携版内嵌前端 SPA 静态托管。
// 所属模块：backend/internal/router
// 依赖边界：仅装配 handler、中间件与 webui，严禁在路由中编写业务逻辑。
package router

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/config"
	"filament-vault/backend/internal/handler"
	"filament-vault/backend/internal/webui"
)

// Handlers 聚合各业务域控制器，便于路由层统一注入。
type Handlers struct {
	Health    *handler.HealthHandler
	Vault     *handler.VaultHandler
	Accessory *handler.AccessoryHandler
	Catalog   *handler.CatalogHandler
	Runtime   *handler.RuntimeHandler
}

// New 创建并配置 Gin 路由引擎。
func New(cfg config.Config, handlers Handlers) *gin.Engine {
	gin.SetMode(cfg.GinMode)

	engine := gin.New()
	engine.Use(gin.Logger(), gin.Recovery(), corsMiddleware(cfg.AllowOrigin))

	v1 := engine.Group("/api/v1")
	{
		v1.GET("/health", handlers.Health.Check)

		v1.GET("/vault/snapshot", handlers.Vault.GetSnapshot)
		v1.POST("/specs", handlers.Vault.CreateSpecWithBatch)
		v1.PUT("/specs/:id", handlers.Vault.UpdateSpec)
		v1.POST("/specs/:id/open-spool", handlers.Vault.OpenOneSpool)
		v1.POST("/specs/:id/deplete-spool", handlers.Vault.DepleteOneSpool)
		v1.POST("/specs/batch-deplete", handlers.Vault.MarkSpecsDepleted)
		v1.POST("/specs/batch-delete", handlers.Vault.DeleteSpecs)
		v1.POST("/batches", handlers.Vault.AddBatch)
		v1.PUT("/batches/:id", handlers.Vault.UpdateBatch)
		v1.DELETE("/batches/:id", handlers.Vault.DeleteBatch)
		v1.POST("/options", handlers.Vault.AddOption)
		v1.DELETE("/options/:id", handlers.Vault.DeleteOption)

		if handlers.Accessory != nil {
			v1.POST("/accessories/boxes/preview", handlers.Accessory.PreviewBox)
			v1.POST("/accessories/boxes/commit", handlers.Accessory.CommitBox)
			v1.GET("/accessories/snapshot", handlers.Accessory.GetSnapshot)
			v1.POST("/accessories", handlers.Accessory.CreateItem)
			v1.PUT("/accessories/:id", handlers.Accessory.UpdateItem)
			v1.POST("/accessories/:id/adjust-stock", handlers.Accessory.AdjustStock)
			v1.POST("/accessories/batch-delete", handlers.Accessory.DeleteItems)
			v1.POST("/accessories/batches", handlers.Accessory.AddBatch)
			v1.PUT("/accessories/batches/:id", handlers.Accessory.UpdateBatch)
			v1.DELETE("/accessories/batches/:id", handlers.Accessory.DeleteBatch)
		}

		v1.GET("/catalog", handlers.Catalog.GetState)
		v1.POST("/catalog/check", handlers.Catalog.CheckRemote)
		v1.POST("/catalog/sync", handlers.Catalog.ApplySync)
		v1.POST("/catalog/import", handlers.Catalog.ImportBundle)
		v1.GET("/catalog/export", handlers.Catalog.ExportBundle)
		v1.POST("/catalog/colors", handlers.Catalog.CreateCustomColor)
		v1.PUT("/catalog/colors/:id", handlers.Catalog.UpdateColor)
		v1.DELETE("/catalog/colors/:id", handlers.Catalog.DeleteOrHideColor)
		v1.POST("/catalog/restore", handlers.Catalog.RestoreDefaults)

		v1.GET("/system/runtime", handlers.Runtime.GetInfo)
		v1.PUT("/system/lan-access", handlers.Runtime.SetLanAccess)
	}

	webui.RegisterRoutes(engine)
	return engine
}

// corsMiddleware 为本地开发及局域网跨端调用提供跨域支持。
func corsMiddleware(allowOrigin string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if allowOrigin != "" {
			c.Header("Access-Control-Allow-Origin", allowOrigin)
			c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
			c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
