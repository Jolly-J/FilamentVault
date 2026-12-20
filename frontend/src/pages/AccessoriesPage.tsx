/**
 * 文件职责：组合配件卡片、列表与采购流水，共享库存筛选和桌面辅栏。
 * 所属模块：frontend/src/pages
 * 依赖边界：读写仅经业务上下文，页面不直接持久化。
 */
import { useMemo, useState } from 'react';
import { History, LayoutGrid, List, Plus, ShoppingCart } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { EmptyState } from '@/components/EmptyState';
import { useCompactLayout } from '@/components/useCompactLayout';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BoxEntry } from '@/features/accessories/BoxEntry';
import { AccessoryGroups } from '@/features/accessories/AccessoryGroups';
import { AccessoryHistory, AccessorySidePanel } from '@/features/accessories/AccessoryHistory';
import { AccessoryQuickFilters } from '@/features/accessories/AccessoryQuickFilters';
import { AccessoryFilterBar } from '@/features/accessories/AccessoryFilterBar';
import { AccessoryKpiGrid } from '@/features/accessories/AccessoryKpiGrid';
import { AccessoryPurchasesPanel } from '@/features/accessories/AccessoryPurchasesPanel';
import { AccessoryTable } from '@/features/accessories/AccessoryTable';
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryGroup, AccessoryViewMode } from '@/types/accessory';
import { legacyKits } from '@/utils/accessoryGroups';
import { filterAndSortAccessories } from '@/utils/accessoryHelpers';

const views = [
  ['cards', LayoutGrid, 'accTabCards'], ['table', List, 'accTabTable'], ['purchases', ShoppingCart, 'accTabPurchases'],
] as const;

/** 手机保留搜索和联动快捷项，桌面卡片另提供预警、领用与补货入口。 */
export function AccessoriesPage() {
  const {
    data, summaries, loadState, retry, stats, viewMode, setViewMode, filters, setFilters, resetFilters,
    openDetail, openCreateModal, openRestockModal, openAdjustModal, adjustStock, deleteAccessories,
  } = useAccessories();
  const { requestConfirm } = useVault();
  const { t, locale, formatMoney } = useI18n();
  const compact = useCompactLayout();
  const [group, change] = useState<AccessoryGroup>('all');
  const [history, setHistory] = useState(false);
  const cards = viewMode === 'cards';
  const rows = useMemo(() => filterAndSortAccessories(summaries, filters, locale), [summaries, filters, locale]);
  const sources = useMemo(() => {
    if (!cards || group !== 'kit') return summaries;
    // 套装快捷项只统计套装实际包含的规格，跨回执的同一规格只计一次。
    const ids = new Set([...(data.boxes ?? []), ...(data.stock_boxes ?? [])]
      .flatMap((box) => box.rows.map((line) => line.item_id)));
    for (const [, parts] of legacyKits(summaries)) for (const part of parts) ids.add(part.item.id);
    return summaries.filter((s) => ids.has(s.item.id));
  }, [cards, group, data, summaries]);
  const available = useMemo(() => filterAndSortAccessories(sources,
    { ...filters, category: '', family: '', dimension: '' }, locale), [sources, filters, locale]);

  if (loadState !== 'ready') {
    return <EmptyState title={t('accTitle')} description={t(loadState === 'error' ? 'accLoadError' : 'accLoading')}
      actionLabel={loadState === 'error' ? t('accRetry') : undefined} onAction={retry} />;
  }
  const empty = <EmptyState title={t(summaries.length ? 'accEmptyTitle' : 'accFirst')}
    description={t(summaries.length ? 'accEmptyDesc' : 'accFirstHint')}
    actionLabel={summaries.length ? t('accEmptyAction') : t('accAddBtn')}
    onAction={summaries.length ? resetFilters : openCreateModal} />;
  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-md:sr-only">
          <h1 className="text-3xl font-semibold tracking-tight">{t('accTitle')}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t('accSummarySubtitle', { inStock: stats.in_stock_items, lowStock: stats.low_stock_items,
              spend: formatMoney(stats.total_spend) })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-md:w-full">
          <Tabs className="max-md:min-w-0 max-md:flex-1" value={viewMode}
            onValueChange={(v) => setViewMode(v as AccessoryViewMode)}>
            <TabsList aria-label={t('accTitle')} className="max-md:w-full max-md:group-data-horizontal/tabs:h-10">
              {views.map(([id, Icon, label]) => (
                <TabsTrigger key={id} value={id}
                  className="rounded-4xl md:px-2.5 aria-selected:bg-primary! aria-selected:text-primary-foreground! aria-selected:font-semibold">
                  <Icon className="size-3.5 max-[410px]:hidden" />{t(label)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Button variant="outline" size="icon" aria-label={t('accHistory')} title={t('accHistory')} onClick={() => setHistory(true)}>
            <History />
          </Button>
          {!compact && <BoxEntry />}
          <Button onClick={openCreateModal} className="hidden lg:inline-flex"><Plus />{t('accAddBtn')}</Button>
        </div>
      </header>
      {history && <AccessoryHistory close={() => setHistory(false)} />}
      {cards && !compact && (
        <AccessoryKpiGrid stats={stats} activeStatus={filters.stockStatus}
          onSelectStatus={(stockStatus) => setFilters((p) => ({ ...p, stockStatus }))} />
      )}
      {viewMode === 'purchases' ? <AccessoryPurchasesPanel /> : (
        <>
          <AccessoryFilterBar group={group} change={change} />
          <div className={cards ? 'grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_272px] 2xl:grid-cols-[minmax(0,1fr)_296px]' : ''}>
            <div className="flex min-w-0 flex-col gap-3">
              {sources.length > 0 && <AccessoryQuickFilters items={available} />}
              {!rows.length ? empty : cards ? <AccessoryGroups group={group} items={rows} /> : (
                <AccessoryTable summaries={rows} onSelectItem={openDetail}
                  onQuickMinus={(id) => void adjustStock(id, { mode: 'delta', delta: -1 })}
                  onAdjust={openAdjustModal} onRestock={openRestockModal}
                  onBatchDelete={(ids) => requestConfirm({
                    title: t('accBatchDeleteTitle', { count: ids.length }), description: t('accBatchDeleteDesc'),
                    confirmLabel: t('btnConfirmDelete'), onConfirm: () => void deleteAccessories(ids),
                  })} />
              )}
            </div>
            {cards && !compact && <AccessorySidePanel history={() => setHistory(true)} />}
          </div>
        </>
      )}
    </div>
  );
}
