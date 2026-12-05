/**
 * 文件职责：通用层级分布进度条卡片，进度条从 0 平滑弹簧生长至目标比例。
 * 所属模块：frontend/src/features/stats
 * 依赖边界：复用 GlassSurface、ColorSwatch 与 motion/react。
 */
import { motion } from 'motion/react';
import { ColorSwatch } from '@/components/ColorSwatch';
import { GlassSurface } from '@/components/GlassSurface';
import { useI18n } from '@/i18n/I18nContext';
import type { DistributionItem } from '@/types/api';
import { SPRING_HEIGHT } from '@/utils/motionPresets';

export interface DistributionCardProps {
  title: string;
  subtitle: string;
  items: DistributionItem[];
  totalSpools: number;
  formatLabel?: (raw: string) => string;
  showSwatch?: boolean;
}

export function DistributionCard({
  title,
  subtitle,
  items,
  totalSpools,
  formatLabel,
  showSwatch = false,
}: DistributionCardProps) {
  const { t } = useI18n();
  const maxSpools = items[0]?.spools ?? 1;

  return (
    <GlassSurface className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">{t('statsDistEmpty')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => {
            const pct = totalSpools > 0 ? Math.round((item.spools / totalSpools) * 100) : 0;
            const barWidth = Math.max(8, Math.round((item.spools / maxSpools) * 100));
            const labelText = formatLabel ? formatLabel(item.label) : item.label;
            return (
              <div key={item.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    {showSwatch && item.color_hex && (
                      <ColorSwatch
                        hex={item.color_hex}
                        appearance={item.is_transparent ? 'transparent' : 'solid'}
                        size="xs"
                        showBadge={false}
                      />
                    )}
                    <span className="truncate font-medium">{labelText}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {t('statsDistSpecsCount', { count: item.specs_count })}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold">
                    {t('statsDistSpoolsPct', { spools: item.spools, pct })}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={{ width: 0 }}
                    animate={{ width: `${barWidth}%` }}
                    transition={SPRING_HEIGHT}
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
