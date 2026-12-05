/**
 * 文件职责：可复用的采购批次信息表单区（数量、初始状态、成交价、渠道、日期、包装与备注）。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：纯受控表单组件，供官方选取、自定义新增与补充同款采购批次三处复用。
 */
import { Minus, Plus } from 'lucide-react';
import { ChannelLogo } from '@/components/ChannelLogo';
import { Button } from '@/components/ui/button';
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
import { PACKAGING_OPTIONS } from '@/utils/bambuCatalog';

export interface PurchaseBatchFieldsProps {
  quantity: number;
  onQuantityChange: (val: number) => void;
  initialStatus: 'unopened' | 'opened';
  onInitialStatusChange: (val: 'unopened' | 'opened') => void;
  unitPrice: string;
  onUnitPriceChange: (val: string) => void;
  channel: string;
  onChannelChange: (val: string) => void;
  purchaseDate: string;
  onPurchaseDateChange: (val: string) => void;
  packaging: string;
  onPackagingChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  notesLabel?: string;
  notesPlaceholder?: string;
  channels: CustomOption[];
}

export function PurchaseBatchFields({
  quantity,
  onQuantityChange,
  initialStatus,
  onInitialStatusChange,
  unitPrice,
  onUnitPriceChange,
  channel,
  onChannelChange,
  purchaseDate,
  onPurchaseDateChange,
  packaging,
  onPackagingChange,
  notes,
  onNotesChange,
  notesLabel,
  notesPlaceholder,
  channels,
}: PurchaseBatchFieldsProps) {
  const { t, currencySymbol, labelChannel, labelPackaging } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('batchQtyLabel')}</Label>
          <div className="flex h-9 items-center justify-between rounded-4xl border border-input bg-input/30 px-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              aria-label={t('batchDecAria')}
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <span className="text-sm font-semibold">{t('unitSpoolCompact', { count: quantity })}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onQuantityChange(quantity + 1)}
              aria-label={t('batchIncAria')}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('batchInitStatusLabel')}</Label>
          <Select
            value={initialStatus}
            onValueChange={(v) => onInitialStatusChange(v as 'unopened' | 'opened')}
          >
            <SelectTrigger aria-label={t('batchInitStatusLabel')} className="w-full">
              <SelectValue placeholder={t('batchInitStatusPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="unopened">{t('batchInitUnopened')}</SelectItem>
                <SelectItem value="opened">{t('batchInitOpened')}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="field-unit-price" className="text-xs">
            {t('batchPriceLabel', { symbol: currencySymbol })}
          </Label>
          <Input
            id="field-unit-price"
            type="number"
            min={0}
            step="0.01"
            value={unitPrice}
            onChange={(e) => onUnitPriceChange(e.target.value)}
            placeholder={t('batchPricePlaceholder')}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('batchChannelLabel')}</Label>
          <Select value={channel} onValueChange={onChannelChange}>
            <SelectTrigger aria-label={t('batchChannelLabel')} className="w-full">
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

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="field-purchase-date" className="text-xs">
            {t('batchDateLabel')}
          </Label>
          <Input
            id="field-purchase-date"
            type="date"
            value={purchaseDate}
            onChange={(e) => onPurchaseDateChange(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('batchPackagingLabel')}</Label>
          <Select value={packaging} onValueChange={onPackagingChange}>
            <SelectTrigger aria-label={t('batchPackagingLabel')} className="w-full">
              <SelectValue placeholder={t('batchPackagingPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PACKAGING_OPTIONS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {labelPackaging(p)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="field-batch-notes" className="text-xs">
          {notesLabel ?? t('batchNotesLabel')}
        </Label>
        <Textarea
          id="field-batch-notes"
          rows={2}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder={notesPlaceholder ?? t('batchNotesPlaceholder')}
        />
      </div>
    </div>
  );
}
