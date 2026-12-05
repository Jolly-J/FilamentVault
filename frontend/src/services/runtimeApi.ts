/**
 * 文件职责：封装双形态运行环境查询与桌面便携版局域网访问开关切换 API。
 * 所属模块：frontend/src/services
 * 依赖边界：仅依赖 services/apiClient 与 types/catalog，严禁引入 React 组件。
 */
import { requestJson } from '@/services/apiClient';
import type { RuntimeInfo } from '@/types/catalog';

export function fetchRuntimeInfo(): Promise<RuntimeInfo> {
  return requestJson<RuntimeInfo>('/system/runtime');
}

export function setLanAccessApi(enabled: boolean): Promise<RuntimeInfo> {
  return requestJson<RuntimeInfo>('/system/lan-access', {
    method: 'PUT',
    body: JSON.stringify({ enabled }),
  });
}
