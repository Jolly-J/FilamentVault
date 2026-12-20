/**
 * 文件职责：配件库顶部 4 项轻量 KPI 指标网格，支持点击「低库存」与「已缺货」卡片一键筛选。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 GlassSurface、SpringNumber 与 useI18n。
 */
import { AlertTriangle, Coins, PackageCheck, PackageX } from 'lucide-react';
import { GlassSurface } from '@/components/GlassSurface';
import { SpringNumber } from '@/components/MotionPrimitives';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import type { AccessoryStats, AccessoryStockStatus } from '@/types/accessory';

/** 展示库存概览并提供状态筛选。 */
export function AccessoryKpiGrid({
  stats,
  activeStatus,
  onSelectStatus,
}: {
  stats: AccessoryStats;
  activeStatus: 'all' | AccessoryStockStatus;
  onSelectStatus: (status: 'all' | AccessoryStockStatus) => void;
}) {
  const { t, formatMoney } = useI18n();

  const cards = [
    {
      key: 'in_stock',
      label: t('accKpiInStock'),
      node: <SpringNumber value={stats.in_stock_items} suffix={t('unitItemSuffix')} />,
      hint: t('accKpiInStockHint', {
        total: stats.total_items,
        categories: stats.total_categories,
      }),
      icon: PackageCheck,
      tone: 'text-primary',
      clickable: false,
      active: false,
      onClick: undefined,
    },
    {
      key: 'low_stock',
      label: t('accKpiLowStock'),
      node: <SpringNumber value={stats.low_stock_items} suffix={t('unitItemSuffix')} />,
      hint: stats.low_stock_items > 0 ? t('accKpiLowStockHint') : t('accKpiLowStockClearHint'),
      icon: AlertTriangle,
      tone: stats.low_stock_items > 0 ? 'text-amber-500' : 'text-muted-foreground',
      clickable: true,
      active: activeStatus === 'low_stock',
      onClick: () => onSelectStatus(activeStatus === 'low_stock' ? 'all' : 'low_stock'),
    },
    {
      key: 'out_of_stock',
      label: t('accKpiOutOfStock'),
      node: <SpringNumber value={stats.out_of_stock_items} suffix={t('unitItemSuffix')} />,
      hint: t('accKpiOutOfStockHint'),
      icon: PackageX,
      tone: stats.out_of_stock_items > 0 ? 'text-destructive' : 'text-muted-foreground',
      clickable: true,
      active: activeStatus === 'out_of_stock',
      onClick: () => onSelectStatus(activeStatus === 'out_of_stock' ? 'all' : 'out_of_stock'),
    },
    {
      key: 'spend',
      label: t('accKpiSpend'),
      node: <SpringNumber value={formatMoney(stats.total_spend)} />,
      hint:
        stats.missing_price_batches > 0
          ? t('accKpiSpendHintMissing', { missing: stats.missing_price_batches })
          : t('accKpiSpendHintClean'),
      icon: Coins,
      tone: 'text-primary',
      clickable: false,
      active: false,
      onClick: undefined,
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const inner = (
          <GlassSurface
            className={cn(
              'relative flex h-full flex-col gap-0.5 overflow-hidden px-5 py-4 text-left transition-all',
              card.clickable && 'cursor-pointer hover:ring-1 hover:ring-primary/35',
              card.active && 'ring-2 ring-primary/50',
            )}
          >
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">{card.label}</span>
              <Icon aria-hidden="true" strokeWidth={1.4}
                className={cn('pointer-events-none absolute -right-3 -bottom-3 size-20 opacity-25 [mask-image:linear-gradient(135deg,black_20%,transparent_90%)]', card.tone)} />
            </div>
            <p className="text-lg sm:text-xl font-semibold tracking-tight tabular-nums">{card.node}</p>
            <p title={card.hint} className="sr-only">
              {card.hint}
            </p>
          </GlassSurface>
        );

        return card.clickable ? (
          <button key={card.key} type="button" onClick={card.onClick} className="text-left">
            {inner}
          </button>
        ) : (
          <div key={card.key}>{inner}</div>
        );
      })}
    </section>
  );
}
