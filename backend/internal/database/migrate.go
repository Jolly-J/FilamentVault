// Package database 负责 SQLite 连接初始化与版本化迁移。
// 文件职责：维护幂等 Schema 迁移与旧表兼容升级，确保新旧库平滑演进。
// 所属模块：backend/internal/database
// 依赖边界：仅执行 DDL 与结构迁移并调用同包 seed 初始化默认数据，禁止包含业务层逻辑。
package database

import (
	"database/sql"
	"fmt"
	"strings"

	"filament-vault/backend/internal/version"
)

// currentSchemaVersion 表示当前后端支持的数据库结构版本（v1 为原线材库，v2 加入配件库，v3 加入整盒入库回执，v4 保存配件领用与盘点）。
const currentSchemaVersion = version.SchemaVersion

// Migrate 执行核心表结构初始化、旧表结构升级与默认数据写入（完全幂等，重复启动安全）。
func Migrate(db *sql.DB) error {
	// 若检测到存在旧版表结构且版本低于目标版本，必须在开启迁移事务之前用 VACUUM INTO 生成一致性备份。
	if err := backupBeforeSchemaUpgrade(db, currentSchemaVersion); err != nil {
		return err
	}

	statements := []string{
		// 1. 耗材规格表：材质与产品系列独立存储。
		`CREATE TABLE IF NOT EXISTS filament_specs (
			id               INTEGER PRIMARY KEY AUTOINCREMENT,
			brand            TEXT    NOT NULL,
			material         TEXT    NOT NULL,
			series           TEXT    NOT NULL DEFAULT '',
			color_name       TEXT    NOT NULL,
			official_code    TEXT    NOT NULL DEFAULT '',
			color_hex        TEXT    NOT NULL DEFAULT '',
			color_family     TEXT    NOT NULL DEFAULT '其他',
			color_appearance TEXT    NOT NULL DEFAULT 'solid',
			nominal_weight_g INTEGER NOT NULL DEFAULT 1000,
			notes            TEXT    NOT NULL DEFAULT '',
			created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			updated_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		);`,
		`CREATE INDEX IF NOT EXISTS idx_filament_specs_filter ON filament_specs (material, brand, color_family);`,

		// 2. 采购批次与卷数状态表：未拆封 + 已拆封 + 已耗尽 = quantity。
		`CREATE TABLE IF NOT EXISTS purchase_batches (
			id             INTEGER PRIMARY KEY AUTOINCREMENT,
			spec_id        INTEGER NOT NULL,
			purchase_date  TEXT    NOT NULL DEFAULT '',
			channel        TEXT    NOT NULL DEFAULT '',
			quantity       INTEGER NOT NULL CHECK (quantity > 0),
			unit_price     REAL,
			currency       TEXT    NOT NULL DEFAULT 'CNY',
			packaging      TEXT    NOT NULL DEFAULT '带盘装',
			unopened_count INTEGER NOT NULL DEFAULT 0 CHECK (unopened_count >= 0),
			opened_count   INTEGER NOT NULL DEFAULT 0 CHECK (opened_count >= 0),
			depleted_count INTEGER NOT NULL DEFAULT 0 CHECK (depleted_count >= 0),
			notes          TEXT    NOT NULL DEFAULT '',
			created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			updated_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			CHECK (unopened_count + opened_count + depleted_count = quantity),
			FOREIGN KEY (spec_id) REFERENCES filament_specs(id) ON DELETE CASCADE
		);`,
		`CREATE INDEX IF NOT EXISTS idx_purchase_batches_spec ON purchase_batches (spec_id);`,
		`CREATE INDEX IF NOT EXISTS idx_purchase_batches_date ON purchase_batches (purchase_date DESC);`,

		// 3. 自定义选项字典表：支持 brand / material / series / channel 四类及来源标记。
		`CREATE TABLE IF NOT EXISTS custom_options (
			id              INTEGER PRIMARY KEY AUTOINCREMENT,
			category        TEXT    NOT NULL CHECK (category IN ('brand', 'material', 'series', 'channel')),
			value           TEXT    NOT NULL,
			parent_material TEXT    NOT NULL DEFAULT '',
			source          TEXT    NOT NULL DEFAULT 'official' CHECK (source IN ('official', 'custom')),
			sort_order      INTEGER NOT NULL DEFAULT 0,
			created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			UNIQUE (category, parent_material, value)
		);`,

		// 4. 官方及自定义耗材色库表：通过 catalog_key 与 source/user_overridden 保障同步绝不覆盖用户修改。
		`CREATE TABLE IF NOT EXISTS catalog_colors (
			id              INTEGER PRIMARY KEY AUTOINCREMENT,
			catalog_key     TEXT    NOT NULL UNIQUE,
			brand_slug      TEXT    NOT NULL,
			brand           TEXT    NOT NULL,
			material        TEXT    NOT NULL,
			series          TEXT    NOT NULL DEFAULT '',
			finish          TEXT    NOT NULL DEFAULT '',
			name            TEXT    NOT NULL,
			official_code   TEXT    NOT NULL DEFAULT '',
			hex             TEXT    NOT NULL,
			appearance      TEXT    NOT NULL DEFAULT 'solid',
			source          TEXT    NOT NULL DEFAULT 'official' CHECK (source IN ('official', 'custom')),
			user_overridden INTEGER NOT NULL DEFAULT 0,
			hidden          INTEGER NOT NULL DEFAULT 0,
			deprecated      INTEGER NOT NULL DEFAULT 0,
			updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		);`,
		`CREATE INDEX IF NOT EXISTS idx_catalog_colors_brand ON catalog_colors (brand_slug, material);`,

		// 5. 系统运行时与色库同步配置键值表。
		`CREATE TABLE IF NOT EXISTS app_settings (
			key        TEXT PRIMARY KEY,
			value      TEXT NOT NULL,
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		);`,

		// 6. 五金/配件规格档案表（v0.2.0 新增，独立于线材表，对旧表零侵入）。
		`CREATE TABLE IF NOT EXISTS accessory_items (
			id                  INTEGER PRIMARY KEY AUTOINCREMENT,
			category            TEXT    NOT NULL,
			name                TEXT    NOT NULL,
			spec_size           TEXT    NOT NULL DEFAULT '',
			material_finish     TEXT    NOT NULL DEFAULT '',
			unit                TEXT    NOT NULL DEFAULT '颗',
			quantity            INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
			low_stock_threshold INTEGER NOT NULL DEFAULT 0 CHECK (low_stock_threshold >= 0),
			location            TEXT    NOT NULL DEFAULT '',
			purchase_url        TEXT    NOT NULL DEFAULT '',
			notes               TEXT    NOT NULL DEFAULT '',
			created_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			updated_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		);`,
		`CREATE INDEX IF NOT EXISTS idx_accessory_items_category ON accessory_items (category, location);`,

		// 7. 五金/配件采购补货记录表（记录整单总价，编辑/删除历史账单不反向变动当前库存）。
		`CREATE TABLE IF NOT EXISTS accessory_batches (
			id            INTEGER PRIMARY KEY AUTOINCREMENT,
			item_id       INTEGER NOT NULL,
			purchase_date TEXT    NOT NULL DEFAULT '',
			channel       TEXT    NOT NULL DEFAULT '',
			quantity      INTEGER NOT NULL CHECK (quantity > 0),
			total_price   REAL,
			currency      TEXT    NOT NULL DEFAULT 'CNY',
			notes         TEXT    NOT NULL DEFAULT '',
			created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			FOREIGN KEY (item_id) REFERENCES accessory_items(id) ON DELETE CASCADE
		);`,
		`CREATE INDEX IF NOT EXISTS idx_accessory_batches_item ON accessory_batches (item_id);`,
		`CREATE INDEX IF NOT EXISTS idx_accessory_batches_date ON accessory_batches (purchase_date DESC);`,
		// 整盒回执独立于单件，删除某个规格不应级联删掉整盒金额。保留原始行用于重试校验。
		`CREATE TABLE IF NOT EXISTS accessory_boxes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            request_id TEXT NOT NULL UNIQUE,
            revision TEXT NOT NULL,
            receipt TEXT NOT NULL,
            priced INTEGER NOT NULL CHECK(priced IN (0,1)),
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
        );`,
		// 留存操作时的规格与单位，删除或更名不应改写历史消耗。
		`CREATE TABLE IF NOT EXISTS accessory_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          item_id INTEGER NOT NULL, name TEXT NOT NULL, spec_size TEXT NOT NULL, unit TEXT NOT NULL,
          mode TEXT NOT NULL CHECK(mode IN ('delta','set')),
          before_qty INTEGER NOT NULL CHECK(before_qty >= 0),
          after_qty INTEGER NOT NULL CHECK(after_qty >= 0),
          created_at TEXT NOT NULL, undone_at TEXT NOT NULL DEFAULT '',
          can_undo INTEGER NOT NULL DEFAULT 1 CHECK(can_undo IN (0,1))
        );`,
		`CREATE INDEX IF NOT EXISTS idx_event_undo ON accessory_events(item_id) WHERE can_undo=1;`,
		// 所有库存写入路径（包括整盒、单件补货和编辑）均使上一次撤销失效，防数量往返后误回滚。
		`CREATE TRIGGER IF NOT EXISTS invalidate_accessory_undo AFTER UPDATE OF quantity, unit ON accessory_items
         WHEN OLD.quantity<>NEW.quantity OR OLD.unit<>NEW.unit
         BEGIN UPDATE accessory_events SET can_undo=0 WHERE item_id=OLD.id AND can_undo=1; END;`,
		`CREATE TRIGGER IF NOT EXISTS remove_accessory_undo AFTER DELETE ON accessory_items
         BEGIN UPDATE accessory_events SET can_undo=0 WHERE item_id=OLD.id AND can_undo=1; END;`,
	}

	tx, err := db.Begin()
	if err != nil {
		return fmt.Errorf("开启迁移事务失败: %w", err)
	}
	defer func() {
		_ = tx.Rollback()
	}()

	for _, stmt := range statements {
		if _, err := tx.Exec(stmt); err != nil {
			return fmt.Errorf("执行建表语句失败: %w", err)
		}
	}

	if err := ensureSpecAppearanceColumn(tx); err != nil {
		return err
	}
	if err := ensureCustomOptionsSchema(tx); err != nil {
		return err
	}
	if err := seedDefaultOptions(tx); err != nil {
		return err
	}
	if err := seedEmbeddedCatalog(tx); err != nil {
		return err
	}
	if err := recordSchemaVersion(tx, currentSchemaVersion); err != nil {
		return err
	}

	if err := tx.Commit(); err != nil {
		return fmt.Errorf("提交迁移事务失败: %w", err)
	}
	return nil
}

