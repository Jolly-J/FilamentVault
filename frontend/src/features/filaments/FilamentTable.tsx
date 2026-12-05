/**
 * 文件职责：耗材库高密度管理表格，全部采用 shadcn Table/Checkbox/Select/Badge/Button 与 Motion 批量栏收缩动效。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 GlassSurface、ColorSwatch、CollapsiblePresence 与 shadcn 组件。
 */
import { useState } from 'react';
import { Archive, PackageCheck, PackageOpen, Trash2 } from 'lucide-react';
import { AutoScrollLine } from '@/components/AutoScrollLine';
import { ChannelLogo } from '@/components/ChannelLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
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
import { useI18n } from '@/i18n/I18nContext';
import type { FilamentSpecSummary } from '@/types/api';

export interface FilamentTableProps {
  summaries: FilamentSpecSummary[];
  onSelectSpec: (specId: number) => void;
  onOpenSpool: (specId: number) => void;
  onDepleteSpool: (specId: number) => void;
  onBatchDeplete: (specIds: number[]) => void;
  onBatchDelete: (specIds: number[]) => void;
}

export function FilamentTable({
  summaries,
  onSelectSpec,
  onOpenSpool,
  onDepleteSpool,
  onBatchDeplete,
  onBatchDelete,
}: FilamentTableProps) {
  const {
    t,
    formatPrice,
    labelColorName,
    labelColorFamily,
    labelMaterial,
    labelSeries,
    labelBrand,
    labelChannel,
  } = useI18n();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [pageSize, setPageSize] = useState(8);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(summaries.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = summaries.slice((safePage - 1) * pageSize, safePage * pageSize);

  const validSelected = selectedIds.filter((id) => summaries.some((s) => s.spec.id === id));
  const allPageSelected =
    pageItems.length > 0 && pageItems.every((item) => validSelected.includes(item.spec.id));

  const toggleAllOnPage = (checked: boolean) => {
    const pageIds = pageItems.map((i) => i.spec.id);
    if (!checked) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  };

  const toggleOne = (id: number, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id),
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 批量管理动作条：勾选时平滑生长展开，取消时平滑收缩消失 */}
      <CollapsiblePresence show={validSelected.length > 0}>
        <GlassSurface className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <span className="text-xs font-medium">{t('tableSelectedCount', { count: validSelected.length })}</span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onBatchDeplete(validSelected);
                setSelectedIds([]);
              }}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              {t('tableBulkDeplete')}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                onBatchDelete(validSelected);
                setSelectedIds([]);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('tableBulkDelete')}
            </Button>
          </div>
        </GlassSurface>
      </CollapsiblePresence>

      {/* 移动端触控友好列表视图 */}
      <div className="flex flex-col gap-2.5 md:hidden">
        {pageItems.map((item) => (
          <GlassSurface variant="card" key={item.spec.id} className="flex items-center justify-between gap-3 p-3.5">
            <button
              type="button"
              onClick={() => onSelectSpec(item.spec.id)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <ColorSwatch
                hex={item.spec.color_hex}
                appearance={item.spec.color_appearance}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{labelColorName(item.spec.color_name)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {labelBrand(item.spec.brand)} · {labelSeries(item.spec.series || item.spec.material)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {t('tableMobileMeta', {
                    material: labelMaterial(item.spec.material),
                    price: formatPrice(item.latest_unit_price),
                  })}
                </p>
              </div>
              <Badge variant={item.in_stock_count > 0 ? 'secondary' : 'outline'}>
                {item.in_stock_count > 0 ? t('unitSpoolCompact', { count: item.in_stock_count }) : t('cardDepleted')}
              </Badge>
            </button>
          </GlassSurface>
        ))}
      </div>

      {/* 桌面端固定列宽 shadcn Table 数据表格：翻页不因文字长度抖动，溢出文本自动往返滚动 */}
      <GlassSurface variant="card" className="hidden overflow-hidden md:block">
        <Table className="min-w-[940px] table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[42px] px-3">
                <Checkbox
                  aria-label={t('tableSelectPageAria')}
                  checked={allPageSelected}
                  onCheckedChange={toggleAllOnPage}
                />
              </TableHead>
              <TableHead className="w-[60px]">{t('tableColColor')}</TableHead>
              <TableHead className="w-[138px]">{t('tableColName')}</TableHead>
              <TableHead className="w-[74px]">{t('tableColMaterial')}</TableHead>
              <TableHead>{t('tableColBrandSeries')}</TableHead>
              <TableHead className="w-[82px]">{t('tableColPrice')}</TableHead>
              <TableHead className="w-[94px]">{t('tableColChannel')}</TableHead>
              <TableHead className="w-[132px]">{t('tableColStock')}</TableHead>
              <TableHead className="w-[192px] border-l border-border/70 px-3 text-center">{t('tableColActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.map((item) => {
              const { spec } = item;
              const checked = validSelected.includes(spec.id);
              const colorNameDisplay = labelColorName(spec.color_name);
              const colorFamilyDisplay = labelColorFamily(spec.color_family);
              const brandDisplay = labelBrand(spec.brand);
              const materialDisplay = labelMaterial(spec.material);
              const seriesDisplay = spec.series ? labelSeries(spec.series) : '';
              const channelDisplay = labelChannel(item.latest_channel);
              const subText = `${colorFamilyDisplay}${spec.official_code ? ` · #${spec.official_code}` : ''}`;
              const brandSeriesText = `${brandDisplay}${seriesDisplay ? ` / ${seriesDisplay}` : ''} · ${spec.nominal_weight_g || 1000}g`;
              return (
                <TableRow
                  key={spec.id}
                  data-state={checked ? 'selected' : undefined}
                  onClick={() => onSelectSpec(spec.id)}
                  className="cursor-pointer"
                >
                  <TableCell className="px-3" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      aria-label={t('tableSelectItemAria', { name: colorNameDisplay })}
                      checked={checked}
                      onCheckedChange={(v) => toggleOne(spec.id, Boolean(v))}
                    />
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
                      measureKey={subText}
                      className="text-[11px] text-muted-foreground"
                    >
                      {subText}
                    </AutoScrollLine>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{materialDisplay}</Badge>
                  </TableCell>
                  <TableCell className="overflow-hidden text-xs text-muted-foreground">
                    <AutoScrollLine measureKey={brandSeriesText}>
                      <span className="font-medium text-foreground">{brandDisplay}</span>
                      {seriesDisplay ? ` / ${seriesDisplay}` : ''} · {spec.nominal_weight_g || 1000}g
                    </AutoScrollLine>
                  </TableCell>
                  <TableCell className="text-xs font-medium">
                    {formatPrice(item.latest_unit_price)}
                  </TableCell>
                  <TableCell className="overflow-hidden text-xs text-muted-foreground">
                    {item.latest_channel ? (
                      <div className="flex min-w-0 items-center gap-1.5">
                        <ChannelLogo channel={item.latest_channel} size="xs" />
                        <AutoScrollLine measureKey={channelDisplay} className="flex-1">
                          {channelDisplay}
                        </AutoScrollLine>
                      </div>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.status === 'depleted' ? 'outline' : 'secondary'}>
                      {item.in_stock_count > 0
                        ? t('tableStockBreakdown', {
                            total: item.in_stock_count,
                            unopened: item.unopened_count,
                            opened: item.opened_count,
                          })
                        : t('cardDepleted')}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className="border-l border-border/70 px-3 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {item.unopened_count > 0 || item.in_stock_count > 0 ? (
                      <div className="inline-flex items-center gap-1.5">
                        {item.unopened_count > 0 && (
                          <Button
                            type="button"
                            variant="default"
                            size="xs"
                            className="h-7 rounded-lg px-2.5 text-xs font-medium shadow-xs"
                            onClick={() => onOpenSpool(spec.id)}
                          >
                            <PackageOpen className="h-3.5 w-3.5" />
                            {t('tableActionOpen')}
                          </Button>
                        )}
                        {item.in_stock_count > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            className="h-7 rounded-lg px-2.5 text-xs font-medium shadow-xs"
                            onClick={() => onDepleteSpool(spec.id)}
                          >
                            <Archive className="h-3.5 w-3.5" />
                            {t('tableActionDepleteOne')}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <TablePaginationFooter
          totalLabel={t('tableTotalSpecs', { count: summaries.length })}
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
