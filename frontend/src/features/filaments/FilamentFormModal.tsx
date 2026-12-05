/**
 * 文件职责：新增耗材（官方色库选取 / 自定义耗材双模式）、编辑规格及追加采购批次的三合一模态表单弹窗视图。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：组合 MotionDialog、useFilamentFormState、OfficialCatalogPicker、ColorPickerPanel、FilamentFormFields 与 PurchaseBatchFields。
 */
import { AlertTriangle, Info, PenLine, SwatchBook } from 'lucide-react';
import { motion } from 'motion/react';
import { MotionDialog } from '@/components/MotionOverlays';
import { AnimatedHeight, CollapsiblePresence } from '@/components/MotionPrimitives';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { ColorPickerPanel } from '@/features/filaments/ColorPickerPanel';
import { FilamentFormFields } from '@/features/filaments/FilamentFormFields';
import { OfficialCatalogPicker } from '@/features/filaments/OfficialCatalogPicker';
import { PurchaseBatchFields } from '@/features/filaments/PurchaseBatchFields';
import { useFilamentFormState } from '@/features/filaments/useFilamentFormState';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import { inferColorFamily, isValidHexColor } from '@/utils/colorFamily';
import { EASE_OUT_FAST, SPRING_SNAPPY } from '@/utils/motionPresets';

const WEIGHT_PRESETS = [250, 500, 1000, 2000] as const;

