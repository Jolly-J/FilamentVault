/**
 * 文件职责：在窗口重新获得焦点、页面恢复可见或切换主导航时静默触发数据刷新，避免外部 AI 写入后需要手动刷新。
 * 所属模块：frontend/src/app
 * 依赖边界：纯 React 生命周期 Hook，不耦合具体业务 API 或弹窗状态。
 */
import { useEffect, useRef } from 'react';

const MIN_REFRESH_INTERVAL_MS = 1500;
const VISIBLE_POLL_INTERVAL_MS = 6000;

/**
 * 监听前台聚焦、主导航切换及可见态轻量轮询并节流执行静默刷新。
 * 覆盖 AI 通道分屏写入、局域网多端操作与切回窗口等全部外部变更场景；
 * 跳过首次挂载触发（由各 Context 自身初始化负责），窗口不可见时自动暂停轮询。
 */
export function useForegroundRefresh(
  enabled: boolean,
  triggerKey: string,
  onRefresh: () => Promise<void>,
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

    const run = (force = false) => {
      const now = Date.now();
      if (inFlightRef.current) return;
      if (!force && now - lastRunRef.current < MIN_REFRESH_INTERVAL_MS) return;
      inFlightRef.current = true;
      lastRunRef.current = now;
      void refreshRef.current().finally(() => {
        inFlightRef.current = false;
      });
    };

    const handleFocus = () => run(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') run(false);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') run(false);
    }, VISIBLE_POLL_INTERVAL_MS);

    if (prevTriggerRef.current !== triggerKey) {
      prevTriggerRef.current = triggerKey;
      run(true);
    }

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, triggerKey]);
}
