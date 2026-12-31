// Package service 承载系统核心业务逻辑与跨表事务编排。
// 文件职责：验证健康检查与运行环境服务均正确暴露构建版本与数据库 Schema 版本。
// 所属模块：backend/internal/service
// 依赖边界：仅使用内存桩仓储与 runtime.ServerManager，不访问真实数据库文件。
package service

import (
	"context"
	"testing"

	"filament-vault/backend/internal/config"
	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/runtime"
	"filament-vault/backend/internal/version"
)

type stubHealthRepo struct{}

func (stubHealthRepo) Ping(context.Context) error { return nil }

func TestHealthAndRuntimeExposeVersionInfo(t *testing.T) {
	origVer, origCommit, origTime := version.Version, version.Commit, version.BuildTime
	t.Cleanup(func() {
		version.Version, version.Commit, version.BuildTime = origVer, origCommit, origTime
	})

	version.Version = "0.4.0"
	version.Commit = "abc1234"
	version.BuildTime = "2027-01-01T00:00:00Z"

	healthSvc := NewHealthService(stubHealthRepo{})
	health, err := healthSvc.Check(context.Background())
	if err != nil {
		t.Fatalf("健康检查失败: %v", err)
	}
	if health.Version != "0.4.0" {
		t.Fatalf("健康检查版本 = %q, 期望 0.4.0", health.Version)
	}

	cfg := config.Config{
		RuntimeMode: model.RuntimeModeDesktop,
		DefaultPort: 18080,
		DBPath:      "/tmp/filament-vault-test/filament_vault.db",
	}
	mgr := runtime.NewServerManager(cfg, nil)
	rtSvc := NewRuntimeService(cfg, nil, mgr)
	info := rtSvc.GetRuntimeInfo(context.Background())

	if info.AppVersion != "0.4.0" {
		t.Fatalf("RuntimeInfo.AppVersion = %q, 期望 0.4.0", info.AppVersion)
	}
	if info.GitCommit != "abc1234" {
		t.Fatalf("RuntimeInfo.GitCommit = %q, 期望 abc1234", info.GitCommit)
	}
	if info.BuildTime != "2027-01-01T00:00:00Z" {
		t.Fatalf("RuntimeInfo.BuildTime = %q, 期望 2027-01-01T00:00:00Z", info.BuildTime)
	}
	if info.SchemaVersion != version.SchemaVersion {
		t.Fatalf("RuntimeInfo.SchemaVersion = %d, 期望 %d", info.SchemaVersion, version.SchemaVersion)
	}
}
