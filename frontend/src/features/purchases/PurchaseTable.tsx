/**
 * 文件职责：采购批次历史列表与响应式明细表格，对齐耗材库表格的固定列宽、单行滚动、行点击、分页条与快捷操作栏规范。
 * 所属模块：frontend/src/features/purchases
 * 依赖边界：复用 GlassSurface、ColorSwatch、AutoScrollLine、TablePaginationFooter、Badge、Button 与 utils/formatters。
 */
import { useState } from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { AutoScrollLine } from '@/components/AutoScrollLine';
import { ChannelLogo } from '@/components/ChannelLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { GlassSurface } from '@/components/GlassSurface';
import { TablePaginationFooter } from '@/components/TablePaginationFooter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { compactMaterialLabel } from '@/i18n/labelMaps';
import { useI18n } from '@/i18n/I18nContext';
import type { FilamentSpec, PurchaseBatch } from '@/types/api';

/** 一笔采购及其关联的耗材规格。 */
export interface PurchaseRowItem {
  batch: PurchaseBatch;
  spec: FilamentSpec;
}

/** 采购记录和可用的行操作。 */
export interface PurchaseTableProps {
  rows: PurchaseRowItem[];
  onEditBatch: (row: PurchaseRowItem) => void;
  onDeleteBatch?: (row: PurchaseRowItem) => void;
  onSelectSpec: (specId: number) => void;
}

