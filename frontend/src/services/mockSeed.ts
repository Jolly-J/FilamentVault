/**
 * 文件职责：组合导出前端 MVP 演示用的初始 Mock 数据集。
 * 所属模块：frontend/src/services
 * 依赖边界：组合 mockSeedSpecs、mockSeedBatches 与 utils/bambuCatalog，保持单文件轻量。
 */
import type { CustomOption, FilamentSpec, PurchaseBatch } from '@/types/api';
import { SEED_PURCHASE_BATCHES } from '@/services/mockSeedBatches';
import { SEED_FILAMENT_SPECS } from '@/services/mockSeedSpecs';
import { buildInitialOptions } from '@/utils/bambuCatalog';

export interface VaultSnapshotData {
  specs: FilamentSpec[];
  batches: PurchaseBatch[];
  options: CustomOption[];
}

/** 生成与 PRD 和 UI 图示高度贴合的初始演示数据集。 */
export function createSeedVaultData(): VaultSnapshotData {
  return {
    specs: SEED_FILAMENT_SPECS.map((s) => ({ ...s })),
    batches: SEED_PURCHASE_BATCHES.map((b) => ({ ...b })),
    options: buildInitialOptions(),
  };
}
