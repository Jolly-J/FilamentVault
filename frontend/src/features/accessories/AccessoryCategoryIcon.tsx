/**
 * 文件职责：为 7 大五金/工具配件分类提供统一的语义图标与柔和色彩徽章渲染。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：纯展示组件，仅依赖 lucide-react 与 lib/utils。
 */
import {
  Bolt,
  Box,
  CircuitBoard,
  Cog,
  Flame,
  Magnet,
  Package,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const CATEGORY_META: Record<string, { icon: typeof Bolt; tint: string }> = {
  螺丝与紧固件: { icon: Bolt, tint: 'bg-sky-500/12 text-sky-600 dark:text-sky-400' },
  热熔螺母: { icon: Flame, tint: 'bg-amber-500/12 text-amber-600 dark:text-amber-400' },
  磁铁: { icon: Magnet, tint: 'bg-rose-500/12 text-rose-600 dark:text-rose-400' },
  轴承与机械件: { icon: Cog, tint: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400' },
  电子与功能件: { icon: CircuitBoard, tint: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' },
  打印易损件: { icon: Wrench, tint: 'bg-orange-500/12 text-orange-600 dark:text-orange-400' },
  辅助耗材与工具: { icon: Box, tint: 'bg-teal-500/12 text-teal-600 dark:text-teal-400' },
};

export function AccessoryCategoryIcon({
  category,
  size = 'md',
  className,
}: {
  category: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const meta = CATEGORY_META[category] ?? {
    icon: Package,
    tint: 'bg-primary/12 text-primary',
  };
  const Icon = meta.icon;

  const boxSize =
    size === 'sm' ? 'h-7 w-7 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4.5 w-4.5';

  return (
    <span
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center justify-center', boxSize, meta.tint, className)}
    >
      <Icon className={iconSize} />
    </span>
  );
}
