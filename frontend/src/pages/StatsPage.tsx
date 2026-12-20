/**
 * 文件职责：数据统计页面，展示 3D 打印总花销以及「打印线材 / 五金配件」双域统计分析。
 * 所属模块：frontend/src/pages
 * 依赖边界：薄层页面编排，复用 StatsKpiGrid、DistributionCard 与 AccessoryStatsSection。
 */
import { useState } from 'react';
import { Layers, Wrench } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AccessoryStatsSection } from '@/features/stats/AccessoryStatsSection';
import { DistributionCard } from '@/features/stats/DistributionCard';
import { StatsKpiGrid } from '@/features/stats/StatsKpiGrid';
import { useI18n } from '@/i18n/I18nContext';

/** 汇总线材和配件数据，接口未就绪时不展示合计。 */
export function StatsPage() {
  const { stats } = useVault();
  const { stats: accStats, loadState } = useAccessories();
  const { t, formatMoney, labelColorFamily, labelMaterial, labelSeries, labelBrand } = useI18n();
  const [domain, setDomain] = useState<'filament' | 'accessories'>('filament');

  const combinedTotal = stats.total_spend + accStats.total_spend;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('statsTitle')}</h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {t('statsSubtitle')}
          </p>
        </div>

        <Tabs value={domain} onValueChange={(v) => setDomain(v as 'filament' | 'accessories')}>
          <TabsList>
            <TabsTrigger value="filament" className="rounded-4xl px-3">
              <Layers className="h-3.5 w-3.5" />
              {t('statsTabFilament')}
            </TabsTrigger>
            <TabsTrigger value="accessories" className="rounded-4xl px-3">
              <Wrench className="h-3.5 w-3.5" />
              {t('statsTabAccessories')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <GlassSurface className="px-4 py-2.5 text-xs font-medium text-muted-foreground tabular-nums">
        {loadState !== 'ready' ? t(loadState === 'error' ? 'accLoadError' : 'accLoading') : t('statsCombinedTotal', {
          total: formatMoney(combinedTotal),
          filament: formatMoney(stats.total_spend),
          accessory: formatMoney(accStats.total_spend),
        })}
      </GlassSurface>

      {domain === 'accessories' ? (
        loadState === 'ready' && <AccessoryStatsSection />
      ) : (
        <>
          <StatsKpiGrid stats={stats} />

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DistributionCard
              title={t('statsDistColorTitle')}
              subtitle={t('statsDistColorSub')}
              items={stats.color_distribution}
              totalSpools={stats.in_stock_spools}
              formatLabel={labelColorFamily}
              showSwatch
            />
            <DistributionCard
              title={t('statsDistMaterialTitle')}
              subtitle={t('statsDistMaterialSub')}
              items={stats.material_distribution}
              totalSpools={stats.in_stock_spools}
              formatLabel={labelMaterial}
            />
            <DistributionCard
              title={t('statsDistSeriesTitle')}
              subtitle={t('statsDistSeriesSub')}
              items={stats.series_distribution}
              totalSpools={stats.in_stock_spools}
              formatLabel={labelSeries}
            />
            <DistributionCard
              title={t('statsDistBrandTitle')}
              subtitle={t('statsDistBrandSub')}
              items={stats.brand_distribution}
              totalSpools={stats.in_stock_spools}
              formatLabel={labelBrand}
            />
          </section>
        </>
      )}
    </div>
  );
}
