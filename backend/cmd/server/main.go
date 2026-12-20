// Package main 是「3D打印耗材管理库」后端及单文件便携版的统一启动入口。
// 文件职责：自动识别运行形态，初始化 SQLite 与内置色库、装配各层依赖、启动服务并在桌面态打开浏览器。
// 所属模块：backend/cmd/server
// 依赖边界：仅负责装配与生命周期管理，禁止编写业务规则或 SQL。
package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"filament-vault/backend/internal/aiconnect"
	"filament-vault/backend/internal/config"
	"filament-vault/backend/internal/database"
	"filament-vault/backend/internal/handler"
	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
	"filament-vault/backend/internal/router"
	"filament-vault/backend/internal/runtime"
	"filament-vault/backend/internal/service"
)

func main() {
	cfg := config.Load()

	db, err := database.OpenSQLite(cfg.DBPath)
	if err != nil {
		log.Fatalf("初始化数据库失败: %v", err)
	}
	defer func() {
		if closeErr := db.Close(); closeErr != nil {
			log.Printf("关闭数据库连接失败: %v", closeErr)
		}
	}()

	if err := database.Migrate(db); err != nil {
		log.Fatalf("执行数据库迁移失败: %v", err)
	}

	// 按 Repository → Service → Handler → Router 顺序装配全部业务域。
	healthRepo := repository.NewHealthRepository(db)
	vaultRepo := repository.NewVaultRepository(db)
	accessoryRepo := repository.NewAccessoryRepository(db)
	catalogRepo := repository.NewCatalogRepository(db)
	settingsRepo := repository.NewSettingsRepository(db)

	healthSvc := service.NewHealthService(healthRepo)
	vaultSvc := service.NewVaultService(vaultRepo)
	accessorySvc := service.NewAccessoryService(accessoryRepo)
	catalogSvc := service.NewCatalogService(catalogRepo, settingsRepo)

	// 从持久化配置恢复桌面便携版的局域网访问开关（默认关闭）。
	initialLan := false
	if val, err := settingsRepo.Get(context.Background(), "lan_access_enabled"); err == nil && val == "1" {
		initialLan = true
	}

	// 使用延迟初始化包装保证 RuntimeService 拿到真实 manager，避免路由初始化循环依赖。
	rtAdapter := &lazyRuntimeService{}
	var ai *service.AIService
	var aiHandler *handler.AIHandler
	if cfg.RuntimeMode == model.RuntimeModeDesktop {
		cli, guide, _ := aiconnect.Bundle()
		ai = service.NewAIService(settingsRepo, runtime.ApproveAI, cli, guide)
		aiHandler = handler.NewAIHandler(ai)
	}
	handlers := router.Handlers{
		AI:        aiHandler,
		Health:    handler.NewHealthHandler(healthSvc),
		Vault:     handler.NewVaultHandler(vaultSvc),
		Accessory: handler.NewAccessoryHandler(accessorySvc),
		Catalog:   handler.NewCatalogHandler(catalogSvc),
		Runtime:   handler.NewRuntimeHandler(rtAdapter),
	}
	engine := router.New(cfg, handlers)
	manager := runtime.NewServerManager(cfg, engine)
	rtAdapter.inner = service.NewRuntimeService(cfg, settingsRepo, manager)

	if err := manager.Start(initialLan); err != nil {
		log.Fatalf("启动 HTTP 服务失败: %v", err)
	}

	mode, _, port := manager.CurrentState()
	if ai != nil {
		// AI 专用通道只监听本机，启动失败也不影响常规网页和局域网。
		ln, profile, err := aiconnect.Listen()
		if err != nil {
			log.Print("无法启动本机 AI 通道")
		} else {
			if err := ai.Start(context.Background(), profile); err != nil {
				log.Print("AI 接入未恢复，请在设置中检查。")
			}
			secure := &http.Server{Handler: router.NewAI(handlers), ReadHeaderTimeout: 10 * time.Second, IdleTimeout: 30 * time.Second}
			go func() {
				if e := secure.Serve(ln); e != nil && e != http.ErrServerClosed {
					log.Print("AI 通道已停止")
				}
			}()
			defer secure.Close()
			defer ai.Stop()
		}
	}
	if mode == model.RuntimeModeDesktop && !cfg.NoBrowser {
		runtime.OpenBrowser(fmt.Sprintf("http://127.0.0.1:%d", port))
	}

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := manager.Shutdown(ctx); err != nil {
		log.Printf("HTTP 服务优雅关闭超时: %v", err)
	}
	log.Println("服务已安全刷盘并退出")
}

type lazyRuntimeService struct {
	inner service.RuntimeService
}

func (l *lazyRuntimeService) GetRuntimeInfo(ctx context.Context) model.RuntimeInfo {
	return l.inner.GetRuntimeInfo(ctx)
}

func (l *lazyRuntimeService) SetLanAccess(ctx context.Context, enabled bool) (model.RuntimeInfo, error) {
	return l.inner.SetLanAccess(ctx, enabled)
}
