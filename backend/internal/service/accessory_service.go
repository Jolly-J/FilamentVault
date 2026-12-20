// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：封装五金/配件规格、库存领用/盘点、补货入库及账单维护校验逻辑。
// 所属模块：backend/internal/service
// 依赖边界：禁止引入 Gin 或 HTTP 上下文对象，通过 AccessoryRepository 读写数据。
package service

import (
	"context"
	"strings"
	"time"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
)

// AccessoryService 定义配件库业务服务接口。
type AccessoryService interface {
	PreviewBox(context.Context, model.BoxInput) (model.BoxPlan, error)
	CommitBox(context.Context, model.BoxPlan) (model.BoxPlan, error)
	GetSnapshot(ctx context.Context) (model.AccessorySnapshot, error)
	CreateItem(ctx context.Context, req model.CreateAccessoryRequest) (int64, model.AccessorySnapshot, error)
	UpdateItem(ctx context.Context, itemID int64, req model.UpdateAccessoryRequest) (model.AccessorySnapshot, error)
	UndoStock(ctx context.Context, eventID int64) (model.AccessorySnapshot, error)
	AdjustStock(ctx context.Context, itemID int64, req model.AdjustAccessoryStockRequest) (model.AccessorySnapshot, error)
	DeleteItems(ctx context.Context, itemIDs []int64) (model.AccessorySnapshot, error)
	AddBatch(ctx context.Context, req model.AddAccessoryBatchRequest) (model.AccessorySnapshot, error)
	UpdateBatch(ctx context.Context, batchID int64, req model.UpdateAccessoryBatchRequest) (model.AccessorySnapshot, error)
	DeleteBatch(ctx context.Context, batchID int64) (model.AccessorySnapshot, error)
}

type accessoryService struct {
	repo repository.AccessoryRepository
}

// NewAccessoryService 创建配件库业务服务实例。
func NewAccessoryService(repo repository.AccessoryRepository) AccessoryService {
	return &accessoryService{repo: repo}
}

func (s *accessoryService) GetSnapshot(ctx context.Context) (model.AccessorySnapshot, error) {
	return s.repo.GetSnapshot(ctx)
}

func (s *accessoryService) CreateItem(ctx context.Context, req model.CreateAccessoryRequest) (int64, model.AccessorySnapshot, error) {
	req.Category = strings.TrimSpace(req.Category)
	req.Name = strings.TrimSpace(req.Name)
	req.SpecSize = strings.TrimSpace(req.SpecSize)
	req.MaterialFinish = strings.TrimSpace(req.MaterialFinish)
	req.Unit = normalizeAccessoryUnit(req.Unit)
	req.Location = strings.TrimSpace(req.Location)
	req.PurchaseURL = strings.TrimSpace(req.PurchaseURL)
	req.Notes = strings.TrimSpace(req.Notes)
	req.Channel = strings.TrimSpace(req.Channel)
	req.BatchNotes = strings.TrimSpace(req.BatchNotes)
	req.PurchaseDate = normalizePurchaseDate(req.PurchaseDate)

	if req.Category == "" || req.Name == "" || req.Quantity < 0 || req.LowStockThreshold < 0 {
		return 0, model.AccessorySnapshot{}, ErrInvalidInput
	}
	if req.TotalPrice != nil && *req.TotalPrice < 0 {
		return 0, model.AccessorySnapshot{}, ErrInvalidInput
	}
	if req.RecordPurchase {
		if req.PurchaseQuantity <= 0 {
			req.PurchaseQuantity = req.Quantity
		}
		if req.PurchaseQuantity <= 0 {
			return 0, model.AccessorySnapshot{}, ErrInvalidInput
		}
	}

	itemID, err := s.repo.CreateItem(ctx, req)
	if err != nil {
		return 0, model.AccessorySnapshot{}, err
	}
	snap, err := s.repo.GetSnapshot(ctx)
	return itemID, snap, err
}

