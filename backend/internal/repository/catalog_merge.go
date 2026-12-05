// Package repository 封装全部 SQLite 数据库读写操作与事务执行细节。
// 文件职责：实现多品牌官方色库的只读差异预览（PreviewOfficialMerge）与无损合并（ApplyOfficialMerge）。
// 所属模块：backend/internal/repository
// 依赖边界：严格执行三不覆盖原则——不触碰 custom 项、不覆写 user_overridden 项、下架项仅置 deprecated=1。
package repository

import (
	"context"
	"fmt"
	"strings"
	"time"

	"filament-vault/backend/internal/model"
)

type existingOfficialRow struct {
	brand          string
	material       string
	series         string
	finish         string
	name           string
	officialCode   string
	hex            string
	appearance     string
	userOverridden bool
	deprecated     bool
}

type incomingCatalogEntry struct {
	key        string
	brandSlug  string
	brand      string
	material   string
	series     string
	finish     string
	name       string
	code       string
	hex        string
	appearance string
}

func (r *catalogRepo) PreviewOfficialMerge(ctx context.Context, bundle model.CatalogBundle, currentVersion string) (model.CatalogSyncPreview, error) {
	preview := model.CatalogSyncPreview{
		RemoteVersion:  bundle.Manifest.Version,
		CurrentVersion: currentVersion,
		NewBrands:      []string{},
		NewMaterials:   []string{},
	}

	existingMap, existingBrands, existingMaterials, err := r.loadMergeState(ctx)
	if err != nil {
		return preview, err
	}

	entries := flattenBundle(bundle)
	preview.TotalIncomingCount = len(entries)

	incomingKeys := make(map[string]struct{}, len(entries))
	newBrandSet := make(map[string]struct{})
	newMatSet := make(map[string]struct{})

	for _, e := range entries {
		incomingKeys[e.key] = struct{}{}
		if _, ok := existingBrands[strings.ToLower(e.brand)]; !ok {
			if _, seen := newBrandSet[e.brand]; !seen {
				newBrandSet[e.brand] = struct{}{}
				preview.NewBrands = append(preview.NewBrands, e.brand)
			}
		}
		if _, ok := existingMaterials[strings.ToLower(e.material)]; !ok {
			if _, seen := newMatSet[e.material]; !seen {
				newMatSet[e.material] = struct{}{}
				preview.NewMaterials = append(preview.NewMaterials, e.material)
			}
		}

		cur, exists := existingMap[e.key]
		if !exists {
			preview.NewColors++
			continue
		}
		if cur.userOverridden {
			preview.SkippedUserEdited++
			continue
		}
		if cur.brand != e.brand || cur.material != e.material || cur.series != e.series ||
			cur.finish != e.finish || cur.name != e.name || cur.officialCode != e.code ||
			cur.hex != e.hex || cur.appearance != e.appearance || cur.deprecated {
			preview.UpdatedColors++
		}
	}

	for key, cur := range existingMap {
		if _, ok := incomingKeys[key]; !ok && !cur.deprecated {
			preview.DeprecatedColors++
		}
	}
	return preview, nil
}

