/**
 * 文件职责：耗材色卡与自适应网格，采用轻量 card-surface 与高对比实底徽章，避免嵌套 backdrop-filter 导致滚动白块。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 ColorSwatch、GlassSurface、Badge 与 MotionPrimitives。
 */
import { memo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AutoScrollLine } from '@/components/AutoScrollLine';
import { BrandLogo } from '@/components/BrandLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { GlassSurface } from '@/components/GlassSurface';
import { SpringNumber } from '@/components/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { compactMaterialLabel } from '@/i18n/labelMaps';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import type { FilamentSpecSummary } from '@/types/api';
import { EASE_OUT_FAST, SPRING_GENTLE, SPRING_SNAPPY } from '@/utils/motionPresets';

/** 普通与分组视图共用的色卡数据和详情入口。 */
interface FilamentCardGridProps {
  summaries: FilamentSpecSummary[];
  onSelect: (specId: number) => void;
}

/** 桌面按扣除导航、辅栏后的可用宽度排布，窄屏沿用精简色卡的列数。 */
export function FilamentCardGrid({ summaries, onSelect }: FilamentCardGridProps) {
  // 每张完整色卡至少留 12.5rem 展示价格和库存。auto-fill 保留空列，单项分组也与其他行对齐。
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))]">
      <AnimatePresence mode="popLayout" initial={false}>
        {summaries.map((item) => (
          <FilamentCard key={item.spec.id} summary={item} onSelect={onSelect} />
        ))}
      </AnimatePresence>
    </div>
  );
}

/** 色卡摘要和打开库存详情的回调。 */
export interface FilamentCardProps {
  summary: FilamentSpecSummary;
  onSelect: (specId: number) => void;
}

/** 色样与在库卷数始终可见，手机把采购与库存明细留给详情弹窗。 */
export const FilamentCard = memo(function FilamentCard({ summary, onSelect }: FilamentCardProps) {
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
          'flex h-full flex-col gap-2 p-2.5 md:gap-3 md:p-3 transition-shadow group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring',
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
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="min-w-0 truncate text-sm font-semibold tracking-tight sm:text-[15px]">
              {colorNameDisplay}
            </h3>
            <Badge variant="secondary" className="hidden shrink-0 md:inline-flex">
              {materialDisplay}
            </Badge>
          </div>
          {/* 小屏优先完整显示色名，同名色用品牌和系列区分。 */}
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground md:hidden">
            <BrandLogo brand={spec.brand} size="xs" />
            <span className="truncate">
              {compactMaterialLabel(materialDisplay, seriesDisplay)}
            </span>
          </div>
          <AutoScrollLine
            measureKey={`${seriesDisplay}-${spec.nominal_weight_g || 1000}`}
            className="hidden text-xs text-muted-foreground md:block"
          >
            {`${seriesDisplay} · ${spec.nominal_weight_g || 1000}g`}
          </AutoScrollLine>
        </div>

        {/* 3. 品牌图标 + 最近成交单价与状态明细 */}
        <div className="mt-auto hidden items-center md:flex justify-between gap-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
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
});
