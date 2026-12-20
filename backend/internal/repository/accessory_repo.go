// Package repository 封装全部 SQLite 数据库读写操作与事务执行细节。
// 文件职责：实现五金/配件规格与采购补货记录的 SQLite 事务读写与库存安全调整。
// 所属模块：backend/internal/repository
// 依赖边界：仅执行 SQLite 查询与事务，禁止包含业务校验规则或 HTTP 逻辑。
package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"filament-vault/backend/internal/model"
)

var (
	ErrAccessoryNotFound      = errors.New("未找到对应配件规格")
	ErrAccessoryBatchNotFound = errors.New("未找到对应配件采购记录")
	ErrNegativeStock          = errors.New("配件库存不能为负数")
)

// AccessoryRepository 定义配件库完整持久化接口。
type AccessoryRepository interface {
	BoxRepository
	GetSnapshot(ctx context.Context) (model.AccessorySnapshot, error)
	CreateItem(ctx context.Context, req model.CreateAccessoryRequest) (int64, error)
	UpdateItem(ctx context.Context, itemID int64, req model.UpdateAccessoryRequest) error
	AdjustStock(ctx context.Context, itemID int64, mode string, delta int, targetQty int) error
	DeleteItems(ctx context.Context, itemIDs []int64) error
	AddBatch(ctx context.Context, req model.AddAccessoryBatchRequest) error
	UpdateBatch(ctx context.Context, batchID int64, req model.UpdateAccessoryBatchRequest) error
	DeleteBatch(ctx context.Context, batchID int64) error
}

type accessoryRepo struct {
	db *sql.DB
}

// NewAccessoryRepository 创建配件库仓储实例。
func NewAccessoryRepository(db *sql.DB) AccessoryRepository {
	return &accessoryRepo{db: db}
}

func (r *accessoryRepo) GetSnapshot(ctx context.Context) (model.AccessorySnapshot, error) {
	// 同一个读事务保证库存、单件采购、整盒回执处于同一时点。
	var snapshot model.AccessorySnapshot
	tx, err := r.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return snapshot, err
	}
	defer tx.Rollback()
	snapshot.Items, err = readItems(ctx, tx)
	if err != nil {
		return snapshot, err
	}
	snapshot.Boxes, err = readBoxes(ctx, tx)
	if err != nil {
		return snapshot, err
	}
	snapshot.Batches = []model.AccessoryBatch{}
	batchRows, err := tx.QueryContext(ctx, `
		SELECT id, item_id, purchase_date, channel, quantity, total_price, currency, notes, created_at, updated_at
		FROM accessory_batches ORDER BY purchase_date DESC, id DESC
	`)
	if err != nil {
		return snapshot, fmt.Errorf("查询配件采购记录失败: %w", err)
	}
	defer batchRows.Close()

	for batchRows.Next() {
		var b model.AccessoryBatch
		var totalPrice sql.NullFloat64
		if err := batchRows.Scan(
			&b.ID, &b.ItemID, &b.PurchaseDate, &b.Channel, &b.Quantity, &totalPrice, &b.Currency, &b.Notes,
			&b.CreatedAt, &b.UpdatedAt,
		); err != nil {
			return snapshot, fmt.Errorf("扫描配件采购记录失败: %w", err)
		}
		if totalPrice.Valid {
			v := totalPrice.Float64
			b.TotalPrice = &v
		}
		snapshot.Batches = append(snapshot.Batches, b)
	}
	return snapshot, batchRows.Err()
}

func (r *accessoryRepo) CreateItem(ctx context.Context, req model.CreateAccessoryRequest) (int64, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, fmt.Errorf("开启新增配件事务失败: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	now := time.Now().UTC().Format(time.RFC3339)
	res, err := tx.ExecContext(ctx, `
		INSERT INTO accessory_items (
			category, name, spec_size, material_finish, unit,
			quantity, low_stock_threshold, location, purchase_url, notes, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, req.Category, req.Name, req.SpecSize, req.MaterialFinish, req.Unit,
		req.Quantity, req.LowStockThreshold, req.Location, req.PurchaseURL, req.Notes, now, now)
	if err != nil {
		return 0, fmt.Errorf("写入配件规格失败: %w", err)
	}
	itemID, err := res.LastInsertId()
	if err != nil {
		return 0, err
	}

	if req.RecordPurchase && req.PurchaseQuantity > 0 {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO accessory_batches (
				item_id, purchase_date, channel, quantity, total_price, currency, notes, created_at, updated_at
			) VALUES (?, ?, ?, ?, ?, 'CNY', ?, ?, ?)
		`, itemID, req.PurchaseDate, req.Channel, req.PurchaseQuantity, req.TotalPrice, req.BatchNotes, now, now); err != nil {
			return 0, fmt.Errorf("写入配件初始采购记录失败: %w", err)
		}
	}

	if err := tx.Commit(); err != nil {
		return 0, fmt.Errorf("提交新增配件事务失败: %w", err)
	}
	return itemID, nil
}

