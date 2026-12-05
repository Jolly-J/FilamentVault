/**
 * 文件职责：耗材搜索与「第一级颜色 → 第二级材质/种类 → 第三级品牌」多维筛选工具栏（采用 Radix UI Select）。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：使用 shadcn Input、Radix Select、Switch、Label、Button 及 Motion 显隐动效。
 */
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Search } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { GlassSurface } from '@/components/GlassSurface';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { EASE_OUT_FAST, SPRING_SNAPPY } from '@/utils/motionPresets';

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

export interface FilamentFilterBarProps {
  filters: FilamentFilters;
  onChange: (updater: (prev: FilamentFilters) => FilamentFilters) => void;
  onReset: () => void;
  materials: CustomOption[];
  seriesOptions: CustomOption[];
  brands: CustomOption[];
  viewSwitch?: ReactNode;
}

export function FilamentFilterBar({
  filters,
  onChange,
  onReset,
  materials,
  seriesOptions,
  brands,
  viewSwitch,
}: FilamentFilterBarProps) {
  const { t, labelColorFamily, labelMaterial, labelSeries, labelBrand } = useI18n();
  const hasActiveFilter =
    Boolean(filters.keyword) ||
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
    <GlassSurface className="flex flex-col gap-3 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex min-w-[200px] flex-1 items-center">
          <Search className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={filters.keyword}
            onChange={(e) => onChange((p) => ({ ...p, keyword: e.target.value }))}
            placeholder={t('filterSearchPlaceholder')}
            aria-label={t('filterSearchAria')}
            className="h-10 pl-9.5"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <div className="flex items-center gap-2 rounded-4xl border border-input bg-input/25 px-3 py-2">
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
        </div>
      </div>

      {/* 三级管理维度筛选行 + 库存状态 + 清空 */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Select
          value={filters.colorFamily || ALL}
          onValueChange={(val) =>
            onChange((p) => ({ ...p, colorFamily: val === ALL ? '' : val }))
          }
        >
          <SelectTrigger aria-label={t('filterColorAria')} className="w-full sm:w-auto sm:min-w-32">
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
          <SelectTrigger aria-label={t('filterMaterialAria')} className="w-full sm:w-auto sm:min-w-28">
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
          <SelectTrigger aria-label={t('filterSeriesAria')} className="w-full sm:w-auto sm:min-w-36">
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
          <SelectTrigger aria-label={t('filterBrandAria')} className="w-full sm:w-auto sm:min-w-32">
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
          <SelectTrigger aria-label={t('filterStatusAria')} className="w-full sm:w-auto sm:min-w-36">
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

        <AnimatePresence>
          {hasActiveFilter && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1, transition: SPRING_SNAPPY }}
              exit={{ opacity: 0, scale: 0.9, transition: EASE_OUT_FAST }}
            >
              <Button variant="ghost" size="sm" onClick={onReset}>
                <RotateCcw className="h-3.5 w-3.5" />
                {t('filterClear')}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GlassSurface>
  );
}
