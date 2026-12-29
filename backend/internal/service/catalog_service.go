// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：封装多品牌标准色库状态汇总、远程检查/无损同步、本地导入导出与自定义颜色维护。
// 所属模块：backend/internal/service
// 依赖边界：通过 CatalogRepository 与 SettingsRepository 持久化，远程同步调用同包 catalog_fetch.go。
package service

import (
	"context"
	"errors"
	"sort"
	"strings"
	"time"

	"filament-vault/backend/internal/catalogdata"
	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
)

const DefaultCatalogSourceURL = "https://cdn.jsdelivr.net/gh/Jolly-J/FilamentVault@main/catalog/manifest.json"

// CatalogService 定义官方色库同步与自定义维护接口。
type CatalogService interface {
	GetState(ctx context.Context) (model.CatalogState, error)
	CheckRemoteUpdate(ctx context.Context, sourceURL string) (model.CatalogSyncPreview, error)
	ApplyRemoteSync(ctx context.Context, sourceURL string) (model.CatalogSyncResult, error)
	ImportBundle(ctx context.Context, bundle model.CatalogBundle) (model.CatalogSyncResult, error)
	ExportBundle(ctx context.Context, includeCustom bool) (model.CatalogBundle, error)
	CreateCustomColor(ctx context.Context, req model.CreateCatalogColorRequest) (model.CatalogColor, error)
	CreateCustomColors(ctx context.Context, items []model.CreateCatalogColorRequest) ([]model.CatalogColor, error)
	UpdateColor(ctx context.Context, id int64, req model.UpdateCatalogColorRequest) error
	DeleteOrHideColor(ctx context.Context, id int64) error
	RestoreOfficialDefaults(ctx context.Context) (model.CatalogState, error)
}

type catalogService struct {
	repo     repository.CatalogRepository
	settings repository.SettingsRepository
	fetcher  func(ctx context.Context, sourceURL string) (model.CatalogBundle, error)
}

// NewCatalogService 创建色库业务服务实例。
func NewCatalogService(repo repository.CatalogRepository, settings repository.SettingsRepository) CatalogService {
	return &catalogService{
		repo:     repo,
		settings: settings,
		fetcher:  fetchRemoteCatalogBundle,
	}
}

func (s *catalogService) GetState(ctx context.Context) (model.CatalogState, error) {
	colors, err := s.repo.ListColors(ctx, true)
	if err != nil {
		return model.CatalogState{}, err
	}

	version, _ := s.settings.Get(ctx, "catalog_version")
	if version == "" {
		version, _ = s.settings.Get(ctx, "embedded_catalog_version")
	}
	sourceURL, _ := s.settings.Get(ctx, "catalog_source_url")
	if sourceURL == "" {
		sourceURL = DefaultCatalogSourceURL
	}
	lastSynced, _ := s.settings.Get(ctx, "catalog_synced_at")

	summaryMap := make(map[string]*model.CatalogBrandSummary)
	for _, c := range colors {
		sum, ok := summaryMap[c.BrandSlug]
		if !ok {
			sum = &model.CatalogBrandSummary{BrandSlug: c.BrandSlug, Brand: c.Brand}
			summaryMap[c.BrandSlug] = sum
		}
		if c.Source == "custom" {
			sum.CustomCount++
		} else {
			sum.OfficialCount++
		}
		if !c.Hidden && !c.Deprecated {
			sum.VisibleCount++
		}
	}

	summaries := make([]model.CatalogBrandSummary, 0, len(summaryMap))
	for _, sum := range summaryMap {
		summaries = append(summaries, *sum)
	}
	sort.Slice(summaries, func(i, j int) bool {
		return summaries[i].Brand < summaries[j].Brand
	})

	return model.CatalogState{
		Version:    version,
		SourceURL:  sourceURL,
		LastSynced: lastSynced,
		Summaries:  summaries,
		Colors:     colors,
	}, nil
}

