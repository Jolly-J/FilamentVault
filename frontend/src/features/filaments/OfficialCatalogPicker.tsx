/**
 * 文件职责：官方色库四级联动选择器（品牌 → 材质 → 系列/质感 + 搜索 → 色卡网格），专供「官方色库选取」模式使用。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：读取 VaultContext 的 catalogState，复用 BrandLogo、ColorSwatch 与 shadcn Input/Select/Button。
 */
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Search } from 'lucide-react';
import { useVault } from '@/app/VaultContext';
import { BrandLogo } from '@/components/BrandLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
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
import { getSearchableAliases } from '@/i18n/labelMaps';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import type { CatalogColor } from '@/types/catalog';

const ALL_OPT = '__all__';
const MAX_RENDERED_COLORS = 120;

export interface CustomFallbackContext {
  brand: string;
  material: string;
  series: string;
  keyword: string;
}

export interface OfficialCatalogPickerProps {
  selectedColor: CatalogColor | null;
  onSelectColor: (color: CatalogColor) => void;
  onSwitchToCustom: (ctx: CustomFallbackContext) => void;
}

function getSubSeriesLabel(c: CatalogColor): string {
  return (c.finish || c.series || '').trim();
}

export function OfficialCatalogPicker({
  selectedColor,
  onSelectColor,
  onSwitchToCustom,
}: OfficialCatalogPickerProps) {
  const { catalogState } = useVault();
  const { t, labelBrand, labelMaterial, labelSeries, labelColorName } = useI18n();

  const brandSummaries = useMemo(
    () => (catalogState?.summaries ?? []).filter((b) => b.visible_count > 0),
    [catalogState],
  );

  const availableColors = useMemo(
    () => (catalogState?.colors ?? []).filter((c) => !c.hidden && !c.deprecated),
    [catalogState],
  );

  // 首帧同步初始化默认品牌与材质，避免打开弹窗后再 via useEffect 二次挂载 120 张色卡造成卡顿与高度跳变。
  const [brandSlug, setBrandSlug] = useState<string>(() => brandSummaries[0]?.brand_slug ?? '');
  const [selectedMaterial, setSelectedMaterial] = useState<string>(() => {
    const firstSlug = brandSummaries[0]?.brand_slug ?? '';
    if (!firstSlug) return ALL_OPT;
    const mats = Array.from(
      new Set(availableColors.filter((c) => c.brand_slug === firstSlug).map((c) => c.material).filter(Boolean)),
    );
    return mats.includes('PLA') ? 'PLA' : (mats[0] ?? ALL_OPT);
  });
  const [selectedSub, setSelectedSub] = useState<string>(ALL_OPT);
  const [keyword, setKeyword] = useState('');

  // 若异步色库尚未就绪则补充兜底初始化；已就绪时直接跳过不触发二次重绘。
  useEffect(() => {
    if (!brandSlug && brandSummaries.length > 0) {
      const firstSlug = brandSummaries[0].brand_slug;
      const mats = Array.from(
        new Set(availableColors.filter((c) => c.brand_slug === firstSlug).map((c) => c.material).filter(Boolean)),
      );
      setBrandSlug(firstSlug);
      setSelectedMaterial(mats.includes('PLA') ? 'PLA' : (mats[0] ?? ALL_OPT));
      setSelectedSub(ALL_OPT);
    }
  }, [brandSlug, brandSummaries, availableColors]);

  const brandColors = useMemo(
    () => availableColors.filter((c) => c.brand_slug === brandSlug),
    [availableColors, brandSlug],
  );

  const materialOptions = useMemo(
    () => Array.from(new Set(brandColors.map((c) => c.material).filter(Boolean))),
    [brandColors],
  );

  const subSeriesOptions = useMemo(() => {
    const scoped =
      selectedMaterial === ALL_OPT
        ? brandColors
        : brandColors.filter((c) => c.material === selectedMaterial);
    return Array.from(new Set(scoped.map(getSubSeriesLabel).filter(Boolean)));
  }, [brandColors, selectedMaterial]);

  const filteredColors = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return brandColors.filter((c) => {
      if (selectedMaterial !== ALL_OPT && c.material !== selectedMaterial) return false;
      if (!kw && selectedSub !== ALL_OPT && getSubSeriesLabel(c) !== selectedSub) return false;
      if (!kw) return true;
      return (
        c.name.toLowerCase().includes(kw) ||
        c.official_code.toLowerCase().includes(kw) ||
        c.series.toLowerCase().includes(kw) ||
        c.finish.toLowerCase().includes(kw) ||
        getSearchableAliases(c.material).toLowerCase().includes(kw)
      );
    });
  }, [brandColors, selectedMaterial, selectedSub, keyword]);

  const currentBrandName =
    brandSummaries.find((b) => b.brand_slug === brandSlug)?.brand ??
    brandColors[0]?.brand ??
    'Bambu Lab';
  const currentBrandDisplay = labelBrand(currentBrandName);

  const renderedCount = Math.min(filteredColors.length, MAX_RENDERED_COLORS);

  const handleSelectBrand = (nextSlug: string) => {
    setBrandSlug(nextSlug);
    const mats = Array.from(
      new Set(availableColors.filter((c) => c.brand_slug === nextSlug).map((c) => c.material).filter(Boolean)),
    );
    setSelectedMaterial(mats.includes('PLA') ? 'PLA' : (mats[0] ?? ALL_OPT));
    setSelectedSub(ALL_OPT);
    setKeyword('');
  };

  const handleMaterialChange = (nextMat: string) => {
    setSelectedMaterial(nextMat);
    setSelectedSub(ALL_OPT);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 1. 品牌切换条（带官方 Logo 与可用色数） */}
      <div className="flex flex-wrap gap-1.5">
        {brandSummaries.map((b) => {
          const active = b.brand_slug === brandSlug;
          return (
            <Button
              key={b.brand_slug}
              type="button"
              size="sm"
              variant={active ? 'default' : 'outline'}
              onClick={() => handleSelectBrand(b.brand_slug)}
              className="gap-1.5 rounded-xl"
            >
              <BrandLogo brand={b.brand} size="xs" />
              <span>{labelBrand(b.brand)}</span>
              <span className={cn('text-[11px]', active ? 'opacity-80' : 'text-muted-foreground')}>
                {b.visible_count}
              </span>
            </Button>
          );
        })}
      </div>

      {/* 2. 材质 + 当前显示数圆圈 + 系列/质感 + 关键字搜索栏 */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.3fr)] items-center gap-2 sm:grid-cols-[132px_auto_182px_1fr]">
        <Select value={selectedMaterial} onValueChange={handleMaterialChange}>
          <SelectTrigger aria-label={t('catalogPickerMatAria')} className="w-full">
            <SelectValue placeholder={t('catalogPickerMatPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL_OPT}>{t('catalogPickerMatAll')}</SelectItem>
              {materialOptions.map((m) => (
                <SelectItem key={m} value={m}>
                  {labelMaterial(m)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <span
          title={
            filteredColors.length > MAX_RENDERED_COLORS
              ? t('catalogPickerCountTipMatched', { shown: renderedCount, total: filteredColors.length })
              : t('catalogPickerCountTipSingle', { shown: renderedCount })
          }
          aria-label={t('catalogPickerCountAria', { shown: renderedCount })}
          className="inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/12 px-1.5 text-xs font-semibold text-primary tabular-nums"
        >
          {renderedCount}
        </span>

        <Select value={selectedSub} onValueChange={setSelectedSub}>
          <SelectTrigger aria-label={t('catalogPickerSeriesAria')} className="w-full">
            <SelectValue placeholder={t('catalogPickerSeriesAll')} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL_OPT}>{t('catalogPickerSeriesAll')}</SelectItem>
              {subSeriesOptions.map((sub) => (
                <SelectItem key={sub} value={sub}>
                  {labelSeries(sub)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <div className="relative col-span-3 sm:col-span-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={t('catalogPickerSearchPlaceholder', { brand: currentBrandDisplay })}
            className="pl-9"
          />
        </div>
      </div>

      {/* 3. 官方色卡点选网格 */}
      <div className="rounded-2xl border border-border bg-background/55 p-1.5">
        {filteredColors.length > 0 ? (
          <div className="grid max-h-52 grid-cols-2 gap-2 overflow-y-auto p-1 pr-1.5 sm:grid-cols-3 md:grid-cols-4">
            {filteredColors.slice(0, MAX_RENDERED_COLORS).map((c) => {
              const isSelected = selectedColor?.id === c.id;
              const sub = getSubSeriesLabel(c);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectColor(c)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'border-primary bg-primary/8 ring-1 ring-primary/30'
                      : 'border-border/70 bg-card/85',
                  )}
                >
                  <ColorSwatch hex={c.hex} appearance={c.appearance} size="xs" showBadge={false} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-foreground">{labelColorName(c.name)}</p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {[c.official_code, sub ? labelSeries(sub) : labelMaterial(c.material)]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-muted-foreground">
            {t('catalogPickerEmpty')}
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-1 pt-2 text-[11px] text-muted-foreground">
          <span>
            {t('catalogPickerFoundTotal', { total: filteredColors.length })}
            {filteredColors.length > MAX_RENDERED_COLORS
              ? t('catalogPickerTruncated', { max: MAX_RENDERED_COLORS })
              : ''}
          </span>
          <button
            type="button"
            onClick={() =>
              onSwitchToCustom({
                brand: currentBrandName,
                material: selectedMaterial === ALL_OPT ? '' : selectedMaterial,
                series: selectedSub === ALL_OPT ? '' : selectedSub,
                keyword: keyword.trim(),
              })
            }
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            {t('catalogPickerFallbackCustom')}
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* 4. 已选耗材摘要条 */}
      {selectedColor && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/6 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <ColorSwatch
              hex={selectedColor.hex}
              appearance={selectedColor.appearance}
              size="sm"
              showBadge={false}
              className="h-10 w-11"
            />
            <div className="flex min-w-0 flex-col justify-center gap-0.5">
              <div className="flex items-center gap-1.5 leading-tight">
                <span className="truncate text-sm font-semibold leading-tight">
                  {labelColorName(selectedColor.name)}
                </span>
                {selectedColor.official_code && (
                  <span className="rounded-md bg-background/80 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">
                    #{selectedColor.official_code}
                  </span>
                )}
              </div>
              <p className="flex items-center gap-1.5 truncate text-xs leading-tight text-muted-foreground">
                <BrandLogo brand={selectedColor.brand} size="xs" />
                <span className="truncate">
                  {[
                    labelBrand(selectedColor.brand),
                    labelMaterial(selectedColor.material),
                    getSubSeriesLabel(selectedColor) ? labelSeries(getSubSeriesLabel(selectedColor)) : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-muted-foreground">{selectedColor.hex}</span>
        </div>
      )}
    </div>
  );
}
