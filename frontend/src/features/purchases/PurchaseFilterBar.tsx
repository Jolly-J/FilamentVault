/**
 * 文件职责：采购记录多维搜索筛选栏，全部控件使用 shadcn Input、Radix UI Select 与 Button。
 * 所属模块：frontend/src/features/purchases
 * 依赖边界：复用 GlassSurface 与 shadcn 表单组件。
 */
import type { ReactNode } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { ChannelLogo } from '@/components/ChannelLogo';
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
import type { CustomOption } from '@/types/api';

const ALL = '__all__';

export interface PurchaseFilters {
  keyword: string;
  material: string;
  brand: string;
  channel: string;
}

export interface PurchaseFilterBarProps {
  filters: PurchaseFilters;
  onChange: (next: PurchaseFilters) => void;
  materials: CustomOption[];
  brands: CustomOption[];
  channels: CustomOption[];
  viewSwitch?: ReactNode;
}

export function PurchaseFilterBar({
  filters,
  onChange,
  materials,
  brands,
  channels,
  viewSwitch,
}: PurchaseFilterBarProps) {
  const { t, labelMaterial, labelBrand, labelChannel } = useI18n();
  const hasFilter =
    Boolean(filters.keyword) ||
    Boolean(filters.material) ||
    Boolean(filters.brand) ||
    Boolean(filters.channel);

  return (
    <GlassSurface className="flex flex-col gap-3 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex min-w-[200px] flex-1 items-center">
          <Search className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={filters.keyword}
            onChange={(e) => onChange({ ...filters, keyword: e.target.value })}
            placeholder={t('purchaseSearchPlaceholder')}
            className="h-10 pl-9.5"
          />
        </div>
        {viewSwitch && <div className="flex flex-wrap items-center gap-2">{viewSwitch}</div>}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Select
          value={filters.material || ALL}
          onValueChange={(v) => onChange({ ...filters, material: v === ALL ? '' : v })}
        >
          <SelectTrigger aria-label={t('purchaseMatAria')} className="w-full sm:w-auto sm:min-w-28">
            <SelectValue placeholder={t('purchaseMatAll')} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t('purchaseMatAll')}</SelectItem>
              {materials.map((m) => (
                <SelectItem key={m.id} value={m.value}>
                  {labelMaterial(m.value)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select
          value={filters.brand || ALL}
          onValueChange={(v) => onChange({ ...filters, brand: v === ALL ? '' : v })}
        >
          <SelectTrigger aria-label={t('purchaseBrandAria')} className="w-full sm:w-auto sm:min-w-32">
            <SelectValue placeholder={t('purchaseBrandAll')} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t('purchaseBrandAll')}</SelectItem>
              {brands.map((b) => (
                <SelectItem key={b.id} value={b.value}>
                  {labelBrand(b.value)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select
          value={filters.channel || ALL}
          onValueChange={(v) => onChange({ ...filters, channel: v === ALL ? '' : v })}
        >
          <SelectTrigger aria-label={t('purchaseChannelAria')} className="w-full sm:w-auto sm:min-w-36">
            <SelectValue placeholder={t('purchaseChannelAll')} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t('purchaseChannelAll')}</SelectItem>
              {channels.map((c) => (
                <SelectItem key={c.id} value={c.value}>
                  <ChannelLogo channel={c.value} size="xs" />
                  <span className="truncate">{labelChannel(c.value)}</span>
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        {hasFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ keyword: '', material: '', brand: '', channel: '' })}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('btnReset')}
          </Button>
        )}
      </div>
    </GlassSurface>
  );
}
