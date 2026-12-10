/**
 * 文件职责：配件补货入库弹窗与历史采购记录编辑弹窗（支持实时折算单价预览）。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 MotionDialog、ChannelLogo、useAccessories 与 useVault。
 */
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { ChannelLogo } from '@/components/ChannelLogo';
import { MotionDialog } from '@/components/MotionOverlays';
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

export function AccessoryRestockModal() {
  const {
    data,
    restockItemId,
    closeRestockModal,
    editingBatch,
    closeEditBatchModal,
    addRestockBatch,
    updateAccessoryBatch,
    deleteAccessoryBatch,
  } = useAccessories();
  const { getOptionsByCategory } = useVault();
  const { t, currencySymbol, formatPrice, labelChannel, labelAccessoryUnit } = useI18n();

  const channels = getOptionsByCategory('channel');
  const isEditing = editingBatch !== null;
  const targetItem = isEditing
    ? data.items.find((i) => i.id === editingBatch.item_id) ?? null
    : data.items.find((i) => i.id === restockItemId) ?? null;

  const isOpen = targetItem !== null && (restockItemId !== null || editingBatch !== null);

  const [purchaseDate, setPurchaseDate] = useState('');
  const [channel, setChannel] = useState('');
  const [quantity, setQuantity] = useState('50');
  const [totalPrice, setTotalPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingBatch) {
      setPurchaseDate(editingBatch.purchase_date);
      setChannel(editingBatch.channel);
      setQuantity(String(editingBatch.quantity));
      setTotalPrice(editingBatch.total_price === null ? '' : String(editingBatch.total_price));
      setNotes(editingBatch.notes);
      setConfirmDelete(false);
    } else {
      setPurchaseDate(new Date().toISOString().slice(0, 10));
      setChannel(channels[0]?.value ?? '');
      setQuantity('50');
      setTotalPrice('');
      setNotes('');
      setConfirmDelete(false);
    }
  }, [isOpen, editingBatch, channels]);

  const handleClose = () => {
    closeRestockModal();
    closeEditBatchModal();
  };

  const qtyNum = Math.max(0, Math.floor(Number(quantity) || 0));
  const priceNum = totalPrice.trim() === '' ? null : Number(totalPrice);
  const unitPreview =
    priceNum !== null && !Number.isNaN(priceNum) && priceNum >= 0 && qtyNum > 0
      ? priceNum / qtyNum
      : null;

  const unitLabel = targetItem ? labelAccessoryUnit(targetItem.unit) : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetItem) return;
    if (qtyNum < 1) {
      toast.add({ title: t('purchaseValidMinQty'), type: 'error' });
      return;
    }
    if (priceNum !== null && (Number.isNaN(priceNum) || priceNum < 0)) {
      toast.add({ title: t('validInvalidPrice'), type: 'error' });
      return;
    }

    if (editingBatch) {
      void updateAccessoryBatch(editingBatch.id, {
        purchase_date: purchaseDate,
        channel,
        quantity: qtyNum,
        total_price: priceNum,
        notes: notes.trim(),
      });
    } else {
      void addRestockBatch({
        item_id: targetItem.id,
        purchase_date: purchaseDate,
        channel,
        quantity: qtyNum,
        total_price: priceNum,
        notes: notes.trim(),
      });
    }
    handleClose();
  };

  return (
    <MotionDialog
      open={isOpen}
      onClose={handleClose}
      title={isEditing ? t('accEditBatchTitle') : t('accRestockTitle')}
      subtitle={
        targetItem
          ? `${targetItem.spec_size ? `${targetItem.spec_size} · ` : ''}${targetItem.name}`
          : undefined
      }
      maxWidthClass="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <p className="rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          {isEditing ? t('accEditBatchHint') : t('accRestockSubHint')}
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">{t('accFormPurchaseDate')}</Label>
            <Input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">{t('accFormPurchaseChannel')}</Label>
            <Select value={channel} onValueChange={setChannel}>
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
            <Label className="text-xs">{t('accRestockQtyLabel', { unit: unitLabel })}</Label>
            <Input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">
              {t('accRestockTotalPriceLabel', { symbol: currencySymbol })}
            </Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={totalPrice}
              onChange={(e) => setTotalPrice(e.target.value)}
              placeholder={t('purchasePricePlaceholder')}
            />
          </div>
        </div>

        {unitPreview !== null && (
          <p className="text-xs font-medium text-primary">
            {t('accRestockUnitPricePreview', {
              price: formatPrice(unitPreview),
              unit: unitLabel,
            })}
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">{t('accFormBatchNotes')}</Label>
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <Separator />
        <div className="flex flex-wrap items-center justify-between gap-2">
          {isEditing && editingBatch ? (
            confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    void deleteAccessoryBatch(editingBatch.id);
                    handleClose();
                  }}
                >
                  {t('accBatchDeleteSecondConfirm')}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  {t('btnCancel')}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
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
            <Button type="button" variant="outline" onClick={handleClose}>
              {t('btnCancel')}
            </Button>
            <Button type="submit">{isEditing ? t('btnSaveChanges') : t('accQuickRestock')}</Button>
          </div>
        </div>
      </form>
    </MotionDialog>
  );
}
