// Package main 提供耗材库功能。
// 文件职责：处理线材规格与色卡修改的局部合并、before/after 差异对比，以及自定义色卡单条/批量输入标准化。
// 所属模块：backend/cmd/fv
// 依赖边界：只通过 HTTP API 读取现网快照做对比，禁止打开数据库。
package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"filament-vault/backend/internal/model"
)

// fieldDiff 表示预览中单个字段修改前后的值，便于用户直接核对具体变更。
type fieldDiff struct {
	Before any `json:"before"`
	After  any `json:"after"`
}

// filamentUpdatePatch 允许 AI 仅传需要修正的字段，预览时自动与现网规格合并生成完整 PUT 请求。
type filamentUpdatePatch struct {
	Brand           *string `json:"brand"`
	Material        *string `json:"material"`
	Series          *string `json:"series"`
	ColorName       *string `json:"color_name"`
	OfficialCode    *string `json:"official_code"`
	ColorHex        *string `json:"color_hex"`
	ColorFamily     *string `json:"color_family"`
	ColorAppearance *string `json:"color_appearance"`
	NominalWeightG  *int    `json:"nominal_weight_g"`
	Notes           *string `json:"notes"`
}

// normalizeCatalogAdd 将单条色卡对象、色卡数组或 {"items":[...]} 统一规整为批量请求体。
func normalizeCatalogAdd(raw []byte) ([]byte, error) {
	trimmed := bytes.TrimSpace(raw)
	if len(trimmed) == 0 {
		return nil, errors.New("请提供 --input JSON 对象或数组")
	}
	if trimmed[0] == '[' {
		var items []model.CreateCatalogColorRequest
		if err := strict(trimmed, &items); err != nil {
			return nil, err
		}
		return json.Marshal(model.BatchCreateCatalogColorsRequest{Items: items})
	}
	if trimmed[0] != '{' {
		return nil, errors.New("请提供 --input JSON 对象或数组")
	}
	var probe map[string]json.RawMessage
	if err := json.Unmarshal(trimmed, &probe); err != nil {
		return nil, err
	}
	if _, hasItems := probe["items"]; hasItems {
		var batch model.BatchCreateCatalogColorsRequest
		if err := strict(trimmed, &batch); err != nil {
			return nil, err
		}
		return json.Marshal(batch)
	}
	var single model.CreateCatalogColorRequest
	if err := strict(trimmed, &single); err != nil {
		return nil, err
	}
	return json.Marshal(model.BatchCreateCatalogColorsRequest{Items: []model.CreateCatalogColorRequest{single}})
}

// prepareFilamentUpdate 拉取现网耗材规格，合并局部补丁并生成 before/after 差异表。
func prepareFilamentUpdate(c client, id int64, raw []byte) ([]byte, map[string]fieldDiff, error) {
	if id <= 0 {
		return nil, nil, errors.New("修改线材规格需要有效的 --id")
	}
	if len(raw) == 0 || raw[0] != '{' {
		return nil, nil, errors.New("请提供 --input JSON 对象")
	}
	var patch filamentUpdatePatch
	if err := strict(raw, &patch); err != nil {
		return nil, nil, err
	}
	var snap model.VaultSnapshot
	if err := c.call("GET", "/vault/snapshot", nil, &snap); err != nil {
		return nil, nil, err
	}
	var cur *model.FilamentSpec
	for i := range snap.Specs {
		if snap.Specs[i].ID == id {
			cur = &snap.Specs[i]
			break
		}
	}
	if cur == nil {
		return nil, nil, fmt.Errorf("未找到编号为 %d 的耗材规格", id)
	}

	req := model.UpdateSpecRequest{
		Brand:           cur.Brand,
		Material:        cur.Material,
		Series:          cur.Series,
		ColorName:       cur.ColorName,
		OfficialCode:    cur.OfficialCode,
		ColorHex:        cur.ColorHex,
		ColorFamily:     cur.ColorFamily,
		ColorAppearance: cur.ColorAppearance,
		NominalWeightG:  cur.NominalWeightG,
		Notes:           cur.Notes,
	}
	changes := make(map[string]fieldDiff)
	applyStr := func(field string, dst *string, val *string, upper bool) {
		if val == nil {
			return
		}
		next := strings.TrimSpace(*val)
		if upper {
			next = strings.ToUpper(next)
		}
		if next != *dst {
			changes[field] = fieldDiff{Before: *dst, After: next}
			*dst = next
		}
	}
	applyStr("brand", &req.Brand, patch.Brand, false)
	applyStr("material", &req.Material, patch.Material, false)
	applyStr("series", &req.Series, patch.Series, false)
	applyStr("color_name", &req.ColorName, patch.ColorName, false)
	applyStr("official_code", &req.OfficialCode, patch.OfficialCode, false)
	applyStr("color_hex", &req.ColorHex, patch.ColorHex, true)
	applyStr("color_family", &req.ColorFamily, patch.ColorFamily, false)
	applyStr("color_appearance", &req.ColorAppearance, patch.ColorAppearance, false)
	applyStr("notes", &req.Notes, patch.Notes, false)
	if patch.NominalWeightG != nil && *patch.NominalWeightG != req.NominalWeightG {
		changes["nominal_weight_g"] = fieldDiff{Before: req.NominalWeightG, After: *patch.NominalWeightG}
		req.NominalWeightG = *patch.NominalWeightG
	}
	if len(changes) == 0 {
		return nil, nil, errors.New("未检测到任何字段变更")
	}
	merged, err := json.Marshal(req)
	return merged, changes, err
}

// prepareCatalogUpdate 拉取现网色库条目，校验输入并生成 before/after 差异表。
func prepareCatalogUpdate(c client, id int64, raw []byte) ([]byte, map[string]fieldDiff, error) {
	if id <= 0 {
		return nil, nil, errors.New("修改色卡需要有效的 --id")
	}
	if len(raw) == 0 || raw[0] != '{' {
		return nil, nil, errors.New("请提供 --input JSON 对象")
	}
	var req model.UpdateCatalogColorRequest
	if err := strict(raw, &req); err != nil {
		return nil, nil, err
	}
	var state model.CatalogState
	if err := c.call("GET", "/catalog", nil, &state); err != nil {
		return nil, nil, err
	}
	var cur *model.CatalogColor
	for i := range state.Colors {
		if state.Colors[i].ID == id {
			cur = &state.Colors[i]
			break
		}
	}
	if cur == nil {
		return nil, nil, fmt.Errorf("未找到编号为 %d 的色卡", id)
	}

	changes := make(map[string]fieldDiff)
	diffStr := func(field, before string, after *string, upper bool) {
		if after == nil {
			return
		}
		next := strings.TrimSpace(*after)
		if upper {
			next = strings.ToUpper(next)
		}
		*after = next
		if next != before {
			changes[field] = fieldDiff{Before: before, After: next}
		}
	}
	diffStr("name", cur.Name, req.Name, false)
	diffStr("hex", cur.Hex, req.Hex, true)
	diffStr("series", cur.Series, req.Series, false)
	diffStr("finish", cur.Finish, req.Finish, false)
	diffStr("official_code", cur.OfficialCode, req.OfficialCode, false)
	diffStr("appearance", cur.Appearance, req.Appearance, false)
	if req.Hidden != nil && *req.Hidden != cur.Hidden {
		changes["hidden"] = fieldDiff{Before: cur.Hidden, After: *req.Hidden}
	}
	if len(changes) == 0 {
		return nil, nil, errors.New("未检测到任何字段变更")
	}
	merged, err := json.Marshal(req)
	return merged, changes, err
}
