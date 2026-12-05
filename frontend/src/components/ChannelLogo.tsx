/**
 * 文件职责：根据购买渠道名称渲染统一大圆角（参考抖音商城曲率）的平台图标，并为自定义渠道提供首字符占位图标。
 * 所属模块：frontend/src/components
 * 依赖边界：仅依赖前端静态渠道/品牌资源（/channels/*、/brands/bambulab.svg）与通用样式工具，不耦合业务域数据。
 */
import { useState } from 'react';
import { cn } from '@/lib/utils';

export type ChannelLogoSize = 'xs' | 'sm' | 'md';

interface ChannelAsset {
  src: string;
  alt: string;
}

const SIZE_CLASSES: Record<ChannelLogoSize, string> = {
  xs: 'h-4 w-4 text-[9px]',
  sm: 'h-5 w-5 text-[10px]',
  md: 'h-6 w-6 text-xs',
};

function resolveChannelAsset(channel: string): ChannelAsset | null {
  const normalized = channel.trim().toLowerCase();
  if (!normalized) return null;

  if (normalized.includes('抖音') || normalized.includes('douyin')) {
    return { src: '/channels/douyin.png', alt: '抖音' };
  }
  if (normalized.includes('京东') || normalized.includes('jd')) {
    return { src: '/channels/jd.png', alt: '京东' };
  }
  if (normalized.includes('拼多多') || normalized.includes('pdd')) {
    return { src: '/channels/pdd.png', alt: '拼多多' };
  }
  if (normalized.includes('淘宝') || normalized.includes('taobao')) {
    return { src: '/channels/taobao.png', alt: '淘宝' };
  }
  if (normalized.includes('拓竹') || normalized.includes('bambu')) {
    return { src: '/brands/bambulab.svg', alt: '拓竹官方商城' };
  }
  return null;
}

export interface ChannelLogoProps {
  channel: string;
  size?: ChannelLogoSize;
  className?: string;
}

/** 渲染大圆角购买渠道图标：四大电商平台与拓竹商城使用真实图标，其余自定义渠道回退为首字圆角徽章。 */
export function ChannelLogo({ channel, size = 'xs', className }: ChannelLogoProps) {
  const [failed, setFailed] = useState(false);
  const asset = resolveChannelAsset(channel);
  const sizeClass = SIZE_CLASSES[size];

  if (asset && !failed) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[24%] select-none',
          sizeClass,
          className,
        )}
      >
        <img
          src={asset.src}
          alt={asset.alt}
          onError={() => setFailed(true)}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const mono = channel.trim().slice(0, 1).toUpperCase() || '?';
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[24%] bg-primary/14 font-semibold text-primary select-none',
        sizeClass,
        className,
      )}
    >
      {mono}
    </span>
  );
}
