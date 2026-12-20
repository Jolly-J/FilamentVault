// Package repository 提供耗材库功能。
// 文件职责：在同一事务中读取库存、校验回执、应用各行增量。
// 所属模块：backend/internal/repository
// 依赖边界：仅处理 SQL、映射和事务。
package repository

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"time"

	"filament-vault/backend/internal/model"
)

// BoxRepository 将库存匹配交给服务层；事务内只允许对传入的数据做纯计算。
type BoxRepository interface {
	ReadStock(context.Context) ([]model.AccessoryItem, error)
	ApplyBox(context.Context, string, func([]model.AccessoryItem, *model.BoxPlan) (model.BoxPlan, error)) (model.BoxPlan, error)
}

// ReadStock 只读取配件规格及现存数量。
func (r *accessoryRepo) ReadStock(ctx context.Context) ([]model.AccessoryItem, error) {
	tx, err := r.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	return readItems(ctx, tx)
}

func readBoxes(ctx context.Context, tx *sql.Tx, priced bool) ([]model.BoxPlan, error) {
	rows, err := tx.QueryContext(ctx, "SELECT receipt FROM accessory_boxes WHERE priced=? ORDER BY id DESC", priced)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := []model.BoxPlan{}
	for rows.Next() {
		var b []byte
		var plan model.BoxPlan
		if err = rows.Scan(&b); err != nil {
			return nil, err
		}
		if err = json.Unmarshal(b, &plan); err != nil {
			return nil, err
		}
		list = append(list, plan)
	}
	return list, rows.Err()
}

// ApplyBox 复用同一数据库连接。任意行失败都回滚，重试优先查原回执，避免再次增加库存。
func (r *accessoryRepo) ApplyBox(ctx context.Context, key string, check func([]model.AccessoryItem, *model.BoxPlan) (model.BoxPlan, error)) (model.BoxPlan, error) {
	var empty model.BoxPlan
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return empty, err
	}
	defer tx.Rollback()
	var raw []byte
	err = tx.QueryRowContext(ctx, "SELECT receipt FROM accessory_boxes WHERE request_id=?", key).Scan(&raw)
	if err == nil {
		var previous model.BoxPlan
		if err = json.Unmarshal(raw, &previous); err != nil {
			return empty, err
		}
		return check(nil, &previous)
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return empty, err
	}
	items, err := readItems(ctx, tx)
	if err != nil {
		return empty, err
	}
	plan, err := check(items, nil)
	if err != nil {
		return empty, err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	in := plan.Input
	for i, line := range plan.Rows {
		if line.ItemID == 0 {
			res, e := tx.ExecContext(ctx, `INSERT INTO accessory_items
       (category,name,spec_size,material_finish,unit,location,quantity,created_at,updated_at)
       VALUES(?,?,?,?,?,?,?,?,?)`, in.Category, in.Name, line.Spec, in.Material, in.Unit, in.Location, line.Quantity, now, now)
			if e != nil {
				return empty, e
			}
			plan.Rows[i].ItemID, err = res.LastInsertId()
			if err != nil {
				return empty, err
			}
		} else {
			res, e := tx.ExecContext(ctx, `UPDATE accessory_items SET quantity=quantity+?,updated_at=? WHERE id=? AND quantity=?`, line.Quantity, now, line.ItemID, line.Before)
			if e != nil {
				return empty, e
			}
			if n, e := res.RowsAffected(); e != nil || n != 1 {
				return empty, errors.New("配件数量已变更，已回滚")
			}
		}
	}
	raw, err = json.Marshal(plan)
	if err != nil {
		return empty, err
	}
	_, err = tx.ExecContext(ctx, "INSERT INTO accessory_boxes(request_id,revision,receipt,priced) VALUES(?,?,?,?)", key, plan.Revision, string(raw), plan.Cents != nil)
	if err != nil {
		return empty, err
	}
	return plan, tx.Commit()
}
