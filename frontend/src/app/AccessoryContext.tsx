/**
 * 文件职责：管理五金/配件库独立状态（连接后端时拉取 /accessories/snapshot，离线演示态加载本地种子）、筛选与弹窗状态。
 * 所属模块：frontend/src/app
 * 依赖边界：复用 useVault 与 useAccessoryActions；严禁直接耦合线材规格数据结构。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAccessoryActions } from '@/app/useAccessoryActions';
import { useVault } from '@/app/VaultContext';
import { toast } from '@/components/ui/toast';
import { useI18n } from '@/i18n/I18nContext';
import { fetchAccessorySnapshot } from '@/services/accessoryApi';
import { loadAccessoryDemoData, saveAccessoryDemoData } from '@/services/mockAccessorySeed';
import type {
  AccessoryBatch,
  AccessoryFilters,
  AccessoryItemSummary,
  AccessorySnapshotData,
  AccessoryStats,
  AccessoryViewMode,
  AddAccessoryBatchInput,
  AdjustAccessoryStockInput,
  CreateAccessoryInput,
  UpdateAccessoryBatchInput,
  UpdateAccessoryInput,
} from '@/types/accessory';
import { buildAccessorySummaries, computeAccessoryStats } from '@/utils/accessoryHelpers';

export type AccessoryFormState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit'; itemId: number };

export const DEFAULT_ACCESSORY_FILTERS: AccessoryFilters = {
  keyword: '',
  category: '',
  location: '',
  stockStatus: 'all',
  sortBy: 'recent',
};

const EMPTY_ACCESSORIES: AccessorySnapshotData = { items: [], batches: [] };

interface AccessoryContextValue {
  data: AccessorySnapshotData;
  summaries: AccessoryItemSummary[];
  stats: AccessoryStats;
  viewMode: AccessoryViewMode;
  setViewMode: (mode: AccessoryViewMode) => void;
  filters: AccessoryFilters;
  setFilters: React.Dispatch<React.SetStateAction<AccessoryFilters>>;
  resetFilters: () => void;
  detailItemId: number | null;
  openDetail: (itemId: number) => void;
  closeDetail: () => void;
  formState: AccessoryFormState;
  openCreateModal: () => void;
  openEditModal: (itemId: number) => void;
  closeFormModal: () => void;
  restockItemId: number | null;
  openRestockModal: (itemId: number) => void;
  closeRestockModal: () => void;
  adjustItemId: number | null;
  openAdjustModal: (itemId: number) => void;
  closeAdjustModal: () => void;
  editingBatch: AccessoryBatch | null;
  openEditBatchModal: (batch: AccessoryBatch) => void;
  closeEditBatchModal: () => void;
  createAccessory: (input: CreateAccessoryInput) => Promise<void>;
  updateAccessory: (itemId: number, input: UpdateAccessoryInput) => Promise<void>;
  adjustStock: (itemId: number, input: AdjustAccessoryStockInput) => Promise<void>;
  deleteAccessories: (itemIds: number[]) => Promise<void>;
  addRestockBatch: (input: AddAccessoryBatchInput) => Promise<void>;
  updateAccessoryBatch: (batchId: number, input: UpdateAccessoryBatchInput) => Promise<void>;
  deleteAccessoryBatch: (batchId: number) => Promise<void>;
  resetDemoAccessories: () => void;
}

const AccessoryContext = createContext<AccessoryContextValue | null>(null);

export function AccessoryProvider({ children }: { children: ReactNode }) {
  const { backendConnected, offlineDemoMode, showToast } = useVault();
  const { t } = useI18n();

  const [data, setData] = useState<AccessorySnapshotData>(EMPTY_ACCESSORIES);
  const [viewMode, setViewMode] = useState<AccessoryViewMode>('table');
  const [filters, setFilters] = useState<AccessoryFilters>(DEFAULT_ACCESSORY_FILTERS);
  const [detailItemId, setDetailItemId] = useState<number | null>(null);
  const [formState, setFormState] = useState<AccessoryFormState>({ mode: 'closed' });
  const [restockItemId, setRestockItemId] = useState<number | null>(null);
  const [adjustItemId, setAdjustItemId] = useState<number | null>(null);
  const [editingBatch, setEditingBatch] = useState<AccessoryBatch | null>(null);
  const undoRef = useRef<AccessorySnapshotData | null>(null);

  useEffect(() => {
    if (backendConnected) {
      let active = true;
      void fetchAccessorySnapshot()
        .then((snap) => {
          if (active) setData(snap);
        })
        .catch(() => {
          // 首次连接重试失败静默等待用户重连
        });
      return () => {
        active = false;
      };
    }
    if (offlineDemoMode) {
      setData(loadAccessoryDemoData());
      return;
    }
    setData(EMPTY_ACCESSORIES);
  }, [backendConnected, offlineDemoMode]);

  useEffect(() => {
    if (offlineDemoMode && !backendConnected) saveAccessoryDemoData(data);
  }, [offlineDemoMode, backendConnected, data]);

  const summaries = useMemo(() => buildAccessorySummaries(data.items, data.batches), [data]);
  const stats = useMemo(() => computeAccessoryStats(summaries, data.batches), [summaries, data.batches]);

  const commitOffline = useCallback(
    (label: string, next: AccessorySnapshotData, allowUndo = true) => {
      undoRef.current = allowUndo ? data : null;
      setData(next);
      const id = toast.add({
        title: label,
        type: 'success',
        actionProps: allowUndo
          ? {
              children: t('btnUndo'),
              onClick: () => {
                toast.close(id);
                if (!undoRef.current) return;
                setData(undoRef.current);
                undoRef.current = null;
                toast.add({ title: t('toastUndone'), type: 'info' });
              },
            }
          : undefined,
      });
    },
    [data, t],
  );

  const onItemsRemoved = useCallback(
    (ids: number[]) => {
      const idSet = new Set(ids);
      if (detailItemId !== null && idSet.has(detailItemId)) setDetailItemId(null);
    },
    [detailItemId],
  );

  const onResetUI = useCallback(() => {
    setDetailItemId(null);
    setFilters(DEFAULT_ACCESSORY_FILTERS);
  }, []);

  const actions = useAccessoryActions({
    data,
    backendConnected,
    setData,
    commitOffline,
    showToast,
    onItemsRemoved,
    onResetUI,
  });

  return (
    <AccessoryContext.Provider
      value={{
        data,
        summaries,
        stats,
        viewMode,
        setViewMode,
        filters,
        setFilters,
        resetFilters: () => setFilters(DEFAULT_ACCESSORY_FILTERS),
        detailItemId,
        openDetail: (id) => setDetailItemId(id),
        closeDetail: () => setDetailItemId(null),
        formState,
        openCreateModal: () => setFormState({ mode: 'create' }),
        openEditModal: (id) => setFormState({ mode: 'edit', itemId: id }),
        closeFormModal: () => setFormState({ mode: 'closed' }),
        restockItemId,
        openRestockModal: (id) => setRestockItemId(id),
        closeRestockModal: () => setRestockItemId(null),
        adjustItemId,
        openAdjustModal: (id) => setAdjustItemId(id),
        closeAdjustModal: () => setAdjustItemId(null),
        editingBatch,
        openEditBatchModal: (batch) => setEditingBatch(batch),
        closeEditBatchModal: () => setEditingBatch(null),
        ...actions,
      }}
    >
      {children}
    </AccessoryContext.Provider>
  );
}

export function useAccessories(): AccessoryContextValue {
  const ctx = useContext(AccessoryContext);
  if (!ctx) throw new Error('useAccessories 必须在 AccessoryProvider 内部使用');
  return ctx;
}
