/**
 * 文件职责：封装五金/配件库全部 /api/v1/accessories/* 接口调用。
 * 所属模块：frontend/src/services
 * 依赖边界：复用 requestJson，严禁引入 React 组件状态。
 */
import { requestJson } from '@/services/apiClient';
import type {
  AccessorySnapshotData,
  AddAccessoryBatchInput,
  AdjustAccessoryStockInput,
  CreateAccessoryInput,
  UpdateAccessoryBatchInput,
  UpdateAccessoryInput,
} from '@/types/accessory';

interface CreateAccessoryApiData {
  created_item_id: number;
  snapshot: AccessorySnapshotData;
}

export function fetchAccessorySnapshot(): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>('/accessories/snapshot');
}

export function createAccessoryApi(input: CreateAccessoryInput): Promise<CreateAccessoryApiData> {
  return requestJson<CreateAccessoryApiData>('/accessories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAccessoryApi(itemId: number, input: UpdateAccessoryInput): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function adjustAccessoryStockApi(
  itemId: number,
  input: AdjustAccessoryStockInput,
): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/${itemId}/adjust-stock`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteAccessoriesApi(itemIds: number[]): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>('/accessories/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ item_ids: itemIds }),
  });
}

export function addAccessoryBatchApi(input: AddAccessoryBatchInput): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>('/accessories/batches', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAccessoryBatchApi(
  batchId: number,
  input: UpdateAccessoryBatchInput,
): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/batches/${batchId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteAccessoryBatchApi(batchId: number): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/batches/${batchId}`, {
    method: 'DELETE',
  });
}
