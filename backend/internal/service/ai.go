// Package service 提供耗材库功能。
// 文件职责：管理本机开关、授权状态、密钥撤销和操作历史。
// 所属模块：backend/internal/service
// 依赖边界：不依赖 HTTP 层，数据通过仓储读写。
package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"runtime"
	"sync"
	"time"

	"filament-vault/backend/internal/aiconnect"
	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
)

const (
	// AIRead 允许读取库存及预览。
	AIRead = "read"
	// AIEntry 另允许新增和补货。
	AIEntry = "entry"
	// AIStock 另允许盘点、领用、拆封和耗尽。
	AIStock     = "stock"
	aiStateKey  = "ai_access_v1"
	aiEventsKey = "ai_access_recent"
)

// 一次写入权限及密钥摘要，避免异常重启时误用上一档权限的旧密钥。
type aiGrant struct {
	Mode string `json:"mode"`
	Hash []byte `json:"hash,omitempty"`
}

// AIService 管理同一安装、同一系统账号下的本机 CLI 授权。
type AIService struct {
	mu               sync.RWMutex
	settings         repository.SettingsRepository
	cli, guide, path string
	profile          aiconnect.Profile
	grant            aiGrant
	events           []model.AIEvent
	approve          func(context.Context, string) bool
	cancel           context.CancelFunc
	generation       uint64
	connected        bool
	lastAttempt      time.Time
}

// NewAIService 由启动入口注入系统确认框，不向前端提供审批接口。
func NewAIService(settings repository.SettingsRepository, approve func(context.Context, string) bool, cli, guide string) *AIService {
	path, _ := aiconnect.Path(cli)
	return &AIService{settings: settings, cli: cli, guide: guide, path: path, grant: aiGrant{Mode: "off"}, approve: approve}
}

func (s *AIService) available() bool {
	if s.path == "" || s.profile.Address == "" || s.approve == nil {
		return false
	}
	for _, p := range []string{s.cli, s.guide} {
		info, err := os.Stat(p)
		if err != nil || !info.Mode().IsRegular() || (p == s.cli && runtime.GOOS != "windows" && info.Mode()&0111 == 0) {
			return false
		}
	}
	return true
}

// Start 仅发布本次运行的证书和地址，API Key 不通过发现文件下发。
func (s *AIService) Start(ctx context.Context, profile aiconnect.Profile) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.profile = profile
	if history, e := s.settings.Get(ctx, aiEventsKey); e == nil && history != "" {
		_ = json.Unmarshal([]byte(history), &s.events)
	}
	raw, err := s.settings.Get(ctx, aiStateKey)
	if err != nil || raw == "" {
		return err
	}
	var g aiGrant
	if err = json.Unmarshal([]byte(raw), &g); err != nil {
		return err
	}
	if g.Mode == "off" {
		return nil
	}
	if !validMode(g.Mode) || !s.available() {
		return errors.New("AI 接入配置无效或配套文件缺失")
	}
	if err = aiconnect.Write(s.path, s.profile); err != nil {
		return err
	}
	s.grant = g
	return nil
}

func validMode(mode string) bool { return mode == AIRead || mode == AIEntry || mode == AIStock }

// Stop 删除发现文件，已确认的授权可供同一安装下次启动复用。
func (s *AIService) Stop() {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.cancel != nil {
		s.cancel()
	}
	s.generation++
	s.grant = aiGrant{Mode: "off"}
	aiconnect.Remove(s.path, s.profile.Cert)
}

// needsRepairLocked 检测数据库已保存历史配对摘要但当前安装路径下缺少匹配密钥的场景（如从便携版切到安装版）。
func (s *AIService) needsRepairLocked() bool {
	if !s.available() || s.grant.Mode == "off" || len(s.grant.Hash) == 0 || s.cancel != nil || s.connected {
		return false
	}
	key, err := aiconnect.LoadKey(s.path)
	return err != nil || !s.validKey(key)
}

func (s *AIService) status() model.AIStatus {
	state := model.AIStatus{
		Paired:      len(s.grant.Hash) > 0,
		Pending:     s.cancel != nil,
		Connected:   s.connected,
		NeedsRepair: s.needsRepairLocked(),
		Mode:        s.grant.Mode,
		Available:   s.available(),
		Events:      append([]model.AIEvent{}, s.events...),
	}
	if state.Available && state.Mode != "off" {
		state.CLI = s.cli
	}
	return state
}

