/**
 * 文件职责：配件采购流水台账子视图（渠道筛选、关键词搜索、分页列表与编辑入口）。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 GlassSurface、ChannelLogo、TablePaginationFooter 与 useAccessories/useVault。
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Edit3, RotateCcw, Search } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { ChannelLogo } from '@/components/ChannelLogo';
import { EmptyState } from '@/components/EmptyState';
import { GlassSurface } from '@/components/GlassSurface';
import { TablePaginationFooter } from '@/components/TablePaginationFooter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { getUnitPriceFromBatch } from '@/utils/accessoryHelpers';

const ALL = '__all__';

export function AccessoryPurchasesPanel({ viewSwitch }: { viewSwitch: ReactNode }) {
  const { data, openDetail, openEditBatchModal } = useAccessories();
  const { getOptionsByCategory } = useVault();
  const { t, formatMoney, formatPrice, labelChannel, labelAccessoryUnit } = useI18n();

  const [keyword, setKeyword] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const channels = getOptionsByCategory('channel');
  const itemMap = useMemo(() => new Map(data.items.map((i) => [i.id, i])), [data.items]);

  const rows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return data.batches
      .map((batch) => ({ batch, item: itemMap.get(batch.item_id) }))
      .filter((pair): pair is { batch: typeof pair.batch; item: NonNullable<typeof pair.item> } => {
        if (!pair.item) return false;
        if (channelFilter && pair.batch.channel !== channelFilter) return false;
        if (!kw) return true;
        return (
          pair.item.name.toLowerCase().includes(kw) ||
          pair.item.spec_size.toLowerCase().includes(kw) ||
          pair.batch.channel.toLowerCase().includes(kw) ||
          pair.batch.notes.toLowerCase().includes(kw)
        );
      })
      .sort((a, b) => {
        if (b.batch.purchase_date !== a.batch.purchase_date) {
          return b.batch.purchase_date.localeCompare(a.batch.purchase_date);
        }
        return b.batch.id - a.batch.id;
      });
  }, [data.batches, itemMap, keyword, channelFilter]);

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
      <GlassSurface className="flex flex-col gap-3 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex min-w-[200px] flex-1 items-center">
            <Search className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder={t('accLedgerSearchPlaceholder')}
              className="pl-9"
            />
          </div>
          {viewSwitch}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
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
                    <SelectItem key={c.id} value={c.value}>
                      {labelChannel(c.value)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            {(keyword || channelFilter) && (
              <Button
                size="sm"
                variant="ghost"
                className="h-8 px-2.5 text-xs"
                onClick={() => {
                  setKeyword('');
                  setChannelFilter('');
                  setPage(1);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('btnReset')}
              </Button>
            )}
          </div>

          <p className="text-xs text-muted-foreground tabular-nums">
            {t('accLedgerSummary', {
              rows: rows.length,
              qty: summary.totalQty,
              spend: formatMoney(summary.totalAmount),
            })}
            {summary.missingCount > 0 ? t('accLedgerMissing', { count: summary.missingCount }) : ''}
          </p>
        </div>
      </GlassSurface>

      {rows.length === 0 ? (
        <EmptyState title={t('accLedgerEmptyTitle')} description={t('accLedgerEmptyDesc')} />
      ) : (
        <>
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
                {pageRows.map(({ batch, item }) => {
                  const unitCost = getUnitPriceFromBatch(batch);
                  const unitLabel = labelAccessoryUnit(item.unit);
                  return (
                    <TableRow key={batch.id} className="cursor-pointer" onClick={() => openDetail(item.id)}>
                      <TableCell className="pl-4 text-xs tabular-nums">{batch.purchase_date}</TableCell>
                      <TableCell className="overflow-hidden">
                        <div className="flex min-w-0 items-center gap-2">
                          <AccessoryCategoryIcon category={item.category} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {item.spec_size && (
                                <span className="mr-1.5 font-mono text-primary">{item.spec_size}</span>
                              )}
                              {item.name}
                            </p>
                            {batch.notes && (
                              <p className="truncate text-[11px] text-muted-foreground">{batch.notes}</p>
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
