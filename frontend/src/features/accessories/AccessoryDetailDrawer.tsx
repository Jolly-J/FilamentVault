/**
 * 文件职责：配件规格详情模态弹窗，展示收纳位置、安全复购链接、当前库存微调、采购补货历史与编辑/删除操作。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 MotionDialog、AnimatedHeight、SpringNumber、AccessoryCategoryIcon 与 useAccessories/useVault。
 */
import { Edit3, ExternalLink, MapPin, Minus, Plus, ClipboardList, Trash2 } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { ChannelLogo } from '@/components/ChannelLogo';
import { MotionDialog } from '@/components/MotionOverlays';
import { AnimatedHeight, SpringNumber } from '@/components/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { AccessoryCategoryIcon } from '@/features/accessories/AccessoryCategoryIcon';
import { useI18n } from '@/i18n/I18nContext';
import { accessoryHeading, getUnitPriceFromBatch, isSafeHttpUrl } from '@/utils/accessoryHelpers';

/** 展示单件和整盒历史，单件价格仅统计独立采购。 */
export function AccessoryDetailDrawer() {
  const {
    summaries,
    detailItemId,
    closeDetail,
    openEditModal,
    openRestockModal,
    openAdjustModal,
    openEditBatchModal,
    adjustStock,
    deleteAccessories,
  } = useAccessories();
  const { requestConfirm } = useVault();
  const { t, formatMoney, formatPrice, labelAccessoryCategory, labelAccessoryUnit, labelChannel } = useI18n();

  const summary = summaries.find((s) => s.item.id === detailItemId) ?? null;
  const item = summary?.item ?? null;
  const heading = item && accessoryHeading(item);
  const unitLabel = item ? labelAccessoryUnit(item.unit) : '';

  return (
    <MotionDialog
      open={summary !== null}
      onClose={closeDetail}
      title={heading?.label ?? t('accDetailFallback')}
      headerContent={item && heading && (
        <div className="flex min-w-0 items-center gap-3">
          <AccessoryCategoryIcon item={item} size="lg" />
          <div className="min-w-0 break-words">
            <p className="text-lg font-semibold leading-snug tracking-tight tabular-nums">{heading.primary}</p>
            {heading.secondary && <p className="mt-0.5 text-sm font-medium text-foreground/85">{heading.secondary}</p>}
            <p className="mt-1 text-xs text-muted-foreground">
              {[labelAccessoryCategory(item.category), item.material_finish].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
      )}
      maxWidthClass="sm:max-w-xl"
    >
      {summary && item && (
        <AnimatedHeight>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 rounded-2xl bg-muted/50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-2xl font-bold tabular-nums">
                    <SpringNumber value={item.quantity} />
                  </span>
                  <span className="text-sm text-muted-foreground">{unitLabel}</span>
                  {summary.status === 'out_of_stock' ? (
                    <Badge variant="destructive">{t('accStatusBadgeOut')}</Badge>
                  ) : summary.status === 'low_stock' ? (
                    <Badge
                      variant="outline"
                      className="border-amber-500/50 text-amber-600 dark:text-amber-400"
                    >
                      {t('accStatusBadgeLow', { threshold: item.low_stock_threshold })}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">{t('accStatusBadgeInStock')}</Badge>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground/85">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {item.location || t('accNoLocation')}
                  </span>
                  <span>
                    {item.low_stock_threshold > 0
                      ? t('accThresholdTip', { threshold: item.low_stock_threshold })
                      : t('accDetailThresholdOff')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={item.quantity <= 0}
                  onClick={() => void adjustStock(item.id, { mode: 'delta', delta: -1 })}
                >
                  <Minus className="h-3.5 w-3.5" />1
                </Button>
                <Button size="sm" variant="outline" onClick={() => openAdjustModal(item.id)}>
                  <ClipboardList className="h-3.5 w-3.5" />
                  {t('accQuickAdjust')}
                </Button>
                <Button size="sm" onClick={() => openRestockModal(item.id)}>
                  <Plus className="h-3.5 w-3.5" />
                  {t('accQuickRestock')}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-muted/40 p-3">
                <p className="text-muted-foreground">{t('accDetailTotalPurchased')}</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums">
                  {summary.total_purchased} {unitLabel}
                </p>
              </div>
              <div className="rounded-xl bg-muted/40 p-3">
                <p className="text-muted-foreground">{t(summary.boxes.length ? 'boxSingleSpend' : 'accDetailTotalSpend')}</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums">
                  {formatMoney(summary.total_spend)}
                </p>
              </div>
            </div>

            {isSafeHttpUrl(item.purchase_url) && (
              <a
                href={item.purchase_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-border/70 px-3.5 py-2.5 text-xs font-medium text-primary transition-colors hover:bg-muted/50"
              >
                <span className="truncate">{item.purchase_url}</span>
                <span className="ml-2 inline-flex shrink-0 items-center gap-1">
                  {t('accDetailOpenUrl')}
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </a>
            )}

            {item.notes && (
              <div className="rounded-xl bg-muted/35 p-3 text-xs leading-relaxed">
                <p className="mb-1 font-medium text-muted-foreground">{t('accDetailNotesLabel')}</p>
                <p className="whitespace-pre-wrap">{item.notes}</p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-muted-foreground">
                {t('accDetailBatchesTitle', { count: summary.batches.length + summary.boxes.length })}
              </h3>
              {summary.boxes.map((box) => (
                <div key={box.request_id} className="rounded-xl bg-muted/50 p-3 text-xs">
                  {box.input.purchase_date} · +{box.rows.find((line) => line.item_id === item.id)?.quantity} {unitLabel}
                  <p className="mt-1 text-muted-foreground">{t('boxWholePrice', { price: formatMoney((box.total_cents ?? 0) / 100) })}</p>
                </div>
              ))}
              {summary.batches.length + summary.boxes.length === 0 ? (
                <p className="rounded-xl bg-muted/30 px-3 py-4 text-center text-xs text-muted-foreground">
                  {t('accDetailBatchesEmpty')}
                </p>
              ) : (
                <div className="flex max-h-52 flex-col gap-2 overflow-y-auto pr-1">
                  {summary.batches.map((batch) => {
                    const unitCost = getUnitPriceFromBatch(batch);
                    return (
                      <div
                        key={batch.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium tabular-nums">{batch.purchase_date}</span>
                            {batch.channel && (
                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <ChannelLogo channel={batch.channel} size="xs" />
                                {labelChannel(batch.channel)}
                              </span>
                            )}
                            <span className="font-semibold text-foreground tabular-nums">
                              +{batch.quantity} {unitLabel}
                            </span>
                          </div>
                          {batch.notes && (
                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{batch.notes}</p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <div className="text-right tabular-nums">
                            <p className="font-semibold">
                              {batch.total_price !== null ? formatMoney(batch.total_price) : t('accPriceNone')}
                            </p>
                            {unitCost !== null && (
                              <p className="text-[10px] text-muted-foreground">
                                {t('accUnitPriceFmt', { price: formatPrice(unitCost), unit: unitLabel })}
                              </p>
                            )}
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            aria-label={t('btnEdit')}
                            onClick={() => openEditBatchModal(batch)}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <Separator />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                size="sm"
                variant="outline"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() =>
                  requestConfirm({
                    title: t('accDetailDeleteTitle', { name: heading?.label ?? item.name }),
                    description: t('accDetailDeleteDesc'),
                    confirmLabel: t('btnConfirmDelete'),
                    onConfirm: () => void deleteAccessories([item.id]),
                  })
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('accDetailDeleteBtn')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => openEditModal(item.id)}>
                <Edit3 className="h-3.5 w-3.5" />
                {t('btnEdit')}
              </Button>
            </div>
          </div>
        </AnimatedHeight>
      )}
    </MotionDialog>
  );
}
