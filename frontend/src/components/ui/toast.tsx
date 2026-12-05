/**
 * 文件职责：基于 @base-ui/react/toast 封装全站统一的 Toast 通知组件（Toaster 容器与 toast 管理器）。
 * 所属模块：frontend/src/components/ui
 * 依赖边界：纯通用 UI 原语组件，支持 success / info / warning / error / loading 五种语义类型与 actionProps 操作按钮。
 */
import * as React from 'react';
import { Toast } from '@base-ui/react/toast';
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nContext';

export type ToastType = 'success' | 'info' | 'warning' | 'error' | 'loading';

export const toast = Toast.createToastManager();

const TYPE_ICON: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />,
  info: <Info className="h-4 w-4 shrink-0 text-primary" />,
  warning: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />,
  error: <XCircle className="h-4 w-4 shrink-0 text-destructive" />,
  loading: <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />,
};

function ToastList() {
  const { toasts } = Toast.useToastManager();
  const { t } = useI18n();

  return toasts.map((item) => {
    const icon = item.type ? TYPE_ICON[item.type as ToastType] : null;
    return (
      <Toast.Root
        key={item.id}
        toast={item}
        className={cn(
          'pointer-events-auto relative flex w-full items-start gap-2.5 rounded-2xl border border-border bg-popover/95 px-4 py-3 text-popover-foreground shadow-lg backdrop-blur-md transition-[transform,opacity] duration-200 ease-out select-none',
          'data-[starting-style]:translate-y-2 data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
          'data-[ending-style]:translate-y-2 data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
          'data-[swipe-direction=down]:translate-y-[var(--toast-swipe-movement-y)] data-[swipe-direction=right]:translate-x-[var(--toast-swipe-movement-x)]',
        )}
      >
        {icon && <span className="mt-0.5">{icon}</span>}
        <Toast.Content className="flex min-w-0 flex-1 flex-col gap-0.5">
          {item.title && (
            <Toast.Title className="text-xs font-medium leading-relaxed text-foreground">
              {item.title}
            </Toast.Title>
          )}
          {item.description && (
            <Toast.Description className="text-[11px] leading-relaxed text-muted-foreground">
              {item.description}
            </Toast.Description>
          )}
        </Toast.Content>
        {item.actionProps && (
          <Toast.Action
            {...item.actionProps}
            className={cn(
              'shrink-0 self-center rounded-xl border border-border bg-background/80 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-muted',
              item.actionProps.className,
            )}
          />
        )}
        <Toast.Close
          aria-label={t('closeDialogAria')}
          className="shrink-0 self-start rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </Toast.Close>
      </Toast.Root>
    );
  });
}

/** 全局 Toast 挂载容器：桌面端右下角、移动端底部悬浮，层级高于弹窗。 */
export function Toaster() {
  return (
    <Toast.Provider toastManager={toast} timeout={3200} limit={4}>
      <Toast.Portal>
        <Toast.Viewport className="pointer-events-none fixed right-3 bottom-20 left-3 z-[100] flex flex-col gap-2 outline-none sm:top-auto sm:right-5 sm:bottom-5 sm:left-auto sm:w-full sm:max-w-sm">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
