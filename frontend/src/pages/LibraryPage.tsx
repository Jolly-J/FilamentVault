/**
 * 文件职责：耗材库首页，组合库存概览、卡片浏览、批量列表与采购流水。
 * 所属模块：frontend/src/pages
 * 依赖边界：薄层页面编排，复用 FilamentFilterBar、FilamentTable、FilamentBrowser 与 PurchasesPanel。
 */
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LayoutGrid, List, Plus, ShoppingCart } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useVault } from '@/app/VaultContext';
import { useCompactLayout } from '@/components/useCompactLayout';
import { FilamentBrowser } from '@/features/filaments/FilamentBrowser';
import { FilamentGrouping } from '@/features/filaments/FilamentGrouping';
import { OverviewKpiGrid } from '@/features/filaments/OverviewKpiGrid';
import { FilamentFilterBar } from '@/features/filaments/FilamentFilterBar';
import { FilamentTable } from '@/features/filaments/FilamentTable';
import { PurchasesPanel } from '@/features/purchases/PurchasesPanel';
import { usePurchaseLedger } from '@/features/purchases/usePurchaseLedger';
import { useI18n } from '@/i18n/I18nContext';
import type { LibraryViewMode, OverviewViewMode } from '@/types/api';
import { filterAndSortSummaries } from '@/utils/formatters';
import { EASE_OUT_FAST, SPRING_GENTLE } from '@/utils/motionPresets';

/** 统一耗材导航，卡片与列表共享筛选，采购保留独立的流水条件。 */
export function LibraryPage() {
  const compact = useCompactLayout();
  const [group, setGroup] = useState<OverviewViewMode>('cards');
  const {
    summaries,
    stats,
    libraryViewMode,
    setLibraryViewMode,
    filters,
    setFilters,
    resetFilters,
    openDetail,
    openCreateModal,
    openSpool,
    depleteSpool,
    markDepletedBatch,
    deleteSpecs,
    requestConfirm,
    getOptionsByCategory,
  } = useVault();
  const { t, locale, formatMoney } = useI18n();

  const materials = getOptionsByCategory('material');
  const seriesOptions = getOptionsByCategory('series');
  const brands = getOptionsByCategory('brand');

  const filteredSummaries = useMemo(
    () => filterAndSortSummaries(summaries, filters, locale === 'zh-CN' ? 'zh-CN' : 'en-US'),
    [summaries, filters, locale],
  );
  const ledger = usePurchaseLedger();

  const cards = libraryViewMode === 'cards';
  const tabStyle = 'rounded-4xl md:px-2.5 aria-selected:bg-primary! aria-selected:text-primary-foreground! aria-selected:font-semibold';
  const viewSwitch = (
    <Tabs className="max-md:w-full" value={libraryViewMode} onValueChange={(v) => setLibraryViewMode(v as LibraryViewMode)}>
      <TabsList
        aria-label={t('libraryTitle')}
        className="max-md:w-full max-md:group-data-horizontal/tabs:h-10"
      >
        <TabsTrigger value="cards" className={tabStyle}>
          <LayoutGrid className="size-3.5 max-[360px]:hidden" />
          {t('libraryTabGrid')}
        </TabsTrigger>
        <TabsTrigger value="table" className={tabStyle}>
          <List className="size-3.5 max-[360px]:hidden" />
          {t('libraryTabList')}
        </TabsTrigger>
        <TabsTrigger value="purchases" className={tabStyle}>
          <ShoppingCart className="size-3.5 max-[360px]:hidden" />
          {t('libraryTabPurchases')}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        {/* 手机顶部栏已有名称和新增入口，直接显示切换控件。 */}
        <div className="max-md:sr-only">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('libraryTitle')}</h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {libraryViewMode === 'purchases' ? (
              <>
                {t('libraryLedgerSummary', {
                  rows: ledger.rows.length,
                  spools: ledger.summary.spools,
                  spend: formatMoney(ledger.summary.amount),
                })}
                {ledger.summary.missingCount > 0
                  ? t('libraryLedgerMissing', { count: ledger.summary.missingCount })
                  : ''}
              </>
            ) : cards ? (
              t('librarySubtitle')
            ) : (
              t('libraryStockSummary', {
                spools: stats.in_stock_spools,
                colors: stats.in_stock_colors,
                materials: stats.in_stock_materials,
              })
            )}
          </p>
        </div>
        <div className="flex items-center gap-3 max-md:w-full">
          {viewSwitch}
          <Button onClick={openCreateModal} className="hidden lg:inline-flex">
            <Plus className="h-4 w-4" />
            {t('addFilamentBtn')}
          </Button>
        </div>
      </header>

      {libraryViewMode === 'purchases' ? (
        <PurchasesPanel
          rows={ledger.rows}
          filters={ledger.filters}
          onChangeFilters={ledger.setFilters}
          onResetFilters={ledger.resetFilters}
        />
      ) : (
        <>
          {cards && !compact && <OverviewKpiGrid stats={stats} />}
          <FilamentFilterBar
            filters={filters}
            onChange={setFilters}
            onReset={() => {
              resetFilters();
              if (cards) setGroup('cards');
            }}
            materials={materials}
            seriesOptions={seriesOptions}
            brands={brands}
            grouped={cards && group !== 'cards'}
            viewSwitch={cards && <FilamentGrouping compact={compact} value={group} onChange={setGroup} />}
          />

          {!cards && filteredSummaries.length === 0 ? (
            <EmptyState
              title={t('libraryEmptyTitle')}
              description={t('libraryEmptyDesc')}
              actionLabel={t('libraryEmptyAction')}
              onAction={resetFilters}
            />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={libraryViewMode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: SPRING_GENTLE }}
                exit={{ opacity: 0, y: -4, transition: EASE_OUT_FAST }}
              >
                {cards ? (
                  <FilamentBrowser filteredSummaries={filteredSummaries} viewMode={group} compact={compact} />
                ) : (
                  <FilamentTable
                    summaries={filteredSummaries}
                    onSelectSpec={openDetail}
                    onOpenSpool={openSpool}
                    onDepleteSpool={depleteSpool}
                    onBatchDeplete={markDepletedBatch}
                    onBatchDelete={(ids) =>
                      requestConfirm({
                        title: t('libraryBatchDeleteTitle', { count: ids.length }),
                        description: t('libraryBatchDeleteDesc'),
                        confirmLabel: t('btnConfirmDelete'),
                        onConfirm: () => deleteSpecs(ids),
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
