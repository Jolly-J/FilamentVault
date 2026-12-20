/**
 * 文件职责：配件快捷领用扣减与盘点设值弹窗，支持高频 -1/-2/-4/-10/+10 增量以及直接指定当前库存。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：复用 MotionDialog、Button、Input 与 useAccessories。
 */
import { useEffect, useState } from 'react';
import { MotionDialog } from '@/components/MotionOverlays';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAccessories } from '@/app/AccessoryContext';
import { accessoryHeading } from '@/utils/accessoryHelpers';
import { useI18n } from '@/i18n/I18nContext';

const QUICK_DELTAS = [-1, -2, -4, -10, 10] as const;

/** 查看目标配件并进行领用或盘点。 */
export function AccessoryStockAdjuster() {
  const { data, adjustItemId, closeAdjustModal, adjustStock } = useAccessories();
  const { t, labelAccessoryUnit } = useI18n();
  const [targetQty, setTargetQty] = useState('');

  const item = data.items.find((i) => i.id === adjustItemId) ?? null;

  useEffect(() => {
    if (item) setTargetQty(String(item.quantity));
  }, [item]);

  const unitLabel = item ? labelAccessoryUnit(item.unit) : '';

  const handleSetExact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    const parsed = Math.max(0, Math.floor(Number(targetQty) || 0));
    void adjustStock(item.id, { mode: 'set', quantity: parsed });
    closeAdjustModal();
  };

  return (
    <MotionDialog
      open={item !== null}
      onClose={closeAdjustModal}
      title={t('accAdjustTitle')}
      subtitle={item ? accessoryHeading(item).label : undefined}
      maxWidthClass="sm:max-w-sm"
    >
      {item && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm font-medium">
            {t('accAdjustCurrent', { qty: item.quantity, unit: unitLabel })}
          </div>

          <div className="flex flex-col gap-2">
            <Label className="text-xs text-muted-foreground">{t('accAdjustQuickLabel')}</Label>
            <div className="grid grid-cols-5 gap-1.5">
              {QUICK_DELTAS.map((delta) => (
                <Button
                  key={delta}
                  type="button"
                  size="sm"
                  variant={delta > 0 ? 'secondary' : 'outline'}
                  disabled={delta < 0 && item.quantity <= 0}
                  onClick={() => {
                    void adjustStock(item.id, { mode: 'delta', delta });
                  }}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          <form onSubmit={handleSetExact} className="flex flex-col gap-2">
            <Label htmlFor="acc-exact-qty" className="text-xs text-muted-foreground">
              {t('accAdjustSetLabel')}
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="acc-exact-qty"
                type="number"
                min={0}
                value={targetQty}
                onChange={(e) => setTargetQty(e.target.value)}
                placeholder={t('accAdjustSetPlaceholder')}
              />
              <Button type="submit" className="shrink-0">
                {t('accAdjustApplySet')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </MotionDialog>
  );
}
