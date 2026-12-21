/**
 * 文件职责：按「第一级颜色 → 第二级材质/拓竹官方种类 → 第三级品牌与渠道」分 Tab 维护字典选项（shadcn Tabs + AnimatedHeight 生长/收缩）。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：复用 VaultContext、GlassSurface、AnimatedHeight、ColorSwatch 与 shadcn Tabs/Input/Button/Badge。
 */
import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';
import { ChannelLogo } from '@/components/ChannelLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { GlassSurface } from '@/components/GlassSurface';
import { AnimatedHeight, CollapsiblePresence } from '@/components/MotionPrimitives';
import { useCompactLayout } from '@/components/useCompactLayout';
import type { CustomOption } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useVault } from '@/app/VaultContext';
import { useI18n } from '@/i18n/I18nContext';
import { COLOR_FAMILIES } from '@/utils/colorFamily';

/** 选项列表、优先显示的值及单项渲染方法。 */
interface OptionPreviewProps {
  options: CustomOption[];
  pinned?: string;
  children: (option: CustomOption) => ReactNode;
}

/** 折叠时只渲染少量选项，当前材质和刚新增的值仍能在预览中找到。 */
function OptionPreview({ options, pinned, children }: OptionPreviewProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const limit = useCompactLayout() ? 4 : 8;
  const hasMore = options.length > limit;
  const open = hasMore && expanded;
  const preview = open ? options : options.slice(0, limit);
  if (!open && hasMore && pinned) {
    const selected = options.find((o) => o.value === pinned);
    if (selected && !preview.includes(selected)) preview[limit - 1] = selected;
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {/* 超长系列限制在面板内滚动，收起按钮始终紧跟可见区。 */}
      <div id={id} className={open ? '-m-1 flex max-h-60 basis-full flex-wrap gap-2 overflow-y-auto p-1' : 'contents'}>
        {preview.map(children)}
      </div>
      {hasMore && (
        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground"
          aria-controls={id} aria-expanded={open} onClick={() => setExpanded(!open)}>
          {open ? t('hierarchyCollapse') : t('hierarchyShowAll', { count: options.length })}
          <ChevronDown className={open ? 'rotate-180' : ''} />
        </Button>
      )}
    </div>
  );
}

/** 选项维护区默认折叠。表单草稿与选中的分类保留在面板外，收起再打开仍能继续编辑。 */
export function HierarchyCatalogCard() {
  const { getOptionsByCategory, addOption, removeOption } = useVault();
  const { t, labelColorFamily, labelMaterial, labelBrand, labelChannel } = useI18n();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('material_series');
  const [pinned, setPinned] = useState({ series: '', brand: '', channel: '' });
  const panelId = useId();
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
    <GlassSurface className="p-4 sm:p-5">
      <h2>
        <button type="button" aria-expanded={open} aria-controls={panelId}
          className="flex w-full items-center justify-between gap-3 rounded-xl text-left focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setOpen(!open)}>
          <span className="min-w-0">
            <span className="block text-base font-semibold">{t('hierarchyTitle')}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{t('hierarchySubtitle')}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-3 py-2 text-xs font-medium">
            {open ? t('hierarchyCollapse') : t('hierarchyExpand')}
            <ChevronDown className={open ? 'size-4 rotate-180' : 'size-4'} />
          </span>
        </button>
      </h2>
      <div id={panelId}>
        <CollapsiblePresence show={open}>
          <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="w-full gap-4 pt-4">
            <TabsList aria-label={t('hierarchyTitle')} className="max-w-full max-sm:w-full max-sm:group-data-horizontal/tabs:h-auto">
              <TabsTrigger className="max-sm:whitespace-normal max-sm:px-1 max-sm:text-xs" value="color">{t('hierarchyTabColor')}</TabsTrigger>
              <TabsTrigger className="max-sm:whitespace-normal max-sm:px-1 max-sm:text-xs" value="material_series">{t('hierarchyTabMatSeries')}</TabsTrigger>
              <TabsTrigger className="max-sm:whitespace-normal max-sm:px-1 max-sm:text-xs" value="brand_channel">{t('hierarchyTabBrandChannel')}</TabsTrigger>
            </TabsList>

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
                      className="flex max-w-full items-center gap-1.5 max-sm:w-full"
                    >
                      <Input
                        value={newMaterial}
                        onChange={(e) => setNewMaterial(e.target.value)}
                        placeholder={t('hierarchyNewMatPlaceholder')}
                        className="h-8 min-w-0 flex-1 text-xs sm:w-40 sm:flex-none"
                      />
                      <Button type="submit" size="sm">
                        <Plus className="h-3.5 w-3.5" />
                        {t('btnAdd')}
                      </Button>
                    </form>
                  </div>
                  <OptionPreview options={materials} pinned={selectedParentMat}>
                    {(m) => (
                      <Button
                        key={m.id}
                        type="button"
                        size="sm"
                        aria-pressed={selectedParentMat === m.value}
                        variant={selectedParentMat === m.value ? 'default' : 'outline'}
                        onClick={() => setSelectedParentMat(m.value)}
                      >
                        {labelMaterial(m.value)}
                      </Button>
                    )}
                  </OptionPreview>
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
                        setPinned((p) => ({ ...p, series: newSeries.trim() }));
                        setNewSeries('');
                      }}
                      className="flex max-w-full items-center gap-1.5 max-sm:w-full"
                    >
                      <Input
                        value={newSeries}
                        onChange={(e) => setNewSeries(e.target.value)}
                        placeholder={t('hierarchyNewSeriesPlaceholder', {
                          material: labelMaterial(selectedParentMat),
                        })}
                        className="h-8 min-w-0 flex-1 text-xs sm:w-44 sm:flex-none"
                      />
                      <Button type="submit" size="sm">
                        <Plus className="h-3.5 w-3.5" />
                        {t('btnAdd')}
                      </Button>
                    </form>
                  </div>
                  <OptionPreview key={selectedParentMat} options={seriesList} pinned={pinned.series}>
                    {(s) => (
                      <Badge key={s.id} variant="outline" className="h-auto min-h-7 max-w-full gap-1.5 px-2.5 text-xs whitespace-normal [overflow-wrap:anywhere]">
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
                    )}
                  </OptionPreview>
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
                      setPinned((p) => ({ ...p, brand: newBrand.trim() }));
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
                  <OptionPreview options={brands} pinned={pinned.brand}>
                    {(b) => (
                      <Badge key={b.id} variant="outline" className="h-auto min-h-7 max-w-full gap-1.5 px-2.5 text-xs whitespace-normal [overflow-wrap:anywhere]">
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
                    )}
                  </OptionPreview>
                </div>

                <div className="flex flex-col gap-2.5">
                  <span className="text-xs font-semibold text-muted-foreground">{t('hierarchyChannelSection')}</span>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newChannel.trim()) return;
                      addOption('channel', newChannel);
                      setPinned((p) => ({ ...p, channel: newChannel.trim() }));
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
                  <OptionPreview options={channels} pinned={pinned.channel}>
                    {(c) => (
                      <Badge key={c.id} variant="outline" className="h-auto min-h-7 max-w-full gap-1.5 px-2.5 text-xs whitespace-normal [overflow-wrap:anywhere]">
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
                    )}
                  </OptionPreview>
                </div>
              </TabsContent>
            </AnimatedHeight>
          </Tabs>
        </CollapsiblePresence>
      </div>
    </GlassSurface>
  );
}
