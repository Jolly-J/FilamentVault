/**
 * 文件职责：单张耗材色卡组件，采用轻量 card-surface 与高对比实底徽章，避免嵌套 backdrop-filter 导致滚动白块。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 ColorSwatch、GlassSurface、Badge 与 MotionPrimitives。
 */
import { motion } from 'motion/react';
import { AutoScrollLine } from '@/components/AutoScrollLine';
import { BrandLogo } from '@/components/BrandLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { GlassSurface } from '@/components/GlassSurface';
import { SpringNumber } from '@/components/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import type { FilamentSpecSummary } from '@/types/api';
import { EASE_OUT_FAST, SPRING_GENTLE, SPRING_SNAPPY } from '@/utils/motionPresets';

export interface FilamentCardProps {
  summary: FilamentSpecSummary;
  onSelect: (specId: number) => void;
}

export function FilamentCard({ summary, onSelect }: FilamentCardProps) {
  const { t, formatPrice, labelColorName, labelMaterial, labelSeries } = useI18n();
  const { spec, in_stock_count, latest_unit_price, has_multiple_batches, status } = summary;
  const isDepleted = status === 'depleted';
  const colorNameDisplay = labelColorName(spec.color_name);
  const materialDisplay = labelMaterial(spec.material);
  const seriesDisplay = labelSeries(spec.series || spec.material);

  return (
    <motion.button
      type="button"
      layout="position"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1, transition: SPRING_GENTLE }}
      exit={{ opacity: 0, scale: 0.95, transition: EASE_OUT_FAST }}
      whileHover={{ y: -3, transition: SPRING_SNAPPY }}
      whileTap={{ scale: 0.97, transition: SPRING_SNAPPY }}
      onClick={() => onSelect(spec.id)}
      className="group w-full text-left focus:outline-none"
    >
      <GlassSurface
        variant="card"
        className={cn(
          'flex h-full flex-col gap-3 p-3 transition-shadow group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring',
          isDepleted && 'opacity-72',
        )}
      >
        {/* 1. 大面积纯色/透明色样（严禁磨砂模糊） + 高对比实底卷数徽章 */}
        <div className="relative">
          <ColorSwatch
            hex={spec.color_hex}
            appearance={spec.color_appearance}
            size="card"
          />
          <Badge
            variant="outline"
            className={cn(
              'absolute top-2 right-2 shadow-xs',
              isDepleted
                ? 'border-transparent bg-slate-800/90 text-white'
                : 'border-border bg-background/95 text-foreground',
            )}
          >
            {isDepleted ? (
              t('cardDepleted')
            ) : (
              <SpringNumber
                value={in_stock_count}
                suffix={in_stock_count === 1 ? t('unitSpoolSingleSuffix') : t('unitSpoolSuffix')}
              />
            )}
          </Badge>
        </div>

        {/* 2. 第一级颜色名称 + 独立第二级材质标签；系列与克重独占整行避免挤压 */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="min-w-0 truncate text-sm font-semibold tracking-tight sm:text-[15px]">
              {colorNameDisplay}
            </h3>
            <Badge variant="secondary" className="shrink-0">
              {materialDisplay}
            </Badge>
          </div>
          <AutoScrollLine
            measureKey={`${seriesDisplay}-${spec.nominal_weight_g || 1000}`}
            className="text-xs text-muted-foreground"
          >
            {`${seriesDisplay} · ${spec.nominal_weight_g || 1000}g`}
          </AutoScrollLine>
        </div>

        {/* 3. 品牌图标 + 最近成交单价与状态明细 */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <BrandLogo brand={spec.brand} size="xs" />
            <span className="truncate">
              {has_multiple_batches ? t('cardRecentPrefix') : ''}
              {formatPrice(latest_unit_price)}
            </span>
          </span>
          <span className="shrink-0">
            {isDepleted
              ? t('cardHistoryTotal', { count: summary.total_purchased })
              : t('cardSpoolBreakdown', {
                  unopened: summary.unopened_count,
                  opened: summary.opened_count,
                })}
          </span>
        </div>
      </GlassSurface>
    </motion.button>
  );
}