func (r *accessoryRepo) UpdateItem(ctx context.Context, itemID int64, req model.UpdateAccessoryRequest) error {
	now := time.Now().UTC().Format(time.RFC3339)
	res, err := r.db.ExecContext(ctx, `
		UPDATE accessory_items SET
			category = ?, name = ?, spec_size = ?, material_finish = ?, unit = ?,
			quantity = ?, low_stock_threshold = ?, location = ?, purchase_url = ?, notes = ?, updated_at = ?
		WHERE id = ?
	`, req.Category, req.Name, req.SpecSize, req.MaterialFinish, req.Unit,
		req.Quantity, req.LowStockThreshold, req.Location, req.PurchaseURL, req.Notes, now, itemID)
	if err != nil {
		return fmt.Errorf("更新配件规格失败: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrAccessoryNotFound
	}
	return nil
}

func (r *accessoryRepo) AdjustStock(ctx context.Context, itemID int64, mode string, delta int, targetQty int) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("开启库存调整事务失败: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	var currentQty int
	if err := tx.QueryRowContext(ctx, `SELECT quantity FROM accessory_items WHERE id = ?`, itemID).Scan(&currentQty); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return ErrAccessoryNotFound
		}
		return fmt.Errorf("读取当前配件库存失败: %w", err)
	}

	var nextQty int
	if mode == "set" {
		if targetQty < 0 {
			return ErrNegativeStock
		}
		nextQty = targetQty
	} else {
		// 高频领用按数量扣减时启用防负库存钳位保护，避免用户连点 -4/-10 报错打断操作。
		nextQty = currentQty + delta
		if nextQty < 0 {
			nextQty = 0
		}
	}

	now := time.Now().UTC().Format(time.RFC3339)
	if _, err := tx.ExecContext(ctx, `UPDATE accessory_items SET quantity = ?, updated_at = ? WHERE id = ?`, nextQty, now, itemID); err != nil {
		return fmt.Errorf("更新配件库存失败: %w", err)
	}
	return tx.Commit()
}

func (r *accessoryRepo) DeleteItems(ctx context.Context, itemIDs []int64) error {
	placeholders, args := buildInPlaceholders(itemIDs)
	_, err := r.db.ExecContext(ctx, fmt.Sprintf(`DELETE FROM accessory_items WHERE id IN (%s)`, placeholders), args...)
	return err
}

func (r *accessoryRepo) AddBatch(ctx context.Context, req model.AddAccessoryBatchRequest) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("开启补货入库事务失败: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	var exists int
	if err := tx.QueryRowContext(ctx, `SELECT COUNT(1) FROM accessory_items WHERE id = ?`, req.ItemID).Scan(&exists); err != nil {
		return err
	}
	if exists == 0 {
		return ErrAccessoryNotFound
	}

	now := time.Now().UTC().Format(time.RFC3339)
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO accessory_batches (
			item_id, purchase_date, channel, quantity, total_price, currency, notes, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, 'CNY', ?, ?, ?)
	`, req.ItemID, req.PurchaseDate, req.Channel, req.Quantity, req.TotalPrice, req.Notes, now, now); err != nil {
		return fmt.Errorf("写入补货记录失败: %w", err)
	}

	// 新增补货入库在同一事务内自动把本次购入数量累加至当前库存。
	if _, err := tx.ExecContext(ctx, `
		UPDATE accessory_items SET quantity = quantity + ?, updated_at = ? WHERE id = ?
	`, req.Quantity, now, req.ItemID); err != nil {
		return fmt.Errorf("累加配件库存失败: %w", err)
	}

	return tx.Commit()
}

func (r *accessoryRepo) UpdateBatch(ctx context.Context, batchID int64, req model.UpdateAccessoryBatchRequest) error {
	now := time.Now().UTC().Format(time.RFC3339)
	// 编辑历史采购账单只修正日期/渠道/数量/总价，绝不反向修改已盘点过的当前库存。
	res, err := r.db.ExecContext(ctx, `
		UPDATE accessory_batches SET
			purchase_date = ?, channel = ?, quantity = ?, total_price = ?, notes = ?, updated_at = ?
		WHERE id = ?
	`, req.PurchaseDate, req.Channel, req.Quantity, req.TotalPrice, req.Notes, now, batchID)
	if err != nil {
		return fmt.Errorf("更新配件采购记录失败: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrAccessoryBatchNotFound
	}
	return nil
}

func (r *accessoryRepo) DeleteBatch(ctx context.Context, batchID int64) error {
	// 删除历史采购账单同样不反向扣减当前库存，避免平时领用后因清理旧单导致库存错乱。
	res, err := r.db.ExecContext(ctx, `DELETE FROM accessory_batches WHERE id = ?`, batchID)
	if err != nil {
		return fmt.Errorf("删除配件采购记录失败: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrAccessoryBatchNotFound
	}
	return nil
}

// readItems 为整盒写入前的复核和常规快照读取同一组库存字段。
func readItems(ctx context.Context, tx *sql.Tx) ([]model.AccessoryItem, error) {
	items := []model.AccessoryItem{}
	itemRows, err := tx.QueryContext(ctx, `
		SELECT id, category, name, spec_size, material_finish, unit,
		       quantity, low_stock_threshold, location, purchase_url, notes, created_at, updated_at
		FROM accessory_items ORDER BY id DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("查询配件列表失败: %w", err)
	}
	defer itemRows.Close()

	for itemRows.Next() {
		var item model.AccessoryItem
		if err := itemRows.Scan(
			&item.ID, &item.Category, &item.Name, &item.SpecSize, &item.MaterialFinish, &item.Unit,
			&item.Quantity, &item.LowStockThreshold, &item.Location, &item.PurchaseURL, &item.Notes,
			&item.CreatedAt, &item.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("扫描配件记录失败: %w", err)
		}
		items = append(items, item)
	}
	if err := itemRows.Err(); err != nil {
		return nil, err
	}

	return items, nil
}
