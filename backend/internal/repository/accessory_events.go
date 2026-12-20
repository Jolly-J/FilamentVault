// Package repository 封装配件库存事务。
// 文件职责：原子保存库存变化及撤销状态，读取可追溯的领用历史。
// 所属模块：backend/internal/repository
// 依赖边界：只操作 SQLite 和模型，不依赖 HTTP。
package repository

import (
	"context"
	"database/sql"
	"errors"
	"math"
	"time"

	"filament-vault/backend/internal/model"
)

// ErrUndoExpired 表示目标已撤销、已删除或其后发生了库存变化。
var ErrUndoExpired = errors.New("库存已发生变化或操作已撤销，请刷新后查看")

func readAccessoryEvents(ctx context.Context, tx *sql.Tx) ([]model.AccessoryEvent, error) {
	rows, err := tx.QueryContext(ctx, `SELECT id,item_id,name,spec_size,unit,mode,before_qty,after_qty,created_at,undone_at,can_undo
 FROM accessory_events ORDER BY id DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	events := []model.AccessoryEvent{}
	for rows.Next() {
		var event model.AccessoryEvent
		if err := rows.Scan(&event.ID, &event.ItemID, &event.Name, &event.Spec, &event.Unit, &event.Mode, &event.Before, &event.After, &event.CreatedAt, &event.UndoneAt, &event.CanUndo); err != nil {
			return nil, err
		}
		events = append(events, event)
	}
	return events, rows.Err()
}

// AdjustStock 将实际变更与库存放在同一事务里，超额领用沿用原有归零保护。
func (r *accessoryRepo) AdjustStock(ctx context.Context, itemID int64, mode string, delta, targetQty int) (int64, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()
	var before int
	if err = tx.QueryRowContext(ctx, "SELECT quantity FROM accessory_items WHERE id=?", itemID).Scan(&before); errors.Is(err, sql.ErrNoRows) {
		return 0, ErrAccessoryNotFound
	} else if err != nil {
		return 0, err
	}
	after := targetQty
	if mode == "delta" {
		if delta > math.MaxInt-before {
			return 0, errors.New("库存数量超出范围")
		}
		after = max(0, before+delta)
	}
	if after < 0 {
		return 0, ErrNegativeStock
	}
	if before == after {
		// 即使盘点结果正好等于账面数量，也不能再撤销盘点之前的领用。
		if mode == "set" {
			if _, err = tx.ExecContext(ctx, "UPDATE accessory_events SET can_undo=0 WHERE item_id=? AND can_undo=1", itemID); err != nil {
				return 0, err
			}
		}
		return 0, tx.Commit()
	}
	now := time.Now().UTC().Format(time.RFC3339)
	if _, err = tx.ExecContext(ctx, "UPDATE accessory_items SET quantity=?,updated_at=? WHERE id=?", after, now, itemID); err != nil {
		return 0, err
	}
	// 更新完成后再写流水，由触发器先封存旧操作，不影响本次的撤销资格。
	res, err := tx.ExecContext(ctx, `INSERT INTO accessory_events(item_id,name,spec_size,unit,mode,before_qty,after_qty,created_at)
 SELECT id,name,spec_size,unit,?,?,?,? FROM accessory_items WHERE id=?`, mode, before, after, now, itemID)
	if err != nil {
		return 0, err
	}
	id, err := res.LastInsertId()
	if err != nil {
		return 0, err
	}
	return id, tx.Commit()
}

// UndoStock 先原子领取撤销资格，再核对库存和单位。任一步失败都回滚。
func (r *accessoryRepo) UndoStock(ctx context.Context, id int64) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var itemID int64
	var before, after int
	var unit string
	now := time.Now().UTC().Format(time.RFC3339)
	err = tx.QueryRowContext(ctx, `UPDATE accessory_events SET can_undo=0,undone_at=?
 WHERE id=? AND can_undo=1 AND undone_at='' RETURNING item_id,before_qty,after_qty,unit`, now, id).Scan(&itemID, &before, &after, &unit)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrUndoExpired
	}
	if err != nil {
		return err
	}
	res, err := tx.ExecContext(ctx, `UPDATE accessory_items SET quantity=?,updated_at=? WHERE id=? AND quantity=? AND unit=?`, before, now, itemID, after, unit)
	if err != nil {
		return err
	}
	if n, err := res.RowsAffected(); err != nil {
		return err
	} else if n != 1 {
		return ErrUndoExpired
	}
	return tx.Commit()
}
