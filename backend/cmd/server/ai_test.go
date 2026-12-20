// Package main 验证 AI 专用端口端到端接入。
// 文件职责：用临时 SQLite、真实 TLS、服务路由和模拟系统确认验证授权生命周期。
// 所属模块：backend/cmd/server
// 依赖边界：仅临时目录和本机回环，禁止调用真实系统窗口或访问用户配置。
package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"filament-vault/backend/internal/aiconnect"
	"filament-vault/backend/internal/config"
	"filament-vault/backend/internal/database"
	"filament-vault/backend/internal/handler"
	"filament-vault/backend/internal/repository"
	"filament-vault/backend/internal/router"
	"filament-vault/backend/internal/service"
)

// TestAIApprovalAndLAN 验证未授权、拒绝、批准、换端口、撤销、权限分级及普通网页兼容。
func TestAIApprovalAndLAN(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	for _, key := range []string{"HOME", "XDG_CONFIG_HOME", "AppData"} {
		t.Setenv(key, dir)
	}
	cli, guide := filepath.Join(dir, "fv"), filepath.Join(dir, "SKILL.md")
	for _, name := range []string{cli, guide} {
		if e := os.WriteFile(name, []byte("fixture"), 0700); e != nil {
			t.Fatal(e)
		}
	}
	path, _ := aiconnect.Path(cli)
	db, err := database.OpenSQLite(filepath.Join(dir, "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err = database.Migrate(db); err != nil {
		t.Fatal(err)
	}
	settings := repository.NewSettingsRepository(db)
	var ai *service.AIService
	var web http.Handler
	var client *http.Client
	var address string
	launch := func(approve func(context.Context, string) bool) func() {
		ai = service.NewAIService(settings, approve, cli, guide)
		h := router.Handlers{
			AI:        handler.NewAIHandler(ai),
			Health:    handler.NewHealthHandler(service.NewHealthService(repository.NewHealthRepository(db))),
			Accessory: handler.NewAccessoryHandler(service.NewAccessoryService(repository.NewAccessoryRepository(db))),
		}
		web = router.New(config.Config{GinMode: "test", AllowOrigin: "*"}, h)
		ln, profile, e := aiconnect.Listen()
		if e != nil {
			t.Fatal(e)
		}
		if e = ai.Start(ctx, profile); e != nil {
			t.Fatal(e)
		}
		server := &http.Server{Handler: router.NewAI(h)}
		go server.Serve(ln)
		tr, e := aiconnect.Transport(profile)
		if e != nil {
			t.Fatal(e)
		}
		client = &http.Client{Transport: tr}
		address = profile.Address
		return func() { ai.Stop(); server.Close(); tr.CloseIdleConnections() }
	}
	call := func(method, route, key, body string, want int) []byte {
		req, _ := http.NewRequest(method, address+"/api/v1/ai/"+route, strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		if route == "pair" {
			req.Header.Set("X-FV-Pair", "1")
		}
		if key != "" {
			req.Header.Set("Authorization", "Bearer "+key)
		}
		res, e := client.Do(req)
		if e != nil {
			t.Fatal(e)
		}
		defer res.Body.Close()
		data, e := io.ReadAll(res.Body)
		if e != nil || res.StatusCode != want {
			t.Fatalf("%s got %d wanted %d", route, res.StatusCode, want)
		}
		return data
	}
	mode := func(m string) {
		if _, e := ai.SetMode(ctx, m); e != nil {
			t.Fatal(e)
		}
	}
	pair := func() string {
		var reply struct {
			Data struct {
				Key string `json:"api_key"`
			} `json:"data"`
		}
		if json.Unmarshal(call("POST", "pair", "", "", 200), &reply) != nil || len(reply.Data.Key) < 32 {
			t.Fatal("授权结果缺失")
		}
		return reply.Data.Key
	}
	stop := launch(func(context.Context, string) bool { return false })
	if _, e := os.Stat(path); !os.IsNotExist(e) {
		t.Fatal("未开启时不应发布连接")
	}
	for _, test := range []struct {
		route, peer, origin string
		want                int
	}{
		{"accessories/snapshot", "192.0.2.1:8080", "", 200},
		{"ai/health", "127.0.0.1:8000", "", 404},
		{"system/ai", "192.0.2.1:8080", "", 403},
		{"system/ai", "127.0.0.1:8000", "http://example.invalid", 403},
		{"system/ai", "127.0.0.1:8000", "", 200},
	} {
		r := httptest.NewRequest("GET", "http://127.0.0.1:8000/api/v1/"+test.route, nil)
		r.RemoteAddr = test.peer
		r.Header.Set("Origin", test.origin)
		r.Header.Set("X-FV-Settings", "1")
		w := httptest.NewRecorder()
		web.ServeHTTP(w, r)
		if w.Code != test.want {
			t.Fatalf("%s %d", test.route, w.Code)
		}
	}
	mode("read")
	call("POST", "pair", "", "", 403)
	if ai.Status().Paired {
		t.Fatal("拒绝后不得发放密钥")
	}
	stop()
	yes := func(context.Context, string) bool { return true }
	stop = launch(yes)
	call("GET", "health", "", "", 403)
	call("GET", "health", "wrong", "", 401)
	key := pair()
	call("GET", "health", key, "", 200)
	add := `{"category":"磁铁","name":"样例","quantity":3}`
	call("POST", "accessories", key, add, 403)
	call("POST", "accessories/batch-delete", key, "{}", 404)
	if !ai.Status().Connected {
		t.Fatal("未更新连接状态")
	}
	info, _ := json.Marshal(ai.Status())
	raw, _ := os.ReadFile(path)
	stored, _ := settings.Get(ctx, "ai_access_v1")
	if strings.Contains(string(info)+string(raw)+stored, key) {
		t.Fatal("明文 API Key 泄露")
	}
	stop()
	stop = launch(yes)
	call("GET", "health", key, "", 200)
	mode("entry")
	call("GET", "health", key, "", 401)
	k2 := pair()
	call("POST", "accessories", k2, add, 200)
	call("POST", "accessories/1/adjust-stock", k2, `{"mode":"delta","delta":-1}`, 403)
	stop()
	stop = launch(yes)
	mode("stock")
	k3 := pair()
	call("POST", "accessories/1/adjust-stock", k3, `{"mode":"delta","delta":-1}`, 200)
	mode("revoke")
	call("GET", "health", k3, "", 401)
	mode("off")
	call("POST", "pair", "", "", 403)
	stop()
	started := make(chan struct{})
	stop = launch(func(ctx context.Context, _ string) bool { close(started); <-ctx.Done(); return true })
	defer stop()
	mode("read")
	done := make(chan error, 1)
	go func() { _, e := ai.Pair(ctx); done <- e }()
	<-started
	mode("off")
	if e := <-done; e == nil || ai.Status().Paired {
		t.Fatal("关闭后不得继续签发密钥")
	}
}
