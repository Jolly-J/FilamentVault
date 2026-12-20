/**
 * 文件职责：封装双形态运行环境查询与桌面便携版局域网访问开关切换 API。
 * 所属模块：frontend/src/services
 * 依赖边界：仅依赖 services/apiClient 与 types/catalog，严禁引入 React 组件。
 */
import { requestJson } from '@/services/apiClient';
import type { AIMode, AIStatus, RuntimeInfo } from '@/types/catalog';

/** 读取本机或容器运行方式。 */
export function fetchRuntimeInfo(): Promise<RuntimeInfo> {
  return requestJson<RuntimeInfo>('/system/runtime');
}

/** 切换局域网监听。 */
export function setLanAccessApi(enabled: boolean): Promise<RuntimeInfo> {
  return requestJson<RuntimeInfo>('/system/lan-access', {
    method: 'PUT',
    body: JSON.stringify({ enabled }),
  });
}

/** 仅在本机同源页面读取状态或显式切换权限。 */
export function aiAccessApi(mode?: AIMode | 'revoke'): Promise<AIStatus> {
  return requestJson<AIStatus>('/system/ai', {
    method: mode ? 'PUT' : 'GET',
    headers: { 'X-FV-Settings': '1', 'Content-Type': 'application/json' },
    body: mode ? JSON.stringify({ mode }) : undefined,
    cache: 'no-store',
  });
}
