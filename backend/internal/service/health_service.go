// Package service 承载系统核心业务逻辑与跨表事务编排。
// 文件职责：组装服务健康状态信息，并检测底层 SQLite 数据库连通性。
// 所属模块：backend/internal/service
// 依赖边界：仅依赖 repository 与 model，严禁引入 HTTP/Gin 上下文。
package service

import (
	"context"
	"time"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
)

// AppVersion 为当前后端服务与 API 对外报告的语义化版本号。
const AppVersion = "0.2.0"

// HealthService 定义系统健康检查服务接口。
type HealthService interface {
	Check(ctx context.Context) (model.HealthStatus, error)
}

type healthService struct {
	repo repository.HealthRepository
}

// NewHealthService 创建健康检查业务服务实例。
func NewHealthService(repo repository.HealthRepository) HealthService {
	return &healthService{repo: repo}
}

// Check 探测数据库状态并返回当前服务运行快照。
func (s *healthService) Check(ctx context.Context) (model.HealthStatus, error) {
	status := model.HealthStatus{
		AppName:   "耗材库",
		Version:   AppVersion,
		Status:    "ok",
		Database:  "connected",
		Timestamp: time.Now().Format(time.RFC3339),
	}

	if err := s.repo.Ping(ctx); err != nil {
		status.Status = "degraded"
		status.Database = "disconnected"
		return status, err
	}
	return status, nil
}
