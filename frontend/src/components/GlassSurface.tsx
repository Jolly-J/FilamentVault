/**
 * 文件职责：封装全站统一的容器材质组件，支持磨砂玻璃（glass/elevated）与无重型模糊的高密度卡片（card）。
 * 所属模块：frontend/src/components
 * 依赖边界：通用 UI 原语组件，严禁耦合业务域数据或用于耗材纯色色样块。
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface GlassSurfaceProps {
  id?: string;
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  variant?: 'glass' | 'card' | 'elevated';
}

/** 统一圆角与容器质感：导航/工具栏/浮层用 glass/elevated，长列表色卡/表格用 card 防滚动合成白块。 */
export function GlassSurface({
  id,
  children,
  className,
  elevated = false,
  variant,
}: GlassSurfaceProps) {
  const resolved = variant ?? (elevated ? 'elevated' : 'glass');
  const surfaceClass =
    resolved === 'elevated'
      ? 'glass-surface-elevated'
      : resolved === 'card'
        ? 'card-surface'
        : 'glass-surface';

  return <div id={id} className={cn(surfaceClass, 'rounded-2xl', className)}>{children}</div>;
}
