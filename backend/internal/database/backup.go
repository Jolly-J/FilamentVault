// Package database 负责 SQLite 连接初始化与版本化迁移。
// 文件职责：在数据库结构升级前自动生成一致性单文件备份并维护 schema_version。
// 所属模块：backend/internal/database
// 依赖边界：仅执行底层 SQLite 备份与版本读写，禁止包含业务层逻辑。
package database

import (
	"database/sql"
	"fmt"
	"strconv"
	"strings"
	"time"
)

// backupBeforeSchemaUpgrade 在执行任何结构升级前，对尚未升级的老库用 VACUUM INTO 生成完整单文件备份。
func backupBeforeSchemaUpgrade(db *sql.DB, targetVersion int) error {
	var specsTableCount int
	if err := db.QueryRow(
		`SELECT COUNT(1) FROM sqlite_master WHERE type = 'table' AND name = 'filament_specs';`,
	).Scan(&specsTableCount); err != nil {
		return fmt.Errorf("检查旧库表结构失败: %w", err)
	}
	if specsTableCount == 0 {
		// 全新空库无需生成升级前备份。
		return nil
	}

	var settingsTableCount int
	if err := db.QueryRow(
		`SELECT COUNT(1) FROM sqlite_master WHERE type = 'table' AND name = 'app_settings';`,
	).Scan(&settingsTableCount); err != nil {
		return fmt.Errorf("检查配置表失败: %w", err)
	}

	currentVer := 1
	if settingsTableCount > 0 {
		var rawVer string
		if err := db.QueryRow(`SELECT value FROM app_settings WHERE key = 'schema_version';`).Scan(&rawVer); err == nil {
			if parsed, convErr := strconv.Atoi(strings.TrimSpace(rawVer)); convErr == nil && parsed > 0 {
				currentVer = parsed
			}
		}
	}
	if currentVer >= targetVersion {
		return nil
	}

	dbPath, err := resolveMainDBFilePath(db)
	if err != nil {
		return err
	}
	if dbPath == "" {
		return nil
	}

	backupPath := fmt.Sprintf("%s.bak-v%d-%s", dbPath, currentVer, time.Now().Format("20060102-150405"))
	escapedPath := strings.ReplaceAll(backupPath, "'", "''")
	if _, err := db.Exec(fmt.Sprintf(`VACUUM INTO '%s';`, escapedPath)); err != nil {
		return fmt.Errorf("升级前自动备份数据库(%s)失败: %w", backupPath, err)
	}
	return nil
}

// resolveMainDBFilePath 通过 PRAGMA database_list 获取 main 数据库物理路径，内存库返回空字符串。
func resolveMainDBFilePath(db *sql.DB) (string, error) {
	rows, err := db.Query(`PRAGMA database_list;`)
	if err != nil {
		return "", fmt.Errorf("获取数据库文件路径失败: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var seq int
		var name, file string
		if err := rows.Scan(&seq, &name, &file); err != nil {
			return "", fmt.Errorf("解析数据库文件列表失败: %w", err)
		}
		if name == "main" {
			return strings.TrimSpace(file), nil
		}
	}
	return "", rows.Err()
}

// recordSchemaVersion 在迁移事务内持久化当前数据库结构版本号。
func recordSchemaVersion(tx *sql.Tx, version int) error {
	now := time.Now().UTC().Format(time.RFC3339)
	if _, err := tx.Exec(`
		INSERT INTO app_settings (key, value, updated_at) VALUES ('schema_version', ?, ?)
		ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
	`, strconv.Itoa(version), now); err != nil {
		return fmt.Errorf("记录数据库结构版本失败: %w", err)
	}
	return nil
}
