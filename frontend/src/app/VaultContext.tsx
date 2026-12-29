/**
 * 文件职责：集中管理耗材库状态（默认严格连接后端 SQLite API，彻底关闭启动期 Mock 自动注入）、色库与运行环境状态。
 * 所属模块：frontend/src/app
 * 依赖边界：编排 useVaultActions、catalogApi、runtimeApi 与 utils/formatters，向下游提供上下文。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useForegroundRefresh } from '@/app/useForegroundRefresh';
import { useVaultActions } from '@/app/useVaultActions';
import { fetchSnapshotWithRetry, getInitialNavState, TAB_STORAGE_KEY } from '@/app/vaultContextUtils';
import { toast, type ToastType } from '@/components/ui/toast';
import { useI18n } from '@/i18n/I18nContext';
import { fetchCatalogState } from '@/services/catalogApi';
import type { VaultSnapshotData } from '@/services/mockSeed';
import { loadVaultData, saveVaultData } from '@/services/mockVaultStore';
import { fetchRuntimeInfo } from '@/services/runtimeApi';
import { fetchVaultSnapshot } from '@/services/vaultApi';
import type {
  AddBatchInput,
  CreateFilamentInput,
  CustomOption,
  FilamentFilters,
  FilamentSpecSummary,
  LibraryViewMode,
  NavTab,
  OptionCategory,
  UndoSnapshot,
  UpdateBatchInput,
  UpdateSpecInput,
  VaultStats,
} from '@/types/api';
import type { CatalogState, RuntimeInfo } from '@/types/catalog';
import { buildSpecSummaries, computeVaultStats } from '@/utils/formatters';

export type FormModalState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit_spec'; specId: number }
  | { mode: 'add_batch'; specId: number };

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export const DEFAULT_FILTERS: FilamentFilters = {
  keyword: '',
  colorFamily: '',
  material: '',
  series: '',
  brand: '',
  stockStatus: 'all',
  showDepleted: false,
  sortBy: 'recent',
};

const EMPTY_VAULT: VaultSnapshotData = { specs: [], batches: [], options: [] };

interface VaultContextValue {
  isInitializing: boolean;
  backendConnected: boolean;
  backendError: string | null;
  offlineDemoMode: boolean;
  retryBackend: () => void;
  enterOfflineDemo: () => void;
  data: VaultSnapshotData;
  catalogState: CatalogState | null;
  setCatalogState: (next: CatalogState | null) => void;
  reloadCatalog: () => Promise<void>;
  reloadVault: () => Promise<void>;
  runtimeInfo: RuntimeInfo | null;
  setRuntimeInfo: (next: RuntimeInfo | null) => void;
  summaries: FilamentSpecSummary[];
  stats: VaultStats;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  libraryViewMode: LibraryViewMode;
  setLibraryViewMode: (mode: LibraryViewMode) => void;
  filters: FilamentFilters;
  setFilters: React.Dispatch<React.SetStateAction<FilamentFilters>>;
  resetFilters: () => void;
  detailSpecId: number | null;
  openDetail: (specId: number) => void;
  closeDetail: () => void;
  formState: FormModalState;
  openCreateModal: () => void;
  openEditSpecModal: (specId: number) => void;
  openAddBatchModal: (specId: number) => void;
  closeFormModal: () => void;
  confirmRequest: ConfirmRequest | null;
  requestConfirm: (req: ConfirmRequest) => void;
  closeConfirm: () => void;
  showToast: (message: string, type?: ToastType) => void;
  createFilament: (input: CreateFilamentInput) => number;
  addBatch: (input: AddBatchInput) => void;
  updateSpec: (specId: number, input: UpdateSpecInput) => void;
  updateBatch: (batchId: number, input: UpdateBatchInput) => void;
  deleteBatch: (batchId: number) => void;
  openSpool: (specId: number) => void;
  depleteSpool: (specId: number) => void;
  markDepletedBatch: (specIds: number[]) => void;
  deleteSpecs: (specIds: number[]) => void;
  addOption: (category: OptionCategory, value: string, parentMaterial?: string) => void;
  removeOption: (optionId: number) => void;
  resetAllToSeed: () => void;
  getOptionsByCategory: (category: OptionCategory, parentMaterial?: string) => CustomOption[];
}

const VaultContext = createContext<VaultContextValue | null>(null);

export function VaultProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [initialNav] = useState(getInitialNavState);
  const [isInitializing, setIsInitializing] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [offlineDemoMode, setOfflineDemoMode] = useState(false);
  const [connectAttempt, setConnectAttempt] = useState(0);
  const [data, setData] = useState<VaultSnapshotData>(EMPTY_VAULT);
  const [catalogState, setCatalogState] = useState<CatalogState | null>(null);
  const [runtimeInfo, setRuntimeInfo] = useState<RuntimeInfo | null>(null);
  const [activeTab, setActiveTabState] = useState<NavTab>(initialNav.tab);
  const [libraryViewMode, setLibraryViewMode] = useState<LibraryViewMode>(initialNav.libraryView);
  const setActiveTab = useCallback((tab: NavTab) => {
    setActiveTabState(tab);
    window.localStorage.setItem(TAB_STORAGE_KEY, tab);
  }, []);
  useEffect(() => {
    // 流水旧链接仍可直接访问，离开流水后同步更新书签，避免刷新又跳回流水。
    const route = activeTab === 'library' && libraryViewMode === 'purchases' ? 'purchases' : activeTab;
    if (window.location.hash !== `#${route}`) window.history.replaceState(null, '', `#${route}`);
  }, [activeTab, libraryViewMode]);
  const [filters, setFilters] = useState<FilamentFilters>(DEFAULT_FILTERS);
  const [detailSpecId, setDetailSpecId] = useState<number | null>(null);
  const [formState, setFormState] = useState<FormModalState>({ mode: 'closed' });
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const undoSnapshotRef = useRef<UndoSnapshot | null>(null);

  const reloadCatalog = useCallback(async () => {
    try {
      setCatalogState(await fetchCatalogState());
    } catch {
      // 忽略瞬时异常
    }
  }, []);

  const reloadVault = useCallback(async () => {
    const snap = await fetchVaultSnapshot();
    setBackendConnected(true);
    setBackendError(null);
    setOfflineDemoMode(false);
    setData(snap);
  }, []);

  // 窗口切回前台、切换主导航或可见态轮询时静默同步耗材与色库快照，仅在数据确实变化时更新状态避免无谓重渲染。
  const silentSyncVault = useCallback(async () => {
    const [vaultRes, catRes] = await Promise.allSettled([fetchVaultSnapshot(), fetchCatalogState()]);
    if (vaultRes.status === 'fulfilled') {
      const next = vaultRes.value;
      setData((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    }
    if (catRes.status === 'fulfilled') {
      const next = catRes.value;
      setCatalogState((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    }
  }, []);

  useForegroundRefresh(backendConnected && !offlineDemoMode, activeTab, silentSyncVault);

  useEffect(() => {
    let active = true;
    setIsInitializing(true);
    setBackendError(null);

    void fetchSnapshotWithRetry()
      .then(async (snap) => {
        if (!active) return;
        setBackendConnected(true);
        setOfflineDemoMode(false);
        setBackendError(null);
        setData(snap);
        setIsInitializing(false);
        const [catRes, rtRes] = await Promise.allSettled([fetchCatalogState(), fetchRuntimeInfo()]);
        if (!active) return;
        if (catRes.status === 'fulfilled') setCatalogState(catRes.value);
        if (rtRes.status === 'fulfilled') setRuntimeInfo(rtRes.value);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setBackendConnected(false);
        setBackendError(err instanceof Error ? err.message : t('offlineConnectErr'));
        setIsInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [connectAttempt]);

  // 仅当用户主动点击进入离线演示模式时才写入 localStorage，绝不自动污染或闪烁 Mock 数据。
  useEffect(() => {
    if (offlineDemoMode && !backendConnected) saveVaultData(data);
  }, [offlineDemoMode, backendConnected, data]);

  const summaries = useMemo(() => buildSpecSummaries(data.specs, data.batches), [data.specs, data.batches]);
  const stats = useMemo(() => computeVaultStats(summaries, data.batches), [summaries, data.batches]);

  const clearUndo = useCallback(() => {
    undoSnapshotRef.current = null;
  }, []);
  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    toast.add({ title: message, type });
  }, []);

  const triggerUndo = useCallback(() => {
    const snap = undoSnapshotRef.current;
    if (!snap || backendConnected) return;
    setData({ specs: snap.specs, batches: snap.batches, options: snap.options });
    undoSnapshotRef.current = null;
    toast.add({ title: t('toastUndone'), type: 'info' });
  }, [backendConnected, t]);

  const retryBackend = useCallback(() => {
    setOfflineDemoMode(false);
    setConnectAttempt((n) => n + 1);
  }, []);

  const enterOfflineDemo = useCallback(() => {
    setOfflineDemoMode(true);
    setBackendError(null);
    setData(loadVaultData());
  }, []);

  const commitLocal = useCallback(
    (label: string, nextData: VaultSnapshotData, allowUndo = true) => {
      undoSnapshotRef.current = allowUndo ? { label, ...data } : null;
      setData(nextData);
      const id = toast.add({
        title: label,
        type: 'success',
        actionProps: allowUndo
          ? {
              children: t('btnUndo'),
              onClick: () => {
                toast.close(id);
                triggerUndo();
              },
            }
          : undefined,
      });
    },
    [data, triggerUndo, t],
  );

  const onSpecsRemoved = useCallback(
    (specIds: number[]) => {
      const targetSet = new Set(specIds);
      if (detailSpecId !== null && targetSet.has(detailSpecId)) setDetailSpecId(null);
    },
    [detailSpecId],
  );

  const onResetUI = useCallback(() => {
    setDetailSpecId(null);
    setFilters(DEFAULT_FILTERS);
  }, []);

  const actions = useVaultActions({
    data,
    backendConnected,
    commitLocal,
    setData,
    clearUndo,
    onSpecsRemoved,
    onResetUI,
  });

  const getOptionsByCategory = useCallback(
    (category: OptionCategory, parentMaterial?: string) =>
      data.options.filter(
        (opt) =>
          opt.category === category &&
          (parentMaterial === undefined || opt.parent_material === parentMaterial),
      ),
    [data.options],
  );

  return (
    <VaultContext.Provider
      value={{
        isInitializing,
        backendConnected,
        backendError,
        offlineDemoMode,
        retryBackend,
        enterOfflineDemo,
        data,
        catalogState,
        setCatalogState,
        reloadCatalog,
        reloadVault,
        runtimeInfo,
        setRuntimeInfo,
        summaries,
        stats,
        activeTab,
        setActiveTab,
        libraryViewMode,
        setLibraryViewMode,
        filters,
        setFilters,
        resetFilters: () => setFilters(DEFAULT_FILTERS),
        detailSpecId,
        openDetail: (id) => setDetailSpecId(id),
        closeDetail: () => setDetailSpecId(null),
        formState,
        openCreateModal: () => setFormState({ mode: 'create' }),
        openEditSpecModal: (id) => setFormState({ mode: 'edit_spec', specId: id }),
        openAddBatchModal: (id) => setFormState({ mode: 'add_batch', specId: id }),
        closeFormModal: () => setFormState({ mode: 'closed' }),
        confirmRequest,
        requestConfirm: (req) => setConfirmRequest(req),
        closeConfirm: () => setConfirmRequest(null),
        showToast,
        ...actions,
        getOptionsByCategory,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault 必须在 VaultProvider 内部使用');
  return ctx;
}
