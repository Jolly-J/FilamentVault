/**
 * 文件职责：新建/编辑五金配件档案弹窗容器，负责状态初始化、参数校验及提交至 AccessoryContext。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 MotionDialog、AnimatedHeight 与 AccessoryFormFields。
 */
import { useCallback, useState } from 'react';
import { useAccessories } from '@/app/AccessoryContext';
import { localDate } from '@/utils/accessoryHelpers';
import { useVault } from '@/app/VaultContext';
import { MotionDialog } from '@/components/MotionOverlays';
import { AnimatedHeight } from '@/components/MotionPrimitives';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/toast';
import {
  AccessoryFormFields,
  type AccessoryFormValues,
} from '@/features/accessories/AccessoryFormFields';
import { useI18n } from '@/i18n/I18nContext';
import { PRESET_ACCESSORY_CATEGORIES } from '@/utils/accessoryHelpers';

function buildInitialValues(defaultChannel: string): AccessoryFormValues {
  return {
    category: '其他',
    customCategory: false,
    name: '',
    specSize: '',
    materialFinish: '',
    unit: '个',
    quantity: '',
    lowStockThreshold: '0',
    location: '',
    purchaseUrl: '',
    notes: '',
    recordPurchase: false,
    purchaseDate: localDate(),
    channel: defaultChannel,
    purchaseQty: '',
    totalPrice: '',
    batchNotes: '',
  };
}

/** 仅在重开或切换目标时重建草稿，避免字典和快照刷新清空用户输入。 */
export function AccessoryFormModal() {
  const { formState } = useAccessories();
  if (formState.mode === 'closed') return null;
  return <AccessoryDraft key={formState.mode === 'edit' ? formState.itemId : 'new'} />;
}

function AccessoryDraft() {
  const { data, formState, closeFormModal, createAccessory, updateAccessory } = useAccessories();
  const { getOptionsByCategory } = useVault();
  const { t } = useI18n();

  const channels = getOptionsByCategory('channel');
  const editingItem =
    formState.mode === 'edit' ? data.items.find((i) => i.id === formState.itemId) ?? null : null;

  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<AccessoryFormValues>(() => {
    const initial = buildInitialValues(channels[0]?.value ?? '');
    if (!editingItem) return initial;
    return {
      ...initial,
      category: editingItem.category,
      name: editingItem.name,
      specSize: editingItem.spec_size,
      materialFinish: editingItem.material_finish,
      unit: editingItem.unit,
      quantity: String(editingItem.quantity),
      lowStockThreshold: String(editingItem.low_stock_threshold),
      location: editingItem.location,
      purchaseUrl: editingItem.purchase_url,
      notes: editingItem.notes,
    };
  });
  const missing = formState.mode === 'edit' && !editingItem;

  const updateField = useCallback(
    <K extends keyof AccessoryFormValues>(key: K, value: AccessoryFormValues[K]) => {
      setValues((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const allCategories = [
    ...new Set([
      ...PRESET_ACCESSORY_CATEGORIES, '其他',
      ...data.items.map((i) => i.category).filter(Boolean),
    ]),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || missing || formState.mode === 'closed') return;
    const next = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'next';
    if (!values.category.trim() || !values.name.trim()) {
      toast.add({ title: t('accFormValidRequired'), type: 'error' });
      return;
    }
    const parsedQty = Math.max(0, Math.floor(Number(values.quantity) || 0));
    const parsedThreshold = Math.max(0, Math.floor(Number(values.lowStockThreshold) || 0));
    const parsedPrice = values.totalPrice.trim() === '' ? null : Number(values.totalPrice);
    if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      toast.add({ title: t('validInvalidPrice'), type: 'error' });
      return;
    }

    const item = {
      category: values.category.trim(),
      name: values.name.trim(),
      spec_size: values.specSize.trim(),
      material_finish: values.materialFinish.trim(),
      unit: values.unit,
      quantity: parsedQty,
      low_stock_threshold: parsedThreshold,
      location: values.location.trim(),
      purchase_url: values.purchaseUrl.trim(),
      notes: values.notes.trim(),
    };
    const purchased = Number(values.purchaseQty || values.quantity);
    if (values.recordPurchase && (!Number.isSafeInteger(purchased) || purchased < 1)) {
      toast.add({ title: t('purchaseValidMinQty'), type: 'error' });
      return;
    }
    setBusy(true);
    const ok = editingItem
      ? await updateAccessory(editingItem.id, item)
      : await createAccessory({
          ...item,
          record_purchase: values.recordPurchase,
          purchase_date: values.purchaseDate,
          channel: values.channel,
          purchase_quantity: purchased,
          total_price: parsedPrice,
          batch_notes: values.batchNotes.trim(),
        });
    setBusy(false);
    if (!ok) return;
    if (next && !editingItem) {
      setValues({
        ...buildInitialValues(values.channel), name: values.name, category: values.category,
        unit: values.unit, materialFinish: values.materialFinish,
      });
      requestAnimationFrame(() => document.getElementById('acc-spec')?.focus());
    } else closeFormModal();
  };

  return (
    <MotionDialog
      open
      onClose={() => { if (!busy) closeFormModal(); }}
      title={formState.mode === 'edit' ? t('accFormEditTitle') : t('accFormCreateTitle')}
      maxWidthClass="sm:max-w-xl"
    >
      <AnimatedHeight>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {missing && <p role="alert" className="text-destructive">{t('accMissing')}</p>}
          <AccessoryFormFields
            values={values}
            isCreate={formState.mode === 'create'}
            allCategories={allCategories}
            channels={channels}
            onChange={updateField}
          />
          <Separator />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={closeFormModal}>
              {t('btnCancel')}
            </Button>
            <Button type="submit" disabled={busy || missing}>
              {formState.mode === 'edit' ? t('btnSaveChanges') : t('btnSave')}
            </Button>
            {formState.mode === 'create' && (
              <Button type="submit" value="next" variant="secondary" disabled={busy}>{t('accNext')}</Button>
            )}
          </div>
        </form>
      </AnimatedHeight>
    </MotionDialog>
  );
}
