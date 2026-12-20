/**
 * 文件职责：统计分析页面内的五金配件统计子视图（配件 KPI、分类与收纳位置分布、待补货预警清单）。
 * 所属模块：frontend/src/features/stats
 * 依赖边界：复用 GlassSurface、Badge、Button、AccessoryCategoryIcon 与 useAccessories/useVault。
 */
import { ArrowRight, MapPin } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AccessoryCategoryIcon } from '@/features/accessories/AccessoryCategoryIcon';
import { AccessoryKpiGrid } from '@/features/accessories/AccessoryKpiGrid';
import { accessoryHeading, DEFAULT_ACCESSORY_VIEW } from '@/utils/accessoryHelpers';
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryDistributionItem } from '@/types/accessory';

function AccessoryDistributionCard({
  title,
  subtitle,
  items,
  totalItems,
  formatLabel,
}: {
  title: string;
  subtitle: string;
  items: AccessoryDistributionItem[];
  totalItems: number;
  formatLabel?: (v: string) => string;
}) {
  const { t, formatMoney } = useI18n();

  return (
    <GlassSurface className="flex flex-col gap-3.5 p-5">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">{t('statsDistEmpty')}</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {items.map((item) => {
            const pct = totalItems > 0 ? Math.round((item.items_count / totalItems) * 100) : 0;
            const label = formatLabel ? formatLabel(item.label) : item.label;
            return (
              <div key={item.label} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium">{label}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {t('statsAccCatPct', {
                      items: item.items_count,
                      spend: formatMoney(item.total_spend),
                    })}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted/60">
                  <div
                    className="h-full rounded-full bg-primary/75 transition-all"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </GlassSurface>
  );
}

/** 按配件分类、位置与库存预警展示分布。 */
export function AccessoryStatsSection() {
  const { stats, summaries, setFilters, setViewMode, openDetail } = useAccessories();
  const { setActiveTab } = useVault();
  const { t, labelAccessoryCategory, labelAccessoryUnit } = useI18n();

  const alertItems = summaries.filter((s) => s.status === 'low_stock' || s.status === 'out_of_stock');

  const goToLowStock = () => {
    setViewMode(DEFAULT_ACCESSORY_VIEW);
    setFilters((p) => ({ ...p, stockStatus: 'low_stock' }));
    setActiveTab('accessories');
  };

  return (
    <div className="flex flex-col gap-4">
      <AccessoryKpiGrid
        stats={stats}
        activeStatus="all"
        onSelectStatus={(status) => {
          setViewMode(DEFAULT_ACCESSORY_VIEW);
          setFilters((p) => ({ ...p, stockStatus: status }));
          setActiveTab('accessories');
        }}
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AccessoryDistributionCard
          title={t('statsAccDistCatTitle')}
          subtitle={t('statsAccDistCatSub')}
          items={stats.category_distribution}
          totalItems={stats.total_items}
          formatLabel={labelAccessoryCategory}
        />
        <AccessoryDistributionCard
          title={t('statsAccDistLocTitle')}
          subtitle={t('statsAccDistLocSub')}
          items={stats.location_distribution}
          totalItems={stats.total_items}
        />
      </section>

      <GlassSurface className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">{t('statsAccLowStockTitle')}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{t('statsAccLowStockSub')}</p>
          </div>
          <Button size="sm" variant="outline" onClick={goToLowStock}>
            {t('statsAccGoLibrary')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {alertItems.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">{t('statsAccLowStockEmpty')}</p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {alertItems.slice(0, 9).map(({ item, status }) => {
              const { primary, secondary } = accessoryHeading(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab('accessories');
                    openDetail(item.id);
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/40 px-3 py-2.5 text-left transition-colors hover:bg-muted/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AccessoryCategoryIcon item={item} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold tabular-nums">{primary}</p>
                      {secondary && <p className="truncate text-xs text-muted-foreground">{secondary}</p>}
                      <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        {item.location || t('accNoLocation')}
                      </p>
                    </div>
                  </div>
                  <Badge variant={status === 'out_of_stock' ? 'destructive' : 'outline'} className="shrink-0 text-[10px]">
                    {item.quantity} {labelAccessoryUnit(item.unit)}
                  </Badge>
                </button>
              );
            })}
          </div>
        )}
      </GlassSurface>
    </div>
  );
}
