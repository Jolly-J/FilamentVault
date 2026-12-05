/**
 * 文件职责：提供高度自适应生长收缩容器（AnimatedHeight）、折叠展开动画（CollapsiblePresence）与数字微弹跳（SpringNumber）。
 * 所属模块：frontend/src/components
 * 依赖边界：仅依赖 motion/react、lib/utils 与 utils/motionPresets。
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { EASE_OUT_FAST, SPRING_GENTLE, SPRING_HEIGHT, SPRING_SNAPPY } from '@/utils/motionPresets';

/**
 * 监听子内容实际布局高度变化，驱动容器高度平滑生长或收缩。
 * 使用 offsetHeight 避免受祖先 transform: scale 缩放干扰，且动画静止后释放 overflow: visible 防止裁切底部按钮或焦点环。
 */
export function AnimatedHeight({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');
  const [isAnimating, setIsAnimating] = useState(false);
  // 首帧测量（'auto' -> 初始像素高度）必须瞬时落位，仅在已挂载后内容真正增减时启用高度弹簧，避免与开窗动画并发重排。
  const [animateHeight, setAnimateHeight] = useState(false);
  const prevHeightRef = useRef<number | null>(null);

  useEffect(() => {
    const el = innerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateHeight = () => {
      // offsetHeight 返回未受 CSS transform scale 缩放的真实布局高度，且原生包含内边距。
      const next = el.offsetHeight;
      if (next <= 0) return;

      if (prevHeightRef.current === null) {
        prevHeightRef.current = next;
        setAnimateHeight(false);
        setHeight(next);
        return;
      }

      if (prevHeightRef.current !== next) {
        prevHeightRef.current = next;
        setAnimateHeight(true);
        setIsAnimating(true);
        setHeight(next);
      }
    };

    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      className={cn('-mx-1.5', className)}
      style={{ overflow: isAnimating ? 'hidden' : 'visible' }}
      initial={false}
      animate={{ height }}
      transition={animateHeight ? SPRING_HEIGHT : { duration: 0 }}
      onAnimationComplete={() => setIsAnimating(false)}
    >
      <div ref={innerRef} className="px-1.5 py-1">
        {children}
      </div>
    </motion.div>
  );
}

/**
 * 带高度生长/收缩与淡入缩放的条件显隐容器。
 * 静止展开后恢复 overflow: visible，且以 showRef 防快速切换竞态，保证内部按钮或输入框焦点环完整显示。
 */
export function CollapsiblePresence({
  show,
  children,
  className,
}: {
  show: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [overflowVisible, setOverflowVisible] = useState(show);
  const showRef = useRef(show);
  showRef.current = show;

  useEffect(() => {
    if (!show) setOverflowVisible(false);
  }, [show]);

  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          className={cn('-mx-1.5', className)}
          style={{ overflow: overflowVisible ? 'visible' : 'hidden' }}
          initial={{ height: 0, opacity: 0, scale: 0.98 }}
          animate={{ height: 'auto', opacity: 1, scale: 1, transition: SPRING_GENTLE }}
          exit={{ height: 0, opacity: 0, scale: 0.98, transition: EASE_OUT_FAST }}
          onAnimationStart={() => setOverflowVisible(false)}
          onAnimationComplete={() => {
            if (showRef.current) setOverflowVisible(true);
          }}
        >
          <div className="px-1.5 py-0.5">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * 卷数或统计数字变化时的轻微弹簧反馈组件，形成操作状态闭环。
 */
export function SpringNumber({
  value,
  suffix = '',
  className,
}: {
  value: number | string;
  suffix?: string;
  className?: string;
}) {
  return (
    <motion.span
      key={String(value)}
      initial={{ scale: 0.88, opacity: 0.65 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={SPRING_SNAPPY}
      className={className ? `inline-block ${className}` : 'inline-block'}
    >
      {value}
      {suffix}
    </motion.span>
  );
}
