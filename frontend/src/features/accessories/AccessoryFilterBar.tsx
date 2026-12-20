/**
 * 文件职责：配件库搜索与多维筛选工具栏（关键词 + 分类快捷芯片 + 收纳位置 + 库存状态 + 排序 + 视图切换）。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 GlassSurface、shadcn Input/Select/Button 与 AccessoryCategoryIcon。
 */
import type { ReactNode } from 'react';
import { MapPin, RotateCcw, Search } from 'lucide-react';
import { GlassSurface } from '@/components/GlassSurface';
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
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryFilters, AccessorySortOption } from '@/types/accessory';

const ALL = '__all__';

const SORT_OPTIONS: { value: AccessorySortOption; labelKey: Parameters<ReturnType<typeof useI18n>['t']>[0] }[] = [
  { value: 'recent', labelKey: 'accSortRecent' },
  { value: 'name', labelKey: 'accSortName' },
  { value: 'category', labelKey: 'accSortCategory' },
  { value: 'stock_asc', labelKey: 'accSortStockAsc' },
  { value: 'stock_desc', labelKey: 'accSortStockDesc' },
];

const STATUS_OPTIONS: {
  value: AccessoryFilters['stockStatus'];
  labelKey: Parameters<ReturnType<typeof useI18n>['t']>[0];
}[] = [
  { value: 'all', labelKey: 'accStatusAll' },
  { value: 'in_stock', labelKey: 'accStatusInStock' },
  { value: 'low_stock', labelKey: 'accStatusLowStock' },
  { value: 'out_of_stock', labelKey: 'accStatusOutOfStock' },
];

export interface AccessoryFilterBarProps {
  filters: AccessoryFilters;
  onChange: (updater: (prev: AccessoryFilters) => AccessoryFilters) => void;
  onReset: () => void;
  categories: { value: string; count: number }[];
  locations: string[];
  totalCount: number;
  viewSwitch?: ReactNode;
}

/** 提供配件检索、分类及位置筛选。 */
export function AccessoryFilterBar({
  filters,
  onChange,
  onReset,
  categories,
  locations,
  totalCount,
  viewSwitch,
}: AccessoryFilterBarProps) {
  const { t, labelAccessoryCategory } = useI18n();
  const hasActiveFilter =
    Boolean(filters.keyword) ||
    Boolean(filters.category) ||
    Boolean(filters.location) ||
    filters.stockStatus !== 'all';

  return (
    <GlassSurface className="flex flex-col gap-3 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex min-w-[200px] flex-1 items-center">
          <Search className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={filters.keyword}
            onChange={(e) => onChange((p) => ({ ...p, keyword: e.target.value }))}
            placeholder={t('accSearchPlaceholder')}
            className="pl-9"
          />
        </div>
        {viewSwitch && <div className="shrink-0">{viewSwitch}</div>}
      </div>

      {/* 分类快捷芯片 */}
      {categories.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          <Button
            size="sm"
            variant={!filters.category ? 'default' : 'outline'}
            onClick={() => onChange((p) => ({ ...p, category: '' }))}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <span>{t('accAllCategoryChip')}</span>
            <span className="text-[11px] opacity-75 tabular-nums">{totalCount}</span>
          </Button>
          {categories.map((cat) => {
            const active = filters.category === cat.value;
            return (
              <Button
                key={cat.value}
                size="sm"
                variant={active ? 'default' : 'outline'}
                onClick={() => onChange((p) => ({ ...p, category: active ? '' : cat.value }))}
                className="h-7 gap-1.5 px-2.5 text-xs"
              >
                <span>{labelAccessoryCategory(cat.value)}</span>
                <span className="text-[11px] opacity-75 tabular-nums">{cat.count}</span>
              </Button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {/* 收纳位置筛选 */}
        <Select
          value={filters.location || ALL}
          onValueChange={(v) => onChange((p) => ({ ...p, location: v === ALL ? '' : v }))}
        >
          <SelectTrigger aria-label={t('accColLocation')} className="h-8 min-w-[120px] text-xs">
            <MapPin className="mr-1 h-3.5 w-3.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t('accLocationAll')}</SelectItem>
              {locations.map((loc) => (
                <SelectItem key={loc} value={loc}>
                  {loc}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        {/* 库存状态筛选 */}
        <Select
          value={filters.stockStatus}
          onValueChange={(v) =>
            onChange((p) => ({ ...p, stockStatus: v as AccessoryFilters['stockStatus'] }))
          }
        >
          <SelectTrigger aria-label={t('accStatusAll')} className="h-8 min-w-[116px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {t(opt.labelKey)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        {/* 排序方式 */}
        <Select
          value={filters.sortBy}
          onValueChange={(v) => onChange((p) => ({ ...p, sortBy: v as AccessorySortOption }))}
        >
          <SelectTrigger aria-label={t('accSortLabel')} className="h-8 min-w-[130px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {t(opt.labelKey)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        {hasActiveFilter && (
          <Button size="sm" variant="ghost" onClick={onReset} className="ml-auto h-8 px-2.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" />
            {t('btnReset')}
          </Button>
        )}
      </div>
    </GlassSurface>
  );
}