// Status 返回当前状态，排除密钥、摘要和证书。
func (s *AIService) Status() model.AIStatus {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.status()
}

func (s *AIService) save(ctx context.Context, g aiGrant) error {
	raw, _ := json.Marshal(g)
	if err := s.settings.Set(ctx, aiStateKey, string(raw)); err != nil {
		return err
	}
	s.grant = g
	s.connected = false
	s.generation++
	return nil
}

// SetMode 关闭、撤销和权限变更使正在等待及已发放的密钥失效。升级需重新人工授权。
func (s *AIService) SetMode(ctx context.Context, mode string) (model.AIStatus, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if mode == "revoke" {
		mode = s.grant.Mode
	}
	if mode != "off" {
		if !validMode(mode) || !s.available() {
			return model.AIStatus{}, ErrInvalidInput
		}
		if err := aiconnect.Write(s.path, s.profile); err != nil {
			return model.AIStatus{}, err
		}
	}
	if err := s.save(ctx, aiGrant{Mode: mode}); err != nil {
		if s.grant.Mode == "off" {
			aiconnect.Remove(s.path, s.profile.Cert)
		}
		return model.AIStatus{}, err
	}
	if s.cancel != nil {
		s.cancel()
	}
	aiconnect.ClearKey(s.path)
	if mode == "off" {
		aiconnect.Remove(s.path, s.profile.Cert)
	}
	return s.status(), nil
}

// Pair 一次只接受一个确认。等待系统对话框时释放锁，关闭服务或修改权限都能使授权失效。
func (s *AIService) Pair(ctx context.Context) (string, error) {
	s.mu.Lock()
	if s.grant.Mode == "off" || s.cancel != nil || time.Since(s.lastAttempt) < 5*time.Second || !s.available() {
		s.mu.Unlock()
		return "", errors.New("接入未开启、已有确认请求或操作过于频繁")
	}
	level := map[string]string{AIRead: "只读查询", AIEntry: "查询、录入和补货", AIStock: "查询、录入、补货、领用与盘点"}[s.grant.Mode]
	generation := s.generation
	ctx, cancel := context.WithTimeout(ctx, 90*time.Second)
	s.cancel = cancel
	s.lastAttempt = time.Now()
	s.mu.Unlock()
	defer cancel()
	text := fmt.Sprintf("是否授权本机 fv 使用耗材库？\n\n权限：%s\n将生成新 API Key 并替换旧授权。同一系统账号下的工具可共用。\n\n只在你刚刚发起连接时允许。", level)
	approved := s.approve(ctx, text)
	s.mu.Lock()
	defer s.mu.Unlock()
	s.cancel = nil
	if !approved || ctx.Err() != nil || s.generation != generation {
		return "", errors.New("用户拒绝、窗口不可用、授权超时或权限已改变")
	}
	// 生成 32 字节随机密钥，确保客户端保存格式不依赖 rand.Text 的实现长度。
	var secret [32]byte
	rand.Read(secret[:])
	key := "fv_" + base64.RawURLEncoding.EncodeToString(secret[:])
	hash := sha256.Sum256([]byte(key))
	if err := s.save(ctx, aiGrant{Mode: s.grant.Mode, Hash: hash[:]}); err != nil {
		return "", errors.New("保存授权失败")
	}
	return key, nil
}

func (s *AIService) validKey(key string) bool {
	hash := sha256.Sum256([]byte(key))
	return key != "" && s.grant.Mode != "off" && subtle.ConstantTimeCompare(s.grant.Hash, hash[:]) == 1
}

// Check 每次请求都核对密钥和操作权限，未声明的动作默认拒绝。
func (s *AIService) Check(key, level string) (bool, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if !s.validKey(key) {
		return false, false
	}
	m := s.grant.Mode
	return true, level == AIRead || (level == AIEntry && (m == AIEntry || m == AIStock)) || (level == AIStock && m == AIStock)
}

// Record 保存最近 20 条已认证请求，不保存请求正文及凭据。
func (s *AIService) Record(key, action string, success bool) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if success && s.validKey(key) {
		s.connected = true
	}
	event := model.AIEvent{Time: time.Now().UTC().Format(time.RFC3339), Action: action, Success: success}
	s.events = append([]model.AIEvent{event}, s.events...)
	if len(s.events) > 20 {
		s.events = s.events[:20]
	}
	raw, _ := json.Marshal(s.events)
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	return s.settings.Set(ctx, aiEventsKey, string(raw))
}
