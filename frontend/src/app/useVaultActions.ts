/**
 * 文件职责：封装耗材与批次 CRUD 操作 Hook，同步双模式（SQLite 后端 vs 本地 Mock）写入与乐观回滚逻辑。
 * 所属模块：frontend/src/app
 * 依赖边界：仅被 VaultContext 调用，复用 services/vaultApi 与 services/mockVaultStore。
 */
import { useCallback } from 'react';
import { toast } from '@/components/ui/toast';
import { useI18n } from '@/i18n/I18nContext';
import {
  addBatchToSpec,
  addCustomOption,
  createSpecWithBatch,
  deleteCustomOption,
  deletePurchaseBatch,
  deleteSpecsByIds,
  depleteOneSpool,
  markSpecsDepleted,
  openOneSpool,
  resetVaultData,
  updatePurchaseBatch,
  updateSpecDetails,
} from '@/services/mockVaultStore';
import type { VaultSnapshotData } from '@/services/mockSeed';
import {
  addBatchApi,
  addOptionApi,
  createFilamentApi,
  deleteBatchApi,
  deleteOptionApi,
  deleteSpecsApi,
  depleteSpoolApi,
  markSpecsDepletedApi,
  openSpoolApi,
  updateBatchApi,
  updateSpecApi,
} from '@/services/vaultApi';
import type {
  AddBatchInput,
  CreateFilamentInput,
  OptionCategory,
  UpdateBatchInput,
  UpdateSpecInput,
} from '@/types/api';

interface UseVaultActionsParams {
  data: VaultSnapshotData;
  backendConnected: boolean;
  commitLocal: (label: string, nextData: VaultSnapshotData, allowUndo?: boolean) => void;
  setData: React.Dispatch<React.SetStateAction<VaultSnapshotData>>;
  clearUndo: () => void;
  onSpecsRemoved: (specIds: number[]) => void;
  onResetUI: () => void;
}

export function useVaultActions({
  data,
  backendConnected,
  commitLocal,
  setData,
  clearUndo,
  onSpecsRemoved,
  onResetUI,
}: UseVaultActionsParams) {
  const { t, labelColorName } = useI18n();
  const runServerAction = useCallback(
    (label: string, optimisticNext: VaultSnapshotData, action: Promise<VaultSnapshotData>) => {
      const prevData = data;
      clearUndo();
      setData(optimisticNext);
      toast.add({ title: label, type: 'success' });
      void action
        .then(setData)
        .catch((err: unknown) => {
          setData(prevData);
          toast.add({
            title: err instanceof Error ? err.message : t('toastSyncFailedRollback'),
            type: 'error',
          });
        });
    },
    [data, clearUndo, setData, t],
  );

  const createFilament = useCallback(
    (input: CreateFilamentInput) => {
      const { next, createdSpecId } = createSpecWithBatch(data, input);
      const displayName = labelColorName(input.color_name);
      const createdMsg = t('toastCreatedFilament', { name: displayName });
      if (!backendConnected) {
        commitLocal(createdMsg, next, true);
        return createdSpecId;
      }
      const prevData = data;
      clearUndo();
      setData(next);
      toast.add({ title: createdMsg, type: 'success' });
      void createFilamentApi(input)
        .then((res) => setData(res.snapshot))
        .catch((err: unknown) => {
          setData(prevData);
          toast.add({
            title: err instanceof Error ? err.message : t('toastSaveFilamentErr'),
            type: 'error',
          });
        });
      return createdSpecId;
    },
    [data, backendConnected, commitLocal, clearUndo, setData, t, labelColorName],
  );

  const addBatch = useCallback(
    (input: AddBatchInput) => {
      const next = addBatchToSpec(data, input);
      const msg = t('toastBatchAdded');
      if (!backendConnected) return commitLocal(msg, next, true);
      runServerAction(msg, next, addBatchApi(input));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const updateSpec = useCallback(
    (specId: number, input: UpdateSpecInput) => {
      const next = updateSpecDetails(data, specId, input);
      const msg = t('toastSpecUpdated');
      if (!backendConnected) return commitLocal(msg, next, true);
      runServerAction(msg, next, updateSpecApi(specId, input));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const updateBatch = useCallback(
    (batchId: number, input: UpdateBatchInput) => {
      const next = updatePurchaseBatch(data, batchId, input);
      const msg = t('toastBatchUpdated');
      if (!backendConnected) return commitLocal(msg, next, true);
      runServerAction(msg, next, updateBatchApi(batchId, input));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const deleteBatch = useCallback(
    (batchId: number) => {
      const next = deletePurchaseBatch(data, batchId);
      const msg = t('toastBatchDeleted');
      if (!backendConnected) return commitLocal(msg, next, true);
      runServerAction(msg, next, deleteBatchApi(batchId));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const openSpool = useCallback(
    (specId: number) => {
      const next = openOneSpool(data, specId);
      const msg = t('toastOpenedOne');
      if (!backendConnected) return commitLocal(msg, next, true);
      runServerAction(msg, next, openSpoolApi(specId));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const depleteSpool = useCallback(
    (specId: number) => {
      const next = depleteOneSpool(data, specId);
      const msg = t('toastDepletedOne');
      if (!backendConnected) return commitLocal(msg, next, true);
      runServerAction(msg, next, depleteSpoolApi(specId));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const markDepletedBatch = useCallback(
    (specIds: number[]) => {
      const next = markSpecsDepleted(data, specIds);
      const label = t('toastMarkedDepletedMany', { count: specIds.length });
      if (!backendConnected) return commitLocal(label, next, true);
      runServerAction(label, next, markSpecsDepletedApi(specIds));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const deleteSpecs = useCallback(
    (specIds: number[]) => {
      onSpecsRemoved(specIds);
      const next = deleteSpecsByIds(data, specIds);
      const label = t('toastDeletedMany', { count: specIds.length });
      if (!backendConnected) return commitLocal(label, next, true);
      runServerAction(label, next, deleteSpecsApi(specIds));
    },
    [data, onSpecsRemoved, backendConnected, commitLocal, runServerAction, t],
  );

  const addOption = useCallback(
    (category: OptionCategory, value: string, parentMaterial?: string) => {
      const next = addCustomOption(data, category, value, parentMaterial);
      const label = t('toastOptionAdded', { value: value.trim() });
      if (!backendConnected) return commitLocal(label, next, false);
      runServerAction(label, next, addOptionApi(category, value, parentMaterial));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const removeOption = useCallback(
    (optionId: number) => {
      const next = deleteCustomOption(data, optionId);
      const msg = t('toastOptionRemoved');
      if (!backendConnected) return commitLocal(msg, next, true);
      runServerAction(msg, next, deleteOptionApi(optionId));
    },
    [data, backendConnected, commitLocal, runServerAction, t],
  );

  const resetAllToSeed = useCallback(() => {
    if (backendConnected) return;
    onResetUI();
    commitLocal(t('toastDemoRestored'), resetVaultData(), true);
  }, [backendConnected, onResetUI, commitLocal, t]);

  return {
    createFilament,
    addBatch,
    updateSpec,
    updateBatch,
    deleteBatch,
    openSpool,
    depleteSpool,
    markDepletedBatch,
    deleteSpecs,
    addOption,
    removeOption,
    resetAllToSeed,
  };
}
