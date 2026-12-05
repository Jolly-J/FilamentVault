// Package repository 封装全部 SQLite 数据库读写操作与事务执行细节。
// 文件职责：实现耗材规格、快照读取、批量删除及自定义字典的 SQLite 事务读写。
// 所属模块：backend/internal/repository
// 依赖边界：批次与卷数流转（拆封/耗尽）拆分至同包 vault_batch_repo.go，仅执行 SQL。
package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"filament-vault/backend/internal/model"
)

var (
	ErrSpecNotFound      = errors.New("未找到对应耗材规格")
	ErrBatchNotFound     = errors.New("未找到对应采购批次")
	ErrOptionNotFound    = errors.New("未找到对应字典选项")
	ErrNoUnopenedSpool   = errors.New("当前规格没有可拆封的未拆封库存")
	ErrNoAvailableSpools = errors.New("当前规格已无在库耗材可消耗")
)

// VaultRepository 定义耗材、批次与字典的完整持久化接口。
type VaultRepository interface {
	GetSnapshot(ctx context.Context) (model.VaultSnapshot, error)
	CreateSpecWithBatch(ctx context.Context, req model.CreateFilamentRequest) (int64, error)
	UpdateSpec(ctx context.Context, specID int64, req model.UpdateSpecRequest) error
	AddBatch(ctx context.Context, req model.AddBatchRequest) error
	UpdateBatch(ctx context.Context, batchID int64, req model.UpdateBatchRequest) error
	DeleteBatch(ctx context.Context, batchID int64) error
	OpenOneSpool(ctx context.Context, specID int64) error
	DepleteOneSpool(ctx context.Context, specID int64) error
	MarkSpecsDepleted(ctx context.Context, specIDs []int64) error
	DeleteSpecs(ctx context.Context, specIDs []int64) error
	AddOption(ctx context.Context, req model.CreateOptionRequest) error
	DeleteOption(ctx context.Context, optionID int64) error
}

type vaultRepo struct {
	db *sql.DB
}

// NewVaultRepository 创建耗材库主仓储实例。
func NewVaultRepository(db *sql.DB) VaultRepository {
	return &vaultRepo{db: db}
}

func (r *vaultRepo) GetSnapshot(ctx context.Context) (model.VaultSnapshot, error) {
	snapshot := model.VaultSnapshot{
		Specs:   []model.FilamentSpec{},
		Batches: []model.PurchaseBatch{},
		Options: []model.CustomOption{},
	}

	specRows, err := r.db.QueryContext(ctx, `
		SELECT id, brand, material, series, color_name, official_code, color_hex,
		       color_family, color_appearance, nominal_weight_g, notes, created_at, updated_at
		FROM filament_specs ORDER BY id DESC
	`)
	if err != nil {
		return snapshot, fmt.Errorf("查询耗材规格失败: %w", err)
	}
	defer specRows.Close()

	for specRows.Next() {
		var s model.FilamentSpec
		if err := specRows.Scan(
			&s.ID, &s.Brand, &s.Material, &s.Series, &s.ColorName, &s.OfficialCode, &s.ColorHex,
			&s.ColorFamily, &s.ColorAppearance, &s.NominalWeightG, &s.Notes, &s.CreatedAt, &s.UpdatedAt,
		); err != nil {
			return snapshot, fmt.Errorf("扫描耗材规格失败: %w", err)
		}
		snapshot.Specs = append(snapshot.Specs, s)
	}
	if err := specRows.Err(); err != nil {
		return snapshot, err
	}

	batchRows, err := r.db.QueryContext(ctx, `
		SELECT id, spec_id, purchase_date, channel, quantity, unit_price, currency,
		       packaging, unopened_count, opened_count, depleted_count, notes, created_at, updated_at
		FROM purchase_batches ORDER BY purchase_date DESC, id DESC
	`)
	if err != nil {
		return snapshot, fmt.Errorf("查询采购批次失败: %w", err)
	}
	defer batchRows.Close()

	for batchRows.Next() {
		var b model.PurchaseBatch
		var price sql.NullFloat64
		if err := batchRows.Scan(
			&b.ID, &b.SpecID, &b.PurchaseDate, &b.Channel, &b.Quantity, &price, &b.Currency,
			&b.Packaging, &b.UnopenedCount, &b.OpenedCount, &b.DepletedCount, &b.Notes, &b.CreatedAt, &b.UpdatedAt,
		); err != nil {
			return snapshot, fmt.Errorf("扫描采购批次失败: %w", err)
		}
		if price.Valid {
			v := price.Float64
			b.UnitPrice = &v
		}
		snapshot.Batches = append(snapshot.Batches, b)
	}
	if err := batchRows.Err(); err != nil {
		return snapshot, err
	}

	optRows, err := r.db.QueryContext(ctx, `
		SELECT id, category, value, parent_material, source, sort_order, created_at
		FROM custom_options ORDER BY sort_order ASC, id ASC
	`)
	if err != nil {
		return snapshot, fmt.Errorf("查询字典选项失败: %w", err)
	}
	defer optRows.Close()

	for optRows.Next() {
		var o model.CustomOption
		if err := optRows.Scan(&o.ID, &o.Category, &o.Value, &o.ParentMaterial, &o.Source, &o.SortOrder, &o.CreatedAt); err != nil {
			return snapshot, fmt.Errorf("扫描字典选项失败: %w", err)
		}
		snapshot.Options = append(snapshot.Options, o)
	}
	return snapshot, optRows.Err()
}

