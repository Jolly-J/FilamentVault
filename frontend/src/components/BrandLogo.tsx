/**
 * 文件职责：根据品牌名称渲染 1:1 透明底官方品牌 Logo，并为自定义品牌提供首字符占位图标
 * 所属模块：frontend/src/components
 * 依赖边界：仅依赖前端静态品牌资源（/brands/*）与通用样式工具，不耦合具体业务域数据
 */

import { useState } from 'react';
import { cn } from '@/lib/utils';

export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg';

interface BrandLogoAsset {
  src: string;
  alt: string;
  /** 纯黑墨水图标在暗色模式下反相以保证可读性 */
  invertInDark?: boolean;
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'h-4 w-4 text-[9px]',
  sm: 'h-5 w-5 text-[10px]',
  md: 'h-6 w-6 text-xs',
  lg: 'h-8 w-8 text-sm',
};

/** 匹配内置默认品牌及常见中英文别名对应的本地 1:1 透明资源 */
function resolveBrandAsset(brand: string): BrandLogoAsset | null {
  const normalized = brand.trim().toLowerCase();
  if (!normalized) return null;

  if (normalized.includes('bambu') || normalized.includes('拓竹')) {
    return { src: '/brands/bambulab.svg', alt: 'Bambu Lab' };
  }
  if (/(^|[\s/])r3d([\s/]|$)/.test(normalized)) {
    return { src: '/brands/r3d.png', alt: 'R3D' };
  }
  if (normalized.includes('esun') || normalized.includes('易生')) {
    return { src: '/brands/esun.png', alt: 'eSUN' };
  }
  if (normalized.includes('polymaker')) {
    return { src: '/brands/polymaker.svg', alt: 'Polymaker' };
  }
  if (normalized.includes('sunlu') || normalized.includes('三绿')) {
    return { src: '/brands/sunlu.png', alt: 'SUNLU' };
  }
  if (normalized.includes('tinmorry') || normalized.includes('天瑞')) {
    return { src: '/brands/tinmorry.png', alt: 'TINMORRY', invertInDark: true };
  }
  return null;
}

/** 提取品牌首字符作为自定义品牌的简洁占位标识 */
function extractMonogram(brand: string): string {
  const trimmed = brand.trim();
  if (!trimmed) return '?';
  return trimmed.slice(0, 1).toUpperCase();
}

export interface BrandLogoProps {
  brand: string;
  size?: BrandLogoSize;
  className?: string;
}

export function BrandLogo({ brand, size = 'sm', className }: BrandLogoProps) {
  const asset = resolveBrandAsset(brand);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const canShowImage = asset !== null && failedSrc !== asset.src;

  if (canShowImage) {
    return (
      <span
        className={cn(
          'inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden select-none',
          SIZE_CLASSES[size],
          className
        )}
        title={brand}
      >
        <img
          src={asset.src}
          alt={asset.alt}
          decoding="async"
          onError={() => setFailedSrc(asset.src)}
          className={cn(
            'h-full w-full object-contain',
            asset.invertInDark && 'dark:invert'
          )}
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex aspect-square shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/70 font-semibold text-muted-foreground select-none',
        SIZE_CLASSES[size],
        className
      )}
      aria-hidden="true"
      title={brand}
    >
      {extractMonogram(brand)}
    </span>
  );
}
