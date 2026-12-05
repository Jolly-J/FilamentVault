/**
 * 文件职责：封装基于 radix-ui（与 Select 同源）+ Motion 的弹窗（MotionDialog）、右侧抽屉（MotionSheet）与高危确认弹窗（MotionAlertDialog）。
 * 所属模块：frontend/src/components
 * 依赖边界：组合 radix-ui Dialog/AlertDialog 原语与 motion/react，彻底消除跨库浮层嵌套时的外点误关闭冲突。
 */
import type { ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertDialog as AlertDialogPrimitive, Dialog as DialogPrimitive } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import { EASE_OUT_FAST, SPRING_GENTLE, SPRING_HEIGHT } from '@/utils/motionPresets';

/** 标准 Tailwind 弹窗宽度档位到像素值的映射，供 Motion 对 maxWidth 进行平滑弹簧插值。 */
const DIALOG_MAX_WIDTH_PX: Record<string, number> = {
  'max-w-sm': 384,
  'sm:max-w-sm': 384,
  'max-w-md': 448,
  'sm:max-w-md': 448,
  'max-w-lg': 512,
  'sm:max-w-lg': 512,
  'max-w-xl': 576,
  'sm:max-w-xl': 576,
  'max-w-2xl': 672,
  'sm:max-w-2xl': 672,
  'max-w-3xl': 768,
  'sm:max-w-3xl': 768,
  'max-w-4xl': 896,
  'sm:max-w-4xl': 896,
};

export interface MotionDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** 自定义顶部栏左侧内容；传入时隐藏默认可见标题/副标题，并保留 sr-only 标题以满足无障碍语义。 */
  headerContent?: ReactNode;
  maxWidthClass?: string;
  /** 可选直接指定最大宽度像素值，优先级高于 maxWidthClass 映射。 */
  maxWidthPx?: number;
  children: ReactNode;
}

/** 居中模态弹窗：遮罩渐变 + 轻微弹簧缩放进场，并支持宽幅切换时的平滑弹簧生长与收缩。 */
export function MotionDialog({
  open,
  onClose,
  title,
  subtitle,
  headerContent,
  maxWidthClass = 'sm:max-w-3xl',
  maxWidthPx,
  children,
}: MotionDialogProps) {
  const { t } = useI18n();
  const resolvedMaxWidthPx = maxWidthPx ?? DIALOG_MAX_WIDTH_PX[maxWidthClass];

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={EASE_OUT_FAST}
                style={{ willChange: 'opacity' }}
                className="fixed inset-0 z-50 bg-black/45"
              />
            </DialogPrimitive.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
              <DialogPrimitive.Content
                asChild
                forceMount
                {...(!headerContent && subtitle ? {} : { 'aria-describedby': undefined })}
              >
                {/* 居中交给外层静态 flex 容器，运动节点仅承载纯 GPU scale/y/opacity 与同态切宽过渡 */}
                <motion.div
                  initial={{
                    opacity: 0,
                    scale: 0.95,
                    y: 14,
                    ...(resolvedMaxWidthPx !== undefined ? { maxWidth: resolvedMaxWidthPx } : {}),
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    ...(resolvedMaxWidthPx !== undefined ? { maxWidth: resolvedMaxWidthPx } : {}),
                    transition: { default: SPRING_GENTLE, maxWidth: SPRING_HEIGHT },
                  }}
                  exit={{ opacity: 0, scale: 0.96, y: 8, transition: EASE_OUT_FAST }}
                  style={{ willChange: 'transform, opacity' }}
                  className={cn(
                    'modal-surface-elevated pointer-events-auto flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-3xl text-sm text-popover-foreground outline-none',
                    resolvedMaxWidthPx === undefined && maxWidthClass,
                  )}
                >
                <header
                  className={cn(
                    'flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 sm:px-6',
                    headerContent ? 'py-3.5' : 'py-4',
                  )}
                >
                  {headerContent ? (
                    <>
                      <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
                      <div className="min-w-0 flex-1">{headerContent}</div>
                    </>
                  ) : (
                    <div className="min-w-0">
                      <DialogPrimitive.Title className="font-heading truncate text-lg font-semibold tracking-tight">
                        {title}
                      </DialogPrimitive.Title>
                      {subtitle && (
                        <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-muted-foreground">
                          {subtitle}
                        </DialogPrimitive.Description>
                      )}
                    </div>
                  )}
                  <DialogPrimitive.Close asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={t('closeDialogAria')}>
                      <XIcon />
                    </Button>
                  </DialogPrimitive.Close>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6 sm:px-6 sm:pt-5 sm:pb-6">
                  {children}
                </div>
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export interface MotionSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** 详情侧边抽屉：桌面右侧滑入滑出，带轻微弹簧回弹衔接。 */
export function MotionSheet({ open, onClose, title, subtitle, children }: MotionSheetProps) {
  const { t } = useI18n();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={EASE_OUT_FAST}
                style={{ willChange: 'opacity' }}
                className="fixed inset-0 z-50 bg-black/45"
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              forceMount
              {...(subtitle ? {} : { 'aria-describedby': undefined })}
            >
              <motion.div
                initial={{ opacity: 0, x: 48 }}
                animate={{ opacity: 1, x: 0, transition: SPRING_GENTLE }}
                exit={{ opacity: 0, x: 40, transition: EASE_OUT_FAST }}
                style={{ willChange: 'transform, opacity' }}
                className="modal-surface-elevated fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col overflow-hidden border-l border-border text-sm text-popover-foreground outline-none sm:max-w-[480px] sm:rounded-l-3xl"
              >
                <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <DialogPrimitive.Title className="font-heading truncate text-lg font-semibold tracking-tight">
                      {title}
                    </DialogPrimitive.Title>
                    {subtitle && (
                      <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-muted-foreground">
                        {subtitle}
                      </DialogPrimitive.Description>
                    )}
                  </div>
                  <DialogPrimitive.Close asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={t('closeDrawerAria')}>
                      <XIcon />
                    </Button>
                  </DialogPrimitive.Close>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6 sm:px-6 sm:pt-5 sm:pb-6">
                  {children}
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export interface MotionAlertDialogProps {
  open: boolean;
  onCancel: () => void;
  children: ReactNode;
}

/** 高危二次确认模态容器，完整保留 AlertDialog 语义与弹簧进出场动画。 */
export function MotionAlertDialog({ open, onCancel, children }: MotionAlertDialogProps) {
  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={(nextOpen) => !nextOpen && onCancel()}>
      <AnimatePresence>
        {open && (
          <AlertDialogPrimitive.Portal forceMount>
            <AlertDialogPrimitive.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={EASE_OUT_FAST}
                style={{ willChange: 'opacity' }}
                className="fixed inset-0 z-50 bg-black/45"
              />
            </AlertDialogPrimitive.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
              <AlertDialogPrimitive.Content asChild forceMount>
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0, transition: SPRING_GENTLE }}
                  exit={{ opacity: 0, scale: 0.96, y: 6, transition: EASE_OUT_FAST }}
                  style={{ willChange: 'transform, opacity' }}
                  className="modal-surface-elevated pointer-events-auto grid max-h-[90dvh] w-full max-w-md gap-5 overflow-y-auto rounded-3xl p-6 text-sm text-popover-foreground outline-none"
                >
                  {children}
                </motion.div>
              </AlertDialogPrimitive.Content>
            </div>
          </AlertDialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </AlertDialogPrimitive.Root>
  );
}
