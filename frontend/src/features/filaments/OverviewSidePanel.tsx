/**
 * 文件职责：总览页桌面端右侧双辅栏卡片（「最近采购」与「库存关注」），采用 shadcn Button/Badge 与主题色。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 GlassSurface、ColorSwatch、Badge 与 Button。
 */
import { ChevronRight } from 'lucide-react';
import { ColorSwatch } from '@/components/ColorSwatch';
import { GlassSurface } from '@/components/GlassSurface';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';
import type { FilamentSpec, FilamentSpecSummary, PurchaseBatch } from '@/types/api';

export interface OverviewSidePanelProps {
  batches: PurchaseBatch[];
  specs: FilamentSpec[];
  lowStockItems: FilamentSpecSummary[];
  onSelectSpec: (specId: number) => void;
  onGoPurchases: () => void;
  onGoLowStock: () => void;
}

export function OverviewSidePanel({
  batches,
  specs,
  lowStockItems,
  onSelectSpec,
  onGoPurchases,
  onGoLowStock,
}: OverviewSidePanelProps) {
  const { t, labelColorName, labelMaterial, labelBrand } = useI18n();
  const specMap = new Map(specs.map((s) => [s.id, s]));
  const recentBatches = [...batches]
    .sort((a, b) => (b.purchase_date || b.created_at).localeCompare(a.purchase_date || a.created_at))
    .slice(0, 4);

  return (
    <aside className="flex flex-col gap-4">
      <GlassSurface className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">{t('sideRecentPurchases')}</h2>
          <Button variant="ghost" size="xs" onClick={onGoPurchases}>
            {t('sideViewAll')}
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex flex-col divide-y divide-border/70">
          {recentBatches.map((batch) => {
            const spec = specMap.get(batch.spec_id);
            if (!spec) return null;
            return (
              <button
                key={batch.id}
                type="button"
                onClick={() => onSelectSpec(spec.id)}
                className="flex min-h-11 items-center justify-between gap-2 py-2 text-left transition hover:opacity-80"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <ColorSwatch
                    hex={spec.color_hex}
                    appearance={spec.color_appearance}
                    size="xs"
                    showBadge={false}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{labelColorName(spec.color_name)}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {batch.purchase_date || t('sideDateMissing')} · {labelMaterial(spec.material)}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-medium">
                  {t('unitSpoolCompact', { count: batch.quantity })}
                </span>
              </button>
            );
          })}
        </div>
      </GlassSurface>

      <GlassSurface className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">{t('sideStockFocus')}</h2>
            <p className="text-[11px] text-muted-foreground">{t('sideStockFocusHint')}</p>
          </div>
          <Button variant="ghost" size="xs" onClick={onGoLowStock}>
            {t('sideFilterLowStock')}
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {lowStockItems.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            {t('sideNoLowStock')}
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-border/70">
            {lowStockItems.slice(0, 5).map((item) => (
              <button
                key={item.spec.id}
                type="button"
                onClick={() => onSelectSpec(item.spec.id)}
                className="flex min-h-11 items-center justify-between gap-2 py-2 text-left transition hover:opacity-80"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <ColorSwatch
                    hex={item.spec.color_hex}
                    appearance={item.spec.color_appearance}
                    size="xs"
                    showBadge={false}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{labelColorName(item.spec.color_name)}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {labelMaterial(item.spec.material)} · {labelBrand(item.spec.brand)}
                    </p>
                  </div>
                </div>
                <Badge variant="destructive" className="shrink-0">
                  {t('unitSpoolCompact', { count: 1 })}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </GlassSurface>
    </aside>
  );
}
