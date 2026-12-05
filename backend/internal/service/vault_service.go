// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：封装耗材规格、采购批次、库存流转（拆封/耗尽）与字典选项校验逻辑。
// 所属模块：backend/internal/service
// 依赖边界：禁止引入 Gin 或 HTTP 上下文对象，通过 repository 接口读写数据。
package service

import (
	"context"
	"errors"
	"strings"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
)

var ErrInvalidInput = errors.New("请求参数校验不通过")

// VaultService 定义耗材与采购库存核心业务接口。
type VaultService interface {
	GetSnapshot(ctx context.Context) (model.VaultSnapshot, error)
	CreateSpecWithBatch(ctx context.Context, req model.CreateFilamentRequest) (int64, model.VaultSnapshot, error)
	UpdateSpec(ctx context.Context, specID int64, req model.UpdateSpecRequest) (model.VaultSnapshot, error)
	AddBatch(ctx context.Context, req model.AddBatchRequest) (model.VaultSnapshot, error)
	UpdateBatch(ctx context.Context, batchID int64, req model.UpdateBatchRequest) (model.VaultSnapshot, error)
	DeleteBatch(ctx context.Context, batchID int64) (model.VaultSnapshot, error)
	OpenOneSpool(ctx context.Context, specID int64) (model.VaultSnapshot, error)
	DepleteOneSpool(ctx context.Context, specID int64) (model.VaultSnapshot, error)
	MarkSpecsDepleted(ctx context.Context, specIDs []int64) (model.VaultSnapshot, error)
	DeleteSpecs(ctx context.Context, specIDs []int64) (model.VaultSnapshot, error)
	AddOption(ctx context.Context, req model.CreateOptionRequest) (model.VaultSnapshot, error)
	DeleteOption(ctx context.Context, optionID int64) (model.VaultSnapshot, error)
}

type vaultService struct {
	repo repository.VaultRepository
}

// NewVaultService 创建耗材库业务服务实例。
func NewVaultService(repo repository.VaultRepository) VaultService {
	return &vaultService{repo: repo}
}

func (s *vaultService) GetSnapshot(ctx context.Context) (model.VaultSnapshot, error) {
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) CreateSpecWithBatch(ctx context.Context, req model.CreateFilamentRequest) (int64, model.VaultSnapshot, error) {
	req.Brand = strings.TrimSpace(req.Brand)
	req.Material = strings.TrimSpace(req.Material)
	req.Series = strings.TrimSpace(req.Series)
	req.ColorName = strings.TrimSpace(req.ColorName)
	req.OfficialCode = strings.TrimSpace(req.OfficialCode)
	req.ColorHex = normalizeHex(req.ColorHex)
	req.ColorFamily = strings.TrimSpace(req.ColorFamily)
	req.ColorAppearance = normalizeAppearance(req.ColorAppearance, req.ColorFamily)
	if req.NominalWeightG <= 0 {
		req.NominalWeightG = 1000
	}
	if strings.TrimSpace(req.Packaging) == "" {
		req.Packaging = "带盘装"
	}
	if req.InitialStatus != "opened" {
		req.InitialStatus = "unopened"
	}
	if req.Brand == "" || req.Material == "" || req.ColorName == "" || req.ColorHex == "" || req.Quantity < 1 {
		return 0, model.VaultSnapshot{}, ErrInvalidInput
	}

	specID, err := s.repo.CreateSpecWithBatch(ctx, req)
	if err != nil {
		return 0, model.VaultSnapshot{}, err
	}
	snap, err := s.repo.GetSnapshot(ctx)
	return specID, snap, err
}

