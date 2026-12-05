// Package catalogdata 提供编译进 Go 二进制的 6 品牌离线标准色库快照。
// 文件职责：通过 go:embed 读取内置 manifest.json 与 brands/*.json 并反序列化为标准色库包。
// 所属模块：backend/internal/catalogdata
// 依赖边界：仅依赖标准库 embed/encoding/json 与 internal/model，禁止引入数据库或网络逻辑。
package catalogdata

import (
	"embed"
	"encoding/json"
	"fmt"
	"path"

	"filament-vault/backend/internal/model"
)

//go:embed manifest.json brands/*.json
var embeddedFS embed.FS

// LoadEmbeddedBundle 读取编译时嵌入的标准多品牌色库总索引与各品牌文件。
func LoadEmbeddedBundle() (model.CatalogBundle, error) {
	var bundle model.CatalogBundle

	manifestBytes, err := embeddedFS.ReadFile("manifest.json")
	if err != nil {
		return bundle, fmt.Errorf("读取内置色库索引失败: %w", err)
	}
	if err := json.Unmarshal(manifestBytes, &bundle.Manifest); err != nil {
		return bundle, fmt.Errorf("解析内置色库索引失败: %w", err)
	}

	bundle.Brands = make([]model.CatalogBrandFile, 0, len(bundle.Manifest.Brands))
	for _, meta := range bundle.Manifest.Brands {
		cleanPath := path.Clean(meta.File)
		brandBytes, err := embeddedFS.ReadFile(cleanPath)
		if err != nil {
			return bundle, fmt.Errorf("读取内置品牌色库(%s)失败: %w", cleanPath, err)
		}
		var brandFile model.CatalogBrandFile
		if err := json.Unmarshal(brandBytes, &brandFile); err != nil {
			return bundle, fmt.Errorf("解析内置品牌色库(%s)失败: %w", cleanPath, err)
		}
		bundle.Brands = append(bundle.Brands, brandFile)
	}

	return bundle, nil
}
