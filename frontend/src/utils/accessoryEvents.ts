/**
 * 文件职责：离线库存操作与消耗统计的纯计算。
 * 所属模块：frontend/src/utils
 * 依赖边界：仅依赖配件契约，不访问后端和存储。
 */
import type { AccessoryItem, AccessorySnapshotData, AdjustAccessoryStockInput, StockEvent } from '@/types/accessory';

/** 离线记录实际差量，同一规格上一次操作自动失效。 */
export function adjustDemo(data: AccessorySnapshotData, item: AccessoryItem, input: AdjustAccessoryStockInput) {
  const after = input.mode === 'set' ? input.quantity : Math.max(0, item.quantity + input.delta);
  const logs = data.stock_events ?? [];
  if (after === item.quantity && input.mode === 'delta') return data;
  const events = logs.map((e) => e.item_id === item.id ? { ...e, can_undo: false } : e);
  const now = new Date().toISOString();
  if (after !== item.quantity) events.unshift({
    id: (logs[0]?.id ?? 0) + 1, item_id: item.id, mode: input.mode, name: item.name, spec_size: item.spec_size,
    unit: item.unit, before_qty: item.quantity, after_qty: after, created_at: now, undone_at: '', can_undo: true,
  });
  return { ...data, stock_events: events, items: data.items.map((i) => i.id === item.id
    ? { ...i, quantity: after, updated_at: now } : i) };
}

/** 只还原目标规格并保留原流水，避免覆盖其他物品。 */
export function undoDemo(data: AccessorySnapshotData, id: number) {
  const e = data.stock_events?.find((row) => row.id === id && row.can_undo);
  if (!e || !data.items.some((i) => i.id === e.item_id && i.quantity === e.after_qty && i.unit === e.unit)) return;
  const now = new Date().toISOString();
  return {
    ...data,
    stock_events: data.stock_events?.map((row) => row.id === id ? { ...row, can_undo: false, undone_at: now } : row),
    items: data.items.map((i) => i.id === e.item_id ? { ...i, quantity: e.before_qty, updated_at: now } : i),
  };
}

/** 仅领用计入消耗，盘点、正向调整和已撤销流水不计。 */
export function isIssue(event: StockEvent) {
  return !event.undone_at && event.mode === 'delta' && event.before_qty > event.after_qty;
}
