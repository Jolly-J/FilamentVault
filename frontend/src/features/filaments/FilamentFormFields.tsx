/**
 * 文件职责：自定义耗材与编辑规格模式的规格属性表单（颜色名、色号、材质、产品系列、品牌、标称重量及备注）。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：纯受控表单组件，采购批次字段已拆分至 PurchaseBatchFields.tsx。
 */
import { BrandLogo } from '@/components/BrandLogo';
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
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/i18n/I18nContext';
import type { CustomOption } from '@/types/api';

const NONE_SERIES = '__none__';

export interface FilamentFormFieldsProps {
  colorName: string;
  onColorNameChange: (val: string) => void;
  officialCode: string;
  onOfficialCodeChange: (val: string) => void;
  material: string;
  onMaterialChange: (val: string) => void;
  series: string;
  onSeriesChange: (val: string) => void;
  brand: string;
  onBrandChange: (val: string) => void;
  nominalWeightG: number;
  onNominalWeightGChange: (val: number) => void;
  specNotes: string;
  onSpecNotesChange: (val: string) => void;
  materials: CustomOption[];
  availableSeries: CustomOption[];
  brands: CustomOption[];
}

export function FilamentFormFields({
  colorName,
  onColorNameChange,
  officialCode,
  onOfficialCodeChange,
  material,
  onMaterialChange,
  series,
  onSeriesChange,
  brand,
  onBrandChange,
  nominalWeightG,
  onNominalWeightGChange,
  specNotes,
  onSpecNotesChange,
  materials,
  availableSeries,
  brands,
}: FilamentFormFieldsProps) {
  const { t, labelMaterial, labelSeries, labelBrand } = useI18n();
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="field-color-name" className="text-xs">
            {t('formColorNameLabel')}
          </Label>
          <Input
            id="field-color-name"
            autoFocus
            value={colorName}
            onChange={(e) => onColorNameChange(e.target.value)}
            placeholder={t('formColorNamePlaceholder')}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="field-official-code" className="text-xs">
            {t('formOfficialCodeLabel')}
          </Label>
          <Input
            id="field-official-code"
            value={officialCode}
            onChange={(e) => onOfficialCodeChange(e.target.value)}
            placeholder={t('formOfficialCodePlaceholder')}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('formMaterialLabel')}</Label>
          <Select value={material} onValueChange={onMaterialChange}>
            <SelectTrigger aria-label={t('formMaterialLabel')} className="w-full">
              <SelectValue placeholder={t('formMaterialPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {materials.map((m) => (
                  <SelectItem key={m.id} value={m.value}>
                    {labelMaterial(m.value)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('formSeriesLabel')}</Label>
          <Select
            value={series || NONE_SERIES}
            onValueChange={(v) => onSeriesChange(v === NONE_SERIES ? '' : v)}
          >
            <SelectTrigger aria-label={t('formSeriesAria')} className="w-full">
              <SelectValue placeholder={t('formSeriesPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {availableSeries.map((s) => (
                  <SelectItem key={s.id} value={s.value}>
                    {labelSeries(s.value)}
                  </SelectItem>
                ))}
                <SelectItem value={NONE_SERIES}>{t('formSeriesNone')}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('formBrandLabel')}</Label>
          <Select value={brand} onValueChange={onBrandChange}>
            <SelectTrigger aria-label={t('formBrandLabel')} className="w-full">
              <SelectValue placeholder={t('formBrandPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.value}>
                    <BrandLogo brand={b.value} size="xs" />
                    <span className="truncate">{labelBrand(b.value)}</span>
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="field-nominal-weight" className="text-xs">
            {t('formWeightSpecLabel')}
          </Label>
          <Input
            id="field-nominal-weight"
            type="text"
            inputMode="numeric"
            value={nominalWeightG || ''}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '');
              onNominalWeightGChange(digits ? Number(digits) : 0);
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="field-spec-notes" className="text-xs">
          {t('formSpecNotesLabel')}
        </Label>
        <Textarea
          id="field-spec-notes"
          rows={2}
          value={specNotes}
          onChange={(e) => onSpecNotesChange(e.target.value)}
          placeholder={t('formSpecNotesPlaceholder')}
        />
      </div>
    </div>
  );
}
