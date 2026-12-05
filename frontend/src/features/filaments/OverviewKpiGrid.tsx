/**
 * 文件职责：总览页顶部四格 KPI 指标卡，包含自定义 3D 打印料盘图标与右下角渐隐溢出水印效果。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 GlassSurface、SpringNumber 与 formatCurrency，纯展示组件。
 */
import { Coins, Layers, Palette } from 'lucide-react';
import { GlassSurface } from '@/components/GlassSurface';
import { SpringNumber } from '@/components/MotionPrimitives';
import { useI18n } from '@/i18n/I18nContext';
import type { VaultStats } from '@/types/api';

/** 与 Lucide 同规范的 3D 打印耗材料盘矢量图标（外盘框、绕线层、中心轴孔与三辐条）。 */
function SpoolIcon({ className, strokeWidth = 1.5 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="12" r="6.2" strokeOpacity="0.65" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M12 2.5v6.9M9.75 13.3l-5.98 3.45M14.25 13.3l5.98 3.45" />
    </svg>
  );
}

export function OverviewKpiGrid({ stats }: { stats: VaultStats }) {
  const { t, formatMoney } = useI18n();
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <GlassSurface className="relative overflow-hidden p-4 sm:px-5 sm:py-4">
        <div className="relative z-10 min-w-0">
          <p className="text-xs text-muted-foreground">{t('kpiInStockSpools')}</p>
          <p className="mt-0.5 text-lg font-semibold sm:text-xl">
            <SpringNumber value={stats.in_stock_spools} suffix={t('unitSpoolSuffix')} />
          </p>
        </div>
        <SpoolIcon
          strokeWidth={1.35}
          className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-16 w-16 text-primary/25 select-none [mask-image:linear-gradient(135deg,black_20%,transparent_88%)] sm:-right-3 sm:-bottom-3 sm:h-20 sm:w-20 dark:text-primary/30"
        />
      </GlassSurface>

      <GlassSurface className="relative overflow-hidden p-4 sm:px-5 sm:py-4">
        <div className="relative z-10 min-w-0">
          <p className="text-xs text-muted-foreground">{t('kpiInStockColors')}</p>
          <p className="mt-0.5 text-lg font-semibold sm:text-xl">
            <SpringNumber value={stats.in_stock_colors} suffix={t('unitColorSuffix')} />
          </p>
        </div>
        <Palette
          aria-hidden="true"
          strokeWidth={1.35}
          className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-16 w-16 text-primary/25 select-none [mask-image:linear-gradient(135deg,black_20%,transparent_88%)] sm:-right-3 sm:-bottom-3 sm:h-20 sm:w-20 dark:text-primary/30"
        />
      </GlassSurface>

      <GlassSurface className="relative overflow-hidden p-4 sm:px-5 sm:py-4">
        <div className="relative z-10 min-w-0">
          <p className="text-xs text-muted-foreground">{t('kpiInStockMaterials')}</p>
          <p className="mt-0.5 flex items-baseline gap-1.5 text-lg font-semibold sm:text-xl">
            <SpringNumber value={stats.in_stock_materials} suffix={t('unitTypeSuffix')} />
            <span className="hidden text-xs font-normal text-muted-foreground xl:inline">
              {t('kpiRecent7d', { count: stats.recent_7d_spools })}
            </span>
          </p>
        </div>
        <Layers
          aria-hidden="true"
          strokeWidth={1.35}
          className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-16 w-16 text-primary/25 select-none [mask-image:linear-gradient(135deg,black_20%,transparent_88%)] sm:-right-3 sm:-bottom-3 sm:h-20 sm:w-20 dark:text-primary/30"
        />
      </GlassSurface>

      <GlassSurface className="relative overflow-hidden p-4 sm:px-5 sm:py-4">
        <div className="relative z-10 min-w-0">
          <p className="text-xs text-muted-foreground">{t('kpiTotalSpend')}</p>
          <p className="mt-0.5 text-lg font-semibold tabular-nums sm:text-xl">
            <SpringNumber value={formatMoney(stats.total_spend)} />
          </p>
        </div>
        <Coins
          aria-hidden="true"
          strokeWidth={1.35}
          className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-16 w-16 text-primary/25 select-none [mask-image:linear-gradient(135deg,black_20%,transparent_88%)] sm:-right-3 sm:-bottom-3 sm:h-20 sm:w-20 dark:text-primary/30"
        />
      </GlassSurface>
    </section>
  );
}
