// Package service 提供耗材库功能。
// 文件职责：验证安装路径变更（如从便携 ZIP 切换至安装版）时 AI 重新配对检测零误报且可自动消警。
// 所属模块：backend/internal/service
// 依赖边界：使用内存 SettingsRepository 与临时 XDG/HOME 目录，不污染真实系统配置。
package service

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"filament-vault/backend/internal/aiconnect"
)

type memSettingsRepo map[string]string

func (m memSettingsRepo) Get(_ context.Context, key string) (string, error) { return m[key], nil }
func (m memSettingsRepo) Set(_ context.Context, key, value string) error {
	m[key] = value
	return nil
}

func TestAIServiceNeedsRepairOnInstallPathChange(t *testing.T) {
	tmp := t.TempDir()
	// 隔离 os.UserConfigDir()，确保测试密钥仅落在临时目录。
	t.Setenv("HOME", tmp)
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(tmp, "config"))
	t.Setenv("APPDATA", filepath.Join(tmp, "appdata"))

	mkBundle := func(name string) (string, string) {
		dir := filepath.Join(tmp, name)
		if err := os.MkdirAll(dir, 0o700); err != nil {
			t.Fatal(err)
		}
		cli := filepath.Join(dir, "fv")
		guide := filepath.Join(dir, "SKILL.md")
		if err := os.WriteFile(cli, []byte("#!/bin/sh\n"), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(guide, []byte("skill"), 0o600); err != nil {
			t.Fatal(err)
		}
		return cli, guide
	}

	oldCLI, oldGuide := mkBundle("portable")
	newCLI, newGuide := mkBundle("installed")
	approve := func(context.Context, string) bool { return true }
	profile := aiconnect.Profile{Address: "https://127.0.0.1:18443", Cert: []byte("cert")}

	repo := memSettingsRepo{}
	ctx := context.Background()

	// 1. 仅开启未配对过（无历史 Hash）不应误报 needs_repair。
	rawUnpaired, _ := json.Marshal(aiGrant{Mode: AIEntry})
	repo[aiStateKey] = string(rawUnpaired)
	svcUnpaired := NewAIService(repo, approve, newCLI, newGuide)
	if err := svcUnpaired.Start(ctx, profile); err != nil {
		t.Fatalf("启动未配对服务失败: %v", err)
	}
	if svcUnpaired.Status().NeedsRepair {
		t.Fatal("未曾配对的新用户不应触发 needs_repair")
	}

	// 2. 模拟旧便携目录已完成配对（密钥保存在 oldCLI 哈希路径），切换至 newCLI 启动应精准提示。
	secret := "fv_0123456789abcdefghijklmnopqrstuvwxyz"
	sum := sha256.Sum256([]byte(secret))
	rawPaired, _ := json.Marshal(aiGrant{Mode: AIEntry, Hash: sum[:]})
	repo[aiStateKey] = string(rawPaired)

	oldPath, err := aiconnect.Path(oldCLI)
	if err != nil {
		t.Fatal(err)
	}
	if err := aiconnect.StoreKey(oldPath, secret); err != nil {
		t.Fatal(err)
	}
	_ = oldGuide

	svcMoved := NewAIService(repo, approve, newCLI, newGuide)
	if err := svcMoved.Start(ctx, profile); err != nil {
		t.Fatalf("启动迁移后服务失败: %v", err)
	}
	if !svcMoved.Status().NeedsRepair {
		t.Fatal("旧目录已配对而新目录无匹配密钥时，必须返回 needs_repair=true")
	}

	// 3. 重新授权将匹配密钥写入新安装路径后，提示自动消失。
	newPath, err := aiconnect.Path(newCLI)
	if err != nil {
		t.Fatal(err)
	}
	if err := aiconnect.StoreKey(newPath, secret); err != nil {
		t.Fatal(err)
	}
	if svcMoved.Status().NeedsRepair {
		t.Fatal("新目录已写入匹配密钥后，needs_repair 应自动变为 false")
	}
}
