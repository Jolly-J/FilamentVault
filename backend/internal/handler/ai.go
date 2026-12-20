// Package handler 提供耗材库功能。
// 文件职责：控制本机 AI 设置与受限业务请求，隔离网页免登录入口。
// 所属模块：backend/internal/handler
// 依赖边界：只调用服务层，不接触数据库。
package handler

import (
	"log"
	"net"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"filament-vault/backend/internal/model"
	"filament-vault/backend/internal/service"
)

// AIHandler 只处理同机接入。在本机以外保持原有局域网业务接口不变。
type AIHandler struct{ svc *service.AIService }

// NewAIHandler 创建 AI 接入处理器。
func NewAIHandler(s *service.AIService) *AIHandler { return &AIHandler{svc: s} }

func rejectAI(c *gin.Context, status int, msg string) {
	c.AbortWithStatusJSON(status, model.NewErrorResponse(status*100+1, msg))
}

// localAI 检查真实对端而非客户端可控制的转发头；不允许代理把远端请求伪装成本机。
func localAI(r *http.Request) bool {
	peer, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil || !net.ParseIP(peer).IsLoopback() {
		return false
	}
	host, _, err := net.SplitHostPort(r.Host)
	if err != nil || (host != "localhost" && host != "127.0.0.1" && host != "::1") {
		return false
	}
	for _, h := range []string{"Forwarded", "X-Forwarded-For", "X-Real-IP", "X-Forwarded-Host"} {
		if r.Header.Get(h) != "" {
			return false
		}
	}
	return true
}

// Settings 限制设置读写为同源管理页面的显式请求，禁止跨站页面静默开启。
func (h *AIHandler) Settings(c *gin.Context) {
	c.Header("Cache-Control", "no-store")
	r := c.Request
	origin := r.Header.Get("Origin")
	if !localAI(r) || c.GetHeader("X-FV-Settings") != "1" ||
		(origin != "" && origin != "http://"+r.Host) ||
		(c.GetHeader("Sec-Fetch-Site") != "" && c.GetHeader("Sec-Fetch-Site") != "same-origin") {
		rejectAI(c, 403, "请从耗材库本机打开设置")
		return
	}
	if r.Method == http.MethodGet {
		c.JSON(200, model.NewSuccessResponse(h.svc.Status()))
		return
	}
	var req struct {
		Mode string `json:"mode" binding:"required"`
	}
	if origin == "" || c.ContentType() != "application/json" || c.ShouldBindJSON(&req) != nil {
		rejectAI(c, 400, "请在本机页面选择接入权限")
		return
	}
	state, err := h.svc.SetMode(r.Context(), req.Mode)
	if err != nil {
		rejectAI(c, 400, "无法更新 AI 接入，请检查权限选项和本机连接文件")
		return
	}
	c.JSON(200, model.NewSuccessResponse(state))
}

// Pair 只接受本机加密请求，用户在操作系统窗口中确认后才通过该连接返回一次密钥。
func (h *AIHandler) Pair(c *gin.Context) {
	c.Header("Cache-Control", "no-store")
	if c.Request.TLS == nil || !localAI(c.Request) || c.GetHeader("Origin") != "" || c.GetHeader("X-FV-Pair") != "1" {
		rejectAI(c, 403, "请从本机 CLI 发起连接")
		return
	}
	key, err := h.svc.Pair(c.Request.Context())
	if err != nil {
		rejectAI(c, 403, err.Error())
		return
	}
	c.JSON(200, model.NewSuccessResponse(gin.H{"api_key": key}))
}

// Require 对每个专用接口执行服务端权限检查，并记录已认证操作的结果。
func (h *AIHandler) Require(level, action string) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		token, ok := strings.CutPrefix(c.GetHeader("Authorization"), "Bearer ")
		if c.Request.TLS == nil || !ok || !localAI(c.Request) || c.GetHeader("Origin") != "" {
			rejectAI(c, 403, "仅允许本机 AI 客户端访问")
			return
		}
		valid, allowed := h.svc.Check(token, level)
		if !valid {
			rejectAI(c, 401, "AI 接入已关闭或授权已失效")
			return
		}
		if !allowed {
			rejectAI(c, 403, "当前 AI 权限不允许此操作")
		} else {
			c.Next()
		}
		if err := h.svc.Record(token, action, c.Writer.Status() < 400); err != nil {
			log.Print("无法保存 AI 操作记录")
		}
	}
}
