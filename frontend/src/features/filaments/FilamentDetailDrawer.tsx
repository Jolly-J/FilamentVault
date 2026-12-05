/**
 * 文件职责：耗材详情居中模态弹窗（基于 MotionDialog + AnimatedHeight），支持拆封/耗尽流转、即时撤销、同款补货与历史批次查看。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 MotionDialog、AnimatedHeight、CollapsiblePresence、SpringNumber、ColorSwatch 与 VaultContext。
 */
import { useEffect, useState } from 'react';
import { Archive, Edit3, PackageOpen, PlusCircle, Trash2 } from 'lucide-react';
import { ChannelLogo } from '@/components/ChannelLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { MotionDialog } from '@/components/MotionOverlays';
import { AnimatedHeight, SpringNumber } from '@/components/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useVault } from '@/app/VaultContext';
import { PurchaseEditModal } from '@/features/purchases/PurchaseEditModal';
import { useI18n } from '@/i18n/I18nContext';
import type { PurchaseBatch } from '@/types/api';

export function FilamentDetailDrawer() {
  const {
    summaries,
    detailSpecId,
    closeDetail,
    openEditSpecModal,
    openAddBatchModal,
    openSpool,
    depleteSpool,
    markDepletedBatch,
    deleteSpecs,
    updateBatch,
    deleteBatch,
    getOptionsByCategory,
    requestConfirm,
  } = useVault();
  const {
    t,
    formatPrice,
    labelColorName,
    labelColorFamily,
    labelMaterial,
    labelSeries,
    labelBrand,
    labelChannel,
    labelPackaging,
  } = useI18n();

  const [editingBatch, setEditingBatch] = useState<PurchaseBatch | null>(null);

  useEffect(() => {
    setEditingBatch(null);
  }, [detailSpecId]);

  const channels = getOptionsByCategory('channel');
  const summary = summaries.find((s) => s.spec.id === detailSpecId) ?? null;
  const colorNameDisplay = summary ? labelColorName(summary.spec.color_name) : '';
  const brandDisplay = summary ? labelBrand(summary.spec.brand) : '';
  const materialDisplay = summary ? labelMaterial(summary.spec.material) : '';
  const seriesDisplay = summary?.spec.series ? labelSeries(summary.spec.series) : '';
  const familyDisplay = summary ? labelColorFamily(summary.spec.color_family) : '';

  return (
    <>
      <MotionDialog
      open={summary !== null}
      onClose={closeDetail}
      title={summary ? colorNameDisplay : t('detailFallbackTitle')}
      subtitle={
        summary
          ? `${brandDisplay} · ${materialDisplay}${seriesDisplay ? ` / ${seriesDisplay}` : ''}`
          : undefined
      }
      maxWidthClass="sm:max-w-xl"
    >
      {summary && (
        <AnimatedHeight>
          <div className="flex flex-col gap-5">
            {/* 顶部色样与状态概览（桌面端横向并排，移动端纵向居中） */}
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-muted/50 p-4 sm:flex-row sm:items-center">
              <ColorSwatch
                hex={summary.spec.color_hex}
                appearance={summary.spec.color_appearance}
                size="lg"
              />
              <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
                <div>
                  <h2 className="text-lg font-semibold">{colorNameDisplay}</h2>
                  <p className="text-xs text-muted-foreground">
                    {familyDisplay} · {summary.spec.color_hex}
                    {summary.spec.official_code
                      ? t('detailOfficialCode', { code: summary.spec.official_code })
                      : ''}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                  <Badge>
                    {t('detailInStockLabel')}
                    <SpringNumber
                      value={summary.in_stock_count}
                      suffix={summary.in_stock_count === 1 ? t('unitSpoolSingleSuffix') : t('unitSpoolSuffix')}
                    />
                  </Badge>
                  <Badge variant="secondary">
                    {t('detailUnopenedCount', { count: summary.unopened_count })}
                  </Badge>
                  <Badge variant="secondary">
                    {t('detailOpenedCount', { count: summary.opened_count })}
                  </Badge>
                  {summary.depleted_count > 0 && (
                    <Badge variant="outline">
                      {t('detailDepletedCount', { count: summary.depleted_count })}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* 一级/二级/三级核心参数网格 */}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-2xl border border-border p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">{t('detailFieldFamily')}</dt>
                <dd className="mt-0.5 font-medium">{familyDisplay}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('detailFieldMaterial')}</dt>
                <dd className="mt-0.5 font-medium">{materialDisplay}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('detailFieldSeries')}</dt>
                <dd className="mt-0.5 font-medium">{seriesDisplay || t('detailSeriesUnset')}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('detailFieldBrand')}</dt>
                <dd className="mt-0.5 font-medium">{brandDisplay}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('detailFieldWeight')}</dt>
                <dd className="mt-0.5 font-medium">{summary.spec.nominal_weight_g} g</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('detailFieldLastPrice')}</dt>
                <dd className="mt-0.5 font-medium">
                  {formatPrice(summary.latest_unit_price)}
                </dd>
              </div>
              {summary.spec.notes && (
                <div className="col-span-2 border-t border-border/70 pt-2 sm:col-span-3">
                  <dt className="text-muted-foreground">{t('detailFieldNotes')}</dt>
                  <dd className="mt-0.5 leading-relaxed">{summary.spec.notes}</dd>
                </div>
              )}
            </dl>

            {/* 快捷库存流转与补货操作 */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Button
                disabled={summary.unopened_count === 0}
                onClick={() => openSpool(summary.spec.id)}
              >
                <PackageOpen className="h-4 w-4" />
                {t('detailBtnOpenOne')}
              </Button>
              <Button
                variant="outline"
                disabled={summary.in_stock_count === 0}
                onClick={() => depleteSpool(summary.spec.id)}
              >
                <Archive className="h-4 w-4" />
                {t('detailBtnDepleteOne')}
              </Button>
              <Button variant="outline" onClick={() => openAddBatchModal(summary.spec.id)}>
                <PlusCircle className="h-4 w-4" />
                {t('detailBtnRestock')}
              </Button>
              <Button variant="outline" onClick={() => openEditSpecModal(summary.spec.id)}>
                <Edit3 className="h-4 w-4" />
                {t('detailBtnEditSpec')}
              </Button>
            </div>

            {/* 采购批次历史列表 */}
            <div className="flex flex-col gap-2.5">
              <h3 className="text-xs font-semibold text-muted-foreground">
                {t('detailBatchesTitle', { count: summary.batches.length })}
              </h3>
              {summary.batches.map((batch) => (
                <div
                  key={batch.id}
                  className="flex flex-col gap-1.5 rounded-2xl border border-border p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-medium">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <span>{batch.purchase_date || t('sideDateMissing')}</span>
                      <span className="text-muted-foreground">·</span>
                      {batch.channel && <ChannelLogo channel={batch.channel} size="xs" />}
                      <span className="truncate">
                        {batch.channel ? labelChannel(batch.channel) : t('detailChannelMissing')}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span>
                        {t('detailBatchQtyPrice', {
                          qty: batch.quantity,
                          price: formatPrice(batch.unit_price),
                        })}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        className="h-7 px-2.5 text-[11px] font-medium"
                        onClick={() => setEditingBatch(batch)}
                      >
                        <Edit3 className="h-3 w-3" />
                        {t('btnEdit')}
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{labelPackaging(batch.packaging)}</span>
                    <span>
                      {t('detailBatchBreakdown', {
                        unopened: batch.unopened_count,
                        opened: batch.opened_count,
                        depleted: batch.depleted_count,
                      })}
                    </span>
                  </div>
                  {batch.notes && <p className="text-[11px] text-muted-foreground">{batch.notes}</p>}
                </div>
              ))}
            </div>

            <Separator />
            <div className="flex items-center justify-between gap-2">
              {summary.in_stock_count > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => markDepletedBatch([summary.spec.id])}
                >
                  {t('detailBtnDepleteAll')}
                </Button>
              ) : (
                <span />
              )}

              <Button
                variant="destructive"
                size="sm"
                onClick={() =>
                  requestConfirm({
                    title: t('detailDeleteTitle'),
                    description: t('detailDeleteDesc', {
                      name: colorNameDisplay,
                      brand: brandDisplay,
                      series: seriesDisplay || materialDisplay,
                      count: summary.batches.length,
                    }),
                    confirmLabel: t('btnConfirmDelete'),
                    onConfirm: () => deleteSpecs([summary.spec.id]),
                  })
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('detailBtnDeleteSpec')}
              </Button>
            </div>
          </div>
        </AnimatedHeight>
      )}
    </MotionDialog>

      <PurchaseEditModal
        target={summary && editingBatch ? { spec: summary.spec, batch: editingBatch } : null}
        channels={channels}
        onClose={() => setEditingBatch(null)}
        onSave={updateBatch}
        onDelete={deleteBatch}
      />
    </>
  );
}
