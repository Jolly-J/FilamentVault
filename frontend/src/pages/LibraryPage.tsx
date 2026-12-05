/**
 * 文件职责：耗材库集中管理页，整合规格列表/网格与「采购流水」子视图，使用 shadcn Button/Tabs 与 Motion 过渡。
 * 所属模块：frontend/src/pages
 * 依赖边界：薄层页面编排，复用 FilamentFilterBar、FilamentTable、FilamentCard 与 PurchasesPanel。
 */
import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LayoutGrid, List, Plus, ShoppingCart } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useVault } from '@/app/VaultContext';
import { FilamentCard } from '@/features/filaments/FilamentCard';
import { FilamentFilterBar } from '@/features/filaments/FilamentFilterBar';
import { FilamentTable } from '@/features/filaments/FilamentTable';
import { PurchasesPanel } from '@/features/purchases/PurchasesPanel';
import { usePurchaseLedger } from '@/features/purchases/usePurchaseLedger';
import { useI18n } from '@/i18n/I18nContext';
import type { LibraryViewMode } from '@/types/api';
import { filterAndSortSummaries } from '@/utils/formatters';
import { EASE_OUT_FAST, SPRING_GENTLE } from '@/utils/motionPresets';

export function LibraryPage() {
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

  const viewSwitch = (
    <Tabs value={libraryViewMode} onValueChange={(v) => setLibraryViewMode(v as LibraryViewMode)}>
      <TabsList>
        <TabsTrigger value="table" className="rounded-4xl px-2.5">
          <List className="h-3.5 w-3.5" />
          {t('libraryTabList')}
        </TabsTrigger>
        <TabsTrigger value="cards" className="rounded-4xl px-2.5">
          <LayoutGrid className="h-3.5 w-3.5" />
          {t('libraryTabGrid')}
        </TabsTrigger>
        <TabsTrigger value="purchases" className="rounded-4xl px-2.5">
          <ShoppingCart className="h-3.5 w-3.5" />
          {t('libraryTabPurchases')}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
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
            ) : (
              t('libraryStockSummary', {
                spools: stats.in_stock_spools,
                colors: stats.in_stock_colors,
                materials: stats.in_stock_materials,
              })
            )}
          </p>
        </div>
        <Button onClick={openCreateModal} className="hidden lg:inline-flex">
          <Plus className="h-4 w-4" />
          {t('addFilamentBtn')}
        </Button>
      </header>

      {libraryViewMode === 'purchases' ? (
        <PurchasesPanel
          rows={ledger.rows}
          filters={ledger.filters}
          onChangeFilters={ledger.setFilters}
          onResetFilters={ledger.resetFilters}
          viewSwitch={viewSwitch}
        />
      ) : (
        <>
          <FilamentFilterBar
            filters={filters}
            onChange={setFilters}
            onReset={resetFilters}
            materials={materials}
            seriesOptions={seriesOptions}
            brands={brands}
            viewSwitch={viewSwitch}
          />

          {filteredSummaries.length === 0 ? (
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
                {libraryViewMode === 'cards' ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filteredSummaries.map((item) => (
                        <FilamentCard key={item.spec.id} summary={item} onSelect={openDetail} />
                      ))}
                    </AnimatePresence>
                  </div>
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
