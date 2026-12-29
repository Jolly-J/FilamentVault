/**
 * 文件职责：展示已认证 AI 请求的动作、时间、结果和所需权限，支持筛选与分页。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：只消费设置页已取得的事件摘要，不能访问密钥、请求正文或实际库存。
 */
import { useId, useState } from 'react';
import {
  Activity, BookOpen, Box, Boxes, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, CircleCheck, ClipboardList, Database, FileSearch, Layers, PackageCheck,
  PackageMinus, PackageOpen, PackagePlus, Palette, Pencil, RefreshCw, SlidersHorizontal, Tag, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/i18n/I18nContext';
import type { TranslationKey } from '@/i18n/locales';
import { cn } from '@/lib/utils';
import type { AIStatus } from '@/types/catalog';

type Event = AIStatus['events'][number];
type Filter = 'all' | 'read' | 'write' | 'failed';
type Action = readonly [TranslationKey, typeof Activity, 'aiLevelOne' | 'aiLevelTwo' | 'aiLevelThree' | null];

// 快照请求也用于写入前的复核。记录只代表一次接口访问，不推断用户意图或受影响的物品数量。
const actions = new Map<string, Action>([
  ['status', ['aiActionStatus', Activity, 'aiLevelOne']],
  ['filaments', ['aiActionFilaments', Layers, 'aiLevelOne']],
  ['accessories', ['aiActionAccessories', Boxes, 'aiLevelOne']],
  ['catalog', ['aiActionCatalog', Palette, 'aiLevelOne']],
  ['box-preview', ['aiActionBoxPreview', FileSearch, 'aiLevelOne']],
  ['box', ['aiActionBox', PackageCheck, 'aiLevelTwo']],
  ['accessory-add', ['aiActionAccessoryAdd', PackagePlus, 'aiLevelTwo']],
  ['restock', ['aiActionRestock', Box, 'aiLevelTwo']],
  ['filament-add', ['aiActionFilamentAdd', Database, 'aiLevelTwo']],
  ['purchase', ['aiActionPurchase', ClipboardList, 'aiLevelTwo']],
  ['catalog-add', ['aiActionCatalogAdd', Palette, 'aiLevelTwo']],
  ['brand-add', ['aiActionBrandAdd', Tag, 'aiLevelTwo']],
  ['filament-update', ['aiActionFilamentUpdate', Pencil, 'aiLevelThree']],
  ['catalog-update', ['aiActionCatalogUpdate', Pencil, 'aiLevelThree']],
  ['adjust', ['aiActionAdjust', SlidersHorizontal, 'aiLevelThree']],
  ['open', ['aiActionOpen', PackageOpen, 'aiLevelThree']],
  ['deplete', ['aiActionDeplete', PackageMinus, 'aiLevelThree']],
]);
const fallback: Action = ['aiActionOther', BookOpen, null];
const pageSize = 5;
const filters = [
  ['all', 'aiLogsAll'], ['read', 'aiLogsRead'], ['write', 'aiLogsWrite'], ['failed', 'aiLogsFailed'],
] as const;

function matches(event: Event, filter: Filter) {
  const tier = actions.get(event.action)?.[2];
  if (filter === 'read') return tier === 'aiLevelOne';
  if (filter === 'write') return tier === 'aiLevelTwo' || tier === 'aiLevelThree';
  return filter === 'all' || !event.success;
}

function RequestRow({ event }: { event: Event }) {
  const { t, locale } = useI18n();
  const [label, Icon, tier] = actions.get(event.action) ?? fallback;
  const [open, setOpen] = useState(false);
  const details = useId();
  const date = new Date(event.time);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const day = date.toDateString() === today.toDateString() ? t('aiLogToday')
    : date.toDateString() === yesterday.toDateString() ? t('aiLogYesterday')
    : date.toLocaleDateString(locale);
  const clock = date.toLocaleTimeString(locale, { hourCycle: 'h23' });
  const Result = event.success ? Check : X;
  const read = tier === 'aiLevelOne';

  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={details} onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-3 text-left hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring sm:px-3">
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-xl',
          read ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300' : 'bg-orange-500/10 text-orange-700 dark:text-orange-300')}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 @xl:flex-row @xl:items-center @xl:gap-4">
          <span className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-0.5 text-sm font-medium">
            {t(label)}
            {tier && <span className="hidden text-xs font-normal text-muted-foreground @xl:inline">
              {t(read ? 'aiLogsRead' : 'aiLogsWrite')}
            </span>}
          </span>
          <time dateTime={event.time} className="text-xs text-muted-foreground tabular-nums @xl:mr-4">
            {day} {clock}
          </time>
        </span>
        <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-medium',
          event.success ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'bg-red-500/10 text-red-700 dark:text-red-300')}>
          <Result className="size-3" strokeWidth={3} aria-hidden="true" />
          {t(event.success ? 'aiSuccess' : 'aiDenied')}
        </span>
        <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <div id={details} hidden={!open} className="mb-2 rounded-xl bg-muted/60 px-3 py-2.5">
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
          <span>{t('aiLogId')} · <code className="break-all">{event.action}</code></span>
          {tier && <span>{t('aiLogMin')} · {t(tier)}</span>}
          <time dateTime={event.time} className="text-muted-foreground">{date.toLocaleString(locale)}</time>
        </div>
      </div>
    </li>
  );
}

