/**
 * 文件职责：在窗口重新获得焦点、页面恢复可见或切换主导航时静默触发数据刷新，避免外部 AI 写入后需要手动刷新。
 * 所属模块：frontend/src/app
 * 依赖边界：纯 React 生命周期 Hook，不耦合具体业务 API 或弹窗状态。
 */
import { useEffect, useRef } from 'react';

const MIN_REFRESH_INTERVAL_MS = 1500;

/**
 * 监听前台聚焦与主导航切换并节流执行静默刷新。
 * 跳过首次挂载触发（由各 Context 自身初始化负责），并在并发在途或短时间窗口内去重。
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

    if (prevTriggerRef.current !== triggerKey) {
      prevTriggerRef.current = triggerKey;
      run(true);
    }

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, triggerKey]);
}
