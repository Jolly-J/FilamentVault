/**
 * 文件职责：新建/编辑五金配件档案弹窗容器，负责状态初始化、参数校验及提交至 AccessoryContext。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 MotionDialog、AnimatedHeight 与 AccessoryFormFields。
 */
import { useCallback, useEffect, useState } from 'react';
import { useAccessories } from '@/app/AccessoryContext';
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
    category: PRESET_ACCESSORY_CATEGORIES[0],
    customCategory: false,
    name: '',
    specSize: '',
    materialFinish: '',
    unit: '颗',
    quantity: '50',
    lowStockThreshold: '15',
    location: '',
    purchaseUrl: '',
    notes: '',
    recordPurchase: true,
    purchaseDate: new Date().toISOString().slice(0, 10),
    channel: defaultChannel,
    purchaseQty: '',
    totalPrice: '',
    batchNotes: '',
  };
}

export function AccessoryFormModal() {
  const { data, formState, closeFormModal, createAccessory, updateAccessory } = useAccessories();
  const { getOptionsByCategory } = useVault();
  const { t } = useI18n();

  const channels = getOptionsByCategory('channel');
  const editingItem =
    formState.mode === 'edit' ? data.items.find((i) => i.id === formState.itemId) ?? null : null;

  const [values, setValues] = useState<AccessoryFormValues>(() => buildInitialValues(''));

  useEffect(() => {
    if (formState.mode === 'closed') return;
    if (editingItem) {
      const isPreset = (PRESET_ACCESSORY_CATEGORIES as readonly string[]).includes(editingItem.category);
      setValues({
        ...buildInitialValues(channels[0]?.value ?? ''),
        category: editingItem.category,
        customCategory: !isPreset,
        name: editingItem.name,
        specSize: editingItem.spec_size,
        materialFinish: editingItem.material_finish,
        unit: editingItem.unit || '颗',
        quantity: String(editingItem.quantity),
        lowStockThreshold: String(editingItem.low_stock_threshold),
        location: editingItem.location,
        purchaseUrl: editingItem.purchase_url,
        notes: editingItem.notes,
        recordPurchase: false,
      });
    } else {
      setValues(buildInitialValues(channels[0]?.value ?? ''));
    }
  }, [formState, editingItem, channels]);

  const updateField = useCallback(
    <K extends keyof AccessoryFormValues>(key: K, value: AccessoryFormValues[K]) => {
      setValues((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const allCategories = [
    ...new Set([
      ...PRESET_ACCESSORY_CATEGORIES,
      ...data.items.map((i) => i.category).filter(Boolean),
    ]),
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

    if (formState.mode === 'edit' && editingItem) {
      void updateAccessory(editingItem.id, {
        category: values.category.trim(),
        name: values.name.trim(),
        spec_size: values.specSize.trim(),
        material_finish: values.materialFinish.trim(),
        unit: values.unit.trim() || '颗',
        quantity: parsedQty,
        low_stock_threshold: parsedThreshold,
        location: values.location.trim(),
        purchase_url: values.purchaseUrl.trim(),
        notes: values.notes.trim(),
      });
    } else {
      const pQty = Math.max(0, Math.floor(Number(values.purchaseQty || values.quantity) || 0));
      void createAccessory({
        category: values.category.trim(),
        name: values.name.trim(),
        spec_size: values.specSize.trim(),
        material_finish: values.materialFinish.trim(),
        unit: values.unit.trim() || '颗',
        quantity: parsedQty,
        low_stock_threshold: parsedThreshold,
        location: values.location.trim(),
        purchase_url: values.purchaseUrl.trim(),
        notes: values.notes.trim(),
        record_purchase: values.recordPurchase && pQty > 0,
        purchase_date: values.purchaseDate,
        channel: values.channel,
        purchase_quantity: pQty,
        total_price: parsedPrice,
        batch_notes: values.batchNotes.trim(),
      });
    }
    closeFormModal();
  };

  return (
    <MotionDialog
      open={formState.mode !== 'closed'}
      onClose={closeFormModal}
      title={formState.mode === 'edit' ? t('accFormEditTitle') : t('accFormCreateTitle')}
      maxWidthClass="sm:max-w-xl"
    >
      <AnimatedHeight>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <AccessoryFormFields
            values={values}
            isCreate={formState.mode === 'create'}
            allCategories={allCategories}
            channels={channels}
            onChange={updateField}
          />
          <Separator />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeFormModal}>
              {t('btnCancel')}
            </Button>
            <Button type="submit">
              {formState.mode === 'edit' ? t('btnSaveChanges') : t('btnSave')}
            </Button>
          </div>
        </form>
      </AnimatedHeight>
    </MotionDialog>
  );
}
