/**
 * 文件职责：高危删除或重置操作使用的二次确认弹窗，基于 radix-ui AlertDialog + Motion 进出场动效。
 * 所属模块：frontend/src/components
 * 依赖边界：复用 MotionAlertDialog 与 shadcn Button，安全取消按钮默认聚焦。
 */
import { AlertTriangle } from 'lucide-react';
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';
import { MotionAlertDialog } from '@/components/MotionOverlays';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useI18n();
  return (
    <MotionAlertDialog open={open} onCancel={onCancel}>
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/12 text-destructive">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="flex flex-col gap-1.5">
          <AlertDialogPrimitive.Title className="font-heading text-base font-semibold">
            {title}
          </AlertDialogPrimitive.Title>
          <AlertDialogPrimitive.Description className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </AlertDialogPrimitive.Description>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <AlertDialogPrimitive.Cancel asChild>
          <Button variant="outline" autoFocus onClick={onCancel}>
            {t('btnCancel')}
          </Button>
        </AlertDialogPrimitive.Cancel>
        <Button variant="destructive" onClick={onConfirm}>
          {confirmLabel || t('btnConfirmDelete')}
        </Button>
      </div>
    </MotionAlertDialog>
  );
}
