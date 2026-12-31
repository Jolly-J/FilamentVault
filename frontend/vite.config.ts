/**
 * 文件职责：配置 Vite 前端构建工具、Tailwind CSS v4 插件、路径别名与开发期后端代理。
 * 所属模块：frontend
 * 依赖边界：仅包含构建与开发服务器配置，不引入业务源码。
 */
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, './package.json'), 'utf8')) as { version: string };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // 离线演示模式或后端暂未连接时，兜底展示与当前前端构建一致的应用版本号
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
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
      // 后端需要核对真实 Origin，禁止通过公开的开发代理转发远端管理请求。
      '/api/v1/system/ai': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: false,
        configure(proxy) {
          proxy.on('proxyReq', (outgoing, incoming) => {
            const peer = incoming.socket.remoteAddress;
            if (peer !== '127.0.0.1' && peer !== '::1' && peer !== '::ffff:127.0.0.1') {
              outgoing.removeHeader('X-FV-Settings');
            }
          });
        },
      },
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        // 专用命令行直接连接 Go 端口，不需要 Vite 中转。
        xfwd: true,
      },
    },
  },
});
