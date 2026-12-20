/**
 * 文件职责：宽屏并排展示搜索和筛选，手机将次要条件收进弹窗。
 * 所属模块：frontend/src/components
 * 依赖边界：负责通用搜索和弹窗交互，筛选条件与重置逻辑由调用方提供。
 */
import { useState, type ReactNode } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { GlassSurface } from '@/components/GlassSurface';
import { MotionDialog } from '@/components/MotionOverlays';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCompactLayout } from '@/components/useCompactLayout';
import { useI18n } from '@/i18n/I18nContext';

/** 工具区放置排序或分组，子节点为可复用的筛选控件。 */
interface ResponsiveFilterBarProps {
  keyword: string;
  placeholder: string;
  searchLabel?: string;
  onSearch: (value: string) => void;
  active: boolean;
  onReset: () => void;
  tools?: ReactNode;
  children: ReactNode;
}

/** 两种布局同一时间只挂载一份控件，避免重复的表单 ID 和焦点。 */
export function ResponsiveFilterBar({
  keyword, placeholder, searchLabel, onSearch, active, onReset, tools, children,
}: ResponsiveFilterBarProps) {
  const { t } = useI18n();
  const compact = useCompactLayout();
  const search = (
    <div className="relative flex min-w-0 flex-1 items-center md:min-w-[200px]">
      <Search className="pointer-events-none absolute left-3.5 z-10 size-4 text-muted-foreground" />
      <Input
        type="search"
        value={keyword}
        onChange={(event) => onSearch(event.target.value)}
        placeholder={compact && searchLabel ? searchLabel : placeholder}
        aria-label={searchLabel ?? placeholder}
        className="h-10 pl-9.5 max-md:text-base max-md:placeholder:text-sm"
      />
    </div>
  );
  const reset = (
    <Button variant="ghost" size={compact ? 'default' : 'sm'} onClick={onReset}>
      <RotateCcw className="size-3.5" />
      {t('filterClear')}
    </Button>
  );

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {search}
        <FilterDialog active={active} reset={reset}>
          {tools}
          {children}
        </FilterDialog>
      </div>
    );
  }
  return (
    <GlassSurface className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2.5">
        {search}
        {tools && <div className="flex flex-wrap items-center gap-2">{tools}</div>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {(active || keyword) && reset}
      </div>
    </GlassSurface>
  );
}

/** 弹窗随窄屏工具栏卸载，旋转设备后不会遗留遮罩或打开状态。 */
function FilterDialog({ active, reset, children }: { active: boolean; reset: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="h-10" variant={active ? 'default' : 'outline'} aria-haspopup="dialog"
        aria-expanded={open} onClick={() => setOpen(true)}>
        <SlidersHorizontal className="size-4" />
        {t('filterTitle')}
      </Button>
      <MotionDialog open={open} onClose={() => setOpen(false)} title={t('filterTitle')} maxWidthClass="max-w-sm">
        <div className="flex flex-col gap-2.5 [&_[data-slot=select-trigger]]:h-10 [&_[data-slot=select-trigger]]:w-full">
          {children}
        </div>
        <div className="mt-5 flex items-center justify-between gap-2">
          {reset}
          <Button onClick={() => setOpen(false)}>{t('filterShowResults')}</Button>
        </div>
      </MotionDialog>
    </>
  );
}
