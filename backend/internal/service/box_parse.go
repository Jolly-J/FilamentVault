// Package service 提供耗材库功能。
// 文件职责：规范化螺纹尺寸、等量和混装清单，严格核验中文汇总。
// 所属模块：backend/internal/service
// 依赖边界：不依赖 HTTP 层，数据通过仓储读写。
package service

import (
	"fmt"
	"regexp"
	"strconv"
	"strings"

	"filament-vault/backend/internal/model"
)

// 十进制值按字符串去零，避免浮点舍入把相邻规格误合并。
const dimension = `[0-9]+(?:\.[0-9]+)?`
const screw = `[Mm](` + dimension + `)[ \t]*[xX*×][ \t]*(` + dimension + `)`

var (
	specPattern   = regexp.MustCompile("^" + screw + "$")
	mixedPattern  = regexp.MustCompile("^" + screw + `[ \t]+([0-9]+)[ \t]*颗?$`)
	equalPattern  = regexp.MustCompile("^" + screw + `((?:[ \t]*[、,，][ \t]*` + dimension + `)*)[ \t]*各[ \t]*([0-9]+)[ \t]*颗?$`)
	splitLengths  = regexp.MustCompile(`[、,，]`)
	separator     = regexp.MustCompile(`[,，;；][ \t]*\n?|\n`)
	declaredQty   = regexp.MustCompile(`^(?:共计?|合计|总计)\s*([0-9]+)\s*颗$`)
	declaredPrice = regexp.MustCompile(`^(?:整盒(?:总价)?|总价|合计)\s*([0-9]+(?:\.[0-9]{1,2})?)\s*元$`)
	pricePattern  = regexp.MustCompile(`^[0-9]+(?:\.[0-9]{1,2})?$`)
)

func decimal(v string) string {
	whole, frac, _ := strings.Cut(v, ".")
	whole = strings.TrimLeft(whole, "0")
	if whole == "" {
		whole = "0"
	}
	frac = strings.TrimRight(frac, "0")
	if frac != "" {
		return whole + "." + frac
	}
	return whole
}

func screwSize(d, l string) string {
	d, l = decimal(d), decimal(l)
	if d == "0" || l == "0" {
		return ""
	}
	return "M" + d + "×" + l
}

func boxSpec(raw string) string {
	m := specPattern.FindStringSubmatch(strings.TrimSpace(raw))
	if m == nil {
		return ""
	}
	return screwSize(m[1], m[2])
}

func parsePrice(v string) (*int64, error) {
	if v == "" {
		return nil, nil
	}
	if !pricePattern.MatchString(v) {
		return nil, fmt.Errorf("%w：整盒实付最多两位小数", ErrInvalidInput)
	}
	a, b, _ := strings.Cut(v, ".")
	n, err := strconv.ParseInt(a+(b + "00")[:2], 10, 64)
	if err != nil || n > maxBoxInt {
		return nil, fmt.Errorf("%w：金额超限", ErrInvalidInput)
	}
	return &n, nil
}

func parseBox(p *model.BoxPlan) error {
	in := &p.Input
	raw := strings.TrimSpace(strings.ReplaceAll(in.Lines, "\r\n", "\n"))
	if raw == "" || len(raw) > 16384 {
		return fmt.Errorf("%w：请填写有效清单", ErrInvalidInput)
	}
	// 仅移除与独立品名完全相符的前缀，遇到其他材质或附加费用不猜测。
	if strings.HasPrefix(raw, in.Name) && boxSpec(strings.Fields(raw)[0]) == "" {
		tail := strings.TrimSpace(strings.TrimPrefix(raw, in.Name))
		if strings.HasPrefix(tail, "M") || strings.HasPrefix(tail, "m") {
			raw = tail
		}
	}
	raw = strings.TrimSuffix(raw, "。")
	separators := separator.FindAllStringIndex(raw, -1)
	var declared string
	priceSeen := false
	for len(separators) > 0 {
		sep := separators[len(separators)-1]
		last := strings.TrimSpace(raw[sep[1]:])
		if m := declaredQty.FindStringSubmatch(last); m != nil && declared == "" {
			declared = m[1]
		} else if m := declaredPrice.FindStringSubmatch(last); m != nil && !priceSeen {
			priceSeen = true
			amount, err := parsePrice(m[1])
			if err != nil {
				return err
			}
			if p.Cents != nil && *p.Cents != *amount {
				return fmt.Errorf("%w：整盒金额与清单不符", ErrInvalidInput)
			}
			p.Cents = amount
		} else {
			break
		}
		raw = raw[:sep[0]]
		separators = separators[:len(separators)-1]
	}
	seen := map[string]bool{}
	add := func(d, l, q string) error {
		spec := screwSize(d, l)
		n, err := strconv.Atoi(q)
		if spec == "" || err != nil || n < 1 || n > maxBoxInt-p.Total || len(p.Rows) >= 200 {
			return fmt.Errorf("%w：尺寸或数量无效，每次最多 200 种规格", ErrInvalidInput)
		}
		if seen[spec] {
			return fmt.Errorf("%w：%s 重复，请合并数量", ErrInvalidInput, spec)
		}
		seen[spec] = true
		p.Rows = append(p.Rows, model.BoxLine{Spec: spec, Quantity: n})
		p.Total += n
		return nil
	}
	if m := equalPattern.FindStringSubmatch(strings.TrimSpace(raw)); m != nil {
		for _, l := range splitLengths.Split(m[2]+m[3], -1) {
			if err := add(m[1], strings.TrimSpace(l), m[4]); err != nil {
				return err
			}
		}
	} else {
		for i, part := range separator.Split(raw, -1) {
			m := mixedPattern.FindStringSubmatch(strings.TrimSpace(part))
			if m == nil {
				return fmt.Errorf("%w：第 %d 项请使用 M3×10 50颗 格式，品名及材质须一致", ErrInvalidInput, i+1)
			}
			if err := add(m[1], m[2], m[3]); err != nil {
				return err
			}
		}
	}
	if declared != "" {
		n, err := strconv.Atoi(declared)
		if err != nil || n != p.Total {
			return fmt.Errorf("%w：清单声明总数与明细不符", ErrInvalidInput)
		}
	}
	return nil
}
