// Package repository 封装全部 SQLite 数据库读写操作与事务执行细节。
// 文件职责：实现多品牌色库（catalog_colors）的查询、自定义新增、修改保护、隐藏及恢复默认操作。
// 所属模块：backend/internal/repository
// 依赖边界：无损合并与版本预览拆分在同包 catalog_merge.go 中，保持单文件结构精炼。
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

var ErrCatalogColorNotFound = errors.New("未找到对应色库颜色")

// CatalogRepository 定义色库读写与官方无损同步持久化接口。
type CatalogRepository interface {
	ListColors(ctx context.Context, includeHidden bool) ([]model.CatalogColor, error)
	CreateCustomColor(ctx context.Context, req model.CreateCatalogColorRequest, appearance string) (model.CatalogColor, error)
	CreateCustomColors(ctx context.Context, items []model.CreateCatalogColorRequest, appearances []string) ([]model.CatalogColor, error)
	UpdateColor(ctx context.Context, id int64, req model.UpdateCatalogColorRequest) error
	DeleteOrHideColor(ctx context.Context, id int64) error
	RestoreOfficialDefaults(ctx context.Context, bundle model.CatalogBundle) error
	PreviewOfficialMerge(ctx context.Context, bundle model.CatalogBundle, currentVersion string) (model.CatalogSyncPreview, error)
	ApplyOfficialMerge(ctx context.Context, bundle model.CatalogBundle, currentVersion string) (model.CatalogSyncPreview, error)
}

type catalogRepo struct {
	db *sql.DB
}

// NewCatalogRepository 创建色库仓储实例。
func NewCatalogRepository(db *sql.DB) CatalogRepository {
	return &catalogRepo{db: db}
}

func (r *catalogRepo) ListColors(ctx context.Context, includeHidden bool) ([]model.CatalogColor, error) {
	query := `
		SELECT id, catalog_key, brand_slug, brand, material, series, finish, name,
		       official_code, hex, appearance, source, user_overridden, hidden, deprecated, updated_at
		FROM catalog_colors
	`
	if !includeHidden {
		query += ` WHERE hidden = 0 AND deprecated = 0`
	}
	query += ` ORDER BY CASE source WHEN 'custom' THEN 0 ELSE 1 END, brand ASC, material ASC, id ASC`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("查询色库颜色失败: %w", err)
	}
	defer rows.Close()

	list := []model.CatalogColor{}
	for rows.Next() {
		var c model.CatalogColor
		var userOverridden, hidden, deprecated int
		if err := rows.Scan(
			&c.ID, &c.CatalogKey, &c.BrandSlug, &c.Brand, &c.Material, &c.Series, &c.Finish,
			&c.Name, &c.OfficialCode, &c.Hex, &c.Appearance, &c.Source,
			&userOverridden, &hidden, &deprecated, &c.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("扫描色库颜色失败: %w", err)
		}
		c.UserOverridden = userOverridden == 1
		c.Hidden = hidden == 1
		c.Deprecated = deprecated == 1
		list = append(list, c)
	}
	return list, rows.Err()
}

func (r *catalogRepo) CreateCustomColor(ctx context.Context, req model.CreateCatalogColorRequest, appearance string) (model.CatalogColor, error) {
	items, err := r.CreateCustomColors(ctx, []model.CreateCatalogColorRequest{req}, []string{appearance})
	if err != nil {
		return model.CatalogColor{}, err
	}
	return items[0], nil
}

