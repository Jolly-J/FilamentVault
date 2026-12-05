// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：测试耗材规格创建、批次追加、拆封/耗尽流转与边界异常保护。
// 所属模块：backend/internal/service
// 依赖边界：使用临时 SQLite 数据库运行端到端服务层集成测试。
package service

import (
	"context"
	"errors"
	"path/filepath"
	"testing"

	"filament-vault/backend/internal/database"
	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
)

func setupTestDB(t *testing.T) (VaultService, CatalogService) {
	t.Helper()
	dbPath := filepath.Join(t.TempDir(), "test_vault.db")
	db, err := database.OpenSQLite(dbPath)
	if err != nil {
		t.Fatalf("打开测试 SQLite 失败: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })

	if err := database.Migrate(db); err != nil {
		t.Fatalf("执行测试迁移失败: %v", err)
	}

	vaultRepo := repository.NewVaultRepository(db)
	catalogRepo := repository.NewCatalogRepository(db)
	settingsRepo := repository.NewSettingsRepository(db)
	return NewVaultService(vaultRepo), NewCatalogService(catalogRepo, settingsRepo)
}

func TestVaultLifecycleAndSpoolTransitions(t *testing.T) {
	vaultSvc, _ := setupTestDB(t)
	ctx := context.Background()

	specID, snap, err := vaultSvc.CreateSpecWithBatch(ctx, model.CreateFilamentRequest{
		Brand:           "R3D",
		Material:        "PLA",
		Series:          "PLA Matte",
		ColorName:       "象牙白",
		ColorHex:        "#ECE9DF",
		ColorFamily:     "白色系",
		ColorAppearance: "matte",
		Quantity:        2,
		PurchaseDate:    "2026-12-04",
		Channel:         "抖音",
		InitialStatus:   "unopened",
	})
	if err != nil {
		t.Fatalf("新增耗材失败: %v", err)
	}
	if len(snap.Specs) != 1 || len(snap.Batches) != 1 {
		t.Fatalf("期望 1 条规格与 1 条批次，实际 specs=%d batches=%d", len(snap.Specs), len(snap.Batches))
	}
	if snap.Batches[0].UnopenedCount != 2 || snap.Batches[0].OpenedCount != 0 {
		t.Fatalf("期望未拆封 2 卷，实际 %+v", snap.Batches[0])
	}

	// 拆封 1 卷 -> 未拆封 1, 已拆封 1
	snap, err = vaultSvc.OpenOneSpool(ctx, specID)
	if err != nil {
		t.Fatalf("拆封失败: %v", err)
	}
	if snap.Batches[0].UnopenedCount != 1 || snap.Batches[0].OpenedCount != 1 {
		t.Fatalf("拆封后卷数不对: %+v", snap.Batches[0])
	}

	// 消耗 1 卷（优先消耗已拆封）-> 未拆封 1, 已拆封 0, 已耗尽 1
	snap, err = vaultSvc.DepleteOneSpool(ctx, specID)
	if err != nil {
		t.Fatalf("消耗失败: %v", err)
	}
	if snap.Batches[0].OpenedCount != 0 || snap.Batches[0].DepletedCount != 1 {
		t.Fatalf("消耗后卷数不对: %+v", snap.Batches[0])
	}

	// 再拆封并耗尽全部后继续消耗应返回 ErrNoAvailableSpools
	if _, err = vaultSvc.OpenOneSpool(ctx, specID); err != nil {
		t.Fatalf("第二次拆封失败: %v", err)
	}
	if _, err = vaultSvc.OpenOneSpool(ctx, specID); !errors.Is(err, repository.ErrNoUnopenedSpool) {
		t.Fatalf("期望无未拆封时报错 ErrNoUnopenedSpool，实际: %v", err)
	}
	if _, err = vaultSvc.DepleteOneSpool(ctx, specID); err != nil {
		t.Fatalf("第二次消耗失败: %v", err)
	}
	if _, err = vaultSvc.DepleteOneSpool(ctx, specID); !errors.Is(err, repository.ErrNoAvailableSpools) {
		t.Fatalf("期望无在库耗材时报错 ErrNoAvailableSpools，实际: %v", err)
	}

	// 批量删除
	snap, err = vaultSvc.DeleteSpecs(ctx, []int64{specID})
	if err != nil {
		t.Fatalf("删除规格失败: %v", err)
	}
	if len(snap.Specs) != 0 {
		t.Fatalf("期望删除后 specs 为空，实际 %d", len(snap.Specs))
	}
}
