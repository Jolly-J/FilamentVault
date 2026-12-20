/**
 * 文件职责：采购记录多维搜索筛选栏，全部控件使用 shadcn Input、Radix UI Select 与 Button。
 * 所属模块：frontend/src/features/purchases
 * 依赖边界：复用 ResponsiveFilterBar 与 shadcn 表单组件。
 */
import { ChannelLogo } from '@/components/ChannelLogo';
import { ResponsiveFilterBar } from '@/components/ResponsiveFilterBar';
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

/** 采购流水独立的搜索和筛选维度。 */
export interface PurchaseFilters {
  keyword: string;
  material: string;
  brand: string;
  channel: string;
}

/** 采购筛选条所用的字典和受控状态。 */
export interface PurchaseFilterBarProps {
  filters: PurchaseFilters;
  onChange: (next: PurchaseFilters) => void;
  materials: CustomOption[];
  brands: CustomOption[];
  channels: CustomOption[];
  onReset: () => void;
}

/** 采购流水使用与耗材浏览相同的响应式筛选交互。 */
export function PurchaseFilterBar({
  filters,
  onChange,
  materials,
  brands,
  channels,
  onReset,
}: PurchaseFilterBarProps) {
  const { t, labelMaterial, labelBrand, labelChannel } = useI18n();

  return (
    <ResponsiveFilterBar
      keyword={filters.keyword}
      placeholder={t('purchaseSearchPlaceholder')}
      searchLabel={t('librarySearchPurchases')}
      onSearch={(keyword) => onChange({ ...filters, keyword })}
      active={Boolean(filters.material || filters.brand || filters.channel)}
      onReset={onReset}
    >
      <Select
        value={filters.material || ALL}
        onValueChange={(v) => onChange({ ...filters, material: v === ALL ? '' : v })}
      >
        <SelectTrigger aria-label={t('purchaseMatAria')} className="w-full md:w-auto md:min-w-28">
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
        <SelectTrigger aria-label={t('purchaseBrandAria')} className="w-full md:w-auto md:min-w-32">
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
        <SelectTrigger aria-label={t('purchaseChannelAria')} className="w-full md:w-auto md:min-w-36">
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
    </ResponsiveFilterBar>
  );
}
