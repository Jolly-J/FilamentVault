/**
 * 文件职责：封装多品牌标准色库查询、GitHub 检查/同步预览、本地 JSON 导入导出与自定义色卡 API。
 * 所属模块：frontend/src/services
 * 依赖边界：仅依赖 services/apiClient 与 types/catalog，严禁引入 React 组件。
 */
import { requestJson } from '@/services/apiClient';
import type {
  CatalogBundle,
  CatalogColor,
  CatalogState,
  CatalogSyncPreview,
  CatalogSyncResult,
  CreateCatalogColorInput,
  UpdateCatalogColorInput,
} from '@/types/catalog';

export function fetchCatalogState(): Promise<CatalogState> {
  return requestJson<CatalogState>('/catalog');
}

export function checkCatalogUpdateApi(sourceUrl: string): Promise<CatalogSyncPreview> {
  return requestJson<CatalogSyncPreview>('/catalog/check', {
    method: 'POST',
    body: JSON.stringify({ source_url: sourceUrl }),
  });
}

export function applyCatalogSyncApi(sourceUrl: string): Promise<CatalogSyncResult> {
  return requestJson<CatalogSyncResult>('/catalog/sync', {
    method: 'POST',
    body: JSON.stringify({ source_url: sourceUrl }),
  });
}

export function importCatalogBundleApi(bundle: CatalogBundle): Promise<CatalogSyncResult> {
  return requestJson<CatalogSyncResult>('/catalog/import', {
    method: 'POST',
    body: JSON.stringify(bundle),
  });
}

export function exportCatalogBundleApi(includeCustom = true): Promise<CatalogBundle> {
  return requestJson<CatalogBundle>(`/catalog/export?include_custom=${includeCustom ? 'true' : 'false'}`);
}

export function createCustomCatalogColorApi(input: CreateCatalogColorInput): Promise<CatalogColor> {
  return requestJson<CatalogColor>('/catalog/colors', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCatalogColorApi(id: number, input: UpdateCatalogColorInput): Promise<CatalogState> {
  return requestJson<CatalogState>(`/catalog/colors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteOrHideCatalogColorApi(id: number): Promise<CatalogState> {
  return requestJson<CatalogState>(`/catalog/colors/${id}`, { method: 'DELETE' });
}

export function restoreOfficialCatalogApi(): Promise<CatalogState> {
  return requestJson<CatalogState>('/catalog/restore', { method: 'POST' });
}
