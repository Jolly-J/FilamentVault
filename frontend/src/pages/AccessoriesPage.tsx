/**
 * 文件职责：五金/配件库集中管理页面，整合顶部 KPI、分类/位置多维筛选、卡片/列表/采购流水视图切换。
 * 所属模块：frontend/src/pages
 * 依赖边界：薄层页面编排，复用 useAccessories、useVault 与 features/accessories/*。
 */
import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LayoutGrid, List, Plus, ShoppingCart } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BoxEntry } from '@/features/accessories/BoxEntry';
import { AccessoryCard } from '@/features/accessories/AccessoryCard';
import { AccessoryFilterBar } from '@/features/accessories/AccessoryFilterBar';
import { AccessoryKpiGrid } from '@/features/accessories/AccessoryKpiGrid';
import { AccessoryPurchasesPanel } from '@/features/accessories/AccessoryPurchasesPanel';
import { AccessoryTable } from '@/features/accessories/AccessoryTable';
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryViewMode } from '@/types/accessory';
import { DEFAULT_ACCESSORY_VIEW, filterAndSortAccessories } from '@/utils/accessoryHelpers';
import { EASE_OUT_FAST, SPRING_GENTLE } from '@/utils/motionPresets';

/** 组织配件库存、独立新增及整盒入库。 */
export function AccessoriesPage() {
  const {
    summaries,
    loadState, retry,
    stats,
    viewMode,
    setViewMode,
    filters,
    setFilters,
    resetFilters,
    openDetail,
    openCreateModal,
    openRestockModal,
    openAdjustModal,
    adjustStock,
    deleteAccessories,
  } = useAccessories();
  const { requestConfirm } = useVault();
  const { t, locale, formatMoney } = useI18n();

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of summaries) {
      counts.set(s.item.category, (counts.get(s.item.category) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count);
  }, [summaries]);

  const locations = useMemo(
    () => [...new Set(summaries.map((s) => s.item.location.trim()).filter(Boolean))].sort(),
    [summaries],
  );

  const filteredSummaries = useMemo(
    () => filterAndSortAccessories(summaries, filters, locale === 'zh-CN' ? 'zh-CN' : 'en-US'),
    [summaries, filters, locale],
  );

  if (loadState !== 'ready') {
    return <EmptyState title={t('accTitle')} description={t(loadState === 'error' ? 'accLoadError' : 'accLoading')}
      actionLabel={loadState === 'error' ? t('accRetry') : undefined} onAction={retry} />;
  }

  const viewSwitch = (
    <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as AccessoryViewMode)}>
      <TabsList>
        <TabsTrigger value="cards" className="rounded-4xl px-2.5">
          <LayoutGrid className="h-3.5 w-3.5" />
          {t('accTabCards')}
        </TabsTrigger>
        <TabsTrigger value="table" className="rounded-4xl px-2.5">
          <List className="h-3.5 w-3.5" />
          {t('accTabTable')}
        </TabsTrigger>
        <TabsTrigger value="purchases" className="rounded-4xl px-2.5">
          <ShoppingCart className="h-3.5 w-3.5" />
          {t('accTabPurchases')}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('accTitle')}</h1>
          <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block sm:text-sm">
            {summaries.length > 0
              ? t('accSummarySubtitle', {
                  inStock: stats.in_stock_items,
                  lowStock: stats.low_stock_items,
                  spend: formatMoney(stats.total_spend),
                })
              : t('accSubtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <BoxEntry />
          <Button onClick={openCreateModal} className="hidden lg:inline-flex">
            <Plus className="h-4 w-4" />
            {t('accAddBtn')}
          </Button>
        </div>
      </header>

      <AccessoryKpiGrid
        stats={stats}
        activeStatus={filters.stockStatus}
        onSelectStatus={(stockStatus) => {
          if (viewMode === 'purchases') setViewMode(DEFAULT_ACCESSORY_VIEW);
          setFilters((p) => ({ ...p, stockStatus }));
        }}
      />

      {viewMode === 'purchases' ? (
        <AccessoryPurchasesPanel viewSwitch={viewSwitch} />
      ) : (
        <>
          <AccessoryFilterBar
            filters={filters}
            onChange={setFilters}
            onReset={resetFilters}
            categories={categories}
            locations={locations}
            totalCount={summaries.length}
            viewSwitch={viewSwitch}
          />

          {filteredSummaries.length === 0 ? (
            <EmptyState
              title={t(summaries.length ? 'accEmptyTitle' : 'accFirst')}
              description={t(summaries.length ? 'accEmptyDesc' : 'accFirstHint')}
              actionLabel={summaries.length > 0 ? t('accEmptyAction') : t('accAddBtn')}
              onAction={summaries.length > 0 ? resetFilters : openCreateModal}
            />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={viewMode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: SPRING_GENTLE }}
                exit={{ opacity: 0, y: -4, transition: EASE_OUT_FAST }}
              >
                {viewMode === 'cards' ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filteredSummaries.map((item) => (
                        <AccessoryCard
                          key={item.item.id}
                          summary={item}
                          onSelect={openDetail}
                          onQuickMinus={(id) => void adjustStock(id, { mode: 'delta', delta: -1 })}
                          onAdjust={openAdjustModal}
                          onRestock={openRestockModal}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <AccessoryTable
                    summaries={filteredSummaries}
                    onSelectItem={openDetail}
                    onQuickMinus={(id) => void adjustStock(id, { mode: 'delta', delta: -1 })}
                    onAdjust={openAdjustModal}
                    onRestock={openRestockModal}
                    onBatchDelete={(ids) =>
                      requestConfirm({
                        title: t('accBatchDeleteTitle', { count: ids.length }),
                        description: t('accBatchDeleteDesc'),
                        confirmLabel: t('btnConfirmDelete'),
                        onConfirm: () => void deleteAccessories(ids),
                      })
                    }
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </>
      )}
    </div>
  );
}
