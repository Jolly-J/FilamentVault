/**
 * 文件职责：管理前端 MVP 阶段 localStorage 持久化读写与纯数据层 CRUD/库存流转变更函数。
 * 所属模块：frontend/src/services
 * 依赖边界：仅依赖 types/api 与 services/mockSeed；状态流转函数保证不可变更新与卷数守恒。
 */
import type {
  AddBatchInput,
  CreateFilamentInput,
  CustomOption,
  FilamentSpec,
  OptionCategory,
  PurchaseBatch,
  UpdateBatchInput,
  UpdateSpecInput,
} from '@/types/api';
import { createSeedVaultData, type VaultSnapshotData } from '@/services/mockSeed';

const STORAGE_KEY = 'filament-vault-mvp-v1';

/** 从 localStorage 加载持久化数据，若无历史数据或解析失败则返回初始种子数据。 */
export function loadVaultData(): VaultSnapshotData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedVaultData();
      saveVaultData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<VaultSnapshotData>;
    if (Array.isArray(parsed.specs) && Array.isArray(parsed.batches) && Array.isArray(parsed.options)) {
      return parsed as VaultSnapshotData;
    }
  } catch {
    // 忽略损坏缓存，回退至种子数据
  }
  const seed = createSeedVaultData();
  saveVaultData(seed);
  return seed;
}

export function saveVaultData(data: VaultSnapshotData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 无痕模式或存储配额不足时保留内存态运行
  }
}

export function resetVaultData(): VaultSnapshotData {
  const seed = createSeedVaultData();
  saveVaultData(seed);
  return seed;
}

function nowIso(): string {
  return new Date().toISOString();
}

