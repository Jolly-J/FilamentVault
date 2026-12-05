/**
 * 文件职责：数据统计页面，展示库存总量、颜色去重统计、金额核算以及三级管理分布图。
 * 所属模块：frontend/src/pages
 * 依赖边界：薄层页面编排，复用 StatsKpiGrid 与 DistributionCard。
 */
import { useVault } from '@/app/VaultContext';
import { DistributionCard } from '@/features/stats/DistributionCard';
import { StatsKpiGrid } from '@/features/stats/StatsKpiGrid';
import { useI18n } from '@/i18n/I18nContext';

export function StatsPage() {
  const { stats } = useVault();
  const { t, labelColorFamily, labelMaterial, labelSeries, labelBrand } = useI18n();

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('statsTitle')}</h1>
        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
          {t('statsSubtitle')}
        </p>
      </header>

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
    </div>
  );
}
