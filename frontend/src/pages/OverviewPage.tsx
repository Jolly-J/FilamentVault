/**
 * 文件职责：耗材总览默认首页，整合 KPI、三级筛选（shadcn）、色卡/色系视图（Motion 平滑重排）与右侧辅栏。
 * 所属模块：frontend/src/pages
 * 依赖边界：薄层页面编排，组合 shadcn Button/Tabs、Motion primitives 与 features/filaments。
 */
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Building2,
  LayoutGrid,
  Layers,
  Plus,
  Rows3,
  Tags,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ColorFamilyDot } from '@/components/ColorSwatch';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useVault } from '@/app/VaultContext';
import { ColorGroupGrid } from '@/features/filaments/ColorGroupGrid';
import { FilamentCard } from '@/features/filaments/FilamentCard';
import { FilamentFilterBar } from '@/features/filaments/FilamentFilterBar';
import { OverviewKpiGrid } from '@/features/filaments/OverviewKpiGrid';
import { OverviewSidePanel } from '@/features/filaments/OverviewSidePanel';
import { useI18n } from '@/i18n/I18nContext';
import type { OverviewViewMode } from '@/types/api';
import { filterAndSortSummaries } from '@/utils/formatters';
import { EASE_OUT_FAST, SPRING_GENTLE, SPRING_SNAPPY } from '@/utils/motionPresets';
import { buildContextualQuickChips } from '@/utils/quickFilters';