func (s *accessoryService) UpdateItem(ctx context.Context, itemID int64, req model.UpdateAccessoryRequest) (model.AccessorySnapshot, error) {
	req.Category = strings.TrimSpace(req.Category)
	req.Name = strings.TrimSpace(req.Name)
	req.SpecSize = strings.TrimSpace(req.SpecSize)
	req.MaterialFinish = strings.TrimSpace(req.MaterialFinish)
	req.Unit = normalizeAccessoryUnit(req.Unit)
	req.Location = strings.TrimSpace(req.Location)
	req.PurchaseURL = strings.TrimSpace(req.PurchaseURL)
	req.Notes = strings.TrimSpace(req.Notes)

	if itemID <= 0 || req.Category == "" || req.Name == "" || req.Quantity < 0 || req.LowStockThreshold < 0 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if err := s.repo.UpdateItem(ctx, itemID, req); err != nil {
		return model.AccessorySnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

// UndoStock 仅撤销仍有效的最近一次库存操作，禁止覆盖后续盘点或补货。
func (s *accessoryService) UndoStock(ctx context.Context, eventID int64) (model.AccessorySnapshot, error) {
	if eventID <= 0 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if err := s.repo.UndoStock(ctx, eventID); err != nil {
		return model.AccessorySnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

// AdjustStock 返回本次变更的唯一编号，避免并发操作时撤销其他人的领用。
func (s *accessoryService) AdjustStock(ctx context.Context, itemID int64, req model.AdjustAccessoryStockRequest) (model.AccessorySnapshot, error) {
	mode := strings.TrimSpace(req.Mode)
	if itemID <= 0 || (mode != "delta" && mode != "set") {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if mode == "set" && req.Quantity < 0 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	id, err := s.repo.AdjustStock(ctx, itemID, mode, req.Delta, req.Quantity)
	if err != nil {
		return model.AccessorySnapshot{}, err
	}
	snap, err := s.repo.GetSnapshot(ctx)
	snap.AdjustmentID = id
	return snap, err
}

func (s *accessoryService) DeleteItems(ctx context.Context, itemIDs []int64) (model.AccessorySnapshot, error) {
	cleanIDs := dedupePositiveIDs(itemIDs)
	if len(cleanIDs) == 0 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if err := s.repo.DeleteItems(ctx, cleanIDs); err != nil {
		return model.AccessorySnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *accessoryService) AddBatch(ctx context.Context, req model.AddAccessoryBatchRequest) (model.AccessorySnapshot, error) {
	req.Channel = strings.TrimSpace(req.Channel)
	req.Notes = strings.TrimSpace(req.Notes)
	req.PurchaseDate = normalizePurchaseDate(req.PurchaseDate)

	if req.ItemID <= 0 || req.Quantity < 1 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if req.TotalPrice != nil && *req.TotalPrice < 0 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if err := s.repo.AddBatch(ctx, req); err != nil {
		return model.AccessorySnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *accessoryService) UpdateBatch(ctx context.Context, batchID int64, req model.UpdateAccessoryBatchRequest) (model.AccessorySnapshot, error) {
	req.Channel = strings.TrimSpace(req.Channel)
	req.Notes = strings.TrimSpace(req.Notes)
	req.PurchaseDate = normalizePurchaseDate(req.PurchaseDate)

	if batchID <= 0 || req.Quantity < 1 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if req.TotalPrice != nil && *req.TotalPrice < 0 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if err := s.repo.UpdateBatch(ctx, batchID, req); err != nil {
		return model.AccessorySnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func (s *accessoryService) DeleteBatch(ctx context.Context, batchID int64) (model.AccessorySnapshot, error) {
	if batchID <= 0 {
		return model.AccessorySnapshot{}, ErrInvalidInput
	}
	if err := s.repo.DeleteBatch(ctx, batchID); err != nil {
		return model.AccessorySnapshot{}, err
	}
	return s.repo.GetSnapshot(ctx)
}

func normalizeAccessoryUnit(raw string) string {
	unit := strings.TrimSpace(raw)
	if unit == "" {
		return "颗"
	}
	return unit
}

func normalizePurchaseDate(raw string) string {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return time.Now().Format("2006-01-02")
	}
	return trimmed
}

func dedupePositiveIDs(ids []int64) []int64 {
	seen := make(map[int64]struct{}, len(ids))
	result := make([]int64, 0, len(ids))
	for _, id := range ids {
		if id > 0 {
			if _, ok := seen[id]; !ok {
				seen[id] = struct{}{}
				result = append(result, id)
			}
		}
	}
	return result
}
