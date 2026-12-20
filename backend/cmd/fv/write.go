// Package main 提供耗材库功能。
// 文件职责：限制可写操作、生成与服务及快照绑定的预览，并记录本机提交结果。
// 所属模块：backend/cmd/fv
// 依赖边界：只通过 HTTP API 操作库存，禁止打开数据库。
package main

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"filament-vault/backend/internal/model"
)

type operation struct {
	path       string
	requiresID bool
	body       func() any
}

var operations = map[string]operation{
	"box":              {"/accessories/boxes/commit", false, func() any { return new(model.BoxPlan) }},
	"accessory-add":    {"/accessories", false, func() any { return new(model.CreateAccessoryRequest) }},
	"restock":          {"/accessories/batches", false, func() any { return new(model.AddAccessoryBatchRequest) }},
	"adjust":           {"/accessories/:id/adjust-stock", true, func() any { return new(model.AdjustAccessoryStockRequest) }},
	"filament-add":     {"/specs", false, func() any { return new(model.CreateFilamentRequest) }},
	"purchase":         {"/batches", false, func() any { return new(model.AddBatchRequest) }},
	"open":             {"/specs/:id/open-spool", true, nil},
	"deplete":          {"/specs/:id/deplete-spool", true, nil},
	"accessory-delete": {"/accessories/batch-delete", true, nil},
	"filament-delete":  {"/specs/batch-delete", true, nil},
}

type plan struct {
	Target    string          `json:"target"`
	Operation string          `json:"operation"`
	ID        int64           `json:"id,omitempty"`
	Body      json.RawMessage `json:"body,omitempty"`
	Snapshot  string          `json:"snapshot,omitempty"`
	Key       string          `json:"key"`
	Digest    string          `json:"digest"`
}

func digest(v any) string {
	b, _ := json.Marshal(v)
	return fmt.Sprintf("%x", sha256.Sum256(b))
}
func (p plan) checksum() string { p.Digest = ""; return digest(p) }

func (p plan) validate() error {
	op, ok := operations[p.Operation]
	if !ok || p.ID < 0 || op.requiresID != (p.ID > 0) {
		return errors.New("操作或 --id 无效")
	}
	if op.body == nil {
		if len(p.Body) > 0 {
			return errors.New("该操作无需 --input")
		}
		return nil
	}
	if len(p.Body) == 0 || p.Body[0] != '{' {
		return errors.New("请提供 --input JSON 对象")
	}
	arg := op.body()
	if err := strict(p.Body, arg); err != nil {
		return err
	}
	switch v := arg.(type) {
	case *model.AdjustAccessoryStockRequest:
		// 不能让漏填 quantity 的盘点把库存直接归零。
		var fields map[string]*json.RawMessage
		if err := json.Unmarshal(p.Body, &fields); err != nil {
			return err
		}
		if (v.Mode == "set" && v.Quantity >= 0 && fields["quantity"] != nil && fields["delta"] == nil) ||
			(v.Mode == "delta" && v.Delta != 0 && fields["quantity"] == nil) {
			return nil
		}
		return errors.New("调整需要 mode=set 与非负 quantity，或 mode=delta 与非零 delta")
	case *model.CreateAccessoryRequest:
		if v.Name == "" || v.Category == "" || v.Quantity < 0 || (!v.RecordPurchase && v.TotalPrice != nil) {
			return errors.New("核对配件名称、分类、数量及是否记账")
		}
	case *model.AddAccessoryBatchRequest:
		if v.ItemID <= 0 || v.Quantity <= 0 {
			return errors.New("补货需要有效的 item_id 和 quantity")
		}
	case *model.CreateFilamentRequest:
		if v.Quantity <= 0 || v.Brand == "" || v.Material == "" || v.ColorName == "" || v.ColorHex == "" {
			return errors.New("请提供品牌、材质、颜色、色值和卷数")
		}
	case *model.AddBatchRequest:
		if v.SpecID <= 0 || v.Quantity <= 0 {
			return errors.New("采购需要有效的 spec_id 和 quantity")
		}
	}
	return nil
}

