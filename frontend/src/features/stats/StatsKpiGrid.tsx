/**
 * 文件职责：数据统计页顶部核心指标 KPI 网格，配合 SpringNumber 与 shadcn b5JgdlFFi 语义变量。
 * 所属模块：frontend/src/features/stats
 * 依赖边界：复用 GlassSurface、SpringNumber 与 utils/formatters。
 */
import { Coins, Layers, Package, Palette } from 'lucide-react';
import { GlassSurface } from '@/components/GlassSurface';
import { SpringNumber } from '@/components/MotionPrimitives';
import { useI18n } from '@/i18n/I18nContext';
import type { VaultStats } from '@/types/api';

export function StatsKpiGrid({ stats }: { stats: VaultStats }) {
  const { t, formatMoney } = useI18n();
  const cards = [
    {
      label: t('statsKpiHolding'),
      node: <SpringNumber value={stats.in_stock_spools} suffix={t('unitSpoolSuffix')} />,
      hint: t('statsKpiHoldingHint', {
        unopened: stats.unopened_spools,
        opened: stats.opened_spools,
        depleted: stats.depleted_spools,
      }),
      icon: Package,
    },
    {
      label: t('statsKpiColors'),
      node: <SpringNumber value={stats.in_stock_colors} suffix={t('unitColorSuffix')} />,
      hint: t('statsKpiColorsHint', { specs: stats.in_stock_specs }),
      icon: Palette,
    },
    {
      label: t('statsKpiMaterials'),
      node: <SpringNumber value={stats.in_stock_materials} suffix={t('unitTypeSuffix')} />,
      hint: t('statsKpiMaterialsHint', { series: stats.series_distribution.length }),
      icon: Layers,
    },
    {
      label: t('statsKpiTotalSpend'),
      node: <SpringNumber value={formatMoney(stats.total_spend)} />,
      hint:
        stats.missing_price_batches > 0
          ? t('statsKpiSpendHintWithMissing', { missing: stats.missing_price_batches })
          : t('statsKpiSpendHintClean'),
      icon: Coins,
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <GlassSurface key={card.label} className="flex flex-col gap-2.5 p-4.5 sm:p-5">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">{card.label}</span>
              <Icon className="h-4.5 w-4.5 text-primary" />
            </div>
            <p className="text-2xl font-semibold tracking-tight">{card.node}</p>
            <p
              title={card.hint}
              className="truncate text-[11px] leading-relaxed text-muted-foreground"
            >
              {card.hint}
            </p>
          </GlassSurface>
        );
      })}
    </section>
  );
}