func (s *catalogService) CheckRemoteUpdate(ctx context.Context, sourceURL string) (model.CatalogSyncPreview, error) {
	resolvedURL := s.resolveSourceURL(ctx, sourceURL)
	bundle, err := s.fetcher(ctx, resolvedURL)
	if err != nil {
		return model.CatalogSyncPreview{}, err
	}
	curVer, _ := s.settings.Get(ctx, "catalog_version")
	return s.repo.PreviewOfficialMerge(ctx, bundle, curVer)
}

func (s *catalogService) ApplyRemoteSync(ctx context.Context, sourceURL string) (model.CatalogSyncResult, error) {
	resolvedURL := s.resolveSourceURL(ctx, sourceURL)
	bundle, err := s.fetcher(ctx, resolvedURL)
	if err != nil {
		return model.CatalogSyncResult{}, err
	}
	curVer, _ := s.settings.Get(ctx, "catalog_version")
	preview, err := s.repo.ApplyOfficialMerge(ctx, bundle, curVer)
	if err != nil {
		return model.CatalogSyncResult{}, err
	}

	now := time.Now().UTC().Format(time.RFC3339)
	_ = s.settings.Set(ctx, "catalog_source_url", resolvedURL)
	if bundle.Manifest.Version != "" {
		_ = s.settings.Set(ctx, "catalog_version", bundle.Manifest.Version)
	}
	_ = s.settings.Set(ctx, "catalog_synced_at", now)

	state, err := s.GetState(ctx)
	return model.CatalogSyncResult{Preview: preview, State: state}, err
}

func (s *catalogService) ImportBundle(ctx context.Context, bundle model.CatalogBundle) (model.CatalogSyncResult, error) {
	if len(bundle.Brands) == 0 {
		return model.CatalogSyncResult{}, errors.New("导入的色库文件不包含有效品牌数据")
	}
	curVer, _ := s.settings.Get(ctx, "catalog_version")
	preview, err := s.repo.ApplyOfficialMerge(ctx, bundle, curVer)
	if err != nil {
		return model.CatalogSyncResult{}, err
	}

	now := time.Now().UTC().Format(time.RFC3339)
	if bundle.Manifest.Version != "" {
		_ = s.settings.Set(ctx, "catalog_version", bundle.Manifest.Version)
	}
	_ = s.settings.Set(ctx, "catalog_synced_at", now)

	state, err := s.GetState(ctx)
	return model.CatalogSyncResult{Preview: preview, State: state}, err
}

func (s *catalogService) ExportBundle(ctx context.Context, includeCustom bool) (model.CatalogBundle, error) {
	colors, err := s.repo.ListColors(ctx, false)
	if err != nil {
		return model.CatalogBundle{}, err
	}
	version, _ := s.settings.Get(ctx, "catalog_version")
	if version == "" {
		version = time.Now().Format("2006.01.02")
	}

	bySlug := make(map[string]*model.CatalogBrandFile)
	matSet := make(map[string]map[string]struct{})

	for _, c := range colors {
		if c.Source == "custom" && !includeCustom {
			continue
		}
		bf, ok := bySlug[c.BrandSlug]
		if !ok {
			bf = &model.CatalogBrandFile{
				Slug:    c.BrandSlug,
				Brand:   c.Brand,
				Version: version,
				Colors:  []model.CatalogRawColor{},
			}
			bySlug[c.BrandSlug] = bf
			matSet[c.BrandSlug] = make(map[string]struct{})
		}
		if _, hasMat := matSet[c.BrandSlug][c.Material]; !hasMat {
			matSet[c.BrandSlug][c.Material] = struct{}{}
			bf.Materials = append(bf.Materials, c.Material)
		}
		rawID := strings.TrimPrefix(c.CatalogKey, c.BrandSlug+":")
		bf.Colors = append(bf.Colors, model.CatalogRawColor{
			ID:           rawID,
			Material:     c.Material,
			Series:       c.Series,
			Finish:       c.Finish,
			OfficialCode: c.OfficialCode,
			Name:         c.Name,
			Hex:          c.Hex,
			Appearance:   c.Appearance,
		})
	}

	brands := make([]model.CatalogBrandFile, 0, len(bySlug))
	metas := make([]model.CatalogBrandMeta, 0, len(bySlug))
	for _, bf := range bySlug {
		brands = append(brands, *bf)
	}
	sort.Slice(brands, func(i, j int) bool { return brands[i].Slug < brands[j].Slug })
	for _, bf := range brands {
		metas = append(metas, model.CatalogBrandMeta{
			Slug:    bf.Slug,
			Brand:   bf.Brand,
			File:    "brands/" + bf.Slug + ".json",
			Count:   len(bf.Colors),
			Version: version,
		})
	}

	return model.CatalogBundle{
		Manifest: model.CatalogManifest{
			SchemaVersion: 1,
			Version:       version,
			UpdatedAt:     time.Now().UTC().Format(time.RFC3339),
			Brands:        metas,
		},
		Brands: brands,
	}, nil
}

