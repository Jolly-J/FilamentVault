/**
 * 文件职责：单行文本自适应溢出自动往返滚动组件，仅在内容宽度超过容器时平滑横向滚动。
 * 所属模块：frontend/src/components
 * 依赖边界：仅依赖 motion/react 与 lib/utils，可用于色卡与固定列宽数据表格单元格。
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface AutoScrollLineProps {
  /** 用于触发重新测量的文本签名，建议传入纯文本内容以便切换筛选/翻页时重算溢出宽度。 */
  measureKey?: string | number;
  className?: string;
  children: ReactNode;
}

export function AutoScrollLine({ measureKey, className, children }: AutoScrollLineProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    const span = textRef.current;
    if (!wrap || !span) return;

    let rafId = 0;
    const measure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      // 合并到下一帧集中测量读写，避免批量卡片挂载时交错读取布局属性导致强制回流。
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const diff = Math.ceil(span.scrollWidth - wrap.clientWidth);
        const next = diff > 2 ? diff : 0;
        setOverflowPx((prev) => (prev === next ? prev : next));
      });
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    observer.observe(span);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [measureKey]);

  const isOverflow = overflowPx > 0;
  const duration = Math.max(5.5, overflowPx / 16 + 3.6);

  return (
    <div
      ref={wrapRef}
      className={cn(
        'w-full min-w-0 overflow-hidden whitespace-nowrap',
        isOverflow && '[mask-image:linear-gradient(to_right,black_0%,black_88%,transparent_100%)]',
        className,
      )}
    >
      {isOverflow ? (
        <motion.span
          ref={textRef}
          className="inline-block whitespace-nowrap will-change-transform"
          animate={{ x: [0, 0, -overflowPx, -overflowPx, 0] }}
          transition={{
            duration,
            times: [0, 0.18, 0.54, 0.76, 1],
            ease: 'easeInOut',
            repeat: Infinity,
          }}
        >
          {children}
        </motion.span>
      ) : (
        <span ref={textRef} className="inline-block whitespace-nowrap">
          {children}
        </span>
      )}
    </div>
  );
}