func (r *catalogRepo) ApplyOfficialMerge(ctx context.Context, bundle model.CatalogBundle, currentVersion string) (model.CatalogSyncPreview, error) {
	preview, err := r.PreviewOfficialMerge(ctx, bundle, currentVersion)
	if err != nil {
		return preview, err
	}

	entries := flattenBundle(bundle)
	if len(entries) == 0 {
		return preview, nil
	}

	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return preview, fmt.Errorf("开启色库无损合并事务失败: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	now := time.Now().UTC().Format(time.RFC3339)
	upsertStmt, err := tx.PrepareContext(ctx, `
		INSERT INTO catalog_colors (
			catalog_key, brand_slug, brand, material, series, finish, name, official_code, hex, appearance, source, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'official', ?)
		ON CONFLICT(catalog_key) DO UPDATE SET
			brand = excluded.brand,
			material = excluded.material,
			series = excluded.series,
			finish = excluded.finish,
			name = excluded.name,
			official_code = excluded.official_code,
			hex = excluded.hex,
			appearance = excluded.appearance,
			deprecated = 0,
			updated_at = excluded.updated_at
		WHERE catalog_colors.source = 'official' AND catalog_colors.user_overridden = 0
	`)
	if err != nil {
		return preview, fmt.Errorf("准备色库合并语句失败: %w", err)
	}
	defer upsertStmt.Close()

	incomingKeys := make(map[string]struct{}, len(entries))
	for _, e := range entries {
		incomingKeys[e.key] = struct{}{}
		if _, err := upsertStmt.ExecContext(
			ctx, e.key, e.brandSlug, e.brand, e.material, e.series, e.finish, e.name, e.code, e.hex, e.appearance, now,
		); err != nil {
			return preview, fmt.Errorf("合并官方色卡(%s)失败: %w", e.key, err)
		}
		if err := ensureCustomOptionInTx(ctx, tx, model.OptionCategoryBrand, e.brand, "", "official", now); err != nil {
			return preview, err
		}
		if err := ensureCustomOptionInTx(ctx, tx, model.OptionCategoryMaterial, e.material, "", "official", now); err != nil {
			return preview, err
		}
		if e.series != "" && isDistinctProductSeries(e.material, e.series) {
			if err := ensureCustomOptionInTx(ctx, tx, model.OptionCategorySeries, e.series, e.material, "official", now); err != nil {
				return preview, err
			}
		}
	}

	// 官方已移除的旧条目仅做软下架（deprecated=1），保留记录避免破坏用户既有关联理解。
	rows, err := tx.QueryContext(ctx, `SELECT catalog_key FROM catalog_colors WHERE source = 'official' AND deprecated = 0`)
	if err != nil {
		return preview, err
	}
	var toDeprecate []string
	for rows.Next() {
		var key string
		if err := rows.Scan(&key); err != nil {
			rows.Close()
			return preview, err
		}
		if _, ok := incomingKeys[key]; !ok {
			toDeprecate = append(toDeprecate, key)
		}
	}
	rows.Close()

	for _, key := range toDeprecate {
		if _, err := tx.ExecContext(ctx, `UPDATE catalog_colors SET deprecated = 1, updated_at = ? WHERE catalog_key = ?`, now, key); err != nil {
			return preview, err
		}
	}

	if err := tx.Commit(); err != nil {
		return preview, fmt.Errorf("提交色库合并事务失败: %w", err)
	}
	return preview, nil
}

func (r *catalogRepo) loadMergeState(ctx context.Context) (map[string]existingOfficialRow, map[string]struct{}, map[string]struct{}, error) {
	existing := make(map[string]existingOfficialRow)
	brands := make(map[string]struct{})
	materials := make(map[string]struct{})

	rows, err := r.db.QueryContext(ctx, `
		SELECT catalog_key, brand, material, series, finish, name, official_code, hex, appearance, user_overridden, deprecated
		FROM catalog_colors WHERE source = 'official'
	`)
	if err != nil {
		return nil, nil, nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var key string
		var row existingOfficialRow
		var overridden, dep int
		if err := rows.Scan(
			&key, &row.brand, &row.material, &row.series, &row.finish,
			&row.name, &row.officialCode, &row.hex, &row.appearance, &overridden, &dep,
		); err != nil {
			return nil, nil, nil, err
		}
		row.userOverridden = overridden == 1
		row.deprecated = dep == 1
		existing[key] = row
	}
	if err := rows.Err(); err != nil {
		return nil, nil, nil, err
	}

	optRows, err := r.db.QueryContext(ctx, `SELECT category, value FROM custom_options WHERE category IN ('brand', 'material')`)
	if err != nil {
		return nil, nil, nil, err
	}
	defer optRows.Close()
	for optRows.Next() {
		var cat, val string
		if err := optRows.Scan(&cat, &val); err != nil {
			return nil, nil, nil, err
		}
		if cat == model.OptionCategoryBrand {
			brands[strings.ToLower(val)] = struct{}{}
		} else if cat == model.OptionCategoryMaterial {
			materials[strings.ToLower(val)] = struct{}{}
		}
	}
	return existing, brands, materials, optRows.Err()
}

func flattenBundle(bundle model.CatalogBundle) []incomingCatalogEntry {
	var out []incomingCatalogEntry
	for _, bf := range bundle.Brands {
		slug := strings.TrimSpace(bf.Slug)
		if slug == "" {
			slug = normalizeBrandSlug(bf.Brand)
		}
		for _, c := range bf.Colors {
			if strings.TrimSpace(c.ID) == "" || strings.TrimSpace(c.Name) == "" || strings.TrimSpace(c.Hex) == "" {
				continue
			}
			app := strings.TrimSpace(c.Appearance)
			if app == "" {
				app = "solid"
			}
			out = append(out, incomingCatalogEntry{
				key:        slug + ":" + strings.TrimSpace(c.ID),
				brandSlug:  slug,
				brand:      strings.TrimSpace(bf.Brand),
				material:   strings.TrimSpace(c.Material),
				series:     strings.TrimSpace(c.Series),
				finish:     strings.TrimSpace(c.Finish),
				name:       strings.TrimSpace(c.Name),
				code:       strings.TrimSpace(c.OfficialCode),
				hex:        strings.ToUpper(strings.TrimSpace(c.Hex)),
				appearance: app,
			})
		}
	}
	return out
}

// isDistinctProductSeries 避免将“红色”“黑灰白”等纯色区标签误写进二级产品系列字典。
func isDistinctProductSeries(material, series string) bool {
	if series == "" || series == material {
		return false
	}
	colorRegionWords := []string{"黑灰白", "红色", "绿色", "蓝色", "黄色", "紫色", "棕色", "肤色", "木色", "透明"}
	for _, w := range colorRegionWords {
		if series == w {
			return false
		}
	}
	return true
}
