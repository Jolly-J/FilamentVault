/**
 * 文件职责：空列表或筛选无匹配结果时的统一引导空状态卡片，带柔和入场动效。
 * 所属模块：frontend/src/components
 * 依赖边界：复用 GlassSurface、shadcn Button 与 motion/react。
 */
import { PackageOpen } from 'lucide-react';
import { motion } from 'motion/react';
import { GlassSurface } from '@/components/GlassSurface';
import { Button } from '@/components/ui/button';
import { SPRING_GENTLE } from '@/utils/motionPresets';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={SPRING_GENTLE}
    >
      <GlassSurface className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <PackageOpen className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
        {actionLabel && onAction && (
          <Button className="mt-4" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </GlassSurface>
    </motion.div>
  );
}
