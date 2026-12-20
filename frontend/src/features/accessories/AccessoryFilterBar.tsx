/**
 * 文件职责：配件搜索、分组、位置、状态与排序，手机复用筛选弹窗。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：通过配件上下文更新筛选，不写库存。
 */
import { Building, Grid2X2, Layers, Package, Ruler } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { ResponsiveFilterBar } from '@/components/ResponsiveFilterBar';
import { useCompactLayout } from '@/components/useCompactLayout';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryGroup } from '@/types/accessory';

const groups = [
  ['all', 'accBrowse', Grid2X2], ['category', 'accGroupCategory', Layers],
  ['size', 'accGroupSize', Ruler], ['location', 'accGroupLocation', Building],
  ['kit', 'accGroupKit', Package],
] as const;
const statuses = [
  ['all', 'accStatusAll'], ['in_stock', 'accStatusInStock'],
  ['low_stock', 'accStatusLowStock'], ['out_of_stock', 'accStatusOutOfStock'],
] as const;
const sorts = [
  ['recent', 'accSortRecent'], ['name', 'accSortName'], ['category', 'accSortCategory'],
  ['stock_asc', 'accSortStockAsc'], ['stock_desc', 'accSortStockDesc'],
] as const;

/** 分组偏好只控制卡片视图。 */
interface Props {
  group: AccessoryGroup;
  change: (mode: AccessoryGroup) => void;
}

/** 仅显示真实位置，用独立值区分空位置和用户自定义的同名收纳盒。 */
export function AccessoryFilterBar({ group, change }: Props) {
  const { summaries, filters: f, setFilters, resetFilters, viewMode } = useAccessories();
  const { t } = useI18n();
  const compact = useCompactLayout();
  const cards = viewMode === 'cards';
  const locations = [...new Set(summaries.map(({ item }) => item.location).filter(Boolean))].sort();
  const active = Boolean(f.location || f.unlocated || f.category || f.family || f.stockStatus !== 'all'
    || f.sortBy !== 'recent' || (cards && group !== 'all'));
  return (
    <ResponsiveFilterBar
      keyword={f.keyword} placeholder={t('accSearchPlaceholder')} searchLabel={t('accSearchShort')}
      onSearch={(keyword) => setFilters((p) => ({ ...p, keyword }))}
      active={active} onReset={() => { resetFilters(); if (cards) change('all'); }}
      tools={cards && !compact && (
        <Tabs value={group} onValueChange={(v) => change(v as AccessoryGroup)}>
          <TabsList aria-label={t('filterGroupBy')}>
            {groups.map(([id, label, Icon]) => (
              <TabsTrigger key={id} value={id} className="rounded-4xl px-2.5"><Icon />{t(label)}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
    >
      {compact && cards && (
        <Select value={group} onValueChange={(v) => change(v as AccessoryGroup)}>
          <SelectTrigger aria-label={t('filterGroupBy')}><span>{t('filterGroupBy')}</span><SelectValue /></SelectTrigger>
          <SelectContent>{groups.map(([id, label]) => <SelectItem key={id} value={id}>{t(label)}</SelectItem>)}</SelectContent>
        </Select>
      )}
      <Select value={f.unlocated ? 'empty' : f.location ? 'loc:' + f.location : 'all'}
        onValueChange={(v) => setFilters((p) => ({ ...p, unlocated: v === 'empty', location: v.startsWith('loc:') ? v.slice(4) : '' }))}>
        <SelectTrigger aria-label={t('accColLocation')} className="min-w-32 max-w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('accLocationAll')}</SelectItem>
          <SelectItem value="empty">{t('accNoLocation')}</SelectItem>
          {locations.map((loc) => <SelectItem key={loc} value={'loc:' + loc}>{loc}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={f.stockStatus} onValueChange={(v) => setFilters((p) => ({ ...p, stockStatus: v as typeof f.stockStatus }))}>
        <SelectTrigger aria-label={t('accStatusAll')} className="min-w-32"><SelectValue /></SelectTrigger>
        <SelectContent>{statuses.map(([id, key]) => <SelectItem key={id} value={id}>{t(key)}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={f.sortBy} onValueChange={(v) => setFilters((p) => ({ ...p, sortBy: v as typeof f.sortBy }))}>
        <SelectTrigger aria-label={t('accSortLabel')} className="min-w-32"><SelectValue /></SelectTrigger>
        <SelectContent>{sorts.map(([id, key]) => <SelectItem key={id} value={id}>{t(key)}</SelectItem>)}</SelectContent>
      </Select>
    </ResponsiveFilterBar>
  );
}
