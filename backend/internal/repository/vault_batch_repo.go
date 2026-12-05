// Package repository 封装全部 SQLite 数据库读写操作与事务执行细节。
// 文件职责：实现采购批次追加、修正、先进先出拆封、优先消耗已拆封卷及批量耗尽操作。
// 所属模块：backend/internal/repository
// 依赖边界：属于 vaultRepo 的批次与卷数流转子模块，严格保持库存不变式。
package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"filament-vault/backend/internal/model"
)

func (r *vaultRepo) AddBatch(ctx context.Context, req model.AddBatchRequest) error {
	var exists int
	if err := r.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM filament_specs WHERE id = ?`, req.SpecID).Scan(&exists); err != nil {
		return err
	}
	if exists == 0 {
		return ErrSpecNotFound
	}

	unopened, opened := req.Quantity, 0
	if req.InitialStatus == "opened" {
		unopened, opened = 0, req.Quantity
	}
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO purchase_batches (
			spec_id, purchase_date, channel, quantity, unit_price, currency,
			packaging, unopened_count, opened_count, depleted_count, notes, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, 'CNY', ?, ?, ?, 0, ?, ?, ?)
	`, req.SpecID, req.PurchaseDate, req.Channel, req.Quantity, req.UnitPrice, req.Packaging,
		unopened, opened, req.Notes, now, now)
	return err
}

func (r *vaultRepo) UpdateBatch(ctx context.Context, batchID int64, req model.UpdateBatchRequest) error {
	total := req.UnopenedCount + req.OpenedCount + req.DepletedCount
	now := time.Now().UTC().Format(time.RFC3339)
	res, err := r.db.ExecContext(ctx, `
		UPDATE purchase_batches SET
			purchase_date = ?, channel = ?, quantity = ?, unit_price = ?, packaging = ?,
			unopened_count = ?, opened_count = ?, depleted_count = ?, notes = ?, updated_at = ?
		WHERE id = ?
	`, req.PurchaseDate, req.Channel, total, req.UnitPrice, req.Packaging,
		req.UnopenedCount, req.OpenedCount, req.DepletedCount, req.Notes, now, batchID)
	if err != nil {
		return fmt.Errorf("更新采购批次失败: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrBatchNotFound
	}
	return nil
}

func (r *vaultRepo) DeleteBatch(ctx context.Context, batchID int64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM purchase_batches WHERE id = ?`, batchID)
	if err != nil {
		return fmt.Errorf("删除采购批次失败: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrBatchNotFound
	}
	return nil
}

func (r *vaultRepo) OpenOneSpool(ctx context.Context, specID int64) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	// 按购买日期升序优先拆封早期批次（先进先出）。
	var batchID int64
	err = tx.QueryRowContext(ctx, `
		SELECT id FROM purchase_batches
		WHERE spec_id = ? AND unopened_count > 0
		ORDER BY purchase_date ASC, id ASC LIMIT 1
	`, specID).Scan(&batchID)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNoUnopenedSpool
	}
	if err != nil {
		return err
	}

	now := time.Now().UTC().Format(time.RFC3339)
	if _, err := tx.ExecContext(ctx, `
		UPDATE purchase_batches
		SET unopened_count = unopened_count - 1, opened_count = opened_count + 1, updated_at = ?
		WHERE id = ? AND unopened_count > 0
	`, now, batchID); err != nil {
		return err
	}
	return tx.Commit()
}

func (r *vaultRepo) DepleteOneSpool(ctx context.Context, specID int64) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	// 优先消耗「已拆封」卷；若已拆封为 0 再消耗「未拆封」卷。
	var batchID int64
	var opened, unopened int
	err = tx.QueryRowContext(ctx, `
		SELECT id, opened_count, unopened_count FROM purchase_batches
		WHERE spec_id = ? AND (opened_count > 0 OR unopened_count > 0)
		ORDER BY CASE WHEN opened_count > 0 THEN 0 ELSE 1 END, purchase_date ASC, id ASC LIMIT 1
	`, specID).Scan(&batchID, &opened, &unopened)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNoAvailableSpools
	}
	if err != nil {
		return err
	}

	now := time.Now().UTC().Format(time.RFC3339)
	if opened > 0 {
		_, err = tx.ExecContext(ctx, `
			UPDATE purchase_batches SET opened_count = opened_count - 1, depleted_count = depleted_count + 1, updated_at = ?
			WHERE id = ?
		`, now, batchID)
	} else {
		_, err = tx.ExecContext(ctx, `
			UPDATE purchase_batches SET unopened_count = unopened_count - 1, depleted_count = depleted_count + 1, updated_at = ?
			WHERE id = ?
		`, now, batchID)
	}
	if err != nil {
		return err
	}
	return tx.Commit()
}

func (r *vaultRepo) MarkSpecsDepleted(ctx context.Context, specIDs []int64) error {
	placeholders, args := buildInPlaceholders(specIDs)
	now := time.Now().UTC().Format(time.RFC3339)
	allArgs := append([]any{now}, args...)
	_, err := r.db.ExecContext(ctx, fmt.Sprintf(`
		UPDATE purchase_batches
		SET depleted_count = quantity, unopened_count = 0, opened_count = 0, updated_at = ?
		WHERE spec_id IN (%s) AND (unopened_count > 0 OR opened_count > 0)
	`, placeholders), allArgs...)
	return err
}