func (s *catalogService) CreateCustomColor(ctx context.Context, req model.CreateCatalogColorRequest) (model.CatalogColor, error) {
	created, err := s.CreateCustomColors(ctx, []model.CreateCatalogColorRequest{req})
	if err != nil {
		return model.CatalogColor{}, err
	}
	return created[0], nil
}

// CreateCustomColors 批量校验并写入自定义色卡（单次 1~200 条，原子事务提交）。
func (s *catalogService) CreateCustomColors(ctx context.Context, items []model.CreateCatalogColorRequest) ([]model.CatalogColor, error) {
	if len(items) == 0 || len(items) > 200 {
		return nil, ErrInvalidInput
	}
	normalized := make([]model.CreateCatalogColorRequest, len(items))
	appearances := make([]string, len(items))
	for i, req := range items {
		hexVal := normalizeHex(req.Hex)
		if strings.TrimSpace(req.Brand) == "" || strings.TrimSpace(req.Material) == "" || strings.TrimSpace(req.Name) == "" || hexVal == "" {
			return nil, ErrInvalidInput
		}
		req.Hex = hexVal
		normalized[i] = req
		appearances[i] = normalizeAppearance(req.Appearance, req.Finish+" "+req.Series)
	}
	return s.repo.CreateCustomColors(ctx, normalized, appearances)
}

func (s *catalogService) UpdateColor(ctx context.Context, id int64, req model.UpdateCatalogColorRequest) error {
	if id <= 0 {
		return ErrInvalidInput
	}
	if req.Hex != nil {
		h := normalizeHex(*req.Hex)
		if h == "" {
			return ErrInvalidInput
		}
		req.Hex = &h
	}
	return s.repo.UpdateColor(ctx, id, req)
}

func (s *catalogService) DeleteOrHideColor(ctx context.Context, id int64) error {
	if id <= 0 {
		return ErrInvalidInput
	}
	return s.repo.DeleteOrHideColor(ctx, id)
}

func (s *catalogService) RestoreOfficialDefaults(ctx context.Context) (model.CatalogState, error) {
	bundle, err := catalogdata.LoadEmbeddedBundle()
	if err != nil {
		return model.CatalogState{}, err
	}
	if err := s.repo.RestoreOfficialDefaults(ctx, bundle); err != nil {
		return model.CatalogState{}, err
	}
	_ = s.settings.Set(ctx, "catalog_version", bundle.Manifest.Version)
	return s.GetState(ctx)
}

func (s *catalogService) resolveSourceURL(ctx context.Context, override string) string {
	if trimmed := strings.TrimSpace(override); trimmed != "" {
		return trimmed
	}
	if saved, err := s.settings.Get(ctx, "catalog_source_url"); err == nil && saved != "" {
		return saved
	}
	return DefaultCatalogSourceURL
}
