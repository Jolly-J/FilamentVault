/**
 * 文件职责：在窗口重新获得焦点、页面恢复可见或切换主导航时静默触发数据刷新，避免外部 AI 写入后需要手动刷新。
 * 所属模块：frontend/src/app
 * 依赖边界：纯 React 生命周期 Hook，不耦合具体业务 API 或弹窗状态。
 */
import { useEffect, useRef } from 'react';

export type RefreshReason = 'focus' | 'tab' | 'poll';

const MIN_REFRESH_INTERVAL_MS = 2500;
const VISIBLE_POLL_INTERVAL_MS = 15000;
const TAB_REFRESH_DELAY_MS = 420;

/**
 * 监听前台聚焦、主导航切换及可见态轻量轮询并节流执行静默刷新。
 * 覆盖 AI 通道分屏写入、局域网多端操作与切回窗口等全部外部变更场景；
 * 主导航切换时延迟至切页弹簧动画稳定落位后再发起请求，避免同一帧抢占 CPU。
 */
export function useForegroundRefresh(
  enabled: boolean,
  triggerKey: string,
  onRefresh: (reason: RefreshReason) => Promise<void>,
) {
  const refreshRef = useRef(onRefresh);
  const inFlightRef = useRef(false);
  const lastRunRef = useRef(0);
  const prevTriggerRef = useRef(triggerKey);

  useEffect(() => {
    refreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (!enabled) return;

    const run = (reason: RefreshReason, force = false) => {
      const now = Date.now();
      if (inFlightRef.current) return;
      if (!force && now - lastRunRef.current < MIN_REFRESH_INTERVAL_MS) return;
      inFlightRef.current = true;
      lastRunRef.current = now;
      void refreshRef.current(reason).finally(() => {
        inFlightRef.current = false;
      });
    };

    const handleFocus = () => run('focus', false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') run('focus', false);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') run('poll', false);
    }, VISIBLE_POLL_INTERVAL_MS);

    let tabTimer: number | undefined;
    if (prevTriggerRef.current !== triggerKey) {
      prevTriggerRef.current = triggerKey;
      // 延迟到切页弹簧动画稳定后再静默同步，消除点击切页瞬间的渲染与网络争抢。
      tabTimer = window.setTimeout(() => run('tab', false), TAB_REFRESH_DELAY_MS);
    }

    return () => {
      window.clearInterval(timer);
      if (tabTimer !== undefined) window.clearTimeout(tabTimer);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, triggerKey]);
}
