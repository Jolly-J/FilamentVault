/**
 * 文件职责：采购流水子视图组件（筛选栏 + 采购明细表格 + 编辑弹窗），挂载于耗材库「采购流水」视图下。
 * 所属模块：frontend/src/features/purchases
 * 依赖边界：复用 PurchaseFilterBar、PurchaseTable、PurchaseEditModal 与 EmptyState。
 */
import { useState, type ReactNode } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { useVault } from '@/app/VaultContext';
import { PurchaseEditModal } from '@/features/purchases/PurchaseEditModal';
import { PurchaseFilterBar, type PurchaseFilters } from '@/features/purchases/PurchaseFilterBar';
import { PurchaseTable, type PurchaseRowItem } from '@/features/purchases/PurchaseTable';
import { useI18n } from '@/i18n/I18nContext';

export interface PurchasesPanelProps {
  rows: PurchaseRowItem[];
  filters: PurchaseFilters;
  onChangeFilters: (next: PurchaseFilters) => void;
  onResetFilters: () => void;
  viewSwitch: ReactNode;
}

export function PurchasesPanel({
  rows,
  filters,
  onChangeFilters,
  onResetFilters,
  viewSwitch,
}: PurchasesPanelProps) {
  const { updateBatch, deleteBatch, openDetail, requestConfirm, getOptionsByCategory } = useVault();
  const { t, labelColorName } = useI18n();
  const [editingRow, setEditingRow] = useState<PurchaseRowItem | null>(null);

  const materials = getOptionsByCategory('material');
  const brands = getOptionsByCategory('brand');
  const channels = getOptionsByCategory('channel');

  return (
    <div className="flex flex-col gap-5">
      <PurchaseFilterBar
        filters={filters}
        onChange={onChangeFilters}
        materials={materials}
        brands={brands}
        channels={channels}
        viewSwitch={viewSwitch}
      />

      {rows.length === 0 ? (
        <EmptyState
          title={t('purchaseEmptyTitle')}
          description={t('purchaseEmptyDesc')}
          actionLabel={t('purchaseEmptyAction')}
          onAction={onResetFilters}
        />
      ) : (
        <PurchaseTable
          rows={rows}
          onEditBatch={setEditingRow}
          onDeleteBatch={(row) =>
            requestConfirm({
              title: t('purchaseDeleteConfirmTitle'),
              description: t('purchaseDeleteConfirmDesc', {
                name: labelColorName(row.spec.color_name),
                date: row.batch.purchase_date || t('sideDateMissing'),
                qty: row.batch.quantity,
              }),
              confirmLabel: t('btnConfirmDelete'),
              onConfirm: () => deleteBatch(row.batch.id),
            })
          }
          onSelectSpec={openDetail}
        />
      )}

      <PurchaseEditModal
        target={editingRow}
        channels={channels}
        onClose={() => setEditingRow(null)}
        onSave={updateBatch}
        onDelete={deleteBatch}
      />
    </div>
  );
}
