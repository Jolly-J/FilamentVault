/**
 * 文件职责：编辑单笔采购批次弹窗，基于 MotionDialog 与 shadcn Input/Select/Textarea/Label/Button 构建。
 * 所属模块：frontend/src/features/purchases
 * 依赖边界：复用 MotionDialog、AnimatedHeight、CollapsiblePresence 与 PACKAGING_OPTIONS。
 */
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ChannelLogo } from '@/components/ChannelLogo';
import { MotionDialog } from '@/components/MotionOverlays';
import { AnimatedHeight } from '@/components/MotionPrimitives';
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
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useI18n } from '@/i18n/I18nContext';
import type { CustomOption, UpdateBatchInput } from '@/types/api';
import type { PurchaseRowItem } from '@/features/purchases/PurchaseTable';
import { PACKAGING_OPTIONS } from '@/utils/bambuCatalog';

export interface PurchaseEditModalProps {
  target: PurchaseRowItem | null;
  channels: CustomOption[];
  onClose: () => void;
  onSave: (batchId: number, input: UpdateBatchInput) => void;
  onDelete?: (batchId: number) => void;
}

export function PurchaseEditModal({ target, channels, onClose, onSave, onDelete }: PurchaseEditModalProps) {
  const { t, currencySymbol, labelColorName, labelBrand, labelSeries, labelChannel, labelPackaging } = useI18n();
  const [purchaseDate, setPurchaseDate] = useState('');
  const [channel, setChannel] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [packaging, setPackaging] = useState('');
  const [unopened, setUnopened] = useState(0);
  const [opened, setOpened] = useState(0);
  const [depleted, setDepleted] = useState(0);
  const [notes, setNotes] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!target) return;
    const { batch } = target;
    setPurchaseDate(batch.purchase_date);
    setChannel(batch.channel);
    setUnitPrice(batch.unit_price === null ? '' : String(batch.unit_price));
    setPackaging(
      batch.packaging.startsWith('无盘装')
        ? '无盘装'
        : batch.packaging === '带盘装'
          ? '带盘装'
          : PACKAGING_OPTIONS[0],
    );
    setUnopened(batch.unopened_count);
    setOpened(batch.opened_count);
    setDepleted(batch.depleted_count);
    setNotes(batch.notes);
    setConfirmDelete(false);
  }, [target]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const total = unopened + opened + depleted;
    if (total <= 0) {
      toast.add({ title: t('purchaseValidMinQty'), type: 'error' });
      return;
    }

    const parsedPrice = unitPrice.trim() === '' ? null : Number(unitPrice);
    if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      toast.add({ title: t('validInvalidPrice'), type: 'error' });
      return;
    }

    onSave(target.batch.id, {
      purchase_date: purchaseDate,
      channel,
      unit_price: parsedPrice,
      packaging,
      unopened_count: unopened,
      opened_count: opened,
      depleted_count: depleted,
      notes,
    });
    onClose();
  };

  return (
    <MotionDialog
      open={target !== null}
      onClose={onClose}
      title={t('purchaseModalTitle')}
      subtitle={
        target
          ? `${labelColorName(target.spec.color_name)} · ${labelBrand(target.spec.brand)} · ${labelSeries(target.spec.series)}`
          : undefined
      }
      maxWidthClass="sm:max-w-lg"
    >
      <AnimatedHeight>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-batch-date" className="text-xs">
                {t('batchDateLabel')}
              </Label>
              <Input
                id="edit-batch-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">{t('batchChannelLabel')}</Label>
              <Select value={channel} onValueChange={setChannel}>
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
                    {channel && !channels.some((c) => c.value === channel) && (
                      <SelectItem value={channel}>
                        <ChannelLogo channel={channel} size="xs" />
                        <span className="truncate">{labelChannel(channel)}</span>
                      </SelectItem>
                    )}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-batch-price" className="text-xs">
                {t('purchaseEditPriceLabel', { symbol: currencySymbol })}
              </Label>
              <Input
                id="edit-batch-price"
                type="number"
                min={0}
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder={t('purchasePricePlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">{t('batchPackagingLabel')}</Label>
              <Select value={packaging} onValueChange={setPackaging}>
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

          <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-muted/50 p-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="edit-unopened" className="text-xs">
                {t('purchaseStateUnopened')}
              </Label>
              <Input
                id="edit-unopened"
                type="number"
                min={0}
                value={unopened}
                onChange={(e) => setUnopened(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="edit-opened" className="text-xs">
                {t('purchaseStateOpened')}
              </Label>
              <Input
                id="edit-opened"
                type="number"
                min={0}
                value={opened}
                onChange={(e) => setOpened(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="edit-depleted" className="text-xs">
                {t('purchaseStateDepleted')}
              </Label>
              <Input
                id="edit-depleted"
                type="number"
                min={0}
                value={depleted}
                onChange={(e) => setDepleted(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-batch-notes" className="text-xs">
              {t('purchaseNotesLabel')}
            </Label>
            <Textarea
              id="edit-batch-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <Separator />
          <div className="flex flex-wrap items-center justify-between gap-2">
            {onDelete && target ? (
              confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      onDelete(target.batch.id);
                      onClose();
                    }}
                  >
                    {t('purchaseDeleteSecondConfirm')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(false)}
                  >
                    {t('purchaseDeleteCancel')}
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t('purchaseDeleteBtn')}
                </Button>
              )
            ) : (
              <span />
            )}
            <div className="ml-auto flex items-center gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {t('btnCancel')}
              </Button>
              <Button type="submit">{t('btnSaveChanges')}</Button>
            </div>
          </div>
        </form>
      </AnimatedHeight>
    </MotionDialog>
  );
}