// CreateCustomColors 在单个事务内批量插入自定义色卡并幂等补充对应品牌与材质字典。
func (r *catalogRepo) CreateCustomColors(ctx context.Context, items []model.CreateCatalogColorRequest, appearances []string) ([]model.CatalogColor, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	baseNano := time.Now().UnixNano()

	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	created := make([]model.CatalogColor, 0, len(items))
	for i, req := range items {
		brand := strings.TrimSpace(req.Brand)
		material := strings.TrimSpace(req.Material)
		series := strings.TrimSpace(req.Series)
		finish := strings.TrimSpace(req.Finish)
		name := strings.TrimSpace(req.Name)
		officialCode := strings.TrimSpace(req.OfficialCode)
		slug := normalizeBrandSlug(brand)
		// 追加序号避免批量同纳秒写入触发 catalog_key 唯一键冲突。
		key := fmt.Sprintf("custom:%s:%d:%d", slug, baseNano, i)
		hexVal := strings.ToUpper(strings.TrimSpace(req.Hex))
		appearance := appearances[i]

		res, err := tx.ExecContext(ctx, `
			INSERT INTO catalog_colors (
				catalog_key, brand_slug, brand, material, series, finish, name, official_code, hex, appearance, source, updated_at
			) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'custom', ?)
		`, key, slug, brand, material, series, finish, name, officialCode, hexVal, appearance, now)
		if err != nil {
			return nil, fmt.Errorf("新增自定义色卡失败: %w", err)
		}
		id, err := res.LastInsertId()
		if err != nil {
			return nil, err
		}

		// 自动将自定义色卡涉及的品牌与材质幂等补充至字典选项，避免选色与筛选缺项。
		if err := ensureCustomOptionInTx(ctx, tx, model.OptionCategoryBrand, brand, "", "custom", now); err != nil {
			return nil, err
		}
		if err := ensureCustomOptionInTx(ctx, tx, model.OptionCategoryMaterial, material, "", "custom", now); err != nil {
			return nil, err
		}

		created = append(created, model.CatalogColor{
			ID:           id,
			CatalogKey:   key,
			BrandSlug:    slug,
			Brand:        brand,
			Material:     material,
			Series:       series,
			Finish:       finish,
			Name:         name,
			OfficialCode: officialCode,
			Hex:          hexVal,
			Appearance:   appearance,
			Source:       "custom",
			UpdatedAt:    now,
		})
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return created, nil
}

func (r *catalogRepo) UpdateColor(ctx context.Context, id int64, req model.UpdateCatalogColorRequest) error {
	var curName, curHex, curSeries, curFinish, curCode, curApp, source string
	var curHidden int
	err := r.db.QueryRowContext(ctx, `
		SELECT name, hex, series, finish, official_code, appearance, source, hidden
		FROM catalog_colors WHERE id = ?
	`, id).Scan(&curName, &curHex, &curSeries, &curFinish, &curCode, &curApp, &source, &curHidden)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrCatalogColorNotFound
	}
	if err != nil {
		return err
	}

	contentEdited := false
	if req.Name != nil && strings.TrimSpace(*req.Name) != curName {
		curName = strings.TrimSpace(*req.Name)
		contentEdited = true
	}
	if req.Hex != nil && strings.ToUpper(strings.TrimSpace(*req.Hex)) != curHex {
		curHex = strings.ToUpper(strings.TrimSpace(*req.Hex))
		contentEdited = true
	}
	if req.Series != nil && strings.TrimSpace(*req.Series) != curSeries {
		curSeries = strings.TrimSpace(*req.Series)
		contentEdited = true
	}
	if req.Finish != nil && strings.TrimSpace(*req.Finish) != curFinish {
		curFinish = strings.TrimSpace(*req.Finish)
		contentEdited = true
	}
	if req.OfficialCode != nil && strings.TrimSpace(*req.OfficialCode) != curCode {
		curCode = strings.TrimSpace(*req.OfficialCode)
		contentEdited = true
	}
	if req.Appearance != nil && strings.TrimSpace(*req.Appearance) != curApp {
		curApp = strings.TrimSpace(*req.Appearance)
		contentEdited = true
	}
	if req.Hidden != nil {
		if *req.Hidden {
			curHidden = 1
		} else {
			curHidden = 0
		}
	}

	now := time.Now().UTC().Format(time.RFC3339)
	// 若用户直接编辑过官方条目，标记 user_overridden=1 防止后续同步被覆盖。
	markOverridden := 0
	if source == "official" && contentEdited {
		markOverridden = 1
	}

	_, err = r.db.ExecContext(ctx, `
		UPDATE catalog_colors
		SET name = ?, hex = ?, series = ?, finish = ?, official_code = ?, appearance = ?,
		    hidden = ?, user_overridden = CASE WHEN ? = 1 THEN 1 ELSE user_overridden END, updated_at = ?
		WHERE id = ?
	`, curName, curHex, curSeries, curFinish, curCode, curApp, curHidden, markOverridden, now, id)
	return err
}

func (r *catalogRepo) DeleteOrHideColor(ctx context.Context, id int64) error {
	var source string
	err := r.db.QueryRowContext(ctx, `SELECT source FROM catalog_colors WHERE id = ?`, id).Scan(&source)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrCatalogColorNotFound
	}
	if err != nil {
		return err
	}

	if source == "custom" {
		_, err = r.db.ExecContext(ctx, `DELETE FROM catalog_colors WHERE id = ?`, id)
		return err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	_, err = r.db.ExecContext(ctx, `UPDATE catalog_colors SET hidden = 1, updated_at = ? WHERE id = ?`, now, id)
	return err
}

func (r *catalogRepo) RestoreOfficialDefaults(ctx context.Context, bundle model.CatalogBundle) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	if _, err := tx.ExecContext(ctx, `UPDATE catalog_colors SET user_overridden = 0, hidden = 0 WHERE source = 'official'`); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return err
	}
	_, err = r.ApplyOfficialMerge(ctx, bundle, "")
	return err
}

func ensureCustomOptionInTx(ctx context.Context, tx *sql.Tx, category, value, parentMat, source, now string) error {
	if value == "" {
		return nil
	}
	_, err := tx.ExecContext(ctx, `
		INSERT INTO custom_options (category, value, parent_material, source, sort_order, created_at)
		VALUES (?, ?, ?, ?, COALESCE((SELECT MAX(sort_order) + 10 FROM custom_options WHERE category = ?), 100), ?)
		ON CONFLICT(category, parent_material, value) DO NOTHING
	`, category, value, parentMat, source, category, now)
	return err
}

func normalizeBrandSlug(brand string) string {
	lower := strings.ToLower(strings.TrimSpace(brand))
	switch {
	case strings.Contains(lower, "bambu"), strings.Contains(lower, "拓竹"):
		return "bambu-lab"
	case strings.Contains(lower, "r3d"):
		return "r3d"
	case strings.Contains(lower, "esun"), strings.Contains(lower, "易生"):
		return "esun"
	case strings.Contains(lower, "polymaker"):
		return "polymaker"
	case strings.Contains(lower, "sunlu"), strings.Contains(lower, "三绿"):
		return "sunlu"
	case strings.Contains(lower, "tinmorry"), strings.Contains(lower, "天瑞"):
		return "tinmorry"
	}
	var b strings.Builder
	for _, r := range lower {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		} else if r == ' ' || r == '-' || r == '_' {
			b.WriteRune('-')
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		return "custom"
	}
	return out
}
