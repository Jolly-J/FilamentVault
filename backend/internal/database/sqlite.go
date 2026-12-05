// Package database 负责 SQLite 连接初始化与版本化迁移。
// 文件职责：打开纯 Go SQLite 数据库连接，自动创建父目录并应用 WAL 与外键 PRAGMA。
// 所属模块：backend/internal/database
// 依赖边界：仅依赖 database/sql 与 modernc.org/sqlite，禁止编写业务查询。
package database

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite" // 注册纯 Go SQLite 驱动，避免 CGO 依赖以支持交叉编译
)

// OpenSQLite 打开指定路径的 SQLite 文件并完成连接参数与 PRAGMA 初始化。
func OpenSQLite(dbPath string) (*sql.DB, error) {
	// 确保 NAS 挂载卷或本地开发目录存在，避免首次启动因父目录缺失失败。
	if dir := filepath.Dir(dbPath); dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return nil, fmt.Errorf("创建数据库目录失败: %w", err)
		}
	}

	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, fmt.Errorf("打开 SQLite 失败: %w", err)
	}

	// SQLite 单写多读特性下将连接池限制为 1，彻底避免并发写入触发 SQLITE_BUSY。
	db.SetMaxOpenConns(1)
	db.SetMaxIdleConns(1)

	// 依次开启 WAL 模式、外键约束与忙等待超时，提升断电安全与多端读取响应。
	pragmas := []string{
		"PRAGMA journal_mode = WAL;",
		"PRAGMA synchronous = NORMAL;",
		"PRAGMA foreign_keys = ON;",
		"PRAGMA busy_timeout = 5000;",
	}
	for _, stmt := range pragmas {
		if _, err := db.Exec(stmt); err != nil {
			_ = db.Close()
			return nil, fmt.Errorf("执行 SQLite PRAGMA(%s) 失败: %w", stmt, err)
		}
	}

	if err := db.Ping(); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("验证 SQLite 连通性失败: %w", err)
	}

	return db, nil
}
