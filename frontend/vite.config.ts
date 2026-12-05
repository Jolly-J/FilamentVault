/**
 * 文件职责：配置 Vite 前端构建工具、Tailwind CSS v4 插件、路径别名与开发期后端代理。
 * 所属模块：frontend
 * 依赖边界：仅包含构建与开发服务器配置，不引入业务源码。
 */
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    // 本地前后端分离开发时，将 /api 请求代理到 Go 后端，避免跨域问题。
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
});
