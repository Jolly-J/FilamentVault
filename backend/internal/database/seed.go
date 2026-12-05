// Package database 负责 SQLite 连接初始化与版本化迁移。
// 文件职责：写入默认材质、系列、6 品牌及渠道字典，并幂等初始化内置 6 品牌官方色库快照。
// 所属模块：backend/internal/database
// 依赖边界：仅在 Migrate 事务内执行幂等初始化，绝不覆盖用户已自定义或修改过的记录。
package database

import (
	"database/sql"
	"fmt"
	"strings"
	"time"

	"filament-vault/backend/internal/catalogdata"
)

type defaultOptionRow struct {
	category       string
	value          string
	parentMaterial string
	order          int
}

func seedDefaultOptions(tx *sql.Tx) error {
	defaults := []defaultOptionRow{
		{"material", "PLA", "", 10},
		{"material", "PETG", "", 20},
		{"material", "ABS", "", 30},
		{"material", "ASA", "", 40},
		{"material", "TPU", "", 50},
		{"material", "PA", "", 60},
		{"material", "PC", "", 70},
		{"material", "工程料", "", 80},
		{"material", "支撑材料", "", 90},

		{"series", "PLA Basic", "PLA", 11},
		{"series", "PLA Matte", "PLA", 12},
		{"series", "PLA Silk", "PLA", 13},
		{"series", "PLA Silk+", "PLA", 14},
		{"series", "PLA Translucent", "PLA", 15},
		{"series", "PLA+", "PLA", 16},
		{"series", "PLA-CF", "PLA", 17},
		{"series", "PETG HF", "PETG", 21},
		{"series", "PETG Basic", "PETG", 22},
		{"series", "PETG Translucent", "PETG", 23},
		{"series", "PETG-CF", "PETG", 24},
		{"series", "ABS", "ABS", 31},
		{"series", "ABS+", "ABS", 32},
		{"series", "ASA", "ASA", 41},
		{"series", "TPU 95A HF", "TPU", 51},
		{"series", "TPU 95A", "TPU", 52},
		{"series", "PAHT-CF", "PA", 61},
		{"series", "PC", "PC", 71},
		{"series", "PET-CF", "工程料", 81},
		{"series", "Support for PLA/PETG", "支撑材料", 91},

		{"brand", "Bambu Lab", "", 10},
		{"brand", "R3D", "", 20},
		{"brand", "eSUN / 易生", "", 30},
		{"brand", "Polymaker", "", 40},
		{"brand", "SUNLU / 三绿", "", 50},
		{"brand", "TINMORRY / 天瑞", "", 60},

		{"channel", "拓竹官方商城", "", 10},
		{"channel", "京东", "", 20},
		{"channel", "淘宝", "", 30},
		{"channel", "抖音", "", 40},
		{"channel", "拼多多", "", 50},
	}

	// 清理早期内置的冗余渠道预设，避免老库升级后仍残留
	if _, err := tx.Exec(
		`DELETE FROM custom_options WHERE category = 'channel' AND value = 'R3D 官方旗舰店' AND source = 'official'`,
	); err != nil {
		return fmt.Errorf("清理历史默认渠道失败: %w", err)
	}

	stmt, err := tx.Prepare(
		`INSERT OR IGNORE INTO custom_options (category, value, parent_material, source, sort_order) VALUES (?, ?, ?, 'official', ?)`,
	)
	if err != nil {
		return fmt.Errorf("准备默认字典语句失败: %w", err)
	}
	defer stmt.Close()

	for _, item := range defaults {
		if _, err := stmt.Exec(item.category, item.value, item.parentMaterial, item.order); err != nil {
			return fmt.Errorf("写入默认字典(%s/%s)失败: %w", item.category, item.value, err)
		}
	}
	return nil
}

// seedEmbeddedCatalog 在空库或内置色库版本升级时无损导入内置 6 品牌色库快照。
func seedEmbeddedCatalog(tx *sql.Tx) error {
	bundle, err := catalogdata.LoadEmbeddedBundle()
	if err != nil {
		return err
	}

	var currentVersion string
	_ = tx.QueryRow(`SELECT value FROM app_settings WHERE key = 'embedded_catalog_version'`).Scan(&currentVersion)

	var officialCount int
	if err := tx.QueryRow(`SELECT COUNT(1) FROM catalog_colors WHERE source = 'official'`).Scan(&officialCount); err != nil {
		return fmt.Errorf("检查官方色库数量失败: %w", err)
	}
	if officialCount > 0 && currentVersion == bundle.Manifest.Version {
		return nil
	}

	now := time.Now().UTC().Format(time.RFC3339)
	upsertStmt, err := tx.Prepare(`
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
		return fmt.Errorf("准备内置色库写入语句失败: %w", err)
	}
	defer upsertStmt.Close()

	for _, bf := range bundle.Brands {
		for _, c := range bf.Colors {
			key := bf.Slug + ":" + c.ID
			app := strings.TrimSpace(c.Appearance)
			if app == "" {
				app = "solid"
			}
			if _, err := upsertStmt.Exec(
				key, bf.Slug, bf.Brand, c.Material, c.Series, c.Finish, c.Name, c.OfficialCode, strings.ToUpper(c.Hex), app, now,
			); err != nil {
				return fmt.Errorf("初始化内置色卡(%s)失败: %w", key, err)
			}
		}
	}

	// 离线首次使用也要能在表单里选中随色卡附带的材质和系列。R3D 的系列栏存的是色区。
	_, err = tx.Exec(`
		INSERT OR IGNORE INTO custom_options (category, value, parent_material, source, sort_order)
		SELECT 'material', material, '', 'official', 100 FROM catalog_colors
		WHERE source = 'official' AND deprecated = 0 AND material <> ''
		UNION
		SELECT 'series', series, material, 'official', 100 FROM catalog_colors
		WHERE source = 'official' AND deprecated = 0 AND brand_slug <> 'r3d' AND series <> '' AND series <> material
	`)
	if err != nil {
		return fmt.Errorf("初始化内置色库材质与系列选项失败: %w", err)
	}

	_, err = tx.Exec(`
		INSERT INTO app_settings (key, value, updated_at) VALUES ('embedded_catalog_version', ?, ?)
		ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
	`, bundle.Manifest.Version, now)
	if err != nil {
		return fmt.Errorf("记录内置色库版本失败: %w", err)
	}

	// 只有仍在使用上一版内置索引时才推进显示版本，保留用户另行导入或同步的版本。
	_, err = tx.Exec(`
		INSERT INTO app_settings (key, value, updated_at) VALUES ('catalog_version', ?, ?)
		ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
		WHERE app_settings.value = ? OR app_settings.value = ''
	`, bundle.Manifest.Version, now, currentVersion)
	return err
}