func (s *vaultService) UpdateSpec(ctx context.Context, specID int64, req model.UpdateSpecRequest) (model.VaultSnapshot, error) {
	req.Brand = strings.TrimSpace(req.Brand)
	req.Material = strings.TrimSpace(req.Material)
	req.Series = strings.TrimSpace(req.Series)
	req.ColorName = strings.TrimSpace(req.ColorName)
	req.OfficialCode = strings.TrimSpace(req.OfficialCode)
	req.ColorHex = normalizeHex(req.ColorHex)
	req.ColorFamily = strings.TrimSpace(req.ColorFamily)
	req.ColorAppearance = normalizeAppearance(req.ColorAppearance, req.ColorFamily)
	if req.NominalWeightG <= 0 {
		req.NominalWeightG = 1000
	}
	if specID <= 0 || req.Brand == "" || req.Material == "" || req.ColorName == "" || req.ColorHex == "" {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.UpdateSpec(ctx, specID, req); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) AddBatch(ctx context.Context, req model.AddBatchRequest) (model.VaultSnapshot, error) {
	if req.SpecID <= 0 || req.Quantity < 1 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if strings.TrimSpace(req.Packaging) == "" {
		req.Packaging = "带盘装"
	}
	if req.InitialStatus != "opened" {
		req.InitialStatus = "unopened"
	}
	if err := s.repo.AddBatch(ctx, req); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) UpdateBatch(ctx context.Context, batchID int64, req model.UpdateBatchRequest) (model.VaultSnapshot, error) {
	total := req.UnopenedCount + req.OpenedCount + req.DepletedCount
	if batchID <= 0 || req.UnopenedCount < 0 || req.OpenedCount < 0 || req.DepletedCount < 0 || total < 1 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if strings.TrimSpace(req.Packaging) == "" {
		req.Packaging = "带盘装"
	}
	if err := s.repo.UpdateBatch(ctx, batchID, req); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) DeleteBatch(ctx context.Context, batchID int64) (model.VaultSnapshot, error) {
	if batchID <= 0 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.DeleteBatch(ctx, batchID); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) OpenOneSpool(ctx context.Context, specID int64) (model.VaultSnapshot, error) {
	if specID <= 0 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.OpenOneSpool(ctx, specID); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) DepleteOneSpool(ctx context.Context, specID int64) (model.VaultSnapshot, error) {
	if specID <= 0 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.DepleteOneSpool(ctx, specID); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) MarkSpecsDepleted(ctx context.Context, specIDs []int64) (model.VaultSnapshot, error) {
	if len(specIDs) == 0 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.MarkSpecsDepleted(ctx, specIDs); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) DeleteSpecs(ctx context.Context, specIDs []int64) (model.VaultSnapshot, error) {
	if len(specIDs) == 0 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.DeleteSpecs(ctx, specIDs); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) AddOption(ctx context.Context, req model.CreateOptionRequest) (model.VaultSnapshot, error) {
	req.Value = strings.TrimSpace(req.Value)
	req.ParentMaterial = strings.TrimSpace(req.ParentMaterial)
	switch req.Category {
	case model.OptionCategoryBrand, model.OptionCategoryMaterial, model.OptionCategorySeries, model.OptionCategoryChannel:
	default:
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if req.Value == "" || (req.Category == model.OptionCategorySeries && req.ParentMaterial == "") {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.AddOption(ctx, req); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *vaultService) DeleteOption(ctx context.Context, optionID int64) (model.VaultSnapshot, error) {
	if optionID <= 0 {
		return model.VaultSnapshot{}, ErrInvalidInput
	}
	if err := s.repo.DeleteOption(ctx, optionID); err != nil {
		return model.VaultSnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func normalizeHex(hex string) string {
	trimmed := strings.ToUpper(strings.TrimSpace(hex))
	if len(trimmed) == 7 && strings.HasPrefix(trimmed, "#") {
		return trimmed
	}
	return ""
}

func normalizeAppearance(app, colorFamily string) string {
	switch strings.TrimSpace(app) {
	case "solid", "matte", "transparent", "silk", "multicolor":
		return strings.TrimSpace(app)
	default:
		if strings.Contains(colorFamily, "透明") {
			return "transparent"
		}
		return "solid"
	}
}