/** 手机显示摘要卡片，桌面提供完整流水表格。 */
export function PurchaseTable({
  rows,
  onEditBatch,
  onDeleteBatch,
  onSelectSpec,
}: PurchaseTableProps) {
  const {
    t,
    formatPrice,
    formatMoney,
    labelColorName,
    labelColorFamily,
    labelBrand,
    labelMaterial,
    labelSeries,
    labelChannel,
    labelPackaging,
  } = useI18n();
  const [pageSize, setPageSize] = useState(8);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="flex flex-col gap-3">
      {/* 移动端紧凑采购卡片（同步按页切片） */}
      <div className="flex flex-col gap-2.5 md:hidden">
        {pageItems.map(({ batch, spec }) => (
          <GlassSurface
            variant="card"
            key={batch.id}
            className="flex flex-col gap-2.5 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onSelectSpec(spec.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <ColorSwatch hex={spec.color_hex} appearance={spec.color_appearance} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{labelColorName(spec.color_name)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {labelBrand(spec.brand)} · {compactMaterialLabel(
                      labelMaterial(spec.material), labelSeries(spec.series || ''),
                    )}
                  </p>
                </div>
              </button>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="icon-sm"
                  onClick={() => onEditBatch({ batch, spec })}
                  aria-label={t('purchaseEditAria')}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                {onDeleteBatch && (
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => onDeleteBatch({ batch, spec })}
                    aria-label={t('purchaseDeleteAria')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span>{batch.purchase_date || t('sideDateMissing')}</span>
                <span>·</span>
                {batch.channel && <ChannelLogo channel={batch.channel} size="xs" />}
                <span>{batch.channel ? labelChannel(batch.channel) : t('detailChannelMissing')}</span>
              </span>
              <span className="font-medium text-foreground">
                {t('detailBatchQtyPrice', { qty: batch.quantity, price: formatPrice(batch.unit_price) })}
                {batch.unit_price !== null
                  ? ` = ${formatMoney(batch.quantity * batch.unit_price)}`
                  : ''}
              </span>
            </div>
          </GlassSurface>
        ))}

        <GlassSurface variant="card" className="overflow-hidden">
          <TablePaginationFooter
            totalLabel={t('purchaseTotalRows', { count: rows.length })}
            page={safePage}
            totalPages={totalPages}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </GlassSurface>
      </div>

      {/* 桌面端固定列宽 shadcn Table 明细表：交互与分页完全对齐耗材库表格 */}
      <GlassSurface variant="card" className="hidden overflow-hidden md:block">
        <Table className="min-w-[980px] table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[104px] px-4">{t('purchaseColDate')}</TableHead>
              <TableHead className="w-[62px]">{t('purchaseColColor')}</TableHead>
              <TableHead className="w-[152px]">{t('purchaseColName')}</TableHead>
              <TableHead>{t('purchaseColBrandSeries')}</TableHead>
              <TableHead className="w-[112px]">{t('purchaseColChannelPack')}</TableHead>
              <TableHead className="w-[64px]">{t('purchaseColQty')}</TableHead>
              <TableHead className="w-[84px]">{t('purchaseColUnitPrice')}</TableHead>
              <TableHead className="w-[88px]">{t('purchaseColSubtotal')}</TableHead>
              <TableHead className="w-[158px]">{t('purchaseColStatus')}</TableHead>
              <TableHead className="w-[156px] border-l border-border/70 px-4 text-center">
                {t('purchaseColActions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.map(({ batch, spec }) => {
              const colorNameDisplay = labelColorName(spec.color_name);
              const colorFamilyDisplay = labelColorFamily(spec.color_family);
              const brandDisplay = labelBrand(spec.brand);
              const materialDisplay = labelMaterial(spec.material);
              const seriesDisplay = spec.series ? labelSeries(spec.series) : '';
              const channelDisplay = labelChannel(batch.channel);
              const brandSeriesText = `${brandDisplay} · ${materialDisplay}${seriesDisplay ? ` / ${seriesDisplay}` : ''}`;
              const isAllDepleted = batch.unopened_count + batch.opened_count === 0;
              return (
                <TableRow
                  key={batch.id}
                  onClick={() => onSelectSpec(spec.id)}
                  className="cursor-pointer"
                >
                  <TableCell className="px-4 text-xs font-medium tabular-nums">
                    {batch.purchase_date || t('priceUnrecorded')}
                  </TableCell>
                  <TableCell>
                    <ColorSwatch
                      hex={spec.color_hex}
                      appearance={spec.color_appearance}
                      size="sm"
                    />
                  </TableCell>
                  <TableCell className="overflow-hidden">
                    <AutoScrollLine
                      measureKey={colorNameDisplay}
                      className="text-sm font-medium text-foreground"
                    >
                      {colorNameDisplay}
                    </AutoScrollLine>
                    <AutoScrollLine
                      measureKey={colorFamilyDisplay}
                      className="text-[11px] text-muted-foreground"
                    >
                      {colorFamilyDisplay}
                    </AutoScrollLine>
                  </TableCell>
                  <TableCell className="overflow-hidden text-xs text-muted-foreground">
                    <AutoScrollLine measureKey={brandSeriesText}>
                      <span className="font-medium text-foreground">{brandDisplay}</span>
                      {' · '}
                      {materialDisplay}
                      {seriesDisplay ? ` / ${seriesDisplay}` : ''}
                    </AutoScrollLine>
                  </TableCell>
                  <TableCell className="overflow-hidden text-xs">
                    {batch.channel ? (
                      <div className="flex min-w-0 items-center gap-1.5">
                        <ChannelLogo channel={batch.channel} size="xs" />
                        <AutoScrollLine measureKey={channelDisplay} className="flex-1">
                          {channelDisplay}
                        </AutoScrollLine>
                      </div>
                    ) : (
                      <p>—</p>
                    )}
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {labelPackaging(batch.packaging)}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs font-medium tabular-nums">
                    {t('unitSpoolCompact', { count: batch.quantity })}
                  </TableCell>
                  <TableCell className="text-xs font-medium tabular-nums">
                    {formatPrice(batch.unit_price)}
                  </TableCell>
                  <TableCell className="text-xs font-semibold tabular-nums">
                    {batch.unit_price === null
                      ? t('priceUnrecorded')
                      : formatMoney(batch.quantity * batch.unit_price)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={isAllDepleted ? 'outline' : 'secondary'}>
                      {t('purchaseStatusCompact', {
                        unopened: batch.unopened_count,
                        opened: batch.opened_count,
                        depleted: batch.depleted_count,
                      })}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className="border-l border-border/70 px-4 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-2">
                      <Button
                        type="button"
                        variant="default"
                        size="xs"
                        className="h-7 rounded-lg px-2.5 text-xs font-medium shadow-xs"
                        onClick={() => onEditBatch({ batch, spec })}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        {t('btnEdit')}
                      </Button>
                      {onDeleteBatch && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className="h-7 rounded-lg px-2.5 text-xs font-medium shadow-xs"
                          onClick={() => onDeleteBatch({ batch, spec })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {t('btnDelete')}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <TablePaginationFooter
          totalLabel={t('purchaseTotalRows', { count: rows.length })}
          page={safePage}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </GlassSurface>
    </div>
  );
}
