/**
 * 文件职责：配件库高密度管理列表（桌面表格 + 移动端紧凑卡片），支持多选删除、分页、快捷 -1/领用/补货。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 GlassSurface、AutoScrollLine、CollapsiblePresence、TablePaginationFooter 与 shadcn Table。
 */
import { useState } from 'react';
import { MapPin, Minus, Plus, ClipboardList, Trash2 } from 'lucide-react';
import { accessoryHeading } from '@/utils/accessoryHelpers';
import { AutoScrollLine } from '@/components/AutoScrollLine';
import { GlassSurface } from '@/components/GlassSurface';
import { CollapsiblePresence } from '@/components/MotionPrimitives';
import { TablePaginationFooter } from '@/components/TablePaginationFooter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AccessoryCategoryIcon } from '@/features/accessories/AccessoryCategoryIcon';
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryItemSummary } from '@/types/accessory';

/** 规格列表及每行可执行的库存操作。 */
export interface AccessoryTableProps {
  summaries: AccessoryItemSummary[];
  onSelectItem: (itemId: number) => void;
  onQuickMinus: (itemId: number) => void;
  onAdjust: (itemId: number) => void;
  onRestock: (itemId: number) => void;
  onBatchDelete: (itemIds: number[]) => void;
}

/** 尺寸型配件优先展示规格，保留品名及备注。 */
export function AccessoryTable({
  summaries,
  onSelectItem,
  onQuickMinus,
  onAdjust,
  onRestock,
  onBatchDelete,
}: AccessoryTableProps) {
  const { t, formatPrice, labelAccessoryCategory, labelAccessoryUnit } = useI18n();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(summaries.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = summaries.slice((safePage - 1) * pageSize, safePage * pageSize);

  const validSelected = selectedIds.filter((id) => summaries.some((s) => s.item.id === id));
  const allPageSelected =
    pageItems.length > 0 && pageItems.every((s) => validSelected.includes(s.item.id));

  const toggleAllOnPage = (checked: boolean) => {
    const pageIds = pageItems.map((i) => i.item.id);
    if (!checked) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  };

  const toggleOne = (id: number, checked: boolean) => {
    setSelectedIds((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)));
  };

  return (
    <div className="flex flex-col gap-3">
      <CollapsiblePresence show={validSelected.length > 0}>
        <GlassSurface className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <span className="text-xs font-medium">{t('accSelectedCount', { count: validSelected.length })}</span>
          <div className="flex items-center gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                onBatchDelete(validSelected);
                setSelectedIds([]);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('accBatchDeleteBtn')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
              {t('accClearSelectBtn')}
            </Button>
          </div>
        </GlassSurface>
      </CollapsiblePresence>

      {/* 移动端紧凑卡片 */}
      <div className="flex flex-col gap-2.5 md:hidden">
        {pageItems.map((summary) => {
          const { item, status } = summary;
          const { primary, secondary } = accessoryHeading(item);
          const unitLabel = labelAccessoryUnit(item.unit);
          return (
            <GlassSurface variant="card" key={item.id} className="flex flex-col gap-2.5 p-4">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectItem(item.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <AccessoryCategoryIcon item={item} size="md" />
                  <div className="min-w-0">
                    <p className="line-clamp-2 break-words text-sm font-semibold tabular-nums">{primary}</p>
                    <p className="mt-0.5 line-clamp-2 break-words text-xs text-muted-foreground">
                      {[secondary, item.material_finish || labelAccessoryCategory(item.category)].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </button>
                <div className="shrink-0 text-right">
                  <p className="text-base font-bold tabular-nums">
                    {item.quantity} <span className="text-xs font-normal text-muted-foreground">{unitLabel}</span>
                  </p>
                  {status === 'out_of_stock' ? (
                    <Badge variant="destructive" className="text-[10px]">
                      {t('accStatusBadgeOut')}
                    </Badge>
                  ) : status === 'low_stock' ? (
                    <Badge variant="outline" className="border-amber-500/50 text-[10px] text-amber-600 dark:text-amber-400">
                      {t('accStatusBadgeLow', { threshold: item.low_stock_threshold })}
                    </Badge>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2">
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary/80" />
                  {item.location || t('accNoLocation')}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={item.quantity <= 0}
                    onClick={() => onQuickMinus(item.id)}
                    className="h-7 px-2 text-xs"
                  >
                    <Minus className="h-3 w-3" />1
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onAdjust(item.id)} className="h-7 px-2 text-xs">
                    {t('accQuickAdjust')}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => onRestock(item.id)} className="h-7 px-2 text-xs">
                    <Plus className="h-3 w-3" />
                    {t('accQuickRestock')}
                  </Button>
                </div>
              </div>
            </GlassSurface>
          );
        })}
      </div>

      {/* 桌面端管理表格 */}
      <GlassSurface className="hidden overflow-hidden md:block">
        <Table className="table-fixed">
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-10 px-4">
                <Checkbox
                  checked={allPageSelected}
                  onCheckedChange={(c) => toggleAllOnPage(Boolean(c))}
                  aria-label={t('accSelectAllAria')}
                />
              </TableHead>
              <TableHead className="w-[26%]">{t('accColSpec')}</TableHead>
              <TableHead className="w-[18%]">{t('accColCategory')}</TableHead>
              <TableHead className="w-[15%]">{t('accColLocation')}</TableHead>
              <TableHead className="w-[14%]">{t('accColStock')}</TableHead>
              <TableHead className="w-[12%]">{t('accColPrice')}</TableHead>
              <TableHead className="w-[15%] pr-4 text-right">{t('accColActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.map((summary) => {
              const { item, status, latest_unit_price } = summary;
              const { primary, secondary, label } = accessoryHeading(item);
              const checked = validSelected.includes(item.id);
              const unitLabel = labelAccessoryUnit(item.unit);

              return (
                <TableRow
                  key={item.id}
                  onClick={() => onSelectItem(item.id)}
                  className="cursor-pointer"
                  data-state={checked ? 'selected' : undefined}
                >
                  <TableCell className="px-4" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(c) => toggleOne(item.id, Boolean(c))}
                      aria-label={t('accSelectRowAria', { name: label })}
                    />
                  </TableCell>
                  <TableCell className="overflow-hidden">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccessoryCategoryIcon item={item} size="sm" />
                      <div className="min-w-0 flex-1">
                        <AutoScrollLine className="text-sm font-semibold tabular-nums">{primary}</AutoScrollLine>
                        {/* 尺寸始终留在原位，避免长备注滚动时无法区分相邻螺丝。 */}
                        {secondary ? (
                          <div className="mt-0.5 flex items-baseline gap-1.5 text-xs">
                            <span className="max-w-full shrink-0 truncate font-semibold tabular-nums text-foreground/80">
                              {secondary}
                            </span>
                            {item.notes && <span className="truncate text-muted-foreground">· {item.notes}</span>}
                          </div>
                        ) : item.notes && (
                          <AutoScrollLine className="text-xs text-muted-foreground">{item.notes}</AutoScrollLine>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="overflow-hidden">
                    <AutoScrollLine className="text-xs font-medium">
                      {labelAccessoryCategory(item.category)}
                    </AutoScrollLine>
                    {item.material_finish && (
                      <AutoScrollLine className="text-[11px] text-muted-foreground">
                        {item.material_finish}
                      </AutoScrollLine>
                    )}
                  </TableCell>
                  <TableCell className="overflow-hidden">
                    <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-xs">
                      <MapPin className="h-3 w-3 shrink-0 text-primary/80" />
                      <span className="truncate">{item.location || t('accNoLocation')}</span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold tabular-nums">
                        {item.quantity} <span className="text-xs font-normal text-muted-foreground">{unitLabel}</span>
                      </span>
                      {status === 'out_of_stock' ? (
                        <Badge variant="destructive" className="w-fit text-[10px]">
                          {t('accStatusBadgeOut')}
                        </Badge>
                      ) : status === 'low_stock' ? (
                        <Badge
                          variant="outline"
                          className="w-fit border-amber-500/50 text-[10px] text-amber-600 dark:text-amber-400"
                        >
                          {t('accStatusBadgeLow', { threshold: item.low_stock_threshold })}
                        </Badge>
                      ) : item.low_stock_threshold > 0 ? (
                        <span className="text-[10px] text-muted-foreground">
                          {t('accThresholdTip', { threshold: item.low_stock_threshold })}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {latest_unit_price !== null
                      ? t('accUnitPriceFmt', { price: formatPrice(latest_unit_price), unit: unitLabel })
                      : t('accPriceNone')}
                  </TableCell>
                  <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center justify-end gap-1">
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
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2 text-xs"
                        onClick={() => onRestock(item.id)}
                      >
                        <Plus className="h-3 w-3" />
                        {t('accQuickRestock')}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </GlassSurface>

      <TablePaginationFooter
        totalLabel={t('accPaginationTotal', { count: summaries.length })}
        page={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
      />
    </div>
  );
}
