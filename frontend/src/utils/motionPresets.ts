/**
 * 文件职责：定义全站统一的 Motion 弹簧曲线与进出场过渡预设，保证轻微自然弹性与一致的节奏感。
 * 所属模块：frontend/src/utils
 * 依赖边界：纯常量配置，仅依赖 motion 类型。
 */
import type { Transition } from 'motion/react';

/** 温和轻微弹簧：适用于弹窗、抽屉、色卡悬浮与重排。 */
export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 360,
  damping: 30,
  mass: 0.9,
};

/** 利落弹簧：适用于导航指示滑块、徽章数值跳动与按钮按压。 */
export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
  mass: 0.8,
};

/** 高度生长/收缩专用弹簧：阻尼稍高避免高度动画出现过冲抖动或内容溢出。 */
export const SPRING_HEIGHT: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.95,
};

/** 干净快速的离场曲线：遮罩与面板关闭时干脆利落不拖沓。 */
export const EASE_OUT_FAST: Transition = {
  duration: 0.16,
  ease: [0.32, 0.72, 0, 1],
};
