/**
 * 文件职责：定义 Electron 桌面端安全桥接接口、关于元信息与应用内自更新状态机 TypeScript 类型。
 * 所属模块：frontend/src/types
 * 依赖边界：纯类型声明，与 desktop/src/preload.cjs 严格对齐。
 */

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'available'
  | 'downloading'
  | 'verifying'
  | 'ready'
  | 'installing'
  | 'error';

export interface UpdateProgress {
  percent: number;
  transferred: number;
  total: number;
  bytesPerSecond: number;
}

export interface UpdateState {
  status: UpdateStatus;
  currentVersion: string;
  latestVersion: string;
  publishedAt: string;
  releaseNotes: string;
  releaseUrl: string;
  assetName: string;
  assetSize: number;
  progress: UpdateProgress | null;
  downloadDir: string;
  canAutoUpdate: boolean;
  autoUpdateDisabledReason: string;
  lastCheckedAt: string;
  error: string;
}

export interface DesktopMeta {
  appVersion: string;
  electronVersion: string;
  platform: string;
  arch: string;
  isPackaged: boolean;
  dataDir: string;
  hasGuidePdf: boolean;
}

export interface DesktopNavigateEvent {
  tab: 'settings';
  section?: 'about';
  action?: 'check-updates';
}

export interface FilamentDesktopBridge {
  getMeta: () => Promise<DesktopMeta>;
  openDataDir: () => Promise<boolean>;
  openGuidePdf: () => Promise<boolean>;
  openExternal: (url: string) => Promise<boolean>;
  updater: {
    getState: () => Promise<UpdateState>;
    check: (options?: { silent?: boolean }) => Promise<UpdateState>;
    download: () => Promise<UpdateState>;
    cancelDownload: () => Promise<UpdateState>;
    installAndRestart: () => Promise<UpdateState>;
    openDownloadDir: () => Promise<boolean>;
    onStateChange: (callback: (state: UpdateState) => void) => () => void;
  };
  onNavigate: (callback: (event: DesktopNavigateEvent) => void) => () => void;
}

declare global {
  interface Window {
    filamentDesktop?: FilamentDesktopBridge;
  }
}
