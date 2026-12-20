/**
 * 文件职责：设置页官方及自定义品牌色库浏览与维护子面板（支持按品牌筛选、搜索、手工新增自定义色、隐藏/删除）。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：复用 BrandLogo、ColorSwatch、catalogApi 与 VaultContext。
 */
import { useMemo, useState } from 'react';
import { Eye, EyeOff, Plus, Search, Trash2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { Badge } from '@/components/ui/badge';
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
import { useVault } from '@/app/VaultContext';
import { getSearchableAliases } from '@/i18n/labelMaps';
import { useI18n } from '@/i18n/I18nContext';
import {
  createCustomCatalogColorApi,
  deleteOrHideCatalogColorApi,
  updateCatalogColorApi,
} from '@/services/catalogApi';
import type { ColorAppearance } from '@/types/api';
import type { CatalogState } from '@/types/catalog';

/** 色库浏览器所需的当前快照和更新回调。 */
interface CatalogColorBrowserProps {
  state: CatalogState;
  onStateChange: (next: CatalogState) => void;
}

/** 浏览色库并维护自定义颜色及可见性。 */
export function CatalogColorBrowser({ state, onStateChange }: CatalogColorBrowserProps) {
  const { reloadCatalog, reloadVault, showToast } = useVault();
  const { t, labelBrand, labelMaterial, labelSeries, labelColorName, labelAppearance } = useI18n();
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [keyword, setKeyword] = useState('');
  const [showHidden, setShowHidden] = useState(false);

  const [newBrand, setNewBrand] = useState(state.summaries[0]?.brand ?? 'R3D');
  const [newMaterial, setNewMaterial] = useState('PLA');
  const [newSeries, setNewSeries] = useState('');
  const [newName, setNewName] = useState('');
  const [newHex, setNewHex] = useState('#3B82F6');
  const [newAppearance, setNewAppearance] = useState<ColorAppearance>('solid');
  const [saving, setSaving] = useState(false);

  const visibleColors = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return state.colors.filter((c) => {
      if (!showHidden && (c.hidden || c.deprecated)) return false;
      if (selectedSlug !== 'all' && c.brand_slug !== selectedSlug) return false;
      if (!kw) return true;
      return (
        c.name.toLowerCase().includes(kw) ||
        getSearchableAliases(c.material).toLowerCase().includes(kw) ||
        c.series.toLowerCase().includes(kw) ||
        c.finish.toLowerCase().includes(kw) ||
        c.official_code.toLowerCase().includes(kw)
      );
    });
  }, [state.colors, selectedSlug, keyword, showHidden]);

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrand.trim() || !newMaterial.trim() || !newName.trim()) {
      showToast(t('browserToastFillRequired'), 'warning');
      return;
    }
    setSaving(true);
    try {
      await createCustomCatalogColorApi({
        brand: newBrand.trim(),
        material: newMaterial.trim(),
        series: newSeries.trim(),
        name: newName.trim(),
        hex: newHex.trim(),
        appearance: newAppearance,
      });
      await Promise.all([reloadCatalog(), reloadVault()]);
      const addedName = newName.trim();
      setNewName('');
      setNewSeries('');
      showToast(t('browserToastAdded', { name: addedName }), 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('browserToastAddErr'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHidden = async (id: number, currentlyHidden: boolean) => {
    try {
      const next = await updateCatalogColorApi(id, { hidden: !currentlyHidden });
      onStateChange(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('browserToastRestoreErr'), 'error');
    }
  };

  const handleDeleteOrHide = async (id: number, isCustom: boolean) => {
    try {
      const next = await deleteOrHideCatalogColorApi(id);
      onStateChange(next);
      showToast(isCustom ? t('browserToastDeletedCustom') : t('browserToastHiddenOfficial'), 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('browserToastOpErr'), 'error');
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background/55 p-3.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="xs"
          variant={selectedSlug === 'all' ? 'default' : 'outline'}
          onClick={() => setSelectedSlug('all')}
        >
          {t('browserAllBrands', { count: state.colors.filter((c) => !c.hidden && !c.deprecated).length })}
        </Button>
        {state.summaries.map((sum) => (
          <Button
            key={sum.brand_slug}
            type="button"
            size="xs"
            variant={selectedSlug === sum.brand_slug ? 'default' : 'outline'}
            onClick={() => setSelectedSlug(sum.brand_slug)}
            className="gap-1.5"
          >
            <BrandLogo brand={sum.brand} size="xs" />
            <span>{labelBrand(sum.brand)}</span>
            <span className="opacity-70">{sum.visible_count}</span>
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={t('browserSearchPlaceholder')}
            className="h-8 pl-8 text-xs"
          />
        </div>
        <Button
          type="button"
          size="xs"
          variant={showHidden ? 'secondary' : 'outline'}
          onClick={() => setShowHidden((v) => !v)}
        >
          {showHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {showHidden ? t('browserShowHidden') : t('browserShowVisible')}
        </Button>
      </div>

      {/* 手工添加自定义品牌颜色（source=custom，官方同步绝不覆盖） */}
      <form
        onSubmit={(e) => void handleAddCustom(e)}
        className="grid grid-cols-2 gap-2 rounded-xl border border-dashed border-border bg-card/60 p-2.5 sm:grid-cols-6"
      >
        <Input
          value={newBrand}
          onChange={(e) => setNewBrand(e.target.value)}
          placeholder={t('browserNewBrandPlaceholder')}
          className="h-8 text-xs"
        />
        <Input
          value={newMaterial}
          onChange={(e) => setNewMaterial(e.target.value)}
          placeholder={t('browserNewMatPlaceholder')}
          className="h-8 text-xs"
        />
        <Input
          value={newSeries}
          onChange={(e) => setNewSeries(e.target.value)}
          placeholder={t('browserNewSeriesPlaceholder')}
          className="h-8 text-xs"
        />
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={t('browserNewNamePlaceholder')}
          className="h-8 text-xs"
        />
        <div className="flex min-w-0 items-center gap-1.5">
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(newHex) ? newHex : '#3B82F6'}
            onChange={(e) => setNewHex(e.target.value.toUpperCase())}
            className="h-8 w-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0"
          />
          <Select value={newAppearance} onValueChange={(value) => setNewAppearance(value as ColorAppearance)}>
            <SelectTrigger size="sm" aria-label={t('browserNewAppearanceAria')} className="min-w-0 flex-1 px-2 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {(['solid', 'matte', 'transparent', 'silk'] as const).map((appearance) => (
                  <SelectItem key={appearance} value={appearance}>
                    {labelAppearance(appearance)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" size="sm" disabled={saving} className="h-8">
          <Plus className="h-3.5 w-3.5" />
          {t('browserAddCustomBtn')}
        </Button>
      </form>

      <div className="grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
        {visibleColors.slice(0, 120).map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/85 px-2.5 py-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              <ColorSwatch hex={c.hex} appearance={c.appearance} size="xs" showBadge={false} />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate font-medium">{labelColorName(c.name)}</span>
                  {c.source === 'custom' && <Badge variant="secondary">{t('browserBadgeCustom')}</Badge>}
                  {c.user_overridden && <Badge variant="outline">{t('browserBadgeOverridden')}</Badge>}
                  {c.hidden && <Badge variant="outline">{t('browserBadgeHidden')}</Badge>}
                </div>
                <p className="truncate text-[11px] text-muted-foreground">
                  {labelBrand(c.brand)} · {labelMaterial(c.material)}
                  {c.finish || c.series ? ` · ${labelSeries(c.finish || c.series)}` : ''}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {c.source === 'official' && c.hidden ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => void handleToggleHidden(c.id, true)}
                >
                  {t('browserRestoreBtn')}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={c.source === 'custom' ? t('browserDeleteCustomAria') : t('browserHideOfficialAria')}
                  onClick={() => void handleDeleteOrHide(c.id, c.source === 'custom')}
                >
                  {c.source === 'custom' ? (
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      {visibleColors.length > 120 && (
        <p className="text-[11px] text-muted-foreground">
          {t('browserMatchSummary', { count: visibleColors.length })}
        </p>
      )}
    </div>
  );
}
