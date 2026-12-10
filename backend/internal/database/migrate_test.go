// Package database 负责 SQLite 连接初始化与版本化迁移。
// 文件职责：验证 v0.1.0 老库升级至 v0.2.0 时自动备份、旧表零破坏、新表可用及重复迁移幂等性。
// 所属模块：backend/internal/database
// 依赖边界：仅使用临时目录与内存/临时 SQLite 文件，不依赖业务层。
package database

import (
	"database/sql"
	"path/filepath"
	"strings"
	"testing"
)

func TestUpgradeFromV1PreservesDataAndCreatesBackup(t *testing.T) {
	dir := t.TempDir()
	dbPath := filepath.Join(dir, "filament_vault.db")

	db, err := OpenSQLite(dbPath)
	if err != nil {
		t.Fatalf("打开临时数据库失败: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })

	// 构造一份真实的 v0.1.0 结构与用户业务数据（无 schema_version 记录）。
	v1Stmts := []string{
		`CREATE TABLE filament_specs (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			brand TEXT NOT NULL,
			material TEXT NOT NULL,
			series TEXT NOT NULL DEFAULT '',
			color_name TEXT NOT NULL,
			official_code TEXT NOT NULL DEFAULT '',
			color_hex TEXT NOT NULL DEFAULT '',
			color_family TEXT NOT NULL DEFAULT '其他',
			color_appearance TEXT NOT NULL DEFAULT 'solid',
			nominal_weight_g INTEGER NOT NULL DEFAULT 1000,
			notes TEXT NOT NULL DEFAULT '',
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		);`,
		`CREATE TABLE purchase_batches (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			spec_id INTEGER NOT NULL,
			purchase_date TEXT NOT NULL DEFAULT '',
			channel TEXT NOT NULL DEFAULT '',
			quantity INTEGER NOT NULL CHECK (quantity > 0),
			unit_price REAL,
			currency TEXT NOT NULL DEFAULT 'CNY',
			packaging TEXT NOT NULL DEFAULT '带盘装',
			unopened_count INTEGER NOT NULL DEFAULT 0 CHECK (unopened_count >= 0),
			opened_count INTEGER NOT NULL DEFAULT 0 CHECK (opened_count >= 0),
			depleted_count INTEGER NOT NULL DEFAULT 0 CHECK (depleted_count >= 0),
			notes TEXT NOT NULL DEFAULT '',
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			CHECK (unopened_count + opened_count + depleted_count = quantity),
			FOREIGN KEY (spec_id) REFERENCES filament_specs(id) ON DELETE CASCADE
		);`,
		`CREATE TABLE custom_options (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			category TEXT NOT NULL CHECK (category IN ('brand', 'material', 'series', 'channel')),
			value TEXT NOT NULL,
			parent_material TEXT NOT NULL DEFAULT '',
			source TEXT NOT NULL DEFAULT 'official' CHECK (source IN ('official', 'custom')),
			sort_order INTEGER NOT NULL DEFAULT 0,
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			UNIQUE (category, parent_material, value)
		);`,
		`CREATE TABLE catalog_colors (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			catalog_key TEXT NOT NULL UNIQUE,
			brand_slug TEXT NOT NULL,
			brand TEXT NOT NULL,
			material TEXT NOT NULL,
			series TEXT NOT NULL DEFAULT '',
			finish TEXT NOT NULL DEFAULT '',
			name TEXT NOT NULL,
			official_code TEXT NOT NULL DEFAULT '',
			hex TEXT NOT NULL,
			appearance TEXT NOT NULL DEFAULT 'solid',
			source TEXT NOT NULL DEFAULT 'official' CHECK (source IN ('official', 'custom')),
			user_overridden INTEGER NOT NULL DEFAULT 0,
			hidden INTEGER NOT NULL DEFAULT 0,
			deprecated INTEGER NOT NULL DEFAULT 0,
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		);`,
		`CREATE TABLE app_settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL,
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		);`,
		`INSERT INTO filament_specs (id, brand, material, series, color_name, color_hex, color_family, notes)
		 VALUES (1, 'Bambu Lab', 'PLA', 'PLA Basic', '玉石白', '#FFFFFF', '白色系', '老库珍贵数据');`,
		`INSERT INTO purchase_batches (id, spec_id, purchase_date, channel, quantity, unit_price, unopened_count, opened_count, depleted_count)
		 VALUES (1, 1, '2026-10-01', '拓竹官方商城', 2, 99.0, 1, 1, 0);`,
		`INSERT INTO custom_options (category, value, parent_material, source, sort_order)
		 VALUES ('brand', '我的定制品牌', '', 'custom', 999);`,
		`INSERT INTO catalog_colors (catalog_key, brand_slug, brand, material, series, name, hex, source, user_overridden)
		 VALUES ('bambu-lab:jade-white', 'bambu-lab', 'Bambu Lab', 'PLA', 'PLA Basic', '自定义玉石白', '#FEFEFE', 'official', 1);`,
		`INSERT INTO app_settings (key, value) VALUES ('lan_access_enabled', '1');`,
	}
	for _, stmt := range v1Stmts {
		if _, err := db.Exec(stmt); err != nil {
			t.Fatalf("写入 v1 模拟数据失败: %v", err)
		}
	}

	// 执行 v2 迁移。
	if err := Migrate(db); err != nil {
		t.Fatalf("v1 -> v2 迁移失败: %v", err)
	}

	// 1. 校验同目录是否生成了可读取的一致性备份。
	backups, err := filepath.Glob(dbPath + ".bak-v1-*")
	if err != nil || len(backups) != 1 {
		t.Fatalf("期望生成 1 个 v1 备份文件，实际=%v, err=%v", backups, err)
	}
	bakDB, err := sql.Open("sqlite", backups[0])
	if err != nil {
		t.Fatalf("打开备份库失败: %v", err)
	}
	defer func() { _ = bakDB.Close() }()
	var bakColor string
	if err := bakDB.QueryRow(`SELECT color_name FROM filament_specs WHERE id = 1`).Scan(&bakColor); err != nil || bakColor != "玉石白" {
		t.Fatalf("备份库数据校验失败: color=%q, err=%v", bakColor, err)
	}

	// 2. 校验现有 5 张表数据 100% 原样保留。
	var notes, customBrand, overriddenName, lanVal, schemaVer string
	var unitPrice float64
	if err := db.QueryRow(`SELECT notes FROM filament_specs WHERE id = 1`).Scan(&notes); err != nil || notes != "老库珍贵数据" {
		t.Fatalf("filament_specs 数据受损: %q, err=%v", notes, err)
	}
	if err := db.QueryRow(`SELECT unit_price FROM purchase_batches WHERE id = 1`).Scan(&unitPrice); err != nil || unitPrice != 99.0 {
		t.Fatalf("purchase_batches 数据受损: %v, err=%v", unitPrice, err)
	}
	if err := db.QueryRow(`SELECT value FROM custom_options WHERE source = 'custom' AND value = '我的定制品牌'`).Scan(&customBrand); err != nil || customBrand != "我的定制品牌" {
		t.Fatalf("custom_options 自定义项受损: %q, err=%v", customBrand, err)
	}
	if err := db.QueryRow(`SELECT name FROM catalog_colors WHERE catalog_key = 'bambu-lab:jade-white'`).Scan(&overriddenName); err != nil || overriddenName != "自定义玉石白" {
		t.Fatalf("catalog_colors 用户覆写项受损: %q, err=%v", overriddenName, err)
	}
	if err := db.QueryRow(`SELECT value FROM app_settings WHERE key = 'lan_access_enabled'`).Scan(&lanVal); err != nil || lanVal != "1" {
		t.Fatalf("app_settings 受损: %q, err=%v", lanVal, err)
	}
	if err := db.QueryRow(`SELECT value FROM app_settings WHERE key = 'schema_version'`).Scan(&schemaVer); err != nil || schemaVer != "2" {
		t.Fatalf("schema_version = %q, err=%v, want 2", schemaVer, err)
	}

	// 3. 校验新表与外键级联删除可用。
	res, err := db.Exec(`INSERT INTO accessory_items (category, name, spec_size, quantity) VALUES ('螺丝与紧固件', '杯头螺丝', 'M3×10', 50)`)
	if err != nil {
		t.Fatalf("写入 accessory_items 失败: %v", err)
	}
	itemID, _ := res.LastInsertId()
	if _, err := db.Exec(`INSERT INTO accessory_batches (item_id, purchase_date, quantity, total_price) VALUES (?, '2026-12-10', 50, 8.8)`, itemID); err != nil {
		t.Fatalf("写入 accessory_batches 失败: %v", err)
	}
	if _, err := db.Exec(`DELETE FROM accessory_items WHERE id = ?`, itemID); err != nil {
		t.Fatalf("删除 accessory_items 失败: %v", err)
	}
	var batchCount int
	if err := db.QueryRow(`SELECT COUNT(1) FROM accessory_batches WHERE item_id = ?`, itemID).Scan(&batchCount); err != nil || batchCount != 0 {
		t.Fatalf("外键级联删除失败，剩余批次=%d, err=%v", batchCount, err)
	}

	// 4. 校验重复调用 Migrate 完全幂等，不重复备份。
	if err := Migrate(db); err != nil {
		t.Fatalf("重复 Migrate 失败: %v", err)
	}
	backupsAfter, err := filepath.Glob(dbPath + ".bak-v1-*")
	if err != nil || len(backupsAfter) != 1 || !strings.HasPrefix(backupsAfter[0], dbPath+".bak-v1-") {
		t.Fatalf("重复迁移不应产生多余备份: %v, err=%v", backupsAfter, err)
	}
}
