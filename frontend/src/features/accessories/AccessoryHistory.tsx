/**
 * 文件职责：近期领用、库存调整流水、撤销和分规格消耗汇总。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：只按当前快照计算，库存撤销必须走上下文。
 */
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { GlassSurface } from '@/components/GlassSurface';
import { MotionDialog } from '@/components/MotionOverlays';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/i18n/I18nContext';
import type { StockEvent } from '@/types/accessory';
import { accessoryHeading } from '@/utils/accessoryHelpers';
import { isIssue } from '@/utils/accessoryEvents';

/** 同一规格在不同单位下分开统计，避免把盒、颗、瓶等相加。 */
function Usage({ events }: { events: StockEvent[] }) {
  const { t, labelAccessoryUnit } = useI18n();
  const totals = new Map<string, { event: StockEvent; count: number; qty: number }>();
  for (const event of events.filter(isIssue)) {
    const key = event.item_id + ':' + event.unit;
    const row = totals.get(key) ?? { event, count: 0, qty: 0 };
    row.count++;
    row.qty += event.before_qty - event.after_qty;
    totals.set(key, row);
  }
  return (
    <div className="divide-y">
      <p className="py-3 text-xs text-muted-foreground">{t('accHistoryHint')}</p>
      {totals.size === 0 && <p className="py-5 text-center text-muted-foreground">{t('accNoRecent')}</p>}
      {[...totals].sort(([, a], [, b]) => b.count - a.count).map(([key, { event, count, qty }]) => (
        <div key={key} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0 break-words">{accessoryHeading(event).label}
            <p className="text-xs text-muted-foreground">{t('accUsageCount', { count })}</p>
          </div>
          <strong className="shrink-0 tabular-nums">{qty} {labelAccessoryUnit(event.unit)}</strong>
        </div>
      ))}
    </div>
  );
}

/** 流水窗口同时供窄屏入口与宽屏侧栏使用。 */
export function AccessoryHistory({ close }: { close: () => void }) {
  const { data, undoStock } = useAccessories();
  const { backendConnected } = useVault();
  const { t, locale, labelAccessoryUnit } = useI18n();
  const [usage, setUsage] = useState(false);
  const [days, setDays] = useState(30);
  const [limit, setLimit] = useState(30);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const events = (data.stock_events ?? []).filter((e) => !days || Date.parse(e.created_at) >= start.getTime());
  return (
    <MotionDialog open onClose={close} title={t('accStockHistory')} maxWidthClass="sm:max-w-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={usage ? 'stats' : 'log'} onValueChange={(v) => setUsage(v === 'stats')}>
          <TabsList>
            <TabsTrigger value="log">{t('accUsageEntry')}</TabsTrigger>
            <TabsTrigger value="stats">{t('accUsage')}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex gap-1">
          {([7, 30, 0] as const).map((n) => (
            <Button key={n} size="sm" variant={days === n ? 'secondary' : 'ghost'}
              aria-pressed={days === n} onClick={() => setDays(n)}>{t(n === 7 ? 'acc7d' : n === 30 ? 'acc30d' : 'accAllTime')}</Button>
          ))}
        </div>
      </div>
      {backendConnected && !data.stock_events ? <p className="py-6">{t('accOldServer')}</p>
        : usage ? <Usage events={events} /> : (
          <div className="mt-2 divide-y">
            {!events.length && <p className="py-6 text-center text-muted-foreground">{t('accNoLog')}</p>}
            {events.slice(0, limit).map((e) => {
              const delta = e.after_qty - e.before_qty;
              return (
                <div key={e.id} className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="font-medium break-words">{accessoryHeading(e).label}</p>
                    <p className="mt-1 text-xs tabular-nums">
                      {t(e.mode === 'set' ? 'accAdjust' : delta < 0 ? 'accIssue' : 'accIncrease')}
                      {e.mode === 'delta' && ' ' + Math.abs(delta) + ' ' + labelAccessoryUnit(e.unit)}
                      {' · '}{e.before_qty} → {e.after_qty} {e.mode === 'set' && labelAccessoryUnit(e.unit)}
                    </p>
                    <p className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString(locale)}</p>
                  </div>
                  {e.undone_at ? <span className="shrink-0 text-xs text-muted-foreground">{t('accUndoDone')}</span>
                    : e.can_undo && <Button variant="outline" size="sm" onClick={() => void undoStock(e.id)}>{t('btnUndo')}</Button>}
                </div>
              );
            })}
            {events.length > limit && <Button variant="ghost" onClick={() => setLimit(limit + 30)}>{t('accSeeMore')}</Button>}
          </div>
        )}
    </MotionDialog>
  );
}

/** 侧栏优先呈现缺货规格，再列出达到预警值的配件。 */
export function AccessorySidePanel({ history }: { history: () => void }) {
  const { data, summaries, openRestockModal } = useAccessories();
  const { t, labelAccessoryUnit } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const issues = (data.stock_events ?? []).filter(isIssue).slice(0, 5);
  const needed = summaries.filter((s) => s.status !== 'in_stock').sort((a,b) => a.item.quantity - b.item.quantity);
  return (
    <aside className="flex flex-col gap-4">
      <GlassSurface className="p-4">
        <h2 className="mb-2 text-sm font-semibold">{t('accToBuy')} · {needed.length}</h2>
        {!needed.length && <p className="text-xs text-muted-foreground">{t('accNoNeed')}</p>}
        <div className="divide-y">
          {needed.slice(0, expanded ? needed.length : 5).map(({ item }) => (
            <div key={item.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">{accessoryHeading(item).label}</p>
                <span className="text-xs text-red-600 dark:text-red-400">
                  {item.quantity ? t('accStockLeft', { qty: item.quantity, unit: labelAccessoryUnit(item.unit) }) : t('accMissingQty')}
                </span>
              </div>
              <Button size="sm" variant="outline" onClick={() => openRestockModal(item.id)}>{t('accQuickRestock')}</Button>
            </div>
          ))}
        </div>
        {!expanded && needed.length > 5 && (
          <Button variant="ghost" size="sm" onClick={() => setExpanded(true)}>{t('accMoreRestock')}</Button>
        )}
      </GlassSurface>
      <GlassSurface className="p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">{t('accRecentIssues')}</h2>
          <Button variant="ghost" size="xs" onClick={history}>{t('sideViewAll')}<ChevronRight /></Button>
        </div>
        {!issues.length && <p className="text-xs text-muted-foreground">{t('accNoIssues')}</p>}
        {issues.map((e) => (
          <button key={e.id} onClick={history} className="flex w-full items-center justify-between gap-2 py-2 text-left text-xs">
            <span className="min-w-0 truncate">{accessoryHeading(e).label}
              <span className="block text-muted-foreground">{new Date(e.created_at).toLocaleDateString()}</span>
            </span>
            <span className="shrink-0 font-semibold">−{e.before_qty - e.after_qty} {labelAccessoryUnit(e.unit)}</span>
          </button>
        ))}
      </GlassSurface>
    </aside>
  );
}
