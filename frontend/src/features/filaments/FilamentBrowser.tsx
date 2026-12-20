/**
 * 文件职责：耗材卡片浏览区，组合联动快捷筛选、色卡分组与桌面库存辅栏。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：读取耗材上下文和已筛选结果，不重复筛选或管理采购数据。
 */
import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ColorFamilyDot } from '@/components/ColorSwatch';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { useVault } from '@/app/VaultContext';
import { ColorGroupGrid } from '@/features/filaments/ColorGroupGrid';
import { FilamentCard } from '@/features/filaments/FilamentCard';
import { OverviewSidePanel } from '@/features/filaments/OverviewSidePanel';
import { useI18n } from '@/i18n/I18nContext';
import type { FilamentSpecSummary, OverviewViewMode } from '@/types/api';
import { EASE_OUT_FAST, SPRING_GENTLE, SPRING_SNAPPY } from '@/utils/motionPresets';
import { buildContextualQuickChips } from '@/utils/quickFilters';

/**
 * 卡片与列表共用的筛选结果，切换时保留卡片分组。
 */
interface FilamentBrowserProps {
  filteredSummaries: FilamentSpecSummary[];
  viewMode: OverviewViewMode;
  compact: boolean;
}

/** 窄屏仅保留单行可横滑的快捷条件，库存明细由色卡打开。 */
export function FilamentBrowser({ filteredSummaries, viewMode, compact }: FilamentBrowserProps) {
  const { data, summaries, filters, setFilters, resetFilters, setLibraryViewMode, openDetail } = useVault();
  const { t, labelColorFamily, labelMaterial, labelBrand, labelSeries } = useI18n();
  const lowStockItems = useMemo(
    () => compact ? [] : summaries.filter((item) => item.in_stock_count === 1),
    [compact, summaries],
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
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_272px] 2xl:grid-cols-[minmax(0,1fr)_296px]">
      <div className="flex min-w-0 flex-col gap-3 md:gap-3.5">
        {/* 上下文智能联动快捷芯片：默认展示有货材质，选定材质或切「种类」下钻为系列，切「色系」联动色系 */}
        <div className="flex min-w-0 items-center justify-between gap-2 md:flex-wrap">
          <div
            key={quickChips.dimension}
            className="flex min-w-0 items-center gap-1.5 max-md:overflow-x-auto max-md:py-0.5 max-md:[scrollbar-width:none] md:flex-wrap"
          >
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
                    className="gap-1.5 max-md:h-8"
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
                    className="gap-1.5 max-md:h-8"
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

          <span className="hidden text-xs text-muted-foreground md:inline">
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

      {!compact && (
        <OverviewSidePanel
          batches={data.batches}
          specs={data.specs}
          lowStockItems={lowStockItems}
          onSelectSpec={openDetail}
          onGoPurchases={() => setLibraryViewMode('purchases')}
          onGoLowStock={() =>
            setFilters((p) => ({
              ...p,
              stockStatus: 'low_stock',
              showDepleted: false,
            }))
          }
        />
      )}
    </div>
  );
}
