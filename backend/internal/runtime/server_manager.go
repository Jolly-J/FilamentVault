// Package runtime 提供 Docker/NAS 与本地桌面便携版的双形态运行管理能力。
// 文件职责：管理 HTTP Listener 生命周期、端口冲突顺延探测，以及桌面版局域网访问开关的无重启热切换。
// 所属模块：backend/internal/runtime
// 依赖边界：仅依赖标准库 net/http 与 internal/config/model，禁止包含业务规则。
package runtime

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"sync"
	"time"

	"filament-vault/backend/internal/config"
	"filament-vault/backend/internal/model"
)

// ServerManager 管理单二进制的 HTTP 监听绑定与桌面版局域网访问热切换。
type ServerManager struct {
	cfg     config.Config
	handler http.Handler

	mu         sync.Mutex
	srv        *http.Server
	listener   net.Listener
	port       int
	lanEnabled bool
	closed     bool
}

// NewServerManager 创建运行管理器。
func NewServerManager(cfg config.Config, handler http.Handler) *ServerManager {
	return &ServerManager{
		cfg:     cfg,
		handler: handler,
		port:    cfg.DefaultPort,
	}
}

// Start 根据运行形态绑定监听地址并启动 HTTP 服务。
func (m *ServerManager) Start(initialLan bool) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if m.cfg.RuntimeMode == model.RuntimeModeDocker {
		ln, err := net.Listen("tcp", m.cfg.Addr)
		if err != nil {
			return fmt.Errorf("Docker 模式监听 %s 失败: %w", m.cfg.Addr, err)
		}
		if tcpAddr, ok := ln.Addr().(*net.TCPAddr); ok {
			m.port = tcpAddr.Port
		}
		m.lanEnabled = true
		m.startServeLocked(ln)
		log.Printf("耗材库后端已启动 [Docker/NAS 模式]，监听 %s，数据库 %s", m.cfg.Addr, m.cfg.DBPath)
		return nil
	}

	ln, chosenPort, err := listenDesktopWithFallback(initialLan, m.cfg.DefaultPort)
	if err != nil {
		return err
	}
	m.port = chosenPort
	m.lanEnabled = initialLan
	m.startServeLocked(ln)
	m.printDesktopBannerLocked()
	return nil
}

// ScheduleSwitchLan 在桌面便携版中异步平滑切换仅本机（127.0.0.1）与局域网可访问（0.0.0.0）。
func (m *ServerManager) ScheduleSwitchLan(enabled bool) error {
	m.mu.Lock()
	if m.cfg.RuntimeMode == model.RuntimeModeDocker {
		m.mu.Unlock()
		return errors.New("Docker / NAS 容器模式下请通过容器端口映射管理网络访问")
	}
	if m.closed || m.lanEnabled == enabled {
		m.mu.Unlock()
		return nil
	}
	m.mu.Unlock()

	// 短暂延迟等待当前 HTTP 响应刷出，避免客户端断开导致请求报错。
	go func() {
		time.Sleep(120 * time.Millisecond)
		m.mu.Lock()
		defer m.mu.Unlock()
		if m.closed || m.lanEnabled == enabled {
			return
		}

		oldSrv := m.srv
		if oldSrv != nil {
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			_ = oldSrv.Shutdown(ctx)
			cancel()
		}

		addr := buildBindAddr(enabled, m.port)
		ln, err := net.Listen("tcp", addr)
		if err != nil {
			// 若切换失败则尝试回退恢复原监听，保证服务不中断。
			log.Printf("切换监听地址 %s 失败: %v，尝试恢复原监听", addr, err)
			if fallbackLn, fbErr := net.Listen("tcp", buildBindAddr(m.lanEnabled, m.port)); fbErr == nil {
				m.startServeLocked(fallbackLn)
			}
			return
		}
		m.lanEnabled = enabled
		m.startServeLocked(ln)
		m.printDesktopBannerLocked()
	}()
	return nil
}

// CurrentState 线程安全返回当前运行模式、局域网开关与实际端口。
func (m *ServerManager) CurrentState() (mode string, lanEnabled bool, port int) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.cfg.RuntimeMode, m.lanEnabled, m.port
}

// Shutdown 优雅关闭当前活动的 HTTP 服务。
func (m *ServerManager) Shutdown(ctx context.Context) error {
	m.mu.Lock()
	m.closed = true
	srv := m.srv
	m.mu.Unlock()

	if srv == nil {
		return nil
	}
	return srv.Shutdown(ctx)
}

func (m *ServerManager) startServeLocked(ln net.Listener) {
	srv := &http.Server{
		Addr:              ln.Addr().String(),
		Handler:           m.handler,
		ReadHeaderTimeout: 10 * time.Second,
	}
	m.listener = ln
	m.srv = srv
	go func(s *http.Server, l net.Listener) {
		if err := s.Serve(l); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Printf("HTTP 服务异常退出: %v", err)
		}
	}(srv, ln)
}

func (m *ServerManager) printDesktopBannerLocked() {
	log.Printf("耗材库已启动 [本地便携模式]，数据库: %s", m.cfg.DBPath)
	log.Printf("本机访问地址: http://127.0.0.1:%d", m.port)
	if m.lanEnabled {
		ips := ListLanIPv4()
		if len(ips) > 0 {
			for _, ip := range ips {
				log.Printf("局域网/手机访问地址: http://%s:%d", ip, m.port)
			}
		} else {
			log.Printf("已开启局域网监听 (0.0.0.0:%d)，请确保已连接局域网", m.port)
		}
	} else {
		log.Println("局域网访问当前已关闭（可在网页「系统设置」中一键开启供手机访问）")
	}
}

func listenDesktopWithFallback(lan bool, preferredPort int) (net.Listener, int, error) {
	candidates := []int{preferredPort}
	for p := 18080; p <= 18099; p++ {
		if p != preferredPort {
			candidates = append(candidates, p)
		}
	}
	var lastErr error
	for _, p := range candidates {
		ln, err := net.Listen("tcp", buildBindAddr(lan, p))
		if err == nil {
			return ln, p, nil
		}
		lastErr = err
	}
	return nil, 0, fmt.Errorf("未找到可用监听端口: %w", lastErr)
}

func buildBindAddr(lan bool, port int) string {
	if lan {
		return fmt.Sprintf("0.0.0.0:%d", port)
	}
	return fmt.Sprintf("127.0.0.1:%d", port)
}
