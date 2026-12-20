/**
 * 文件职责：配件表单字段分组组件（基础档案、库存阈值、收纳位置/链接及首批采购记账表单块）。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：纯受控表单子组件，复用 ChannelLogo、shadcn Input/Select/Switch/Textarea。
 */
import { ChannelLogo } from '@/components/ChannelLogo';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/i18n/I18nContext';
import type { CustomOption } from '@/types/api';
import { PRESET_ACCESSORY_UNITS } from '@/utils/accessoryHelpers';

/** 表单草稿，允许用户输入中的空字符串。 */
export interface AccessoryFormValues {
  category: string;
  customCategory: boolean;
  name: string;
  specSize: string;
  materialFinish: string;
  unit: string;
  quantity: string;
  lowStockThreshold: string;
  location: string;
  purchaseUrl: string;
  notes: string;
  recordPurchase: boolean;
  purchaseDate: string;
  channel: string;
  purchaseQty: string;
  totalPrice: string;
  batchNotes: string;
}

/** 受控字段和可用字典。 */
export interface AccessoryFormFieldsProps {
  values: AccessoryFormValues;
  isCreate: boolean;
  allCategories: string[];
  channels: CustomOption[];
  onChange: <K extends keyof AccessoryFormValues>(key: K, value: AccessoryFormValues[K]) => void;
}

/** 将补充档案和采购信息从首次录入中收起。 */
export function AccessoryFormFields({
  values,
  isCreate,
  allCategories,
  channels,
  onChange,
}: AccessoryFormFieldsProps) {
  const { t, currencySymbol, labelAccessoryCategory, labelAccessoryUnit, labelChannel } = useI18n();

  return (
    <>
      <div className="grid grid-cols-1 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="acc-name" className="text-xs">{t('accFormNameLabel')}</Label>
          <Input
            id="acc-name" required
            value={values.name}
            onChange={(e) => onChange('name', e.target.value)}
            placeholder={t('accFormNamePlaceholder')}
          />
        </div>

        {isCreate && (
          <div className="flex flex-wrap gap-1.5">
            {([
              ['accScrew', '螺丝与紧固件', '颗'],
              ['accInsert', '热熔螺母', '颗'],
              ['accMagnet', '磁铁', '颗'],
              ['accNozzle', '打印易损件', '个'],
            ] as const).map(([key, category, unit]) => (
              <button key={key} type="button" className="rounded-full border px-3 py-1.5 text-xs hover:bg-muted"
                onClick={() => {
                  onChange('category', category);
                  onChange('customCategory', false);
                  onChange('name', t(key));
                  onChange('unit', unit);
                  document.getElementById('acc-spec')?.focus();
                }}>{t(key === 'accScrew' ? 'accScrewShort' : key)}</button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-spec" className="text-xs">{t('accFormSpecLabel')}</Label>
            <Input
              id="acc-spec"
              value={values.specSize}
              onChange={(e) => onChange('specSize', e.target.value)}
              placeholder={t('accFormSpecPlaceholder')}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-qty" className="text-xs">{t('accFormQtyLabel')}</Label>
              <Input
                id="acc-qty" required max={Number.MAX_SAFE_INTEGER}
                type="number"
                min={0}
                value={values.quantity}
                onChange={(e) => onChange('quantity', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">{t('accFormUnitLabel')}</Label>
              <Select value={values.unit} onValueChange={(v) => onChange('unit', v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PRESET_ACCESSORY_UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {labelAccessoryUnit(u)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="acc-loc" className="text-xs">{t('accFormLocationLabel')}</Label>
          <Input
            id="acc-loc"
            value={values.location}
            onChange={(e) => onChange('location', e.target.value)}
            placeholder={t('accFormLocationPlaceholder')}
          />
        </div>

        <details open={!isCreate}>
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            {t('accExtra')} · {labelAccessoryCategory(values.category)}
          </summary>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs">{t('accFormCategoryLabel')}</Label>
                <button
                  type="button"
                  onClick={() => onChange('customCategory', !values.customCategory)}
                  className="text-[11px] text-primary hover:underline"
                >
                  {values.customCategory ? t('accFormCategoryPresetBtn') : t('accFormCategoryCustomBtn')}
                </button>
              </div>
              {values.customCategory ? (
                <Input
                  value={values.category}
                  onChange={(e) => onChange('category', e.target.value)}
                  placeholder={t('accFormCategoryCustomPlaceholder')}
                />
              ) : (
                <Select value={values.category} onValueChange={(v) => onChange('category', v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {allCategories.map((c) => (
                        <SelectItem key={c} value={c}>
                          {labelAccessoryCategory(c)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-mat" className="text-xs">{t('accFormMaterialLabel')}</Label>
              <Input
                id="acc-mat"
                value={values.materialFinish}
                onChange={(e) => onChange('materialFinish', e.target.value)}
                placeholder={t('accFormMaterialPlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-threshold" className="text-xs">{t('accFormThresholdLabel')}</Label>
              <Input
                id="acc-threshold"
                type="number"
                min={0}
                value={values.lowStockThreshold}
                onChange={(e) => onChange('lowStockThreshold', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-url" className="text-xs">{t('accFormUrlLabel')}</Label>
              <Input
                id="acc-url"
                value={values.purchaseUrl}
                onChange={(e) => onChange('purchaseUrl', e.target.value)}
                placeholder={t('accFormUrlPlaceholder')}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-notes" className="text-xs">{t('accFormNotesLabel')}</Label>
            <Textarea
              id="acc-notes"
              rows={2}
              value={values.notes}
              onChange={(e) => onChange('notes', e.target.value)}
              placeholder={t('accFormNotesPlaceholder')}
            />
          </div>

        </details>
      </div>
      {isCreate && (
        <div className="flex flex-col gap-3 rounded-2xl bg-muted/45 p-3.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="acc-record-purchase" className="cursor-pointer text-xs font-medium">
              {t('accFormRecordPurchase')}
            </Label>
            <Switch
              id="acc-record-purchase"
              checked={values.recordPurchase}
              onCheckedChange={(v) => onChange('recordPurchase', v)}
            />
          </div>

          {values.recordPurchase && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <Label className="text-xs">{t('accFormPurchaseDate')}</Label>
                <Input
                  type="date"
                  value={values.purchaseDate}
                  onChange={(e) => onChange('purchaseDate', e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">{t('accFormPurchaseChannel')}</Label>
                <Select value={values.channel} onValueChange={(v) => onChange('channel', v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('batchChannelPlaceholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {channels.map((c) => (
                        <SelectItem key={c.id} value={c.value}>
                          <ChannelLogo channel={c.value} size="xs" />
                          <span className="truncate">{labelChannel(c.value)}</span>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">{t('accFormPurchaseQty')}</Label>
                <Input
                  type="number"
                  min={1}
                  value={values.purchaseQty}
                  onChange={(e) => onChange('purchaseQty', e.target.value)}
                  placeholder={values.quantity || '—'}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">
                  {t('accFormTotalPrice', { symbol: currencySymbol })}
                </Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={values.totalPrice}
                  onChange={(e) => onChange('totalPrice', e.target.value)}
                  placeholder={t('purchasePricePlaceholder')}
                />
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <Label className="text-xs">{t('accFormBatchNotes')}</Label>
                <Input
                  value={values.batchNotes}
                  onChange={(e) => onChange('batchNotes', e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
