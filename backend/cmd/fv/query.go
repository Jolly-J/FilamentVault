// Package main 提供耗材库功能。
// 文件职责：汇集库存、色库、采购流水、统计与只读 JSON 导出。
// 所属模块：backend/cmd/fv
// 依赖边界：只通过 HTTP API 操作库存，禁止打开数据库。
package main

import (
	"errors"
	"math"
	"strings"
	"time"

	"filament-vault/backend/internal/model"
)

func matches(search string, values ...string) bool {
	normalize := func(s string) string {
		return strings.NewReplacer("×", "x", "*", "x", " ", "").Replace(strings.ToLower(s))
	}
	for _, word := range strings.Fields(search) {
		if !strings.Contains(normalize(strings.Join(values, "|")), normalize(word)) {
			return false
		}
	}
	return true
}

func (c client) query(op, search string) (any, error) {
	var v model.VaultSnapshot
	var a model.AccessorySnapshot
	switch op {
	case "status":
		var state map[string]any
		err := c.call("GET", "/health", nil, &state)
		return state, err
	case "catalog":
		var cat model.CatalogState
		if err := c.call("GET", "/catalog", nil, &cat); err != nil {
			return nil, err
		}
		colors := []model.CatalogColor{}
		for _, x := range cat.Colors {
			if !x.Hidden && !x.Deprecated && matches(search, x.Brand, x.Material, x.Series, x.Name, x.OfficialCode, x.Hex) {
				colors = append(colors, x)
			}
		}
		return colors, nil
	case "filaments", "accessories", "purchases", "backup", "stats":
	default:
		return nil, errors.New("未知命令，请查看 fv help")
	}
	if search != "" && op != "filaments" && op != "accessories" {
		return nil, errors.New("该命令不支持 --search")
	}
	if op != "accessories" {
		if err := c.call("GET", "/vault/snapshot", nil, &v); err != nil {
			return nil, err
		}
	}
	if op != "filaments" {
		if err := c.call("GET", "/accessories/snapshot", nil, &a); err != nil {
			return nil, err
		}
	}
	switch op {
	case "filaments":
		ids := map[int64]bool{}
		specs := []model.FilamentSpec{}
		batches := []model.PurchaseBatch{}
		for _, x := range v.Specs {
			if matches(search, x.Brand, x.Material, x.Series, x.ColorName, x.OfficialCode, x.Notes) {
				specs = append(specs, x)
				ids[x.ID] = true
			}
		}
		for _, b := range v.Batches {
			if ids[b.SpecID] {
				batches = append(batches, b)
			}
		}
		return map[string]any{"specs": specs, "batches": batches}, nil
	case "accessories":
		result := []model.AccessoryItem{}
		for _, x := range a.Items {
			if matches(search, x.Name, x.Category, x.SpecSize, x.MaterialFinish, x.Location, x.Notes) {
				result = append(result, x)
			}
		}
		return result, nil
	case "purchases":
		return map[string]any{"filament_batches": v.Batches, "accessory_batches": a.Batches, "accessory_boxes": a.Boxes}, nil
	case "backup":
		return map[string]any{"schema_version": 4, "exported_at": time.Now().UTC(), "specs": v.Specs, "options": v.Options, "batches": v.Batches,
			"accessory_stock_events": a.Events, "accessory_stock_boxes": a.StockBoxes,
			"accessory_items": a.Items, "accessory_batches": a.Batches, "accessory_boxes": a.Boxes}, nil
	}
	// 采购单价按整批卷数累计，盒装仅取一次实付，不同计量单位不相加。
	spools, missing := 0, 0
	var spend float64
	for _, b := range v.Batches {
		spools += b.UnopenedCount + b.OpenedCount
		if b.UnitPrice == nil {
			missing++
		} else {
			spend += *b.UnitPrice * float64(b.Quantity)
		}
	}
	for _, b := range a.Batches {
		if b.TotalPrice == nil {
			missing++
		} else {
			spend += *b.TotalPrice
		}
	}
	for _, box := range a.Boxes {
		if box.Cents != nil {
			spend += float64(*box.Cents) / 100
		}
	}
	low := []model.AccessoryItem{}
	for _, item := range a.Items {
		if item.Quantity <= item.LowStockThreshold {
			low = append(low, item)
		}
	}
	return map[string]any{"in_stock_spools": spools, "accessory_count": len(a.Items), "reorder": low, "spend": math.Round(spend*100) / 100, "missing_prices": missing}, nil
}
