/**
 * 文件职责：全局应用版本与更新状态上下文，统一衔接 Electron 桌面自更新桥接与浏览器只读 GitHub 版本检查。
 * 所属模块：frontend/src/app
 * 依赖边界：依赖 VaultContext 与 types/desktop，不直接渲染界面。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useVault } from '@/app/VaultContext';
import type { DesktopMeta, UpdateState } from '@/types/desktop';

const GITHUB_LATEST_API = 'https://api.github.com/repos/Jolly-J/FilamentVault/releases/latest';
const GITHUB_RELEASE_PAGE = 'https://github.com/Jolly-J/FilamentVault/releases/latest';

function compareSimpleSemver(a: string, b: string): number | null {
  const parse = (raw: string) => {
    const m = raw.trim().match(/^[vV]?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
    return m ? { nums: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] || '' } : null;
  };
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i += 1) {
    if (pa.nums[i] !== pb.nums[i]) return pa.nums[i] > pb.nums[i] ? 1 : -1;
  }
  if (pa.pre === pb.pre) return 0;
  if (!pa.pre) return 1;
  if (!pb.pre) return -1;
  return pa.pre > pb.pre ? 1 : -1;
}

function createInitialState(currentVersion: string, isDesktop: boolean): UpdateState {
  return {
    status: 'idle',
    currentVersion,
    latestVersion: '',
    publishedAt: '',
    releaseNotes: '',
    releaseUrl: GITHUB_RELEASE_PAGE,
    assetName: '',
    assetSize: 0,
    progress: null,
    downloadDir: '',
    canAutoUpdate: isDesktop,
    autoUpdateDisabledReason: isDesktop ? '' : 'web_mode',
    lastCheckedAt: '',
    error: '',
  };
}

interface UpdateContextValue {
  isDesktop: boolean;
  desktopMeta: DesktopMeta | null;
  updateState: UpdateState;
  hasAvailableUpdate: boolean;
  currentVersion: string;
  checkForUpdates: (silent?: boolean) => Promise<void>;
  downloadUpdate: () => Promise<void>;
  cancelDownload: () => Promise<void>;
  installAndRestart: () => Promise<void>;
  openDataDir: () => Promise<void>;
  openGuidePdf: () => Promise<void>;
  openDownloadDir: () => Promise<void>;
  openExternal: (url: string) => void;
}

const UpdateContext = createContext<UpdateContextValue | null>(null);

export function UpdateProvider({ children }: { children: ReactNode }) {
  const { runtimeInfo, setActiveTab } = useVault();
  const bridge = typeof window !== 'undefined' ? window.filamentDesktop : undefined;
  const isDesktop = Boolean(bridge);

  const fallbackVersion = runtimeInfo?.app_version || __APP_VERSION__;
  const [desktopMeta, setDesktopMeta] = useState<DesktopMeta | null>(null);
  const [updateState, setUpdateState] = useState<UpdateState>(() => createInitialState(fallbackVersion, isDesktop));
  const pendingScrollRef = useRef(false);

  const currentVersion = desktopMeta?.appVersion || runtimeInfo?.app_version || __APP_VERSION__;

  useEffect(() => {
    if (!bridge) {
      setUpdateState((prev) => ({ ...prev, currentVersion }));
      return;
    }
    let mounted = true;
    void bridge.getMeta().then((meta) => {
      if (mounted) setDesktopMeta(meta);
    });
    void bridge.updater.getState().then((next) => {
      if (mounted && next) setUpdateState(next);
    });
    const unsubState = bridge.updater.onStateChange((next) => {
      if (mounted) setUpdateState(next);
    });
    const unsubNav = bridge.onNavigate((event) => {
      if (event.tab === 'settings') {
        setActiveTab('settings');
        pendingScrollRef.current = true;
        window.setTimeout(() => {
          const el = document.getElementById('about-update-card');
          if (el && pendingScrollRef.current) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            pendingScrollRef.current = false;
          }
        }, 280);
        if (event.action === 'check-updates') {
          void bridge.updater.check({ silent: false });
        }
      }
    });
    return () => {
      mounted = false;
      unsubState();
      unsubNav();
    };
  }, [bridge, setActiveTab]);

  const checkForUpdates = useCallback(async (silent = false) => {
    if (bridge) {
      const next = await bridge.updater.check({ silent });
      setUpdateState(next);
      return;
    }
    if (!silent) {
      setUpdateState((prev) => ({ ...prev, status: 'checking', currentVersion, error: '' }));
    }
    try {
      const res = await fetch(GITHUB_LATEST_API, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) {
        throw new Error(res.status === 403 ? 'GitHub API rate limit reached' : `HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        tag_name?: string;
        published_at?: string;
        body?: string;
        html_url?: string;
      };
      const tag = String(data.tag_name || '').trim();
      const cmp = compareSimpleSemver(tag, currentVersion);
      if (cmp === null) throw new Error('Invalid remote version tag');
      const nowIso = new Date().toISOString();
      setUpdateState((prev) => ({
        ...prev,
        currentVersion,
        status: cmp > 0 ? 'available' : 'up-to-date',
        latestVersion: tag.replace(/^[vV]/, ''),
        publishedAt: data.published_at || '',
        releaseNotes: data.body || '',
        releaseUrl: data.html_url || GITHUB_RELEASE_PAGE,
        lastCheckedAt: nowIso,
        canAutoUpdate: false,
        autoUpdateDisabledReason: 'web_mode',
        error: '',
      }));
    } catch (err) {
      if (silent) return;
      setUpdateState((prev) => ({
        ...prev,
        currentVersion,
        status: 'error',
        error: err instanceof Error ? err.message : 'Update check failed',
      }));
    }
  }, [bridge, currentVersion]);

  const downloadUpdate = useCallback(async () => {
    if (bridge) await bridge.updater.download();
  }, [bridge]);

  const cancelDownload = useCallback(async () => {
    if (bridge) await bridge.updater.cancelDownload();
  }, [bridge]);

  const installAndRestart = useCallback(async () => {
    if (bridge) await bridge.updater.installAndRestart();
  }, [bridge]);

  const openDataDir = useCallback(async () => {
    if (bridge) await bridge.openDataDir();
  }, [bridge]);

  const openGuidePdf = useCallback(async () => {
    if (bridge) await bridge.openGuidePdf();
  }, [bridge]);

  const openDownloadDir = useCallback(async () => {
    if (bridge) await bridge.updater.openDownloadDir();
  }, [bridge]);

  const openExternal = useCallback((url: string) => {
    if (bridge) {
      void bridge.openExternal(url);
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [bridge]);

  const value = useMemo<UpdateContextValue>(() => ({
    isDesktop,
    desktopMeta,
    updateState,
    hasAvailableUpdate: updateState.status === 'available' || updateState.status === 'ready',
    currentVersion,
    checkForUpdates,
    downloadUpdate,
    cancelDownload,
    installAndRestart,
    openDataDir,
    openGuidePdf,
    openDownloadDir,
    openExternal,
  }), [
    isDesktop,
    desktopMeta,
    updateState,
    currentVersion,
    checkForUpdates,
    downloadUpdate,
    cancelDownload,
    installAndRestart,
    openDataDir,
    openGuidePdf,
    openDownloadDir,
    openExternal,
  ]);

  return <UpdateContext.Provider value={value}>{children}</UpdateContext.Provider>;
}

export function useAppUpdate(): UpdateContextValue {
  const ctx = useContext(UpdateContext);
  if (!ctx) throw new Error('useAppUpdate 必须在 UpdateProvider 内调用');
  return ctx;
}
