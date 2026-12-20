/**
 * 文件职责：提供耗材库卡片的分组切换，手机筛选弹窗和桌面标签共享选项。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：受控组件，仅使用 shadcn 组件与翻译词条。
 */
import { Building2, LayoutGrid, Layers, Rows3, Tags } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/i18n/I18nContext';
import type { OverviewViewMode } from '@/types/api';

const groups = [
  ['cards', 'viewCard', LayoutGrid],
  ['color_groups', 'viewColor', Rows3],
  ['material_groups', 'viewMaterial', Layers],
  ['series_groups', 'viewSeries', Tags],
  ['brand_groups', 'viewBrand', Building2],
] as const;

/** 分组只改变当前卡片的排列，不改变库存筛选范围。 */
interface FilamentGroupingProps {
  compact: boolean;
  value: OverviewViewMode;
  onChange: (value: OverviewViewMode) => void;
}

/** 窄屏用单个下拉列表代替五个并排标签。 */
export function FilamentGrouping({ compact, value, onChange }: FilamentGroupingProps) {
  const { t } = useI18n();
  if (compact) {
    return (
      <Select value={value} onValueChange={(v) => onChange(v as OverviewViewMode)}>
        <SelectTrigger aria-label={t('filterGroupBy')}>
          <span className="text-muted-foreground">{t('filterGroupBy')}</span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {groups.map(([mode, label]) => (
            <SelectItem key={mode} value={mode}>{t(mode === 'cards' ? 'filterUngrouped' : label)}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as OverviewViewMode)}>
      <TabsList aria-label={t('filterGroupBy')}>
        {groups.map(([mode, label, Icon]) => (
          <TabsTrigger key={mode} value={mode} className="rounded-4xl px-2.5">
            <Icon className="size-3.5" />
            {t(label)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
