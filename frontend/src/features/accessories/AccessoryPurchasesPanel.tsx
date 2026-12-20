/**
 * 文件职责：配件采购流水台账子视图（渠道筛选、关键词搜索、分页列表与编辑入口）。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 GlassSurface、ChannelLogo、TablePaginationFooter 与 useAccessories/useVault。
 */
import { useMemo, useState } from 'react';
import { Edit3 } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { ChannelLogo } from '@/components/ChannelLogo';
import { EmptyState } from '@/components/EmptyState';
import { GlassSurface } from '@/components/GlassSurface';
import { TablePaginationFooter } from '@/components/TablePaginationFooter';
import { Button } from '@/components/ui/button';
import { ResponsiveFilterBar } from '@/components/ResponsiveFilterBar';
import { useCompactLayout } from '@/components/useCompactLayout';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { accessoryHeading, getUnitPriceFromBatch, normalizeSpecSearch } from '@/utils/accessoryHelpers';

const ALL = '__all__';

/** 按采购单展示整盒及单件流水。 */
export function AccessoryPurchasesPanel() {
  const compact = useCompactLayout();
  const { data, openDetail, openEditBatchModal } = useAccessories();
  const { getOptionsByCategory } = useVault();
  const { t, formatMoney, formatPrice, labelChannel, labelAccessoryUnit } = useI18n();

  const [keyword, setKeyword] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const channels = [...new Set([
    ...getOptionsByCategory('channel').map((o) => o.value),
    ...data.batches.map((b) => b.channel),
    ...(data.boxes ?? []).map((b) => b.input.channel),
  ].filter(Boolean))];
  const itemMap = useMemo(() => new Map(data.items.map((i) => [i.id, i])), [data.items]);

  const rows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const singles = data.batches.flatMap((batch) => {
      const item = itemMap.get(batch.item_id);
      return item ? [{ batch, item, box: null }] : [];
    });
    // 组合包在流水中保持一行，关联规格被删除后仍保留下单时的品名与金额。
    const boxes = (data.boxes ?? []).map((box) => ({
      box, item: { ...box.input, spec_size: box.rows.map((row) => row.spec_size).join(' ') },
      batch: { purchase_date: box.input.purchase_date, quantity: box.total_qty, id: 0,
        total_price: (box.total_cents ?? 0) / 100, channel: box.input.channel, notes: '' },
    }));
    return [...singles, ...boxes]
      .filter(({ item, batch }) => {
        if (channelFilter && batch.channel !== channelFilter) return false;
        if (!kw) return true;
        return item.name.toLowerCase().includes(kw) ||
          normalizeSpecSearch(item.spec_size).includes(normalizeSpecSearch(kw)) ||
          item.material_finish.toLowerCase().includes(kw) || item.location.toLowerCase().includes(kw) ||
          batch.channel.toLowerCase().includes(kw) || batch.notes.toLowerCase().includes(kw);
      })
      .sort((a, b) => {
        if (b.batch.purchase_date !== a.batch.purchase_date) {
          return b.batch.purchase_date.localeCompare(a.batch.purchase_date);
        }
        return b.batch.id - a.batch.id;
      });
  }, [data.batches, data.boxes, itemMap, keyword, channelFilter]);

  const summary = useMemo(() => {
    let totalQty = 0;
    let totalAmount = 0;
    let missingCount = 0;
    for (const r of rows) {
      totalQty += r.batch.quantity;
      if (r.batch.total_price === null) missingCount += 1;
      else totalAmount += r.batch.total_price;
    }
    return { totalQty, totalAmount, missingCount };
  }, [rows]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="flex flex-col gap-4">
      <ResponsiveFilterBar keyword={keyword}
        placeholder={t('accLedgerSearchPlaceholder')} searchLabel={t('librarySearchPurchases')}
        onSearch={(value) => { setKeyword(value); setPage(1); }}
        active={Boolean(channelFilter)}
        onReset={() => { setKeyword(''); setChannelFilter(''); setPage(1); }}>
        <Select
          value={channelFilter || ALL}
          onValueChange={(v) => {
            setChannelFilter(v === ALL ? '' : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-8 min-w-[130px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t('accLedgerChannelAll')}</SelectItem>
              {channels.map((c) => (
                <SelectItem key={c} value={c}>
                  {labelChannel(c)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

      </ResponsiveFilterBar>
      <p className="text-xs text-muted-foreground tabular-nums">
        {t('accLedgerSummary', {
          rows: rows.length,
          qty: summary.totalQty,
          spend: formatMoney(summary.totalAmount),
        })}
        {summary.missingCount > 0 ? t('accLedgerMissing', { count: summary.missingCount }) : ''}
      </p>

      {rows.length === 0 ? (
        <EmptyState title={t('accLedgerEmptyTitle')} description={t('accLedgerEmptyDesc')} />
      ) : (
        <>
          {compact ? (
            <div className="flex flex-col gap-2.5">
              {pageRows.map(({ batch, item, box }) => (
                <GlassSurface key={box?.request_id ?? batch.id} variant="card" className="p-3 text-xs">
                  {box ? (
                    <details>
                      <summary className="cursor-pointer font-semibold">{item.name} · {t('boxCount', {
                        count: box.rows.length, qty: box.total_qty,
                      })}</summary>
                      <p className="mt-1">{box.rows.map((r) => r.spec_size + ' × ' + r.quantity).join(' · ')}</p>
                    </details>
                  ) : 'id' in item && (
                    <div className="flex items-center gap-2">
                      <AccessoryCategoryIcon item={item} size="sm" />
                      <button className="min-w-0 flex-1 text-left font-semibold" onClick={() => openDetail(item.id)}>
                        {accessoryHeading(item).label} · {batch.quantity} {labelAccessoryUnit(item.unit)}
                      </button>
                      {'item_id' in batch && <Button size="icon" variant="ghost" aria-label={t('btnEdit')}
                        onClick={() => openEditBatchModal(batch)}><Edit3 /></Button>}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap justify-between gap-2 border-t pt-2 text-muted-foreground">
                    <span>{[batch.purchase_date, labelChannel(batch.channel)].filter(Boolean).join(' · ')}</span>
                    <strong>{batch.total_price === null ? t('accPriceNone') : formatMoney(batch.total_price)}</strong>
                  </div>
                </GlassSurface>
              ))}
            </div>
          ) : (
          <GlassSurface className="overflow-hidden">
            <Table className="table-fixed">
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="w-[15%] pl-4">{t('accLedgerColDate')}</TableHead>
                  <TableHead className="w-[29%]">{t('accLedgerColItem')}</TableHead>
                  <TableHead className="w-[16%]">{t('accLedgerColChannel')}</TableHead>
                  <TableHead className="w-[12%]">{t('accLedgerColQty')}</TableHead>
                  <TableHead className="w-[13%]">{t('accLedgerColTotal')}</TableHead>
                  <TableHead className="w-[15%] pr-4 text-right">{t('accLedgerColUnitPrice')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map(({ batch, item, box }) => {
                  if (box) return (
                    <TableRow key={box.request_id}>
                      <TableCell colSpan={6} className="whitespace-normal p-4">
                        <details>
                          <summary className="cursor-pointer text-sm font-medium">
                            <span className="text-xs text-muted-foreground">{batch.purchase_date} · {t('boxAdd')}</span>
                            <span className="mx-2">{item.name} {item.material_finish}</span>
                            {t('boxCount', { count: box.rows.length, qty: box.total_qty })}
                            <span className="ml-2 text-primary">{formatMoney(batch.total_price ?? 0)}</span>
                          </summary>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {[item.location, batch.channel, ...box.rows.map((line) =>
                              line.spec_size + ' × ' + line.quantity)].filter(Boolean).join(' · ')}
                          </p>
                        </details>
                      </TableCell>
                    </TableRow>
                  );
                  const { primary, secondary } = accessoryHeading(item);
                  const unitCost = getUnitPriceFromBatch(batch);
                  const unitLabel = labelAccessoryUnit(item.unit);
                  return (
                    <TableRow key={batch.id} className="cursor-pointer" onClick={() => openDetail(item.id)}>
                      <TableCell className="pl-4 text-xs tabular-nums">{batch.purchase_date}</TableCell>
                      <TableCell className="overflow-hidden">
                        <div className="flex min-w-0 items-center gap-2">
                          <AccessoryCategoryIcon item={item} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold tabular-nums">{primary}</p>
                            {(secondary || batch.notes) && (
                              <p className="truncate text-xs text-muted-foreground">
                                {[secondary, batch.notes].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {batch.channel ? (
                          <span className="inline-flex items-center gap-1.5 text-xs">
                            <ChannelLogo channel={batch.channel} size="xs" />
                            <span className="truncate">{labelChannel(batch.channel)}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs font-medium tabular-nums">
                        +{batch.quantity} {unitLabel}
                      </TableCell>
                      <TableCell className="text-xs font-semibold tabular-nums">
                        {batch.total_price !== null ? formatMoney(batch.total_price) : t('accPriceNone')}
                      </TableCell>
                      <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {unitCost !== null
                              ? t('accUnitPriceFmt', { price: formatPrice(unitCost), unit: unitLabel })
                              : '-'}
                          </span>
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
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </GlassSurface>
          )}

          <TablePaginationFooter
            totalLabel={t('accPaginationTotal', { count: rows.length })}
            page={safePage}
            totalPages={totalPages}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(next) => {
              setPageSize(next);
              setPage(1);
            }}
          />
        </>
      )}
    </div>
  );
}
