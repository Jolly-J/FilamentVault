// Package database 负责 SQLite 连接初始化与版本化迁移。
// 文件职责：验证内置色库首次初始化和旧版升级的版本与选项一致性。
// 所属模块：backend/internal/database
// 依赖边界：仅使用临时数据库与编译时内置色库。
package database

import (
	"path/filepath"
	"testing"

	"filament-vault/backend/internal/catalogdata"
)

func TestEmbeddedCatalogMigration(t *testing.T) {
	bundle, err := catalogdata.LoadEmbeddedBundle()
	if err != nil {
		t.Fatal(err)
	}
	wantColors := 0
	for _, brand := range bundle.Manifest.Brands {
		wantColors += brand.Count
	}

	for _, tt := range []struct {
		name          string
		activeVersion string
		keepActive    bool
	}{
		{name: "首次初始化"},
		{name: "旧版内置色库", activeVersion: "previous-embedded"},
		{name: "已使用外部版本", activeVersion: "external", keepActive: true},
	} {
		t.Run(tt.name, func(t *testing.T) {
			db, err := OpenSQLite(filepath.Join(t.TempDir(), "catalog.db"))
			if err != nil {
				t.Fatal(err)
			}
			t.Cleanup(func() { _ = db.Close() })
			if tt.activeVersion != "" {
				if err := Migrate(db); err != nil {
					t.Fatal(err)
				}
				// 模拟从旧内置版本启动，确保色库升级补齐表单选项。
				if _, err := db.Exec(`UPDATE app_settings SET value = CASE key WHEN 'embedded_catalog_version' THEN 'previous-embedded' ELSE ? END WHERE key IN ('embedded_catalog_version', 'catalog_version')`, tt.activeVersion); err != nil {
					t.Fatal(err)
				}
				if _, err := db.Exec(`DELETE FROM custom_options WHERE category = 'series' AND value = 'PLA Galaxy' AND parent_material = 'PLA'`); err != nil {
					t.Fatal(err)
				}
			}
			if err := Migrate(db); err != nil {
				t.Fatal(err)
			}
			var colors int
			if err := db.QueryRow(`SELECT COUNT(*) FROM catalog_colors WHERE source = 'official'`).Scan(&colors); err != nil || colors != wantColors {
				t.Fatalf("内置色库条数 = %d, error = %v, want %d", colors, err, wantColors)
			}
			var series int
			if err := db.QueryRow(`SELECT COUNT(*) FROM custom_options WHERE category = 'series' AND value = 'PLA Galaxy' AND parent_material = 'PLA'`).Scan(&series); err != nil || series != 1 {
				t.Fatalf("PLA Galaxy 选项数 = %d, error = %v", series, err)
			}
			var version string
			wantVersion := bundle.Manifest.Version
			if tt.keepActive {
				wantVersion = tt.activeVersion
			}
			if err := db.QueryRow(`SELECT value FROM app_settings WHERE key = 'catalog_version'`).Scan(&version); err != nil || version != wantVersion {
				t.Fatalf("色库版本 = %q, error = %v, want %q", version, err, wantVersion)
			}
		})
	}
}