// ensureSpecAppearanceColumn 兼容旧库：若 filament_specs 缺少 color_appearance 列则自动补齐。
func ensureSpecAppearanceColumn(tx *sql.Tx) error {
	hasCol, err := tableHasColumn(tx, "filament_specs", "color_appearance")
	if err != nil {
		return err
	}
	if !hasCol {
		if _, err := tx.Exec(`ALTER TABLE filament_specs ADD COLUMN color_appearance TEXT NOT NULL DEFAULT 'solid';`); err != nil {
			return fmt.Errorf("补齐 color_appearance 列失败: %w", err)
		}
	}
	return nil
}

// ensureCustomOptionsSchema 检测旧版 custom_options 缺少 parent_material/series 时安全重建并保留旧数据。
func ensureCustomOptionsSchema(tx *sql.Tx) error {
	hasParent, err := tableHasColumn(tx, "custom_options", "parent_material")
	if err != nil {
		return err
	}
	if hasParent {
		return nil
	}

	steps := []string{
		`ALTER TABLE custom_options RENAME TO custom_options_old;`,
		`CREATE TABLE custom_options (
			id              INTEGER PRIMARY KEY AUTOINCREMENT,
			category        TEXT    NOT NULL CHECK (category IN ('brand', 'material', 'series', 'channel')),
			value           TEXT    NOT NULL,
			parent_material TEXT    NOT NULL DEFAULT '',
			source          TEXT    NOT NULL DEFAULT 'official' CHECK (source IN ('official', 'custom')),
			sort_order      INTEGER NOT NULL DEFAULT 0,
			created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
			UNIQUE (category, parent_material, value)
		);`,
		`INSERT OR IGNORE INTO custom_options (id, category, value, parent_material, source, sort_order, created_at)
		 SELECT id, category, value, '', 'custom', sort_order, created_at FROM custom_options_old;`,
		`DROP TABLE custom_options_old;`,
	}
	for _, stmt := range steps {
		if _, err := tx.Exec(stmt); err != nil {
			return fmt.Errorf("迁移 custom_options 表结构失败: %w", err)
		}
	}
	return nil
}

func tableHasColumn(tx *sql.Tx, table, column string) (bool, error) {
	rows, err := tx.Query(fmt.Sprintf(`PRAGMA table_info(%s);`, table))
	if err != nil {
		return false, fmt.Errorf("检查表(%s)字段失败: %w", table, err)
	}
	defer rows.Close()

	for rows.Next() {
		var cid int
		var name, ctype string
		var notNull, pk int
		var dflt sql.NullString
		if err := rows.Scan(&cid, &name, &ctype, &notNull, &dflt, &pk); err != nil {
			return false, fmt.Errorf("扫描表(%s)字段信息失败: %w", table, err)
		}
		if strings.EqualFold(name, column) {
			return true, nil
		}
	}
	return false, rows.Err()
}
