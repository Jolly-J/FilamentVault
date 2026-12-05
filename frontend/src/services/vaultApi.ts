/**
 * 文件职责：封装耗材规格、采购批次、库存流转与自定义字典的后端 REST API 请求。
 * 所属模块：frontend/src/services
 * 依赖边界：仅依赖 services/apiClient 与 types/api，严禁引入 React 组件。
 */
import { requestJson } from '@/services/apiClient';
import type { VaultSnapshotData } from '@/services/mockSeed';
import type {
  AddBatchInput,
  CreateFilamentInput,
  OptionCategory,
  UpdateBatchInput,
  UpdateSpecInput,
} from '@/types/api';

export interface CreateSpecResponse {
  created_spec_id: number;
  snapshot: VaultSnapshotData;
}

export function fetchVaultSnapshot(): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>('/vault/snapshot');
}

export function createFilamentApi(input: CreateFilamentInput): Promise<CreateSpecResponse> {
  return requestJson<CreateSpecResponse>('/specs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateSpecApi(specId: number, input: UpdateSpecInput): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>(`/specs/${specId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function addBatchApi(input: AddBatchInput): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>('/batches', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateBatchApi(batchId: number, input: UpdateBatchInput): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>(`/batches/${batchId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteBatchApi(batchId: number): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>(`/batches/${batchId}`, { method: 'DELETE' });
}

export function openSpoolApi(specId: number): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>(`/specs/${specId}/open-spool`, { method: 'POST' });
}

export function depleteSpoolApi(specId: number): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>(`/specs/${specId}/deplete-spool`, { method: 'POST' });
}

export function markSpecsDepletedApi(specIds: number[]): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>('/specs/batch-deplete', {
    method: 'POST',
    body: JSON.stringify({ spec_ids: specIds }),
  });
}

export function deleteSpecsApi(specIds: number[]): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>('/specs/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ spec_ids: specIds }),
  });
}

export function addOptionApi(
  category: OptionCategory,
  value: string,
  parentMaterial?: string,
): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>('/options', {
    method: 'POST',
    body: JSON.stringify({ category, value, parent_material: parentMaterial ?? '' }),
  });
}

export function deleteOptionApi(optionId: number): Promise<VaultSnapshotData> {
  return requestJson<VaultSnapshotData>(`/options/${optionId}`, { method: 'DELETE' });
}
