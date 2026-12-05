/**
 * 文件职责：自定义耗材与编辑规格左侧的颜色配置面板（大色块预览、拾色器、HEX、色系与质感/透明属性）。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 ColorSwatch、CollapsiblePresence、shadcn Input/Select/Button 与 utils/colorFamily。
 */
import { ColorSwatch } from '@/components/ColorSwatch';
import { CollapsiblePresence } from '@/components/MotionPrimitives';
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
import { useI18n } from '@/i18n/I18nContext';
import type { ColorAppearance } from '@/types/api';
import { TRANSPARENT_COLOR_PRESETS } from '@/utils/bambuCatalog';
import { COLOR_FAMILIES } from '@/utils/colorFamily';

export interface ColorPickerPanelProps {
  colorHex: string;
  colorFamily: string;
  appearance: ColorAppearance;
  onChangeHex: (hex: string) => void;
  onChangeAppearance: (appearance: ColorAppearance) => void;
  onChangeFamily: (family: string) => void;
  onApplyPreset: (name: string, hex: string, appearance: ColorAppearance) => void;
}

const APPEARANCE_KEYS: ColorAppearance[] = ['solid', 'matte', 'transparent', 'silk', 'multicolor'];

export function ColorPickerPanel({
  colorHex,
  colorFamily,
  appearance,
  onChangeHex,
  onChangeAppearance,
  onChangeFamily,
  onApplyPreset,
}: ColorPickerPanelProps) {
  const { t, labelColorFamily, labelAppearance, labelColorName } = useI18n();
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3.5 sm:flex-col sm:items-start">
        <ColorSwatch hex={colorHex} appearance={appearance} size="lg" />
        <div className="flex flex-1 flex-col gap-2 sm:w-full">
          <div className="flex items-center gap-2">
            {/* 保留系统原生拾色器作为纯颜色选择触发块，并通过 focus-within 完整呈现焦点环 */}
            <label className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-input shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
              <input
                type="color"
                aria-label={t('pickerColorAria')}
                value={/^#[0-9a-fA-F]{6}$/.test(colorHex) ? colorHex : '#94AA86'}
                onChange={(e) => onChangeHex(e.target.value.toUpperCase())}
                className="absolute inset-0 h-14 w-14 -translate-x-2 -translate-y-2 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
            <Input
              type="text"
              aria-label={t('pickerHexAria')}
              value={colorHex}
              onChange={(e) => onChangeHex(e.target.value.toUpperCase())}
              placeholder="#94AA86"
              maxLength={7}
              className="font-mono text-xs uppercase"
            />
          </div>

          <Select value={colorFamily} onValueChange={onChangeFamily}>
            <SelectTrigger aria-label={t('pickerFamilyAria')} className="w-full">
              <SelectValue placeholder={t('pickerFamilyPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {COLOR_FAMILIES.map((f) => (
                  <SelectItem key={f.name} value={f.name}>
                    {labelColorFamily(f.name)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{t('pickerAppearanceTitle')}</p>
        <div className="flex flex-wrap gap-1.5">
          {APPEARANCE_KEYS.map((val) => (
            <Button
              key={val}
              type="button"
              size="xs"
              variant={appearance === val ? 'default' : 'outline'}
              onClick={() => onChangeAppearance(val)}
            >
              {labelAppearance(val)}
            </Button>
          ))}
        </div>
      </div>

      <CollapsiblePresence show={appearance === 'transparent'}>
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{t('pickerQuickTransparentTitle')}</p>
          <div className="flex flex-wrap gap-1.5">
            {TRANSPARENT_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                title={labelColorName(preset.name)}
                onClick={() => onApplyPreset(labelColorName(preset.name), preset.hex, preset.appearance)}
                className="rounded-lg p-0.5 ring-1 ring-border transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ColorSwatch
                  hex={preset.hex}
                  appearance="transparent"
                  size="xs"
                  showBadge={false}
                />
              </button>
            ))}
          </div>
        </div>
      </CollapsiblePresence>
    </div>
  );
}