export function FilamentFormModal() {
  const f = useFilamentFormState();
  const { t, labelColorName, labelBrand, labelSeries } = useI18n();
  const isCustomWeight = !WEIGHT_PRESETS.includes(f.nominalWeightG as (typeof WEIGHT_PRESETS)[number]);

  const isBatchOnly = f.formState.mode === 'add_batch';
  const isEditSpecOnly = f.formState.mode === 'edit_spec';
  const isCreateOfficial = f.formState.mode === 'create' && f.createMode === 'official';
  const showCreateModeTabs = f.formState.mode === 'create' && f.hasCatalogColors;
  const title = isEditSpecOnly ? t('modalTitleEditSpec') : isBatchOnly ? t('modalTitleAddBatch') : t('modalTitleCreate');

  const headerModeSwitcher = (
    <div
      role="tablist"
      aria-label={t('modalModeAria')}
      className="inline-grid grid-cols-2 items-center gap-1 rounded-2xl border border-border/80 bg-muted/85 p-1 shadow-xs"
    >
      {(
        [
          { id: 'official', label: t('modalModeOfficial'), icon: SwatchBook },
          { id: 'custom', label: t('modalModeCustom'), icon: PenLine },
        ] as const
      ).map((tab) => {
        const Icon = tab.icon;
        const active = f.createMode === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              f.setCreateMode(tab.id);
            }}
            className={cn(
              'relative inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors sm:px-4',
              active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && (
              <motion.span
                layoutId="create-mode-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 z-0 rounded-xl bg-primary shadow-sm"
              />
            )}
            <Icon className="relative z-10 h-4 w-4 shrink-0" />
            <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );

  const matchedExistingNotice = (
    <CollapsiblePresence show={f.matchedExistingSpec !== null}>
      {f.matchedExistingSpec && (
        <div className="flex items-start gap-2 rounded-2xl border border-primary/30 bg-primary/10 px-3.5 py-2.5 text-xs text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            {t('modalMatchedExisting', {
              name: labelColorName(f.matchedExistingSpec.color_name),
              brand: labelBrand(f.matchedExistingSpec.brand),
              series: labelSeries(f.matchedExistingSpec.series || f.matchedExistingSpec.material),
            })}
          </span>
        </div>
      )}
    </CollapsiblePresence>
  );

  return (
    <MotionDialog
      open={f.formState.mode !== 'closed'}
      onClose={f.closeFormModal}
      title={title}
      headerContent={showCreateModeTabs ? headerModeSwitcher : undefined}
      subtitle={
        showCreateModeTabs
          ? undefined
          : isBatchOnly && f.editingSpec
            ? `${labelColorName(f.editingSpec.color_name)} · ${labelBrand(f.editingSpec.brand)} · ${labelSeries(f.editingSpec.series || f.editingSpec.material)}`
            : isEditSpecOnly
              ? t('modalSubtitleEdit')
              : t('modalSubtitleCreate')
      }
      maxWidthClass={isBatchOnly ? 'sm:max-w-lg' : isCreateOfficial ? 'sm:max-w-3xl' : 'sm:max-w-2xl'}
    >
      <AnimatedHeight>
        <form onSubmit={f.handleSubmit} noValidate className="flex flex-col gap-4">
          {isBatchOnly ? (
            <PurchaseBatchFields
              quantity={f.quantity}
              onQuantityChange={f.setQuantity}
              initialStatus={f.initialStatus}
              onInitialStatusChange={f.setInitialStatus}
              unitPrice={f.unitPrice}
              onUnitPriceChange={f.setUnitPrice}
              channel={f.channel}
              onChannelChange={f.setChannel}
              purchaseDate={f.purchaseDate}
              onPurchaseDateChange={f.setPurchaseDate}
              packaging={f.packaging}
              onPackagingChange={f.setPackaging}
              notes={f.batchNotes}
              onNotesChange={f.setBatchNotes}
              notesLabel={t('modalBatchNotesLabel')}
              channels={f.channels}
            />
          ) : (
            <motion.div
              key={isCreateOfficial ? 'official' : 'custom'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={EASE_OUT_FAST}
              className="flex flex-col gap-4"
            >
              {isCreateOfficial ? (
                <>
                  <OfficialCatalogPicker
                    selectedColor={f.selectedCatalogColor}
                    onSelectColor={f.handleSelectCatalogColor}
                    onSwitchToCustom={f.handleSwitchToCustom}
                  />
                  {!f.matchedExistingSpec && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-muted/35 px-3.5 py-2.5">
                      <Label htmlFor="official-nominal-weight" className="text-xs font-medium">
                        {t('modalWeightLabel')}
                      </Label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {WEIGHT_PRESETS.map((w) => (
                          <Button
                            key={w}
                            type="button"
                            size="xs"
                            variant={f.nominalWeightG === w ? 'default' : 'outline'}
                            className="h-7 rounded-lg px-2 text-xs tabular-nums"
                            onClick={() => f.setNominalWeightG(w)}
                          >
                            {w}g
                          </Button>
                        ))}
                        <label
                          htmlFor="official-nominal-weight"
                          className={cn(
                            'inline-flex h-7 cursor-text items-center gap-1 rounded-lg border px-2 text-xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40',
                            isCustomWeight
                              ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                              : 'border-input bg-background/80',
                          )}
                        >
                          <span
                            className={cn(
                              'shrink-0 text-[11px] font-medium select-none',
                              isCustomWeight ? 'text-primary' : 'text-muted-foreground',
                            )}
                          >
                            {t('modalWeightCustom')}
                          </span>
                          <input
                            id="official-nominal-weight"
                            type="text"
                            inputMode="numeric"
                            value={f.nominalWeightG || ''}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '');
                              f.setNominalWeightG(digits ? Number(digits) : 0);
                            }}
                            placeholder={t('modalWeightPlaceholder')}
                            className="w-12 bg-transparent text-right text-xs font-medium text-foreground tabular-nums outline-none placeholder:text-muted-foreground/60"
                          />
                          <span className="shrink-0 text-[11px] text-muted-foreground select-none">
                            g
                          </span>
                        </label>
                      </div>
                    </div>
                  )}
                  {matchedExistingNotice}
                  <Separator />
                  <PurchaseBatchFields
                    quantity={f.quantity}
                    onQuantityChange={f.setQuantity}
                    initialStatus={f.initialStatus}
                    onInitialStatusChange={f.setInitialStatus}
                    unitPrice={f.unitPrice}
                    onUnitPriceChange={f.setUnitPrice}
                    channel={f.channel}
                    onChannelChange={f.setChannel}
                    purchaseDate={f.purchaseDate}
                    onPurchaseDateChange={f.setPurchaseDate}
                    packaging={f.packaging}
                    onPackagingChange={f.setPackaging}
                    notes={f.batchNotes}
                    onNotesChange={f.setBatchNotes}
                    channels={f.channels}
                  />
                </>
              ) : (
                <>
                  {isEditSpecOnly && (
                    <div
                      className={cn(
                        'flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs',
                        f.editingSpecSource === 'official'
                          ? 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                          : 'border-border bg-muted/50 text-muted-foreground',
                      )}
                    >
                      {f.editingSpecSource === 'official' ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <span>
                        {f.editingSpecSource === 'official'
                          ? t('modalOfficialLockNotice')
                          : t('modalCustomSpecNotice', {
                              saved: f.editingSpecSource === 'custom_catalog' ? t('modalCustomSpecSavedSuffix') : '',
                            })}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-[204px_1fr]">
                    <ColorPickerPanel
                      colorHex={f.colorHex}
                      colorFamily={f.colorFamily}
                      appearance={f.appearance}
                      onChangeHex={(hex) => {
                        f.setColorHex(hex);
                        if (isValidHexColor(hex)) f.setColorFamily(inferColorFamily(hex, f.appearance));
                      }}
                      onChangeAppearance={(nextApp) => {
                        f.setAppearance(nextApp);
                        f.setColorFamily(inferColorFamily(f.colorHex, nextApp));
                      }}
                      onChangeFamily={f.setColorFamily}
                      onApplyPreset={(name, hex, nextApp) => {
                        if (!f.colorName.trim()) f.setColorName(name);
                        f.setColorHex(hex);
                        f.setAppearance(nextApp);
                        f.setColorFamily(inferColorFamily(hex, nextApp));
                      }}
                    />
                    <FilamentFormFields
                      colorName={f.colorName}
                      onColorNameChange={f.setColorName}
                      officialCode={f.officialCode}
                      onOfficialCodeChange={f.setOfficialCode}
                      material={f.material}
                      onMaterialChange={f.handleMaterialChange}
                      series={f.series}
                      onSeriesChange={f.handleSeriesChange}
                      brand={f.brand}
                      onBrandChange={f.setBrand}
                      nominalWeightG={f.nominalWeightG}
                      onNominalWeightGChange={f.setNominalWeightG}
                      specNotes={f.specNotes}
                      onSpecNotesChange={f.setSpecNotes}
                      materials={f.materials}
                      availableSeries={f.availableSeries}
                      brands={f.brands}
                    />
                  </div>
                  {!isEditSpecOnly && (
                    <>
                      {matchedExistingNotice}
                      <Separator />
                      <PurchaseBatchFields
                        quantity={f.quantity}
                        onQuantityChange={f.setQuantity}
                        initialStatus={f.initialStatus}
                        onInitialStatusChange={f.setInitialStatus}
                        unitPrice={f.unitPrice}
                        onUnitPriceChange={f.setUnitPrice}
                        channel={f.channel}
                        onChannelChange={f.setChannel}
                        purchaseDate={f.purchaseDate}
                        onPurchaseDateChange={f.setPurchaseDate}
                        packaging={f.packaging}
                        onPackagingChange={f.setPackaging}
                        notes={f.batchNotes}
                        onNotesChange={f.setBatchNotes}
                        channels={f.channels}
                      />
                    </>
                  )}
                </>
              )}
            </motion.div>
          )}

          <Separator />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {f.formState.mode === 'create' && !isCreateOfficial && f.backendConnected && (
              <div
                className="flex items-center gap-2"
                title={t('modalSaveToCustomCatalogTip')}
              >
                <Switch
                  id="toggle-save-catalog"
                  size="sm"
                  checked={f.saveToCatalog}
                  onCheckedChange={f.setSaveToCatalog}
                />
                <Label
                  htmlFor="toggle-save-catalog"
                  className="cursor-pointer text-xs font-medium text-muted-foreground select-none"
                >
                  {t('modalSaveToCustomCatalog')}
                </Label>
              </div>
            )}
            <div className="ml-auto flex items-center gap-2">
              <Button type="button" variant="outline" onClick={f.closeFormModal}>
                {t('btnCancel')}
              </Button>
              <Button type="submit">{f.matchedExistingSpec ? t('modalSubmitAppend') : t('btnSave')}</Button>
            </div>
          </div>
        </form>
      </AnimatedHeight>
    </MotionDialog>
  );
}
