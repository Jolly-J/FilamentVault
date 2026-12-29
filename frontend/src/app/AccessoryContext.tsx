/**
 * 文件职责：管理五金/配件库独立状态（连接后端时拉取 /accessories/snapshot，离线演示态加载本地种子）、筛选与弹窗状态。
 * 所属模块：frontend/src/app
 * 依赖边界：复用 useVault 与 useAccessoryActions；严禁直接耦合线材规格数据结构。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAccessoryActions } from '@/app/useAccessoryActions';
import { useForegroundRefresh } from '@/app/useForegroundRefresh';
import { useVault } from '@/app/VaultContext';
import { toast } from '@/components/ui/toast';
import { useI18n } from '@/i18n/I18nContext';
import { commitBoxApi, fetchAccessorySnapshot, previewBoxApi } from '@/services/accessoryApi';
import { loadAccessoryDemoData, saveAccessoryDemoData } from '@/services/mockAccessorySeed';
import type {
  AccessoryBatch,
  BoxPlan,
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
import { buildAccessorySummaries, computeAccessoryStats, DEFAULT_ACCESSORY_VIEW } from '@/utils/accessoryHelpers';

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
  loadState: 'loading' | 'ready' | 'error';
  retry: () => void;
  previewBox: typeof previewBoxApi;
  commitBox: (plan: BoxPlan) => Promise<void>;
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
  createAccessory: (input: CreateAccessoryInput) => Promise<boolean>;
  updateAccessory: (itemId: number, input: UpdateAccessoryInput) => Promise<boolean>;
  undoStock: (id: number) => Promise<void>;
  adjustStock: (itemId: number, input: AdjustAccessoryStockInput) => Promise<void>;
  deleteAccessories: (itemIds: number[]) => Promise<void>;
  addRestockBatch: (input: AddAccessoryBatchInput) => Promise<boolean>;
  updateAccessoryBatch: (batchId: number, input: UpdateAccessoryBatchInput) => Promise<boolean>;
  deleteAccessoryBatch: (batchId: number) => Promise<boolean>;
  resetDemoAccessories: () => void;
}

const AccessoryContext = createContext<AccessoryContextValue | null>(null);

/** 区分加载中、接口失败与真实空库，统一更新配件快照。 */
export function AccessoryProvider({ children }: { children: ReactNode }) {
  const { backendConnected, offlineDemoMode, activeTab, showToast } = useVault();
  const { t } = useI18n();

  const [data, setData] = useState<AccessorySnapshotData>(EMPTY_ACCESSORIES);
  const [loadState, setLoadState] = useState<AccessoryContextValue['loadState']>('loading');
  const [attempt, setAttempt] = useState(0);
  const [viewMode, setViewMode] = useState<AccessoryViewMode>(DEFAULT_ACCESSORY_VIEW);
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
      setLoadState('loading');
      void fetchAccessorySnapshot()
        .then((snap) => {
          if (active) {
            setData(snap);
            setLoadState('ready');
          }
        })
        .catch(() => {
          // 请求失败不能当成零库存，也不能用空快照导出备份。
          if (active) setLoadState('error');
        });
      return () => {
        active = false;
      };
    }
    if (offlineDemoMode) {
      setData(loadAccessoryDemoData());
      setLoadState('ready');
      return;
    }
    setLoadState('loading');
    setData(EMPTY_ACCESSORIES);
  }, [backendConnected, offlineDemoMode, attempt]);

  useEffect(() => {
    if (offlineDemoMode && !backendConnected && loadState === 'ready') saveAccessoryDemoData(data);
  }, [offlineDemoMode, backendConnected, data, loadState]);

  // 窗口切回前台、切换主导航或可见态轮询时静默同步配件库快照，仅在数据确实变化时更新状态，不触发全屏 loading 闪烁。
  const silentSyncAccessories = useCallback(async () => {
    try {
      const snap = await fetchAccessorySnapshot();
      setData((prev) => (JSON.stringify(prev) === JSON.stringify(snap) ? prev : snap));
      setLoadState('ready');
    } catch {
      // 后台静默同步失败时保留当前界面数据，不误报断连
    }
  }, []);

  useForegroundRefresh(backendConnected && !offlineDemoMode, activeTab, silentSyncAccessories);

  const summaries = useMemo(() => buildAccessorySummaries(data.items, data.batches, data.boxes), [data]);
  const stats = useMemo(() => computeAccessoryStats(summaries, data.batches, data.boxes), [summaries, data]);

  const commitOffline = useCallback(
    (label: string, next: AccessorySnapshotData, allowUndo = true) => {
      undoRef.current = allowUndo ? data : null;
      // 离线数据同样在后续补货、编辑数量或删除后取消旧流水的撤销资格。
      const stock_events = next.stock_events?.map((event) => {
        const item = next.items.find((i) => i.id === event.item_id);
        return event.can_undo && (item?.quantity !== event.after_qty || item.unit !== event.unit)
          ? { ...event, can_undo: false } : event;
      });
      setData({ ...next, stock_events });
      const id = toast.add({
        title: label,
        type: 'success',
        actionProps: allowUndo
          ? {
              children: t('btnUndo'),
              onClick: () => {
                toast.close(id);
                if (undoRef.current !== data) return;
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
        loadState,
        retry: () => setAttempt((n) => n + 1),
        previewBox: previewBoxApi,
        commitBox: async (plan) => {
          const result = await commitBoxApi(plan);
          setData(result.snapshot);
          setFilters(DEFAULT_ACCESSORY_FILTERS);
          setViewMode(DEFAULT_ACCESSORY_VIEW);
          showToast(t('accBoxDone', { count: plan.rows.length, qty: plan.total_qty }), 'success');
        },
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

/** 获取配件数据及业务操作。 */
export function useAccessories(): AccessoryContextValue {
  const ctx = useContext(AccessoryContext);
  if (!ctx) throw new Error('useAccessories 必须在 AccessoryProvider 内部使用');
  return ctx;
}
