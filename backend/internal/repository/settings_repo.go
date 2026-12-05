// Package repository 封装全部 SQLite 数据库读写操作与事务执行细节。
// 文件职责：读写系统运行时配置与色库同步状态键值表（app_settings）。
// 所属模块：backend/internal/repository
// 依赖边界：仅执行参数化 SQL，严禁编写业务规则编排。
package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

// SettingsRepository 定义键值配置存储接口。
type SettingsRepository interface {
	Get(ctx context.Context, key string) (string, error)
	Set(ctx context.Context, key, value string) error
}

type settingsRepo struct {
	db *sql.DB
}

// NewSettingsRepository 创建系统配置仓储实例。
func NewSettingsRepository(db *sql.DB) SettingsRepository {
	return &settingsRepo{db: db}
}

func (r *settingsRepo) Get(ctx context.Context, key string) (string, error) {
	var val string
	err := r.db.QueryRowContext(ctx, `SELECT value FROM app_settings WHERE key = ?`, key).Scan(&val)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	if err != nil {
		return "", fmt.Errorf("读取配置(%s)失败: %w", key, err)
	}
	return val, nil
}

func (r *settingsRepo) Set(ctx context.Context, key, value string) error {
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
		ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
	`, key, value, now)
	if err != nil {
		return fmt.Errorf("保存配置(%s)失败: %w", key, err)
	}
	return nil
}
