// Package service 实现核心业务规则、状态流转校验与跨仓储编排。
// 文件职责：提供双形态运行环境信息查询与桌面便携版局域网访问热切换编排。
// 所属模块：backend/internal/service
// 依赖边界：通过 SettingsRepository 持久化开关状态，通过 runtime.ServerManager 平滑重绑监听。
package service

import (
	"context"
	"errors"
	"fmt"
	"path/filepath"

	"filament-vault/backend/internal/config"
	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/repository"
	"filament-vault/backend/internal/runtime"
	"filament-vault/backend/internal/version"
)

var ErrDockerLanUnsupported = errors.New("Docker / NAS 容器模式下请通过容器端口映射管理网络访问")

// RuntimeService 定义双形态运行信息与局域网开关服务接口。
type RuntimeService interface {
	GetRuntimeInfo(ctx context.Context) model.RuntimeInfo
	SetLanAccess(ctx context.Context, enabled bool) (model.RuntimeInfo, error)
}

type runtimeService struct {
	cfg      config.Config
	settings repository.SettingsRepository
	manager  *runtime.ServerManager
}

// NewRuntimeService 创建双形态运行管理服务。
func NewRuntimeService(cfg config.Config, settings repository.SettingsRepository, manager *runtime.ServerManager) RuntimeService {
	return &runtimeService{
		cfg:      cfg,
		settings: settings,
		manager:  manager,
	}
}

func (s *runtimeService) GetRuntimeInfo(_ context.Context) model.RuntimeInfo {
	mode, lanEnabled, port := s.manager.CurrentState()
	return s.buildInfo(mode, lanEnabled, port)
}

func (s *runtimeService) SetLanAccess(ctx context.Context, enabled bool) (model.RuntimeInfo, error) {
	mode, _, port := s.manager.CurrentState()
	if mode == model.RuntimeModeDocker {
		return s.buildInfo(mode, true, port), ErrDockerLanUnsupported
	}

	flag := "0"
	if enabled {
		flag = "1"
	}
	if err := s.settings.Set(ctx, "lan_access_enabled", flag); err != nil {
		return model.RuntimeInfo{}, err
	}
	if err := s.manager.ScheduleSwitchLan(enabled); err != nil {
		return model.RuntimeInfo{}, err
	}
	return s.buildInfo(mode, enabled, port), nil
}

func (s *runtimeService) buildInfo(mode string, lanEnabled bool, port int) model.RuntimeInfo {
	var lanURLs []string
	if lanEnabled && mode == model.RuntimeModeDesktop {
		for _, ip := range runtime.ListLanIPv4() {
			lanURLs = append(lanURLs, fmt.Sprintf("http://%s:%d", ip, port))
		}
	}
	return model.RuntimeInfo{
		RuntimeMode:      mode,
		LanAccessEnabled: lanEnabled,
		Port:             port,
		LocalURL:         fmt.Sprintf("http://127.0.0.1:%d", port),
		LanURLs:          lanURLs,
		DataDir:          filepath.Dir(s.cfg.DBPath),
		AppVersion:       version.Version,
		GitCommit:        version.Commit,
		BuildTime:        version.BuildTime,
		SchemaVersion:    version.SchemaVersion,
	}
}
