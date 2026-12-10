// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：测试配件创建、库存增减/设值、补货累加、历史批次改删不反向改库存及参数边界校验。
// 所属模块：backend/internal/service
// 依赖边界：使用临时 SQLite 数据库运行端到端配件服务层集成测试。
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

func setupAccessoryTestService(t *testing.T) AccessoryService {
	t.Helper()
	db, err := database.OpenSQLite(filepath.Join(t.TempDir(), "test_accessory.db"))
	if err != nil {
		t.Fatalf("打开测试数据库失败: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if err := database.Migrate(db); err != nil {
		t.Fatalf("执行迁移失败: %v", err)
	}
	return NewAccessoryService(repository.NewAccessoryRepository(db))
}

func TestAccessoryLifecycleAndStockInvariants(t *testing.T) {
	svc := setupAccessoryTestService(t)
	ctx := context.Background()

	price := 9.9
	itemID, snap, err := svc.CreateItem(ctx, model.CreateAccessoryRequest{
		Category:          "螺丝与紧固件",
		Name:              "内六角杯头螺丝",
		SpecSize:          "M3×10",
		MaterialFinish:    "304不锈钢",
		Unit:              "颗",
		Quantity:          50,
		LowStockThreshold: 15,
		Location:          "A盒-3格",
		PurchaseURL:       "https://example.com/m3",
		RecordPurchase:    true,
		PurchaseDate:      "2026-12-08",
		Channel:           "淘宝",
		PurchaseQuantity:  50,
		TotalPrice:        &price,
	})
	if err != nil {
		t.Fatalf("创建配件失败: %v", err)
	}
	if len(snap.Items) != 1 || len(snap.Batches) != 1 || snap.Items[0].Quantity != 50 {
		t.Fatalf("初始快照不符合预期: items=%+v batches=%+v", snap.Items, snap.Batches)
	}

	// 1. 领用扣减与防负库存钳位保护。
	snap, err = svc.AdjustStock(ctx, itemID, model.AdjustAccessoryStockRequest{Mode: "delta", Delta: -12})
	if err != nil || snap.Items[0].Quantity != 38 {
		t.Fatalf("扣减 12 后库存应为 38，实际=%+v err=%v", snap.Items, err)
	}
	snap, err = svc.AdjustStock(ctx, itemID, model.AdjustAccessoryStockRequest{Mode: "delta", Delta: -999})
	if err != nil || snap.Items[0].Quantity != 0 {
		t.Fatalf("超额扣减应钳位为 0，实际=%+v err=%v", snap.Items, err)
	}

	// 2. 直接盘点设值。
	snap, err = svc.AdjustStock(ctx, itemID, model.AdjustAccessoryStockRequest{Mode: "set", Quantity: 10})
	if err != nil || snap.Items[0].Quantity != 10 {
		t.Fatalf("盘点设值为 10 失败: %+v err=%v", snap.Items, err)
	}

	// 3. 补货入库自动累加当前库存。
	restockPrice := 12.5
	snap, err = svc.AddBatch(ctx, model.AddAccessoryBatchRequest{
		ItemID:       itemID,
		PurchaseDate: "2026-12-10",
		Channel:      "京东",
		Quantity:     100,
		TotalPrice:   &restockPrice,
	})
	if err != nil {
		t.Fatalf("补货入库失败: %v", err)
	}
	if snap.Items[0].Quantity != 110 || len(snap.Batches) != 2 {
		t.Fatalf("补货后期望库存=110、批次=2，实际qty=%d batches=%d", snap.Items[0].Quantity, len(snap.Batches))
	}

	// 4. 编辑与删除旧采购记录，不得反向改变当前库存（110）。
	batchID := snap.Batches[0].ID
	editedPrice := 15.0
	snap, err = svc.UpdateBatch(ctx, batchID, model.UpdateAccessoryBatchRequest{
		PurchaseDate: "2026-12-10",
		Channel:      "拼多多",
		Quantity:     200,
		TotalPrice:   &editedPrice,
	})
	if err != nil || snap.Items[0].Quantity != 110 || snap.Batches[0].Quantity != 200 {
		t.Fatalf("编辑历史批次不应变动当前库存: qty=%d batch=%+v err=%v", snap.Items[0].Quantity, snap.Batches[0], err)
	}

	snap, err = svc.DeleteBatch(ctx, batchID)
	if err != nil || snap.Items[0].Quantity != 110 || len(snap.Batches) != 1 {
		t.Fatalf("删除历史批次不应变动当前库存: qty=%d batches=%d err=%v", snap.Items[0].Quantity, len(snap.Batches), err)
	}

	// 5. 更新规格档案并验证批量删除级联清理。
	snap, err = svc.UpdateItem(ctx, itemID, model.UpdateAccessoryRequest{
		Category:          "螺丝与紧固件",
		Name:              "内六角杯头螺丝",
		SpecSize:          "M3×10",
		MaterialFinish:    "12.9级合金钢",
		Unit:              "颗",
		Quantity:          95,
		LowStockThreshold: 20,
		Location:          "A盒-4格",
	})
	if err != nil || snap.Items[0].Location != "A盒-4格" || snap.Items[0].Quantity != 95 {
		t.Fatalf("更新配件规格失败: %+v err=%v", snap.Items, err)
	}

	snap, err = svc.DeleteItems(ctx, []int64{itemID})
	if err != nil || len(snap.Items) != 0 || len(snap.Batches) != 0 {
		t.Fatalf("批量删除配件应级联清空批次: items=%d batches=%d err=%v", len(snap.Items), len(snap.Batches), err)
	}
}

func TestAccessoryValidationErrors(t *testing.T) {
	svc := setupAccessoryTestService(t)
	ctx := context.Background()

	if _, _, err := svc.CreateItem(ctx, model.CreateAccessoryRequest{Category: "", Name: "螺丝"}); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("空分类应返回 ErrInvalidInput，实际=%v", err)
	}
	if _, err := svc.AdjustStock(ctx, 999, model.AdjustAccessoryStockRequest{Mode: "delta", Delta: -1}); !errors.Is(err, repository.ErrAccessoryNotFound) {
		t.Fatalf("不存在的 ID 应返回 ErrAccessoryNotFound，实际=%v", err)
	}
	if _, err := svc.AdjustStock(ctx, 1, model.AdjustAccessoryStockRequest{Mode: "unknown"}); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("非法调整模式应返回 ErrInvalidInput，实际=%v", err)
	}
}
