/**
 * 文件职责：VaultContext 启动初始化辅助工具，提供导航态恢复（兼容历史 purchases 路由）与快照重连逻辑。
 * 所属模块：frontend/src/app
 * 依赖边界：仅依赖 services/vaultApi 与 types/api，不持有 React 组件状态。
 */
import type { VaultSnapshotData } from '@/services/mockSeed';
import { fetchVaultSnapshot } from '@/services/vaultApi';
import type { LibraryViewMode, NavTab } from '@/types/api';

export const TAB_STORAGE_KEY = 'filament_vault_active_tab';

const VALID_TABS: ReadonlySet<NavTab> = new Set(['overview', 'library', 'accessories', 'stats', 'settings']);

/** 解析初始导航页签与耗材库子视图，兼容历史 #purchases 路径自动切入「采购流水」。 */
export function getInitialNavState(): { tab: NavTab; libraryView: LibraryViewMode } {
  if (typeof window === 'undefined') return { tab: 'overview', libraryView: 'table' };
  const hashTab = window.location.hash.replace(/^#\/?/, '');
  if (hashTab === 'purchases') return { tab: 'library', libraryView: 'purchases' };
  if (VALID_TABS.has(hashTab as NavTab)) return { tab: hashTab as NavTab, libraryView: 'table' };
  const saved = window.localStorage.getItem(TAB_STORAGE_KEY);
  if (saved === 'purchases') return { tab: 'library', libraryView: 'purchases' };
  return {
    tab: saved && VALID_TABS.has(saved as NavTab) ? (saved as NavTab) : 'overview',
    libraryView: 'table',
  };
}

/** 桌面/开发启动初期带退避重连的后端快照拉取，容忍 Go 侧车端口刚就绪时的短暂抖动。 */
export async function fetchSnapshotWithRetry(attempts = 4, delayMs = 450): Promise<VaultSnapshotData> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fetchVaultSnapshot();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((resolve) => window.setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastErr;
}
