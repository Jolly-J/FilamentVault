/**
 * 文件职责：订阅与 Tailwind md 断点一致的窄屏布局状态。
 * 所属模块：frontend/src/components
 * 依赖边界：仅依赖浏览器媒体查询和 React，不读取业务数据。
 */
import { useSyncExternalStore } from 'react';

const compact = typeof window !== 'undefined' ? window.matchMedia('(width < 48rem)') : null;

function subscribe(notify: () => void) {
  compact?.addEventListener('change', notify);
  return () => compact?.removeEventListener('change', notify);
}

/** 只在越过断点时切换布局，避免在手机挂载隐藏的桌面面板。 */
export function useCompactLayout() {
  return useSyncExternalStore(subscribe, () => compact?.matches ?? false, () => false);
}
