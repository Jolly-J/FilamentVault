/**
 * 文件职责：封装五金/配件库全部 /api/v1/accessories/* 接口调用。
 * 所属模块：frontend/src/services
 * 依赖边界：复用 requestJson，严禁引入 React 组件状态。
 */
import { requestJson } from '@/services/apiClient';
import type {
  AccessorySnapshotData,
  BoxInput,
  BoxPlan,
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

/** 读取配件、批次与整盒采购。 */
export function fetchAccessorySnapshot(): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>('/accessories/snapshot');
}

/** 新增单个配件。 */
export function createAccessoryApi(input: CreateAccessoryInput): Promise<CreateAccessoryApiData> {
  return requestJson<CreateAccessoryApiData>('/accessories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** 保存配件档案。 */
export function updateAccessoryApi(itemId: number, input: UpdateAccessoryInput): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

/** 按差额领用或设置盘点数量。 */
export function adjustAccessoryStockApi(
  itemId: number,
  input: AdjustAccessoryStockInput,
): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/${itemId}/adjust-stock`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// 只传原流水编号，不能把客户端缓存的库存当成撤销后的库存。
/** 撤销一笔仍可回退的配件操作。 */
export function undoStockApi(id: number): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/events/${id}/undo`, { method: 'POST' });
}

/** 删除选中配件。 */
export function deleteAccessoriesApi(itemIds: number[]): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>('/accessories/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ item_ids: itemIds }),
  });
}

/** 记录补货并累加库存。 */
export function addAccessoryBatchApi(input: AddAccessoryBatchInput): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>('/accessories/batches', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** 更正单件采购，不回写库存。 */
export function updateAccessoryBatchApi(
  batchId: number,
  input: UpdateAccessoryBatchInput,
): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/batches/${batchId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

/** 删除历史单件采购，不回写库存。 */
export function deleteAccessoryBatchApi(batchId: number): Promise<AccessorySnapshotData> {
  return requestJson<AccessorySnapshotData>(`/accessories/batches/${batchId}`, {
    method: 'DELETE',
  });
}

/** 校验原始清单，读取现有库存并生成待确认明细。 */
export function previewBoxApi(input: BoxInput) {
  return requestJson<BoxPlan>('/accessories/boxes/preview', { method: 'POST', body: JSON.stringify(input) });
}

/** 使用同一份预览重试，服务端按请求号去重。 */
export function commitBoxApi(plan: BoxPlan) {
  return requestJson<{ snapshot: AccessorySnapshotData; receipt: BoxPlan }>('/accessories/boxes/commit', {
    method: 'POST', body: JSON.stringify(plan),
  });
}