func (r *vaultRepo) CreateSpecWithBatch(ctx context.Context, req model.CreateFilamentRequest) (int64, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, fmt.Errorf("开启新增耗材事务失败: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	now := time.Now().UTC().Format(time.RFC3339)
	res, err := tx.ExecContext(ctx, `
		INSERT INTO filament_specs (
			brand, material, series, color_name, official_code, color_hex,
			color_family, color_appearance, nominal_weight_g, notes, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, req.Brand, req.Material, req.Series, req.ColorName, req.OfficialCode, req.ColorHex,
		req.ColorFamily, req.ColorAppearance, req.NominalWeightG, req.SpecNotes, now, now)
	if err != nil {
		return 0, fmt.Errorf("写入耗材规格失败: %w", err)
	}
	specID, err := res.LastInsertId()
	if err != nil {
		return 0, err
	}

	unopened, opened := req.Quantity, 0
	if req.InitialStatus == "opened" {
		unopened, opened = 0, req.Quantity
	}
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO purchase_batches (
			spec_id, purchase_date, channel, quantity, unit_price, currency,
			packaging, unopened_count, opened_count, depleted_count, notes, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, 'CNY', ?, ?, ?, 0, ?, ?, ?)
	`, specID, req.PurchaseDate, req.Channel, req.Quantity, req.UnitPrice, req.Packaging,
		unopened, opened, req.BatchNotes, now, now); err != nil {
		return 0, fmt.Errorf("写入初始采购批次失败: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return 0, fmt.Errorf("提交新增耗材事务失败: %w", err)
	}
	return specID, nil
}

func (r *vaultRepo) UpdateSpec(ctx context.Context, specID int64, req model.UpdateSpecRequest) error {
	now := time.Now().UTC().Format(time.RFC3339)
	res, err := r.db.ExecContext(ctx, `
		UPDATE filament_specs SET
			brand = ?, material = ?, series = ?, color_name = ?, official_code = ?,
			color_hex = ?, color_family = ?, color_appearance = ?, nominal_weight_g = ?,
			notes = ?, updated_at = ?
		WHERE id = ?
	`, req.Brand, req.Material, req.Series, req.ColorName, req.OfficialCode,
		req.ColorHex, req.ColorFamily, req.ColorAppearance, req.NominalWeightG, req.Notes, now, specID)
	if err != nil {
		return fmt.Errorf("更新耗材规格失败: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrSpecNotFound
	}
	return nil
}

func (r *vaultRepo) DeleteSpecs(ctx context.Context, specIDs []int64) error {
	placeholders, args := buildInPlaceholders(specIDs)
	_, err := r.db.ExecContext(ctx, fmt.Sprintf(`DELETE FROM filament_specs WHERE id IN (%s)`, placeholders), args...)
	return err
}

func (r *vaultRepo) AddOption(ctx context.Context, req model.CreateOptionRequest) error {
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO custom_options (category, value, parent_material, source, sort_order, created_at)
		VALUES (?, ?, ?, 'custom', COALESCE((SELECT MAX(sort_order) + 10 FROM custom_options WHERE category = ?), 100), ?)
		ON CONFLICT(category, parent_material, value) DO NOTHING
	`, req.Category, req.Value, req.ParentMaterial, req.Category, now)
	return err
}

func (r *vaultRepo) DeleteOption(ctx context.Context, optionID int64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM custom_options WHERE id = ?`, optionID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrOptionNotFound
	}
	return nil
}

func buildInPlaceholders(ids []int64) (string, []any) {
	marks := make([]string, len(ids))
	args := make([]any, len(ids))
	for i, id := range ids {
		marks[i] = "?"
		args[i] = id
	}
	return strings.Join(marks, ","), args
}
