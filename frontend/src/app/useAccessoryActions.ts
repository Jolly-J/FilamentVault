/**
 * 文件职责：封装五金/配件库的全部增删改、领用微调与补货账单操作逻辑（在线调用 API，离线写入本地种子并支持撤销）。
 * 所属模块：frontend/src/app
 * 依赖边界：仅依赖 accessoryApi、types/accessory 与 useI18n，不持有 React Context 状态。
 */
import { useCallback } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import {
  addAccessoryBatchApi,
  adjustAccessoryStockApi,
  createAccessoryApi,
  deleteAccessoriesApi,
  deleteAccessoryBatchApi,
  updateAccessoryApi,
  updateAccessoryBatchApi,
} from '@/services/accessoryApi';
import { resetAccessoryDemoData } from '@/services/mockAccessorySeed';
import type {
  AccessorySnapshotData,
  AddAccessoryBatchInput,
  AdjustAccessoryStockInput,
  CreateAccessoryInput,
  UpdateAccessoryBatchInput,
  UpdateAccessoryInput,
} from '@/types/accessory';

interface UseAccessoryActionsParams {
  data: AccessorySnapshotData;
  backendConnected: boolean;
  setData: React.Dispatch<React.SetStateAction<AccessorySnapshotData>>;
  commitOffline: (label: string, next: AccessorySnapshotData, allowUndo?: boolean) => void;
  showToast: (message: string, type?: 'info' | 'success' | 'error') => void;
  onItemsRemoved: (ids: number[]) => void;
  onResetUI: () => void;
}

