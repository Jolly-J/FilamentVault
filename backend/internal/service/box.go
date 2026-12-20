// Package service 提供耗材库功能。
// 文件职责：整盒入库试算、库存匹配、预览失效与幂等控制。
// 所属模块：backend/internal/service
// 依赖边界：不依赖 HTTP 层，数据通过仓储读写。
package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"filament-vault/backend/internal/model"
)

const maxBoxInt = 1<<53 - 1

// ErrBoxConflict 代表库存冲突或预览已过期，调用方必须重新核对。
var ErrBoxConflict = errors.New("入库冲突，请重新核对")

func prepareBox(in model.BoxInput) (model.BoxPlan, error) {
	for _, v := range []*string{&in.Name, &in.Category, &in.Material, &in.Unit, &in.Location, &in.Lines, &in.Channel, &in.PurchaseDate, &in.TotalPrice} {
		*v = strings.TrimSpace(*v)
	}
	if in.Category == "" {
		in.Category = "螺丝与紧固件"
	}
	if in.Unit == "" {
		in.Unit = "颗"
	}
	if in.PurchaseDate == "" {
		in.PurchaseDate = time.Now().Format(time.DateOnly)
	}
	plan := model.BoxPlan{Input: in}
	if _, err := time.Parse(time.DateOnly, in.PurchaseDate); err != nil || in.Name == "" {
		return plan, fmt.Errorf("%w：请填写品名并检查日期", ErrInvalidInput)
	}
	cents, err := parsePrice(in.TotalPrice)
	if err != nil {
		return plan, err
	}
	plan.Cents = cents
	err = parseBox(&plan)
	return plan, err
}

func matchBox(p *model.BoxPlan, items []model.AccessoryItem) error {
	in := p.Input
	lines := make(map[string]*model.BoxLine)
	for i := range p.Rows {
		row := &p.Rows[i]
		row.After = row.Quantity
		lines[row.Spec] = row
	}
	// 同规格不同材质、单位或库位均为独立库存。匹配不唯一时整单中止。
	for _, a := range items {
		if strings.TrimSpace(a.Name) != in.Name || strings.TrimSpace(a.MaterialFinish) != in.Material ||
			strings.TrimSpace(a.Location) != in.Location || a.Category != in.Category || a.Unit != in.Unit {
			continue
		}
		row := lines[boxSpec(a.SpecSize)]
		if row == nil {
			continue
		}
		if row.ItemID != 0 {
			return fmt.Errorf("%w：%s 有多个相同档案", ErrBoxConflict, row.Spec)
		}
		if a.Quantity > maxBoxInt-row.Quantity {
			return fmt.Errorf("%w：库存超限", ErrInvalidInput)
		}
		row.ItemID = a.ID
		row.Before = a.Quantity
		row.After = a.Quantity + row.Quantity
	}
	return nil
}

// revision 绑定整份预览，防止核对后输入被误改。提交时还需在事务内重新匹配。
func revision(p model.BoxPlan) string {
	p.Revision = ""
	raw, _ := json.Marshal(p)
	return fmt.Sprintf("%x", sha256.Sum256(raw))
}

// PreviewBox 试算整盒明细，生成一次性请求号。
func (s *accessoryService) PreviewBox(ctx context.Context, in model.BoxInput) (model.BoxPlan, error) {
	plan, err := prepareBox(in)
	if err != nil {
		return model.BoxPlan{}, err
	}
	stock, err := s.repo.ReadStock(ctx)
	if err != nil {
		return model.BoxPlan{}, err
	}
	if err = matchBox(&plan, stock); err != nil {
		return model.BoxPlan{}, err
	}
	plan.RequestID = rand.Text()
	plan.Revision = revision(plan)
	return plan, nil
}

// CommitBox 事务内复核整单，复用已提交的回执。
func (s *accessoryService) CommitBox(ctx context.Context, preview model.BoxPlan) (model.BoxPlan, error) {
	if len(preview.RequestID) < 16 || len(preview.RequestID) > 80 || preview.Revision != revision(preview) {
		return model.BoxPlan{}, ErrBoxConflict
	}
	plan, err := prepareBox(preview.Input)
	if err != nil {
		return model.BoxPlan{}, err
	}
	plan.RequestID = preview.RequestID
	return s.repo.ApplyBox(ctx, preview.RequestID, func(items []model.AccessoryItem, previous *model.BoxPlan) (model.BoxPlan, error) {
		if previous != nil {
			if previous.Revision != preview.Revision {
				return model.BoxPlan{}, ErrBoxConflict
			}
			return *previous, nil
		}
		if err := matchBox(&plan, items); err != nil {
			return model.BoxPlan{}, err
		}
		plan.Revision = revision(plan)
		if plan.Revision != preview.Revision {
			return model.BoxPlan{}, ErrBoxConflict
		}
		return plan, nil
	})
}
