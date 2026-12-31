/**
 * 文件职责：采购流水筛选与汇总计算 Hook，供耗材库「采购流水」子视图复用。
 * 所属模块：frontend/src/features/purchases
 * 依赖边界：仅读取 VaultContext 中的规格与批次数据，无副作用持久化逻辑。
 */
import { useMemo, useState } from 'react';
import { useVault } from '@/app/VaultContext';
import type { PurchaseFilters } from '@/features/purchases/PurchaseFilterBar';
import type { PurchaseRowItem } from '@/features/purchases/PurchaseTable';
import { getSearchableAliases } from '@/i18n/labelMaps';

const EMPTY_PURCHASE_FILTERS: PurchaseFilters = {
  keyword: '',
  material: '',
  brand: '',
  channel: '',
};

export function usePurchaseLedger(enabled = true) {
  const { data } = useVault();
  const [filters, setFilters] = useState<PurchaseFilters>(EMPTY_PURCHASE_FILTERS);

  const rows = useMemo<PurchaseRowItem[]>(() => {
    if (!enabled) return [];
    const specMap = new Map(data.specs.map((s) => [s.id, s]));
    const kw = filters.keyword.trim().toLowerCase();

    return data.batches
      .map((batch) => {
        const spec = specMap.get(batch.spec_id);
        return spec ? { batch, spec } : null;
      })
      .filter((row): row is PurchaseRowItem => row !== null)
      .filter(({ batch, spec }) => {
        if (filters.material && spec.material !== filters.material) return false;
        if (filters.brand && spec.brand !== filters.brand) return false;
        if (filters.channel && batch.channel !== filters.channel) return false;
        if (kw) {
          const text = [
            spec.color_name,
            getSearchableAliases(spec.material),
            spec.series,
            getSearchableAliases(spec.brand),
            getSearchableAliases(batch.channel),
            batch.notes,
          ]
            .join(' ')
            .toLowerCase();
          if (!text.includes(kw)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        (b.batch.purchase_date || b.batch.created_at).localeCompare(
          a.batch.purchase_date || a.batch.created_at,
        ),
      );
  }, [enabled, data.batches, data.specs, filters]);

  const summary = useMemo(() => {
    if (!enabled) return { spools: 0, amount: 0, missingCount: 0 };
    let spools = 0;
    let amount = 0;
    let missingCount = 0;
    for (const { batch } of rows) {
      spools += batch.quantity;
      if (batch.unit_price === null) missingCount += 1;
      else amount += batch.quantity * batch.unit_price;
    }
    return { spools, amount, missingCount };
  }, [enabled, rows]);

  const resetFilters = () => setFilters(EMPTY_PURCHASE_FILTERS);

  return { filters, setFilters, resetFilters, rows, summary };
}
