/**
 * 文件职责：React 应用客户端挂载入口。
 * 所属模块：frontend/src
 * 依赖边界：仅挂载根组件与全局样式，不承载任何业务逻辑。
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
