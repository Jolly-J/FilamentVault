/**
 * 文件职责：封装统一的 /api/v1 HTTP 请求客户端、超时控制与后端响应解包逻辑。
 * 所属模块：frontend/src/services
 * 依赖边界：仅依赖 types/api 与浏览器标准 fetch，严禁引入 React 组件。
 */
import { getResolvedLocale } from '@/i18n/I18nContext';
import { LOCALE_MESSAGES } from '@/i18n/locales';
import type { ApiResponse, HealthStatus } from '@/types/api';

const API_BASE = '/api/v1';

/** 统一业务请求错误类型，携带后端业务状态码与可读中文提示。 */
export class ApiError extends Error {
  readonly code: number;
  readonly httpStatus: number;

  constructor(message: string, code: number, httpStatus: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

/** 通用 JSON 请求封装，自动解包 { code, message, data } 并在失败时抛出 ApiError。 */
export async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || payload.code !== 0) {
    const fallback = LOCALE_MESSAGES[getResolvedLocale()].apiRequestFailed;
    throw new ApiError(payload.message || fallback, payload.code ?? -1, response.status);
  }

  return payload.data as T;
}

/** 探测后端服务与 SQLite 数据库连通状态。 */
export function fetchHealthStatus(): Promise<HealthStatus> {
  return requestJson<HealthStatus>('/health');
}
