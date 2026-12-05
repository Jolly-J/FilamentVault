// Package repository 封装全部 SQLite 数据库读写操作。
// 文件职责：提供数据库连通性探测仓储实现，供健康检查服务调用。
// 所属模块：backend/internal/repository
// 依赖边界：仅依赖 database/sql 与 model，禁止包含业务流程编排。
package repository

import (
	"context"
	"database/sql"
)

// HealthRepository 定义健康检查所需的底层存储探测接口。
type HealthRepository interface {
	Ping(ctx context.Context) error
}

type sqliteHealthRepository struct {
	db *sql.DB
}

// NewHealthRepository 创建基于 SQLite 的健康检查仓储实例。
func NewHealthRepository(db *sql.DB) HealthRepository {
	return &sqliteHealthRepository{db: db}
}

// Ping 验证 SQLite 连接当前是否可用。
func (r *sqliteHealthRepository) Ping(ctx context.Context) error {
	return r.db.PingContext(ctx)
}