export function OverviewPage() {
  const {
    data,
    summaries,
    stats,
    filters,
    setFilters,
    resetFilters,
    openPurchasesView,
    openDetail,
    openCreateModal,
    getOptionsByCategory,
  } = useVault();
  const { t, locale, labelColorFamily, labelMaterial, labelBrand, labelSeries } = useI18n();

  const [viewMode, setViewMode] = useState<OverviewViewMode>('cards');

  const materials = getOptionsByCategory('material');
  const seriesOptions = getOptionsByCategory('series');
  const brands = getOptionsByCategory('brand');

  const filteredSummaries = useMemo(
    () => filterAndSortSummaries(summaries, filters, locale === 'zh-CN' ? 'zh-CN' : 'en-US'),
    [summaries, filters, locale],
  );
  const lowStockItems = useMemo(
    () => summaries.filter((item) => item.in_stock_count === 1),
    [summaries],
  );
  const quickChips = useMemo(
    () => buildContextualQuickChips(summaries, filters, viewMode),
    [summaries, filters, viewMode],
  );

  const formatQuickChipLabel = (value: string) => {
    if (!value) return t('filterAllChip');
    if (quickChips.dimension === 'colorFamily') return labelColorFamily(value);
    if (quickChips.dimension === 'material') return labelMaterial(value);
    if (quickChips.dimension === 'brand') return labelBrand(value);
    return labelSeries(value);
  };

  const handleQuickChipClick = (value: string) => {
    if (quickChips.dimension === 'colorFamily') {
      setFilters((p) => ({
        ...p,
        colorFamily: value === '' || p.colorFamily === value ? '' : value,
      }));
      return;
    }
    if (quickChips.dimension === 'material') {
      setFilters((p) => ({
        ...p,
        material: value === '' || p.material === value ? '' : value,
        series: '',
      }));
      return;
    }
    if (quickChips.dimension === 'brand') {
      setFilters((p) => ({
        ...p,
        brand: value === '' || p.brand === value ? '' : value,
      }));
      return;
    }
    setFilters((p) => ({
      ...p,
      series: value === '' || p.series === value ? '' : value,
    }));
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('overviewTitle')}</h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {t('overviewSubtitle')}
          </p>
        </div>
        <Button onClick={openCreateModal} className="hidden lg:inline-flex">
          <Plus className="h-4 w-4" />
          {t('addFilamentBtn')}
        </Button>
      </header>

      {/* 轻量 KPI 指标卡片 */}
      <OverviewKpiGrid stats={stats} />

      {/* 搜索与三级多维筛选 */}
      <FilamentFilterBar
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
        materials={materials}
        seriesOptions={seriesOptions}
        brands={brands}
        viewSwitch={
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as OverviewViewMode)}>
            <TabsList>
              <TabsTrigger value="cards" className="rounded-4xl px-2.5">
                <LayoutGrid className="h-3.5 w-3.5" />
                {t('viewCard')}
              </TabsTrigger>
              <TabsTrigger value="color_groups" className="rounded-4xl px-2.5">
                <Rows3 className="h-3.5 w-3.5" />
                {t('viewColor')}
              </TabsTrigger>
              <TabsTrigger value="material_groups" className="rounded-4xl px-2.5">
                <Layers className="h-3.5 w-3.5" />
                {t('viewMaterial')}
              </TabsTrigger>
              <TabsTrigger value="series_groups" className="rounded-4xl px-2.5">
                <Tags className="h-3.5 w-3.5" />
                {t('viewSeries')}
              </TabsTrigger>
              <TabsTrigger value="brand_groups" className="rounded-4xl px-2.5">
                <Building2 className="h-3.5 w-3.5" />
                {t('viewBrand')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      {/* 主体两栏区 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_272px] 2xl:grid-cols-[minmax(0,1fr)_296px]">
        <div className="flex flex-col gap-3.5">
          {/* 上下文智能联动快捷芯片：默认展示有货材质，选定材质或切「种类」下钻为系列，切「色系」联动色系 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {quickChips.dimension === 'series' && filters.material && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => setFilters((p) => ({ ...p, material: '', series: '' }))}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {labelMaterial(filters.material)}
                </Button>
              )}

              <AnimatePresence mode="popLayout" initial={false}>
                {quickChips.chips.map((chip) => (
                  <motion.div
                    key={`${quickChips.dimension}:${chip.value || '__all__'}`}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1, transition: SPRING_SNAPPY }}
                    exit={{ opacity: 0, scale: 0.9, transition: EASE_OUT_FAST }}
                  >
                    <Button
                      size="sm"
                      variant={chip.active ? 'default' : 'outline'}
                      onClick={() => handleQuickChipClick(chip.value)}
                      className="gap-1.5"
                    >
                      {quickChips.dimension === 'colorFamily' && chip.value && (
                        <ColorFamilyDot family={chip.value} />
                      )}
                      {quickChips.dimension === 'brand' && chip.value && (
                        <BrandLogo brand={chip.value} size="xs" />
                      )}
                      <span>{formatQuickChipLabel(chip.value)}</span>
                      <span className="text-[11px] opacity-75 tabular-nums">{chip.count}</span>
                    </Button>
                  </motion.div>
                ))}

                {quickChips.transparentShortcut.visible && (
                  <motion.div
                    key="shortcut-transparent"
                    layout="position"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1, transition: SPRING_SNAPPY }}
                    exit={{ opacity: 0, scale: 0.9, transition: EASE_OUT_FAST }}
                  >
                    <Button
                      size="sm"
                      variant={quickChips.transparentShortcut.active ? 'default' : 'secondary'}
                      onClick={() =>
                        setFilters((p) => ({
                          ...p,
                          colorFamily: p.colorFamily === '透明色' ? '' : '透明色',
                        }))
                      }
                      className="gap-1.5"
                    >
                      <span>{t('onlyTransparentChip')}</span>
                      <span className="text-[11px] opacity-75 tabular-nums">
                        {quickChips.transparentShortcut.count}
                      </span>
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <span className="text-xs text-muted-foreground">
              {t('cardCountLabel', { count: filteredSummaries.length })}
            </span>
          </div>

          {filteredSummaries.length === 0 ? (
            <EmptyState
              title={t('overviewEmptyTitle')}
              description={t('overviewEmptyDesc')}
              actionLabel={t('overviewEmptyAction')}
              onAction={resetFilters}
            />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={viewMode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: SPRING_GENTLE }}
                exit={{ opacity: 0, y: -4, transition: EASE_OUT_FAST }}
              >
                {viewMode !== 'cards' ? (
                  <ColorGroupGrid
                    summaries={filteredSummaries}
                    groupBy={
                      viewMode === 'material_groups'
                        ? 'material'
                        : viewMode === 'series_groups'
                          ? 'series'
                          : viewMode === 'brand_groups'
                            ? 'brand'
                            : 'color_family'
                    }
                    onSelectSpec={openDetail}
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filteredSummaries.map((item) => (
                        <FilamentCard key={item.spec.id} summary={item} onSelect={openDetail} />
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        <OverviewSidePanel
          batches={data.batches}
          specs={data.specs}
          lowStockItems={lowStockItems}
          onSelectSpec={openDetail}
          onGoPurchases={openPurchasesView}
          onGoLowStock={() =>
            setFilters((p) => ({
              ...p,
              stockStatus: 'low_stock',
              showDepleted: false,
            }))
          }
        />
      </div>
    </div>
  );
}
