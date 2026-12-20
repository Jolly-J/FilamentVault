// Package service 验证领用、盘点和库存回退。
// 文件职责：覆盖整盒回执、实际扣量、并发撤销、补货及删除保护。
// 所属模块：backend/internal/service
// 依赖边界：仅使用临时 SQLite 测试库。
package service

import (
	"context"
	"errors"
	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
	"testing"
)

// TestStockEvents 验证超额扣减只计实际值，同一操作并发撤销最多成功一次。
func TestStockEvents(t *testing.T) {
	s := setupAccessoryTestService(t)
	ctx := context.Background()
	plan, err := s.PreviewBox(ctx, model.BoxInput{Name: "杯头螺丝", Lines: "M3×6、8 各 10 颗"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = s.CommitBox(ctx, plan); err != nil {
		t.Fatal(err)
	}
	snap, err := s.GetSnapshot(ctx)
	if err != nil || len(snap.StockBoxes) != 1 || len(snap.Boxes) != 0 {
		t.Fatal("未定价套装不应计入采购", err)
	}
	id := snap.Items[0].ID
	issue := func(delta int) int64 {
		a, e := s.AdjustStock(ctx, id, model.AdjustAccessoryStockRequest{Mode: "delta", Delta: delta})
		if e != nil {
			t.Fatal(e)
		}
		return a.AdjustmentID
	}
	first := issue(-20)
	if first == 0 || issue(-1) != 0 {
		t.Fatal("空库存产生了重复流水")
	}
	snap, err = s.GetSnapshot(ctx)
	if err != nil || len(snap.Events) != 1 || snap.Events[0].Before != 10 || snap.Events[0].After != 0 {
		t.Fatal(snap.Events, err)
	}
	ch := make(chan error, 2)
	for range 2 {
		go func() { _, e := s.UndoStock(ctx, first); ch <- e }()
	}
	success := 0
	for range 2 {
		if e := <-ch; e == nil {
			success++
		} else if !errors.Is(e, repository.ErrUndoExpired) {
			t.Fatal(e)
		}
	}
	snap, err = s.GetSnapshot(ctx)
	if err != nil || success != 1 || snap.Events[0].UndoneAt == "" || snap.Events[0].CanUndo {
		t.Fatal(snap.Events, err)
	}
	old := issue(-3)
	a, e := s.AdjustStock(ctx, id, model.AdjustAccessoryStockRequest{Mode: "set", Quantity: 4})
	if e != nil || a.Events[0].Before != 7 || a.Events[0].Mode != "set" {
		t.Fatal(a.Events, e)
	}
	if _, e = s.UndoStock(ctx, a.AdjustmentID); e != nil {
		t.Fatal(e)
	}
	if _, e = s.UndoStock(ctx, old); !errors.Is(e, repository.ErrUndoExpired) {
		t.Fatal("库存相同也不能覆盖后续盘点")
	}
	old = issue(-2)
	if _, e = s.AddBatch(ctx, model.AddAccessoryBatchRequest{ItemID: id, Quantity: 5}); e != nil {
		t.Fatal(e)
	}
	if _, e = s.UndoStock(ctx, old); !errors.Is(e, repository.ErrUndoExpired) {
		t.Fatal("不应覆盖补货")
	}
	old = issue(-1)
	if _, e = s.DeleteItems(ctx, []int64{id}); e != nil {
		t.Fatal(e)
	}
	if _, e = s.UndoStock(ctx, old); !errors.Is(e, repository.ErrUndoExpired) {
		t.Fatal("不应恢复已删规格")
	}
}
