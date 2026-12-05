// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：测试内置 6 品牌色库加载、自定义色卡隔离、用户修改官方色防覆盖及无损同步。
// 所属模块：backend/internal/service
// 依赖边界：使用临时 SQLite 数据库运行官方色库合并与保护不变量测试。
package service

import (
	"context"
	"testing"

	"filament-vault/backend/internal/model"
)

func TestEmbeddedCatalogAndLosslessMerge(t *testing.T) {
	_, catSvc := setupTestDB(t)
	ctx := context.Background()

	state, err := catSvc.GetState(ctx)
	if err != nil {
		t.Fatalf("获取内置色库状态失败: %v", err)
	}
	if len(state.Summaries) != 6 {
		t.Fatalf("期望初始化 6 个默认品牌，实际 %d", len(state.Summaries))
	}

	var r3dCount int
	var targetOfficial *model.CatalogColor
	var untouchedOfficial *model.CatalogColor
	for i := range state.Colors {
		c := &state.Colors[i]
		if c.BrandSlug == "r3d" {
			r3dCount++
			if c.CatalogKey == "r3d:PLA-1-1-1-1" {
				targetOfficial = c
			}
			if c.CatalogKey == "r3d:PLA-1-1-1-2" {
				untouchedOfficial = c
			}
		}
	}
	if r3dCount != 230 {
		t.Fatalf("期望 R3D 全量 230 条颜色，实际 %d", r3dCount)
	}
	if targetOfficial == nil || untouchedOfficial == nil {
		t.Fatalf("未找到预期 R3D 测试色卡条目")
	}

	// 1. 用户新增一条自定义品牌色卡
	customColor, err := catSvc.CreateCustomColor(ctx, model.CreateCatalogColorRequest{
		Brand:    "用户自制品牌",
		Material: "PLA",
		Name:     "我的特调蓝",
		Hex:      "#123456",
	})
	if err != nil {
		t.Fatalf("新增自定义色卡失败: %v", err)
	}

	// 2. 用户手动修改一条官方色卡的名称，应触发 user_overridden 保护
	customName := "我改过名字的纯黑"
	if err := catSvc.UpdateColor(ctx, targetOfficial.ID, model.UpdateCatalogColorRequest{Name: &customName}); err != nil {
		t.Fatalf("修改官方色卡失败: %v", err)
	}

	// 3. 模拟 GitHub 新版色库同步：包含修改后同名 key、1 个官方更新、1 个官方新增、以及缺失旧条目
	incoming := model.CatalogBundle{
		Manifest: model.CatalogManifest{
			SchemaVersion: 1,
			Version:       "2026.12.10",
			UpdatedAt:     "2026-12-10T00:00:00Z",
			Brands: []model.CatalogBrandMeta{
				{Slug: "r3d", Brand: "R3D", File: "brands/r3d.json", Count: 3, Version: "2026.12.10"},
			},
		},
		Brands: []model.CatalogBrandFile{
			{
				Slug:    "r3d",
				Brand:   "R3D",
				Version: "2026.12.10",
				Colors: []model.CatalogRawColor{
					{ID: "PLA-1-1-1-1", Material: "PLA", Name: "官方新版黑", Hex: "#000000", Appearance: "matte"},
					{ID: "PLA-1-1-1-2", Material: "PLA", Name: "官方校准碳黑", Hex: "#333333", Appearance: "matte"},
					{ID: "PLA-NEW-999", Material: "PLA", Name: "新上市霓虹绿", Hex: "#39FF14", Appearance: "solid"},
				},
			},
		},
	}

	res, err := catSvc.ImportBundle(ctx, incoming)
	if err != nil {
		t.Fatalf("无损同步导入失败: %v", err)
	}
	if res.Preview.NewColors != 1 || res.Preview.UpdatedColors != 1 || res.Preview.SkippedUserEdited != 1 {
		t.Fatalf("同步统计不符合预期: %+v", res.Preview)
	}

	var foundCustom, foundProtected, foundUpdated, foundNew bool
	for _, c := range res.State.Colors {
		switch c.CatalogKey {
		case customColor.CatalogKey:
			foundCustom = true
		case "r3d:PLA-1-1-1-1":
			foundProtected = true
			if c.Name != customName {
				t.Fatalf("用户改过的官方色卡被意外覆盖: got=%s want=%s", c.Name, customName)
			}
		case "r3d:PLA-1-1-1-2":
			foundUpdated = true
			if c.Name != "官方校准碳黑" || c.Hex != "#333333" {
				t.Fatalf("未修改的官方色卡未按预期更新: %+v", c)
			}
		case "r3d:PLA-NEW-999":
			foundNew = true
		}
	}
	if !foundCustom || !foundProtected || !foundUpdated || !foundNew {
		t.Fatalf("合并后色卡完整性校验失败: custom=%v protected=%v updated=%v new=%v", foundCustom, foundProtected, foundUpdated, foundNew)
	}
}