func (c client) version(op string) (string, error) {
	path := "/vault/snapshot"
	if strings.HasPrefix(operations[op].path, "/accessories") {
		path = "/accessories/snapshot"
	}
	var state json.RawMessage
	if err := c.call("GET", path, nil, &state); err != nil {
		return "", err
	}
	return digest(state), nil
}

func (c client) preview(op string, id int64, body []byte) (any, error) {
	p := plan{Target: c.base, Operation: op, ID: id, Body: body, Key: rand.Text()}
	if op == "box" {
		if id != 0 || len(body) == 0 {
			return nil, errors.New("整盒预览需要 --input，不接受 --id")
		}
		var box model.BoxPlan
		if err := c.call("POST", "/accessories/boxes/preview", body, &box); err != nil {
			return nil, err
		}
		if box.RequestID == "" || len(box.Rows) == 0 {
			return nil, errors.New("整盒预览无效")
		}
		p.Body, _ = json.Marshal(box)
		p.Key = box.RequestID
	} else {
		if err := p.validate(); err != nil {
			return nil, err
		}
		version, err := c.version(op)
		if err != nil {
			return nil, err
		}
		p.Snapshot = version
	}
	p.Digest = p.checksum()
	return p, nil
}

func (c client) apply(p plan, confirm bool) (any, error) {
	if p.Target != c.base || p.Key == "" || p.Digest != p.checksum() {
		return nil, errors.New("预览被修改或目标不一致，请重新预览")
	}
	if err := p.validate(); err != nil {
		return nil, err
	}
	deleting := strings.HasSuffix(p.Operation, "-delete")
	if deleting != confirm {
		return nil, errors.New("删除操作必须单独传 --confirm-delete，其他操作不接受此参数")
	}
	body := p.Body
	if deleting {
		key := "spec_ids"
		if p.Operation == "accessory-delete" {
			key = "item_ids"
		}
		body, _ = json.Marshal(map[string][]int64{key: {p.ID}})
	}
	if p.Operation != "box" {
		now, err := c.version(p.Operation)
		if err != nil {
			return nil, err
		}
		if p.Snapshot != now {
			return nil, errors.New("库存已更新，请重新预览")
		}
	}
	log, err := reserve(p)
	if err != nil {
		return nil, err
	}
	defer log.Close()
	path := strings.Replace(operations[p.Operation].path, ":id", strconv.FormatInt(p.ID, 10), 1)
	var result json.RawMessage
	err = c.call("POST", path, body, &result)
	if err != nil {
		fmt.Fprintln(log, "unconfirmed", time.Now().UTC())
		return nil, fmt.Errorf("提交未确认，请先核对库存：%w", err)
	}
	fmt.Fprintln(log, "ok", time.Now().UTC())
	return result, nil
}

// 普通接口没有服务端去重，故提交前在本机独占登记；异常时不自动重放。
// 整盒使用服务端事务回执，即使响应丢失也可原样重试。
func reserve(p plan) (*os.File, error) {
	home, err := os.UserConfigDir()
	if err != nil {
		return nil, err
	}
	dir := filepath.Join(home, "filament-vault", "operations")
	if err = os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	opts := os.O_CREATE | os.O_WRONLY | os.O_APPEND
	if p.Operation != "box" {
		opts |= os.O_EXCL
	}
	f, err := os.OpenFile(filepath.Join(dir, digest(p.Target+"|"+p.Key)+".log"), opts, 0600)
	if errors.Is(err, os.ErrExist) {
		return nil, errors.New("这份预览已经提交过，请核对库存")
	}
	if err != nil {
		return nil, err
	}
	if _, err = fmt.Fprintln(f, "start", time.Now().UTC(), p.Operation, p.ID, p.Digest); err != nil {
		f.Close()
		return nil, err
	}
	return f, nil
}