function nextId<T extends { id: number }>(items: T[]): number {
  return items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

/** 创建新耗材规格并同时生成首批采购批次。 */
export function createSpecWithBatch(
  data: VaultSnapshotData,
  input: CreateFilamentInput,
): { next: VaultSnapshotData; createdSpecId: number } {
  const timestamp = nowIso();
  const specId = nextId(data.specs);
  const batchId = nextId(data.batches);

  const newSpec: FilamentSpec = {
    id: specId,
    brand: input.brand.trim(),
    material: input.material.trim(),
    series: input.series.trim(),
    color_name: input.color_name.trim(),
    official_code: input.official_code.trim(),
    color_hex: input.color_hex.trim().toUpperCase(),
    color_family: input.color_family,
    color_appearance: input.color_appearance,
    nominal_weight_g: input.nominal_weight_g || 1000,
    notes: input.spec_notes.trim(),
    created_at: timestamp,
    updated_at: timestamp,
  };

  const qty = Math.max(1, Math.floor(input.quantity));
  const newBatch: PurchaseBatch = {
    id: batchId,
    spec_id: specId,
    purchase_date: input.purchase_date,
    channel: input.channel.trim(),
    quantity: qty,
    unit_price: input.unit_price,
    currency: 'CNY',
    packaging: input.packaging,
    unopened_count: input.initial_status === 'unopened' ? qty : 0,
    opened_count: input.initial_status === 'opened' ? qty : 0,
    depleted_count: 0,
    notes: input.batch_notes.trim(),
    created_at: timestamp,
    updated_at: timestamp,
  };

  return {
    next: {
      ...data,
      specs: [newSpec, ...data.specs],
      batches: [newBatch, ...data.batches],
    },
    createdSpecId: specId,
  };
}

/** 为已有规格追加一笔采购批次，不产生重复色卡。 */
export function addBatchToSpec(data: VaultSnapshotData, input: AddBatchInput): VaultSnapshotData {
  const timestamp = nowIso();
  const qty = Math.max(1, Math.floor(input.quantity));
  const newBatch: PurchaseBatch = {
    id: nextId(data.batches),
    spec_id: input.spec_id,
    purchase_date: input.purchase_date,
    channel: input.channel.trim(),
    quantity: qty,
    unit_price: input.unit_price,
    currency: 'CNY',
    packaging: input.packaging,
    unopened_count: input.initial_status === 'unopened' ? qty : 0,
    opened_count: input.initial_status === 'opened' ? qty : 0,
    depleted_count: 0,
    notes: input.notes.trim(),
    created_at: timestamp,
    updated_at: timestamp,
  };

  return {
    ...data,
    specs: data.specs.map((s) => (s.id === input.spec_id ? { ...s, updated_at: timestamp } : s)),
    batches: [newBatch, ...data.batches],
  };
}

export function updateSpecDetails(
  data: VaultSnapshotData,
  specId: number,
  input: UpdateSpecInput,
): VaultSnapshotData {
  const timestamp = nowIso();
  return {
    ...data,
    specs: data.specs.map((s) =>
      s.id === specId
        ? {
            ...s,
            brand: input.brand.trim(),
            material: input.material.trim(),
            series: input.series.trim(),
            color_name: input.color_name.trim(),
            official_code: input.official_code.trim(),
            color_hex: input.color_hex.trim().toUpperCase(),
            color_family: input.color_family,
            color_appearance: input.color_appearance,
            nominal_weight_g: input.nominal_weight_g || 1000,
            notes: input.notes.trim(),
            updated_at: timestamp,
          }
        : s,
    ),
  };
}

export function deleteSpecsByIds(data: VaultSnapshotData, specIds: number[]): VaultSnapshotData {
  const targetSet = new Set(specIds);
  return {
    ...data,
    specs: data.specs.filter((s) => !targetSet.has(s.id)),
    batches: data.batches.filter((b) => !targetSet.has(b.spec_id)),
  };
}

export function deletePurchaseBatch(data: VaultSnapshotData, batchId: number): VaultSnapshotData {
  return {
    ...data,
    batches: data.batches.filter((b) => b.id !== batchId),
  };
}

/**
 * 拆封 1 卷：按购买日期优先从最早的仍有未拆封卷数的批次扣减未拆封、增加已拆封。
 * 保持单批次 unopened + opened + depleted === quantity 恒成立。
 */
export function openOneSpool(data: VaultSnapshotData, specId: number): VaultSnapshotData {
  const candidate = [...data.batches]
    .filter((b) => b.spec_id === specId && b.unopened_count > 0)
    .sort((a, b) => (a.purchase_date || a.created_at).localeCompare(b.purchase_date || b.created_at))[0];

  if (!candidate) return data;
  const timestamp = nowIso();
  return {
    ...data,
    batches: data.batches.map((b) =>
      b.id === candidate.id
        ? { ...b, unopened_count: b.unopened_count - 1, opened_count: b.opened_count + 1, updated_at: timestamp }
        : b,
    ),
  };
}

/**
 * 耗尽 1 卷：优先从“已拆封”批次中消耗 1 卷；若无已拆封而仍有未拆封，则直接从最早未拆封批次转已耗尽。
 */
export function depleteOneSpool(data: VaultSnapshotData, specId: number): VaultSnapshotData {
  const specBatches = [...data.batches]
    .filter((b) => b.spec_id === specId)
    .sort((a, b) => (a.purchase_date || a.created_at).localeCompare(b.purchase_date || b.created_at));

  const openedTarget = specBatches.find((b) => b.opened_count > 0);
  const unopenedTarget = specBatches.find((b) => b.unopened_count > 0);
  const target = openedTarget ?? unopenedTarget;
  if (!target) return data;

  const timestamp = nowIso();
  return {
    ...data,
    batches: data.batches.map((b) => {
      if (b.id !== target.id) return b;
      if (openedTarget) {
        return { ...b, opened_count: b.opened_count - 1, depleted_count: b.depleted_count + 1, updated_at: timestamp };
      }
      return { ...b, unopened_count: b.unopened_count - 1, depleted_count: b.depleted_count + 1, updated_at: timestamp };
    }),
  };
}

/** 将指定规格（支持批量）的所有在库卷数一键标记为已耗尽。 */
export function markSpecsDepleted(data: VaultSnapshotData, specIds: number[]): VaultSnapshotData {
  const targetSet = new Set(specIds);
  const timestamp = nowIso();
  return {
    ...data,
    batches: data.batches.map((b) =>
      targetSet.has(b.spec_id)
        ? {
            ...b,
            unopened_count: 0,
            opened_count: 0,
            depleted_count: b.quantity,
            updated_at: timestamp,
          }
        : b,
    ),
  };
}

/** 更新单条采购批次信息；若状态计数与总卷数同步变更，自动保证总量守恒。 */
export function updatePurchaseBatch(
  data: VaultSnapshotData,
  batchId: number,
  input: UpdateBatchInput,
): VaultSnapshotData {
  const timestamp = nowIso();
  const safeUnopened = Math.max(0, Math.floor(input.unopened_count));
  const safeOpened = Math.max(0, Math.floor(input.opened_count));
  const safeDepleted = Math.max(0, Math.floor(input.depleted_count));
  const total = Math.max(1, safeUnopened + safeOpened + safeDepleted);

  return {
    ...data,
    batches: data.batches.map((b) =>
      b.id === batchId
        ? {
            ...b,
            purchase_date: input.purchase_date,
            channel: input.channel.trim(),
            unit_price: input.unit_price,
            packaging: input.packaging,
            unopened_count: safeUnopened,
            opened_count: safeOpened,
            depleted_count: safeDepleted,
            quantity: total,
            notes: input.notes.trim(),
            updated_at: timestamp,
          }
        : b,
    ),
  };
}

export function addCustomOption(
  data: VaultSnapshotData,
  category: OptionCategory,
  value: string,
  parentMaterial?: string,
): VaultSnapshotData {
  const trimmed = value.trim();
  if (!trimmed) return data;

  const exists = data.options.some(
    (opt) =>
      opt.category === category &&
      opt.value.toLowerCase() === trimmed.toLowerCase() &&
      (opt.parent_material ?? '') === (parentMaterial ?? ''),
  );
  if (exists) return data;

  const option: CustomOption = {
    id: nextId(data.options),
    category,
    value: trimmed,
    parent_material: parentMaterial,
    sort_order: 999,
    created_at: nowIso(),
  };

  return {
    ...data,
    options: [...data.options, option],
  };
}

export function deleteCustomOption(data: VaultSnapshotData, optionId: number): VaultSnapshotData {
  return {
    ...data,
    options: data.options.filter((opt) => opt.id !== optionId),
  };
}
