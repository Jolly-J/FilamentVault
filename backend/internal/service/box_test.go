// Package service 提供耗材库功能。
// 文件职责：使用临时 SQLite 覆盖整盒核价、并发重放、冲突和事务回滚。
// 所属模块：backend/internal/service
// 依赖边界：不依赖 HTTP 层，数据通过仓储读写。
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

// TestBoxEntry 验证同规格材质区分、重试与核对后冲突。
func TestBoxEntry(t *testing.T) {
	s := setupAccessoryTestService(t)
	ctx := context.Background()
	in := model.BoxInput{Name: "内六角", Material: "304", Location: "A3", Lines: "M3×6、8、10 各 50 颗，共150颗，整盒29.90元"}
	for _, mat := range []string{"碳钢", "304"} {
		_, _, err := s.CreateItem(ctx, model.CreateAccessoryRequest{Name: in.Name, Location: in.Location, MaterialFinish: mat, Category: "螺丝与紧固件", SpecSize: "m03 x 010.0", Quantity: 12})
		if err != nil {
			t.Fatal(err)
		}
	}
	plan, err := s.PreviewBox(ctx, in)
	if err != nil || plan.Total != 150 || plan.Cents == nil || *plan.Cents != 2990 || len(plan.Rows) != 3 || plan.Rows[2].ItemID != 2 || plan.Rows[2].After != 62 {
		t.Fatalf("预览错误 %+v %v", plan, err)
	}
	snap, _ := s.GetSnapshot(ctx)
	if len(snap.Items) != 2 || len(snap.Boxes) != 0 {
		t.Fatal("预览发生了写入")
	}
	stale, _ := s.PreviewBox(ctx, in)
	results := make(chan error, 4)
	for range 4 {
		go func() { _, e := s.CommitBox(ctx, plan); results <- e }()
	}
	for range 4 {
		if e := <-results; e != nil {
			t.Fatal(e)
		}
	}
	snap, err = s.GetSnapshot(ctx)
	if err != nil || len(snap.Boxes) != 1 || len(snap.Items) != 4 || snap.Items[2].Quantity != 62 || snap.Items[3].Quantity != 12 || len(snap.Batches) != 0 {
		t.Fatalf("重复提交或跨材质合并 %+v %v", snap, err)
	}
	if _, err = s.CommitBox(ctx, stale); !errors.Is(err, ErrBoxConflict) {
		t.Fatal("应阻止过期预览", err)
	}
	plan.Input.Location = "B"
	if _, err = s.CommitBox(ctx, plan); !errors.Is(err, ErrBoxConflict) {
		t.Fatal("未拦截篡改")
	}
	in.Lines = "M3×6 1颗，M3*8 20;\r\nM2.5X10 4"

	p, e := s.PreviewBox(ctx, in)
	if e != nil || p.Cents != nil || p.Total != 25 {
		t.Fatal(p, e)
	}
	if _, e = s.CommitBox(ctx, p); e != nil {
		t.Fatal(e)
	}
	snap, _ = s.GetSnapshot(ctx)
	if len(snap.Boxes) != 1 {
		t.Fatal("未记价不应产生采购")
	}
	in.TotalPrice = "0"
	p, e = s.PreviewBox(ctx, in)
	if e != nil || p.Cents == nil || *p.Cents != 0 {
		t.Fatal("零元订单", e)
	}
}

// TestBoxInvalid 拒绝非法数量、重复规格和歧义匹配。
func TestBoxInvalid(t *testing.T) {
	for _, v := range []string{"M3×6 10，M03x06.0 5", "M3×0 1", "M3×5 0", "M3×5 1.2", "M3×5 1，未知", "M3×6、8 各3颗，共7颗", "M3×8 9007199254740992", "M3×8 3，整盒1元", "M3×8 3，运费2元"} {
		if _, e := prepareBox(model.BoxInput{Name: "杯头", Lines: v, TotalPrice: "0.29"}); !errors.Is(e, ErrInvalidInput) {
			t.Errorf("应拒绝 %s", v)
		}
	}
	p, e := prepareBox(model.BoxInput{Name: "杯头", Lines: "杯头 m02.50 X 08.0 3颗", TotalPrice: "0.29"})
	if e != nil || *p.Cents != 29 || p.Rows[0].Spec != "M2.5×8" {
		t.Fatal(p, e)
	}
	item := model.AccessoryItem{Name: "杯头", Unit: "颗", Category: "螺丝与紧固件", SpecSize: "M2.5x8", ID: 1}
	if e = matchBox(&p, []model.AccessoryItem{item, item}); !errors.Is(e, ErrBoxConflict) {
		t.Fatal("应拒绝歧义库存")
	}
}

// TestBoxRollback 第二行插入失败后必须回滚首行和流水。
func TestBoxRollback(t *testing.T) {
	db, err := database.OpenSQLite(filepath.Join(t.TempDir(), "rollback.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err = database.Migrate(db); err != nil {
		t.Fatal(err)
	}
	s := NewAccessoryService(repository.NewAccessoryRepository(db))
	ctx := context.Background()
	p, err := s.PreviewBox(ctx, model.BoxInput{Name: "螺钉", Lines: "M2×6、8 各 4 颗", TotalPrice: "5"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.Exec(`CREATE TRIGGER fail_second BEFORE INSERT ON accessory_items WHEN NEW.spec_size='M2×8' BEGIN SELECT RAISE(ABORT,'test'); END`); err != nil {
		t.Fatal(err)
	}
	if _, err = s.CommitBox(ctx, p); err == nil {
		t.Fatal("预期写入失败")
	}
	snap, err := s.GetSnapshot(ctx)
	if err != nil || len(snap.Items) != 0 || len(snap.Boxes) != 0 {
		t.Fatal("未完整回滚", err)
	}
}
