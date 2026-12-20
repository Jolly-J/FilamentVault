/**
 * 文件职责：耗材搜索与「第一级颜色 → 第二级材质/种类 → 第三级品牌」多维筛选工具栏（采用 Radix UI Select）。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：使用 shadcn Input、Radix Select、Switch、Label、Button 及响应式筛选容器。
 */
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { ResponsiveFilterBar } from '@/components/ResponsiveFilterBar';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/i18n/I18nContext';
import type { CustomOption, FilamentFilters, SortOption } from '@/types/api';
import { COLOR_FAMILIES } from '@/utils/colorFamily';

const ALL = '__all__';

const SORT_OPTION_KEYS: { value: SortOption; labelKey: Parameters<ReturnType<typeof useI18n>['t']>[0] }[] = [
  { value: 'recent', labelKey: 'sortRecent' },
  { value: 'color_family', labelKey: 'sortColorFamily' },
  { value: 'name', labelKey: 'sortName' },
  { value: 'brand', labelKey: 'sortBrand' },
  { value: 'stock_desc', labelKey: 'sortStockDesc' },
];

const STOCK_STATUS_KEYS: {
  value: FilamentFilters['stockStatus'];
  labelKey: Parameters<ReturnType<typeof useI18n>['t']>[0];
}[] = [
  { value: 'all', labelKey: 'statusAll' },
  { value: 'unopened', labelKey: 'statusUnopened' },
  { value: 'opened', labelKey: 'statusOpened' },
  { value: 'low_stock', labelKey: 'statusLowStock' },
  { value: 'depleted', labelKey: 'statusDepleted' },
];

/** 筛选状态、字典和卡片模式可选的分组控件。 */
export interface FilamentFilterBarProps {
  filters: FilamentFilters;
  onChange: (updater: (prev: FilamentFilters) => FilamentFilters) => void;
  onReset: () => void;
  materials: CustomOption[];
  seriesOptions: CustomOption[];
  brands: CustomOption[];
  viewSwitch?: ReactNode;
  grouped?: boolean;
}

/** 库存卡片和列表共用同一套搜索、排序和分级筛选。 */
export function FilamentFilterBar({
  filters,
  onChange,
  onReset,
  materials,
  seriesOptions,
  brands,
  viewSwitch,
  grouped,
}: FilamentFilterBarProps) {
  const { t, labelColorFamily, labelMaterial, labelSeries, labelBrand } = useI18n();
  const hasActiveFilter =
    filters.sortBy !== 'recent' ||
    Boolean(grouped) ||
    Boolean(filters.colorFamily) ||
    Boolean(filters.material) ||
    Boolean(filters.series) ||
    Boolean(filters.brand) ||
    filters.stockStatus !== 'all' ||
    filters.showDepleted;

  const visibleSeries = filters.material
    ? seriesOptions.filter((s) => s.parent_material === filters.material)
    : seriesOptions;

  return (
    <ResponsiveFilterBar
      keyword={filters.keyword}
      onSearch={(keyword) => onChange((p) => ({ ...p, keyword }))}
      placeholder={t('filterSearchPlaceholder')}
      searchLabel={t('filterSearchAria')}
      active={hasActiveFilter}
      onReset={onReset}
      tools={
        <>
          <Select
            value={filters.sortBy}
            onValueChange={(val) => onChange((p) => ({ ...p, sortBy: val as SortOption }))}
          >
            <SelectTrigger aria-label={t('filterSortAria')} className="min-w-32">
              <SelectValue placeholder={t('filterSortPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {SORT_OPTION_KEYS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 max-md:flex-row-reverse max-md:justify-between rounded-4xl border border-input bg-input/25 px-3 py-2">
            <Switch
              id="toggle-depleted"
              size="sm"
              checked={filters.showDepleted}
              onCheckedChange={(checked) => onChange((p) => ({ ...p, showDepleted: checked }))}
            />
            <Label htmlFor="toggle-depleted" className="cursor-pointer text-xs">
              {t('filterShowDepleted')}
            </Label>
          </div>
          {viewSwitch}
        </>
      }
    >
      <Select
        value={filters.colorFamily || ALL}
        onValueChange={(val) =>
          onChange((p) => ({ ...p, colorFamily: val === ALL ? '' : val }))
        }
      >
        <SelectTrigger aria-label={t('filterColorAria')} className="w-full md:w-auto md:min-w-32">
          <SelectValue placeholder={t('filterColorAll')} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL}>{t('filterColorAll')}</SelectItem>
            {COLOR_FAMILIES.map((f) => (
              <SelectItem key={f.name} value={f.name}>
                {labelColorFamily(f.name)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={filters.material || ALL}
        onValueChange={(val) =>
          onChange((p) => ({ ...p, material: val === ALL ? '' : val, series: '' }))
        }
      >
        <SelectTrigger aria-label={t('filterMaterialAria')} className="w-full md:w-auto md:min-w-28">
          <SelectValue placeholder={t('filterMaterialAll')} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL}>{t('filterMaterialAll')}</SelectItem>
            {materials.map((m) => (
              <SelectItem key={m.id} value={m.value}>
                {labelMaterial(m.value)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={filters.series || ALL}
        onValueChange={(val) => onChange((p) => ({ ...p, series: val === ALL ? '' : val }))}
      >
        <SelectTrigger aria-label={t('filterSeriesAria')} className="w-full md:w-auto md:min-w-36">
          <SelectValue placeholder={t('filterSeriesAll')} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL}>{t('filterSeriesAll')}</SelectItem>
            {visibleSeries.map((s) => (
              <SelectItem key={s.id} value={s.value}>
                {labelSeries(s.value)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={filters.brand || ALL}
        onValueChange={(val) => onChange((p) => ({ ...p, brand: val === ALL ? '' : val }))}
      >
        <SelectTrigger aria-label={t('filterBrandAria')} className="w-full md:w-auto md:min-w-32">
          <SelectValue placeholder={t('filterBrandAll')} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL}>{t('filterBrandAll')}</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b.id} value={b.value}>
                <BrandLogo brand={b.value} size="xs" />
                <span className="truncate">{labelBrand(b.value)}</span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={filters.stockStatus}
        onValueChange={(val) =>
          onChange((p) => ({ ...p, stockStatus: val as FilamentFilters['stockStatus'] }))
        }
      >
        <SelectTrigger aria-label={t('filterStatusAria')} className="w-full md:w-auto md:min-w-36">
          <SelectValue placeholder={t('statusAll')} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {STOCK_STATUS_KEYS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {t(opt.labelKey)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </ResponsiveFilterBar>
  );
}
