/**
 * 文件职责：聚合同类配件供逐个选规格、预览领用后余量、领用、查看详情和补货。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：不合并物料 ID，统一调用配件上下文。
 */
import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Button } from '@/components/ui/button';
import { AccessoryCategoryIcon } from '@/features/accessories/AccessoryCategoryIcon';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import type { AccessoryItemSummary } from '@/types/accessory';
import { accessoryDimension } from '@/utils/accessoryGroups';

/** 按 ID 保持选中项，即使排序、库存或筛选变化也不会误操作相邻规格。 */
export function AccessoryMatrix({ rows }: { rows: AccessoryItemSummary[] }) {
  const { openDetail, openRestockModal, openAdjustModal, adjustStock } = useAccessories();
  const { t, labelAccessoryUnit } = useI18n();
  const [selection, setSelection] = useState({ id: rows[0].item.id, amount: 1 });
  const { item } = rows.find((r) => r.item.id === selection.id) ?? rows[0];
  const qty = Math.min(item.quantity, item.id === selection.id ? selection.amount : 1);
  const unit = labelAccessoryUnit(item.unit);
  const [busy, setBusy] = useState(false);
  const issue = async () => {
    if (busy || !qty) return;
    setBusy(true);
    try {
      await adjustStock(item.id, { mode: 'delta', delta: -qty });
      setSelection({ id: item.id, amount: 1 });
    } finally { setBusy(false); }
  };
  return (
    <GlassSurface variant="card" className="flex flex-col gap-3 p-3 md:p-4">
      <header className="flex items-center gap-3">
        <AccessoryCategoryIcon item={item} className="shrink-0" />
        <div className="min-w-0">
          <h3 className="text-base font-semibold break-words">{item.name}</h3>
          <p className="text-xs text-muted-foreground break-words">
            {[item.material_finish, item.location, t('accChoices', { count: rows.length })].filter(Boolean).join(' · ')}
          </p>
        </div>
      </header>
      {/* 使用等宽列，单行最多五格，窄屏也保留足够大的触摸区域。 */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(max(3.6rem,calc(20%_-_0.4rem)),1fr))] gap-1.5 md:gap-2">
        {rows.map(({ item: part, status }) => {
          const length = parseFloat(accessoryDimension(part)?.dimension ?? '');
          const screw = /螺丝|螺钉|螺栓|screw|bolt/i.test(part.name) && length > 0;
          return (
            <button key={part.id} type="button" aria-pressed={part.id === item.id}
              onClick={() => setSelection({ id: part.id, amount: 1 })} disabled={busy}
              className={cn('flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-transparent bg-muted/60 px-1 py-2 text-xs transition-colors hover:bg-muted',
                'aria-pressed:border-primary aria-pressed:bg-primary/10 dark:aria-pressed:border-orange-400 dark:aria-pressed:bg-orange-400/10')}>
              <span className="flex h-9 scale-85 items-center justify-center md:h-12 md:scale-100" aria-hidden="true">
                {screw ? (
                  <span className="flex -rotate-45 items-center">
                    <span className="h-3.5 w-2 rounded-sm bg-linear-to-b from-slate-400 via-slate-800 to-slate-500 shadow-sm" />
                    <span className="h-1.5 rounded-r-sm" style={{ width: 8 + Math.min(50, length) * 0.78,
                      background: 'repeating-linear-gradient(105deg,transparent 0 1px,#12182099 1px 2px),linear-gradient(#76808b,#cbd5e1 35%,#334155 74%,#94a3b8)' }} />
                  </span>
                ) : <AccessoryCategoryIcon item={part} size="sm" className="bg-transparent shadow-none dark:bg-transparent" />}
              </span>
              <strong className="max-w-full break-all text-xs tracking-tight tabular-nums md:text-base">{part.spec_size}</strong>
              <span className={cn('text-muted-foreground', status === 'out_of_stock' && 'text-destructive',
                status === 'low_stock' && 'text-amber-700 dark:text-amber-400')}>
                {part.quantity ? part.quantity + ' ' + unit : t('accStatusBadgeOut')}
                {status === 'low_stock' && ' · ' + t('accStatusLowStock')}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <div aria-live="polite">
          <button aria-label={item.spec_size + ' · ' + t('accDetails')} className="font-semibold hover:underline" onClick={() => openDetail(item.id)}>{item.spec_size} ›</button>
          <p className="text-xs text-muted-foreground">{qty ? t('accRemain', { qty: item.quantity - qty, unit }) : t('accMissingQty')}</p>
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => openAdjustModal(item.id)}>{t('accAdjust')}</Button>
          <Button size="sm" variant="outline" onClick={() => openRestockModal(item.id)}>{t('accQuickRestock')}</Button>
        </div>
        <div className="flex items-center gap-2 max-md:w-full [&_button]:max-md:min-h-11">
          <div className="flex items-center rounded-full bg-muted">
            <Button variant="ghost" size="icon" aria-label={t('accMinus')} disabled={busy || qty <= 1}
              onClick={() => setSelection({ id: item.id, amount: qty - 1 })}><Minus /></Button>
            <output className="min-w-6 text-center text-sm tabular-nums">{qty}</output>
            <Button variant="ghost" size="icon" aria-label={t('accPlus')} disabled={busy || qty >= item.quantity}
              onClick={() => setSelection({ id: item.id, amount: qty + 1 })}><Plus /></Button>
          </div>
          <Button className="min-w-20 max-md:flex-1" disabled={busy || !qty} onClick={issue}>{t('accIssue')}</Button>
        </div>
      </div>
    </GlassSurface>
  );
}
