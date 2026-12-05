/**
 * 文件职责：按「第一级颜色 → 第二级材质/拓竹官方种类 → 第三级品牌与渠道」分 Tab 维护字典选项（shadcn Tabs + AnimatedHeight 生长/收缩）。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：复用 VaultContext、GlassSurface、AnimatedHeight、ColorSwatch 与 shadcn Tabs/Input/Button/Badge。
 */
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { ChannelLogo } from '@/components/ChannelLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { GlassSurface } from '@/components/GlassSurface';
import { AnimatedHeight } from '@/components/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useVault } from '@/app/VaultContext';
import { useI18n } from '@/i18n/I18nContext';
import { COLOR_FAMILIES } from '@/utils/colorFamily';

export function HierarchyCatalogCard() {
  const { getOptionsByCategory, addOption, removeOption } = useVault();
  const { t, labelColorFamily, labelMaterial, labelBrand, labelChannel } = useI18n();
  const [selectedParentMat, setSelectedParentMat] = useState('PLA');
  const [newMaterial, setNewMaterial] = useState('');
  const [newSeries, setNewSeries] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newChannel, setNewChannel] = useState('');

  const materials = getOptionsByCategory('material');
  const seriesList = getOptionsByCategory('series', selectedParentMat);
  const brands = getOptionsByCategory('brand');
  const channels = getOptionsByCategory('channel');

  return (
    <GlassSurface className="flex flex-col gap-4 p-5">
      <Tabs defaultValue="material_series" className="w-full gap-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">{t('hierarchyTitle')}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t('hierarchySubtitle')}
            </p>
          </div>
          <TabsList>
            <TabsTrigger value="color">{t('hierarchyTabColor')}</TabsTrigger>
            <TabsTrigger value="material_series">{t('hierarchyTabMatSeries')}</TabsTrigger>
            <TabsTrigger value="brand_channel">{t('hierarchyTabBrandChannel')}</TabsTrigger>
          </TabsList>
        </div>

        {/* 高度容器：随 Tab 切换平滑生长与收缩 */}
        <AnimatedHeight>
          <TabsContent value="color">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
              {COLOR_FAMILIES.map((f) => (
                <div
                  key={f.name}
                  className="flex items-center gap-2 rounded-xl border border-border bg-background/50 p-2.5 text-xs font-medium"
                >
                  <ColorSwatch
                    hex={f.swatchHex}
                    appearance={f.isTransparent ? 'transparent' : 'solid'}
                    size="xs"
                    showBadge={false}
                  />
                  <span className="truncate">{labelColorFamily(f.name)}</span>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="material_series" className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t('hierarchyMatSection')}
                </span>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newMaterial.trim()) return;
                    addOption('material', newMaterial);
                    setSelectedParentMat(newMaterial.trim());
                    setNewMaterial('');
                  }}
                  className="flex items-center gap-1.5"
                >
                  <Input
                    value={newMaterial}
                    onChange={(e) => setNewMaterial(e.target.value)}
                    placeholder={t('hierarchyNewMatPlaceholder')}
                    className="h-8 w-40 text-xs"
                  />
                  <Button type="submit" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    {t('btnAdd')}
                  </Button>
                </form>
              </div>
              <div className="flex flex-wrap gap-2">
                {materials.map((m) => (
                  <Button
                    key={m.id}
                    type="button"
                    size="sm"
                    variant={selectedParentMat === m.value ? 'default' : 'outline'}
                    onClick={() => setSelectedParentMat(m.value)}
                  >
                    {labelMaterial(m.value)}
                  </Button>
                ))}
              </div>
            </div>

            <Separator />

            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t('hierarchySeriesSection', {
                    material: labelMaterial(selectedParentMat),
                    count: seriesList.length,
                  })}
                </span>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newSeries.trim()) return;
                    addOption('series', newSeries, selectedParentMat);
                    setNewSeries('');
                  }}
                  className="flex items-center gap-1.5"
                >
                  <Input
                    value={newSeries}
                    onChange={(e) => setNewSeries(e.target.value)}
                    placeholder={t('hierarchyNewSeriesPlaceholder', {
                      material: labelMaterial(selectedParentMat),
                    })}
                    className="h-8 w-44 text-xs"
                  />
                  <Button type="submit" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    {t('btnAdd')}
                  </Button>
                </form>
              </div>
              <div className="flex flex-wrap gap-2">
                {seriesList.map((s) => (
                  <Badge key={s.id} variant="outline" className="h-7 gap-1.5 px-2.5 text-xs">
                    {s.value}
                    <button
                      type="button"
                      aria-label={t('hierarchyRemoveAria', { value: s.value })}
                      onClick={() => removeOption(s.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="brand_channel" className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-semibold text-muted-foreground">{t('hierarchyBrandSection')}</span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newBrand.trim()) return;
                  addOption('brand', newBrand);
                  setNewBrand('');
                }}
                className="flex gap-1.5"
              >
                <Input
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value)}
                  placeholder={t('hierarchyNewBrandPlaceholder')}
                  className="h-8 flex-1 text-xs"
                />
                <Button type="submit" size="sm">
                  {t('btnAdd')}
                </Button>
              </form>
              <div className="flex flex-wrap gap-2">
                {brands.map((b) => (
                  <Badge key={b.id} variant="outline" className="h-7 gap-1.5 px-2.5 text-xs">
                    {labelBrand(b.value)}
                    <button
                      type="button"
                      aria-label={t('hierarchyRemoveAria', { value: labelBrand(b.value) })}
                      onClick={() => removeOption(b.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-semibold text-muted-foreground">{t('hierarchyChannelSection')}</span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newChannel.trim()) return;
                  addOption('channel', newChannel);
                  setNewChannel('');
                }}
                className="flex gap-1.5"
              >
                <Input
                  value={newChannel}
                  onChange={(e) => setNewChannel(e.target.value)}
                  placeholder={t('hierarchyNewChannelPlaceholder')}
                  className="h-8 flex-1 text-xs"
                />
                <Button type="submit" size="sm">
                  {t('btnAdd')}
                </Button>
              </form>
              <div className="flex flex-wrap gap-2">
                {channels.map((c) => (
                  <Badge key={c.id} variant="outline" className="h-7 gap-1.5 px-2.5 text-xs">
                    <ChannelLogo channel={c.value} size="xs" />
                    {labelChannel(c.value)}
                    <button
                      type="button"
                      aria-label={t('hierarchyRemoveAria', { value: labelChannel(c.value) })}
                      onClick={() => removeOption(c.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </TabsContent>
        </AnimatedHeight>
      </Tabs>
    </GlassSurface>
  );
}
