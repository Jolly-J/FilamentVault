/**
 * 文件职责：VaultContext 启动初始化辅助工具，提供导航态恢复（兼容历史 overview 和 purchases 路由）与快照重连逻辑。
 * 所属模块：frontend/src/app
 * 依赖边界：仅依赖 services/vaultApi 与 types/api，不持有 React 组件状态。
 */
import type { VaultSnapshotData } from '@/services/mockSeed';
import { fetchVaultSnapshot } from '@/services/vaultApi';
import type { AccessorySnapshotData } from '@/types/accessory';
import type { LibraryViewMode, NavTab } from '@/types/api';
import type { CatalogState } from '@/types/catalog';

export const TAB_STORAGE_KEY = 'filament_vault_active_tab';

const VALID_TABS: ReadonlySet<NavTab> = new Set(['library', 'accessories', 'stats', 'settings']);

/** 解析初始导航页签与耗材库子视图，兼容历史 #purchases 路径自动切入「采购流水」。 */
export function getInitialNavState(): { tab: NavTab; libraryView: LibraryViewMode } {
  if (typeof window === 'undefined') return { tab: 'library', libraryView: 'cards' };
  const hashTab = window.location.hash.replace(/^#\/?/, '');
  // 旧总览书签优先于本机记住的其他页面，直接进入合并后的色卡首页。
  if (hashTab === 'overview') return { tab: 'library', libraryView: 'cards' };
  if (hashTab === 'purchases') return { tab: 'library', libraryView: 'purchases' };
  if (VALID_TABS.has(hashTab as NavTab)) return { tab: hashTab as NavTab, libraryView: 'cards' };
  const saved = window.localStorage.getItem(TAB_STORAGE_KEY);
  if (saved === 'purchases') return { tab: 'library', libraryView: 'purchases' };
  return {
    tab: saved && VALID_TABS.has(saved as NavTab) ? (saved as NavTab) : 'library',
    libraryView: 'cards',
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

/** 计算耗材库存快照轻量签名，避免定时轮询对大对象反复执行全量 JSON.stringify。 */
export function vaultSnapshotSignature(snap: VaultSnapshotData): string {
  let sig = `s:${snap.specs.length}|b:${snap.batches.length}|o:${snap.options.length}`;
  for (let i = 0; i < snap.specs.length; i += 1) {
    const s = snap.specs[i];
    sig += `;${s.id}:${s.updated_at}:${s.color_name}:${s.color_hex}`;
  }
  for (let i = 0; i < snap.batches.length; i += 1) {
    const b = snap.batches[i];
    sig += `;${b.id}:${b.updated_at}:${b.unopened_count}:${b.opened_count}:${b.depleted_count}:${b.unit_price ?? ''}`;
  }
  for (let i = 0; i < snap.options.length; i += 1) {
    const o = snap.options[i];
    sig += `;${o.id}:${o.category}:${o.value}`;
  }
  return sig;
}

/** 计算官方色库（2,700+ 色）轻量签名，仅关注版本、分类汇总与色卡变更时间戳。 */
export function catalogStateSignature(cat: CatalogState): string {
  let latestColorTs = '';
  let customHash = 0;
  for (let i = 0; i < cat.colors.length; i += 1) {
    const c = cat.colors[i];
    if (c.updated_at > latestColorTs) latestColorTs = c.updated_at;
    if (c.source === 'custom' || c.user_overridden || c.hidden) {
      customHash += c.id * 31 + (c.hidden ? 1 : 0) + (c.user_overridden ? 2 : 0);
    }
  }
  const summaryPart = cat.summaries
    .map((s) => `${s.brand_slug}:${s.official_count}:${s.custom_count}:${s.visible_count}`)
    .join(',');
  return `${cat.version}|${cat.last_synced}|${cat.source_url}|${cat.colors.length}|${latestColorTs}|${customHash}|${summaryPart}`;
}

/** 计算配件库存快照轻量签名，替代双倍 JSON.stringify 对比。 */
export function accessorySnapshotSignature(snap: AccessorySnapshotData): string {
  let sig = `i:${snap.items.length}|b:${snap.batches.length}|e:${snap.stock_events?.length ?? 0}|x:${snap.boxes?.length ?? 0}|sb:${snap.stock_boxes?.length ?? 0}`;
  for (let i = 0; i < snap.items.length; i += 1) {
    const it = snap.items[i];
    sig += `;${it.id}:${it.updated_at}:${it.quantity}:${it.low_stock_threshold}:${it.location}`;
  }
  for (let i = 0; i < snap.batches.length; i += 1) {
    const bt = snap.batches[i];
    sig += `;${bt.id}:${bt.updated_at}:${bt.quantity}:${bt.total_price ?? ''}`;
  }
  if (snap.stock_events && snap.stock_events.length > 0) {
    const first = snap.stock_events[0];
    const last = snap.stock_events[snap.stock_events.length - 1];
    sig += `;ev:${first.id}:${first.can_undo ? 1 : 0}|${last.id}:${last.can_undo ? 1 : 0}`;
  }
  return sig;
}