/** 以保存结果通知弹窗，提交失败保留用户输入。 */
export function useAccessoryActions({
  data,
  backendConnected,
  setData,
  commitOffline,
  showToast,
  onItemsRemoved,
  onResetUI,
}: UseAccessoryActionsParams) {
  const { t } = useI18n();

  const createAccessory = useCallback(
    async (input: CreateAccessoryInput) => {
      if (backendConnected) {
        try {
          const res = await createAccessoryApi(input);
          setData(res.snapshot);
          showToast(t('accToastCreated', { name: input.name }), 'success');
        } catch (err) {
          showToast(err instanceof Error ? err.message : t('accToastOpFailed'), 'error');
          return false;
        }
        return true;
      }
      const now = new Date().toISOString();
      const nextItemId = data.items.reduce((m, i) => Math.max(m, i.id), 0) + 1;
      const newItem = {
        id: nextItemId,
        category: input.category,
        name: input.name,
        spec_size: input.spec_size,
        material_finish: input.material_finish,
        unit: input.unit || '颗',
        quantity: input.quantity,
        low_stock_threshold: input.low_stock_threshold,
        location: input.location,
        purchase_url: input.purchase_url,
        notes: input.notes,
        created_at: now,
        updated_at: now,
      };
      const nextBatches = [...data.batches];
      const purchaseQty = input.purchase_quantity > 0 ? input.purchase_quantity : input.quantity;
      if (input.record_purchase && purchaseQty > 0) {
        const nextBatchId = nextBatches.reduce((m, b) => Math.max(m, b.id), 0) + 1;
        nextBatches.unshift({
          id: nextBatchId,
          item_id: nextItemId,
          purchase_date: input.purchase_date || now.slice(0, 10),
          channel: input.channel,
          quantity: purchaseQty,
          total_price: input.total_price,
          currency: 'CNY',
          notes: input.batch_notes,
          created_at: now,
          updated_at: now,
        });
      }
      commitOffline(t('accToastCreated', { name: input.name }), {
        items: [newItem, ...data.items],
        batches: nextBatches,
      });
      return true;
    },
    [backendConnected, commitOffline, data, setData, showToast, t],
  );

  const updateAccessory = useCallback(
    async (itemId: number, input: UpdateAccessoryInput) => {
      if (backendConnected) {
        try {
          setData(await updateAccessoryApi(itemId, input));
          showToast(t('accToastUpdated'), 'success');
        } catch (err) {
          showToast(err instanceof Error ? err.message : t('accToastOpFailed'), 'error');
          return false;
        }
        return true;
      }
      const now = new Date().toISOString();
      commitOffline(t('accToastUpdated'), {
        ...data,
        items: data.items.map((item) => (item.id === itemId ? { ...item, ...input, updated_at: now } : item)),
      });
      return true;
    },
    [backendConnected, commitOffline, data, setData, showToast, t],
  );

  const adjustStock = useCallback(
    async (itemId: number, input: AdjustAccessoryStockInput) => {
      const target = data.items.find((i) => i.id === itemId);
      if (!target) return;
      const nextQty =
        input.mode === 'set' ? Math.max(0, input.quantity) : Math.max(0, target.quantity + input.delta);
      const now = new Date().toISOString();

      if (backendConnected) {
        const snapshotBefore = data;
        setData({
          ...data,
          items: data.items.map((i) => (i.id === itemId ? { ...i, quantity: nextQty, updated_at: now } : i)),
        });
        try {
          setData(await adjustAccessoryStockApi(itemId, input));
          showToast(
            t('accToastStockAdjusted', { name: target.name, qty: nextQty, unit: target.unit }),
            'success',
          );
        } catch (err) {
          setData(snapshotBefore);
          showToast(err instanceof Error ? err.message : t('accToastOpFailed'), 'error');
        }
        return;
      }

      commitOffline(t('accToastStockAdjusted', { name: target.name, qty: nextQty, unit: target.unit }), {
        ...data,
        items: data.items.map((i) => (i.id === itemId ? { ...i, quantity: nextQty, updated_at: now } : i)),
      });
    },
    [backendConnected, commitOffline, data, setData, showToast, t],
  );

  const deleteAccessories = useCallback(
    async (itemIds: number[]) => {
      if (itemIds.length === 0) return;
      const idSet = new Set(itemIds);
      onItemsRemoved(itemIds);

      if (backendConnected) {
        try {
          setData(await deleteAccessoriesApi(itemIds));
          showToast(t('accToastDeletedMany', { count: itemIds.length }), 'success');
        } catch (err) {
          showToast(err instanceof Error ? err.message : t('accToastOpFailed'), 'error');
        }
        return;
      }
      commitOffline(t('accToastDeletedMany', { count: itemIds.length }), {
        items: data.items.filter((i) => !idSet.has(i.id)),
        batches: data.batches.filter((b) => !idSet.has(b.item_id)),
      });
    },
    [backendConnected, commitOffline, data, onItemsRemoved, setData, showToast, t],
  );

  const addRestockBatch = useCallback(
    async (input: AddAccessoryBatchInput) => {
      const target = data.items.find((i) => i.id === input.item_id);
      if (backendConnected) {
        try {
          setData(await addAccessoryBatchApi(input));
          showToast(t('accToastRestocked', { qty: input.quantity, unit: target?.unit ?? '颗' }), 'success');
        } catch (err) {
          showToast(err instanceof Error ? err.message : t('accToastOpFailed'), 'error');
          return false;
        }
        return true;
      }
      const now = new Date().toISOString();
      const nextId = data.batches.reduce((m, b) => Math.max(m, b.id), 0) + 1;
      commitOffline(t('accToastRestocked', { qty: input.quantity, unit: target?.unit ?? '颗' }), {
        items: data.items.map((i) =>
          i.id === input.item_id ? { ...i, quantity: i.quantity + input.quantity, updated_at: now } : i,
        ),
        batches: [
          {
            id: nextId,
            item_id: input.item_id,
            purchase_date: input.purchase_date || now.slice(0, 10),
            channel: input.channel,
            quantity: input.quantity,
            total_price: input.total_price,
            currency: 'CNY',
            notes: input.notes,
            created_at: now,
            updated_at: now,
          },
          ...data.batches,
        ],
      });
      return true;
    },
    [backendConnected, commitOffline, data, setData, showToast, t],
  );

  const updateAccessoryBatch = useCallback(
    async (batchId: number, input: UpdateAccessoryBatchInput) => {
      if (backendConnected) {
        try {
          setData(await updateAccessoryBatchApi(batchId, input));
          showToast(t('accToastBatchUpdated'), 'success');
        } catch (err) {
          showToast(err instanceof Error ? err.message : t('accToastOpFailed'), 'error');
          return false;
        }
        return true;
      }
      const now = new Date().toISOString();
      commitOffline(t('accToastBatchUpdated'), {
        ...data,
        batches: data.batches.map((b) => (b.id === batchId ? { ...b, ...input, updated_at: now } : b)),
      });
      return true;
    },
    [backendConnected, commitOffline, data, setData, showToast, t],
  );

  const deleteAccessoryBatch = useCallback(
    async (batchId: number) => {
      if (backendConnected) {
        try {
          setData(await deleteAccessoryBatchApi(batchId));
          showToast(t('accToastBatchDeleted'), 'success');
        } catch (err) {
          showToast(err instanceof Error ? err.message : t('accToastOpFailed'), 'error');
          return false;
        }
        return true;
      }
      commitOffline(t('accToastBatchDeleted'), {
        ...data,
        batches: data.batches.filter((b) => b.id !== batchId),
      });
      return true;
    },
    [backendConnected, commitOffline, data, setData, showToast, t],
  );

  const resetDemoAccessories = useCallback(() => {
    if (backendConnected) return;
    onResetUI();
    setData(resetAccessoryDemoData());
  }, [backendConnected, onResetUI, setData]);

  return {
    createAccessory,
    updateAccessory,
    adjustStock,
    deleteAccessories,
    addRestockBatch,
    updateAccessoryBatch,
    deleteAccessoryBatch,
    resetDemoAccessories,
  };
}