/** 摘要按最近 20 条原始请求统计，过滤后每页最多显示五条。 */
interface AIRequestHistoryProps {
  events: AIStatus['events'];
  refreshing: boolean;
  updatedAt: Date | null;
  stale: boolean;
  onRefresh: () => void;
}

/** 保留用户选中的过滤条件，轮询刷新后按实际记录数修正页码。 */
export function AIRequestHistory({ events, refreshing, updatedAt, stale, onRefresh }: AIRequestHistoryProps) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(true);
  const listId = useId();
  const rows = events.filter((event) => matches(event, filter));
  const failures = events.filter((event) => !event.success).length;
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const select = (value: Filter) => { setFilter(value); setPage(1); };

  return (
    <section className="@container rounded-2xl border border-border/80 bg-card/45" aria-label={t('aiHistory')}>
      <div className="flex items-center justify-between gap-2 px-3 py-3.5 sm:px-4">
        <button className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg text-left focus-visible:ring-2 focus-visible:ring-ring"
          type="button" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(!expanded)}>
          <span className="hidden size-9 shrink-0 place-items-center rounded-xl bg-muted @sm:grid">
            <Activity className="size-4" aria-hidden="true" />
          </span>
          <span>
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              {t('aiHistory')}<ChevronDown className={cn('size-4 text-muted-foreground', !expanded && '-rotate-90')} />
            </span>
            {!!events.length && <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground tabular-nums">
              {t('aiLogsSummary', { count: events.length })}
              <span className="inline-flex items-center gap-1">
                <CircleCheck className="size-3 text-emerald-600 dark:text-emerald-400" />
                {t('aiLogSummaryOk', { count: events.length - failures })}
              </span>
              {failures > 0 && <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-300">
                <CircleAlert className="size-3" />{t('aiLogSummaryErr', { count: failures })}
              </span>}
            </span>}
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-3">
          {updatedAt && <span className="hidden text-xs text-muted-foreground tabular-nums @xl:inline">
            {t('aiRefreshTime', { time: updatedAt.toLocaleTimeString(locale, { hourCycle: 'h23' }) })}
          </span>}
          <Button size="sm" variant="outline" disabled={refreshing} onClick={onRefresh} aria-label={t('aiRefresh')}>
            <RefreshCw className={cn('size-3.5', refreshing && 'motion-safe:animate-spin')} />
            <span className="hidden @sm:inline">{t('aiRefresh')}</span>
          </Button>
        </div>
      </div>
      {stale && <p role="alert" className="px-4 pb-3 text-xs text-destructive">{t('aiBackgroundError')}</p>}
      <div hidden={!expanded} id={listId} className="border-t px-2 pb-3 sm:px-3">
        {!events.length ? (
          <div className="grid justify-items-center gap-1.5 px-3 py-5 text-center">
            <Activity className="mb-1 size-6 text-muted-foreground" />
            <p className="text-sm font-medium">{t('aiNoRequests')}</p>
            <p className="text-xs text-muted-foreground">{t('aiNone')}</p>
          </div>
        ) : (
          <Tabs value={filter} onValueChange={(v) => select(v as Filter)} className="gap-0">
            <TabsList className="my-3 w-full @xl:w-fit">
              {filters.map(([value, label]) => (
                <TabsTrigger key={value} value={value} className="gap-1 rounded-full px-1 text-xs @xl:px-3">
                  {t(label)}
                  <span className="hidden tabular-nums opacity-65 @sm:inline">
                    {events.filter((e) => matches(e, value)).length}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
            {rows.length ? (
              <ul className="divide-y divide-border/60">
                {rows.slice((current - 1) * pageSize, current * pageSize).map((event, i) => (
                  <RequestRow key={`${event.time}-${event.action}-${event.success}-${i}`} event={event} />
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 py-5 text-sm text-muted-foreground">
                {filter === 'failed' && <CircleCheck className="size-6 text-emerald-600 dark:text-emerald-400" />}
                {t(filter === 'failed' ? 'aiNoFailures' : 'aiNoMatch')}
                <Button size="sm" variant="ghost" onClick={() => select('all')}>{t('aiShowAllRequests')}</Button>
              </div>
            )}
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t px-2 pt-3 text-xs text-muted-foreground">
              <span>{t('aiLogLimit')}</span>
              {pages > 1 && <div className="ml-auto flex items-center gap-2 tabular-nums">
                <Button size="icon-sm" variant="outline" disabled={current === 1}
                  aria-label={t('aiLogPrev')} onClick={() => setPage(current - 1)}><ChevronLeft /></Button>
                {t('aiLogPages', { page: current, pages })}
                <Button size="icon-sm" variant="outline" disabled={current === pages}
                  aria-label={t('aiLogNext')} onClick={() => setPage(current + 1)}><ChevronRight /></Button>
              </div>}
            </div>
          </Tabs>
        )}
      </div>
    </section>
  );
}
