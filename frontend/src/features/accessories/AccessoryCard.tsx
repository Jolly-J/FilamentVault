/**
 * 文件职责：配件库网格卡片，醒目呈现规格尺寸、收纳位置、库存状态与快捷 -1/补货操作。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 GlassSurface、AccessoryCategoryIcon、Badge、Button 与 useI18n。
 */
import { memo } from 'react';
import { MapPin, Minus, Plus, ClipboardList } from 'lucide-react';
import { motion } from 'motion/react';
import { GlassSurface } from '@/components/GlassSurface';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AccessoryCategoryIcon } from '@/features/accessories/AccessoryCategoryIcon';
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryItemSummary } from '@/types/accessory';
import { accessoryHeading } from '@/utils/accessoryHelpers';
import { SPRING_SNAPPY } from '@/utils/motionPresets';

/** 配件摘要与快捷操作。 */
export interface AccessoryCardProps {
  summary: AccessoryItemSummary;
  onSelect: (itemId: number) => void;
  onQuickMinus: (itemId: number) => void;
  onAdjust: (itemId: number) => void;
  onRestock: (itemId: number) => void;
}

/** 网格中保留完整的品名与规格层级。 */
export const AccessoryCard = memo(function AccessoryCard({
  summary,
  onSelect,
  onQuickMinus,
  onAdjust,
  onRestock,
}: AccessoryCardProps) {
  const { t, formatPrice, labelAccessoryCategory, labelAccessoryUnit } = useI18n();
  const { item, status, latest_unit_price } = summary;
  const unitLabel = labelAccessoryUnit(item.unit);
  const { primary, secondary, specFirst } = accessoryHeading(item);

  return (
    <motion.div layout="position" transition={SPRING_SNAPPY}>
      <GlassSurface
        variant="card"
        className="flex h-full flex-col justify-between gap-2 p-2.5 md:gap-3 md:p-3.5 transition-colors hover:ring-1 hover:ring-primary/30"
      >
        <button
          type="button"
          onClick={() => onSelect(item.id)}
          className="flex w-full min-w-0 flex-1 flex-col gap-2.5 text-left"
        >
          <div className="flex flex-wrap items-start justify-between gap-1.5">
            <AccessoryCategoryIcon item={item} size="md" className="size-9 sm:size-11" />
            {status === 'out_of_stock' ? (
              <Badge variant="destructive" className="text-[10px]">
                {t('accStatusBadgeOut')}
              </Badge>
            ) : status === 'low_stock' ? (
              <Badge variant="outline" className="border-amber-500/50 text-[10px] text-amber-600 dark:text-amber-400">
                {t('accStatusBadgeLow', { threshold: item.low_stock_threshold })}
              </Badge>
            ) : (
              <Badge variant="secondary" className="hidden md:inline-flex max-w-full px-1.5 text-[10px]">
                {labelAccessoryCategory(item.category)}
              </Badge>
            )}
          </div>

          <div className="w-full min-w-0">
            <p className={specFirst
              ? 'line-clamp-2 break-words text-xl font-bold leading-tight tracking-tight tabular-nums'
              : 'line-clamp-2 break-words text-sm font-semibold'}>
              {primary}
            </p>
            {secondary && (
              <p className="mt-1 line-clamp-2 break-words text-[13px] font-medium text-foreground/85">
                {secondary}
              </p>
            )}
            {item.material_finish && (
              <p className="mt-0.5 hidden md:block truncate text-xs text-muted-foreground">{item.material_finish}</p>
            )}
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            {item.location && <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 font-medium text-foreground/85">
              <MapPin className="h-3 w-3 text-primary/80" />
              <span className="truncate">{item.location}</span>
            </span>}
            {latest_unit_price !== null && (
              <span className="hidden md:inline tabular-nums">
                {t('accUnitPriceFmt', { price: formatPrice(latest_unit_price), unit: unitLabel })}
              </span>
            )}
          </div>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
          <button
            type="button"
            onClick={() => onSelect(item.id)}
            className="text-left"
          >
            <span className="text-lg font-bold tabular-nums">{item.quantity}</span>
            <span className="ml-1 text-xs text-muted-foreground">{unitLabel}</span>
          </button>

          <Button className="md:hidden min-h-9 px-3" variant="secondary" size="sm"
            onClick={() => item.quantity ? onAdjust(item.id) : onRestock(item.id)}>
            {t(item.quantity ? 'accIssue' : 'accQuickRestock')}
          </Button>
          <div className="hidden md:flex items-center gap-1">
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7"
              disabled={item.quantity <= 0}
              title={t('accQuickMinusOne')}
              onClick={() => onQuickMinus(item.id)}
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7"
              title={t('accQuickAdjust')}
              onClick={() => onAdjust(item.id)}
            >
              <ClipboardList className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="h-7 w-7"
              title={t('accQuickRestock')}
              onClick={() => onRestock(item.id)}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </GlassSurface>
    </motion.div>
  );
});
