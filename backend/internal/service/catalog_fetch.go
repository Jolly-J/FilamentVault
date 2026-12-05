// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：从 GitHub / jsDelivr 镜像或自定义静态清单地址安全拉取标准色库总索引与各品牌 JSON。
// 所属模块：backend/internal/service
// 依赖边界：仅允许 http/https 协议，限制单文件读取上限与请求超时。
package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"filament-vault/backend/internal/model"
)

const maxCatalogResponseBytes = 5 << 20 // 单个清单文件限制 5 MiB，防止异常响应耗尽内存

var errInvalidSourceURL = errors.New("同步源地址格式无效，仅支持 http:// 或 https:// 开头的 manifest.json 地址")

func fetchRemoteCatalogBundle(ctx context.Context, manifestURL string) (model.CatalogBundle, error) {
	var bundle model.CatalogBundle

	baseParsed, err := validateHTTPURL(manifestURL)
	if err != nil {
		return bundle, err
	}

	client := &http.Client{Timeout: 15 * time.Second}
	manifestBytes, err := getBytesWithLimit(ctx, client, baseParsed.String())
	if err != nil {
		return bundle, fmt.Errorf("拉取色库索引失败: %w", err)
	}
	if err := json.Unmarshal(manifestBytes, &bundle.Manifest); err != nil {
		return bundle, fmt.Errorf("解析远程 manifest.json 失败: %w", err)
	}
	if len(bundle.Manifest.Brands) == 0 || len(bundle.Manifest.Brands) > 50 {
		return bundle, errors.New("远程色库索引不包含有效品牌列表")
	}

	bundle.Brands = make([]model.CatalogBrandFile, 0, len(bundle.Manifest.Brands))
	for _, meta := range bundle.Manifest.Brands {
		ref, err := url.Parse(strings.TrimSpace(meta.File))
		if err != nil {
			return bundle, fmt.Errorf("品牌索引路径无效(%s): %w", meta.File, err)
		}
		targetURL := baseParsed.ResolveReference(ref)
		if targetURL.Scheme != "http" && targetURL.Scheme != "https" {
			return bundle, fmt.Errorf("不允许的品牌资源协议: %s", targetURL.String())
		}

		brandBytes, err := getBytesWithLimit(ctx, client, targetURL.String())
		if err != nil {
			return bundle, fmt.Errorf("拉取品牌色库(%s)失败: %w", meta.Brand, err)
		}
		var bf model.CatalogBrandFile
		if err := json.Unmarshal(brandBytes, &bf); err != nil {
			return bundle, fmt.Errorf("解析品牌色库(%s)失败: %w", meta.Brand, err)
		}
		bundle.Brands = append(bundle.Brands, bf)
	}

	return bundle, nil
}

func validateHTTPURL(raw string) (*url.URL, error) {
	trimmed := strings.TrimSpace(raw)
	parsed, err := url.ParseRequestURI(trimmed)
	if err != nil || parsed.Host == "" || (parsed.Scheme != "http" && parsed.Scheme != "https") {
		return nil, errInvalidSourceURL
	}
	return parsed, nil
}

func getBytesWithLimit(ctx context.Context, client *http.Client, target string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "filament-vault/1.0")

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	return io.ReadAll(io.LimitReader(resp.Body, maxCatalogResponseBytes))
}
