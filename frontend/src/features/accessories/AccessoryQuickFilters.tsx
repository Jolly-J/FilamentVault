/**
 * 文件职责：按实际匹配库存展开分类、螺纹或直径、长度或厚度。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：仅更新配件筛选状态，和列表共享同一查询。
 */
import { ArrowLeft } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';
import { accessoryDimension } from '@/utils/accessoryGroups';
import type { AccessoryItemSummary } from '@/types/accessory';

/** 由上游筛选结果派生下一级选项，允许退回上一级，不产生空选项。 */
export function AccessoryQuickFilters({ items }: { items: AccessoryItemSummary[] }) {
  const { filters: f, setFilters } = useAccessories();
  const { t, labelAccessoryCategory } = useI18n();
  const base = items.filter(({ item }) => item.category === f.category);
  const dims = base.map(({ item }) => accessoryDimension(item));
  const level = !f.category || (!dims.some(Boolean) && !f.family) ? 'category' : f.family ? 'dimension' : 'family';
  const values = level === 'category' ? items.map((s) => s.item.category)
    : level === 'family' ? dims.map((d) => d?.family)
    : dims.filter((d) => d?.family === f.family).map((d) => d?.dimension);
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  const keys = [...counts.keys()].sort((a, b) => level === 'category'
    ? counts.get(b)! - counts.get(a)! : a.localeCompare(b, undefined, { numeric: true }));
  const all = level === 'category' ? t('accAllCategoryChip') : level === 'family' ? t('accAllSizes')
    : t(f.family?.startsWith('Ø') ? 'accAllDepths' : 'accAllLengths');
  const pick = (v: string) => setFilters((p) => ({
    ...p, [level]: v, ...(level === 'category' && { family: '' }), ...(level !== 'dimension' && { dimension: '' }),
  }));
  return (
    <div key={level} className="flex min-w-0 gap-1.5 max-md:overflow-x-auto max-md:py-0.5 max-md:[scrollbar-width:none] md:flex-wrap">
      {level !== 'category' && (
        <Button size="sm" variant="ghost" onClick={() => setFilters((p) => ({
          ...p, category: level === 'family' ? '' : p.category, family: '', dimension: '',
        }))}><ArrowLeft />{level === 'family' ? labelAccessoryCategory(f.category) : f.family}</Button>
      )}
      {['', ...keys].map((v) => {
        const selected = (f[level] || '') === v;
        return (
          <Button key={v} size="sm" className="max-md:h-8" variant={selected ? 'default' : 'outline'}
            aria-pressed={selected} onClick={() => pick(selected ? '' : v)}>
            {v ? (level === 'category' ? labelAccessoryCategory(v) : v) : all}
            <span className="text-[11px] tabular-nums opacity-75">{v ? counts.get(v) : values.length}</span>
          </Button>
        );
      })}
    </div>
  );
}
