/**
 * 文件职责：提供金额/日期格式化、耗材规格库存聚合以及严格遵循 PRD 口径的全库统计计算纯函数。
 * 所属模块：frontend/src/utils
 * 依赖边界：无副作用纯函数，仅依赖 types/api 与 utils/colorFamily。
 */
import type {
  DistributionItem,
  FilamentFilters,
  FilamentSpec,
  FilamentSpecSummary,
  PurchaseBatch,
  VaultStats,
} from '@/types/api';
import { getSearchableAliases } from '@/i18n/labelMaps';
import { COLOR_FAMILIES } from '@/utils/colorFamily';

const FAMILY_ORDER = new Map(COLOR_FAMILIES.map((item, idx) => [item.name, idx]));

/** 格式化单卷价格；严格区分 null 与 0，缺失单价必须显示「未记录 / N/A」。 */
export function formatUnitPrice(
  price: number | null,
  options?: { symbol?: string; unrecordedLabel?: string },
): string {
  if (price === null || Number.isNaN(price)) return options?.unrecordedLabel ?? '未记录';
  const symbol = options?.symbol ?? '¥';
  return `${symbol}${price.toFixed(2)}`;
}

/** 格式化累计或小计金额，支持动态币种符号与区域千分位。 */
export function formatCurrency(
  amount: number,
  options?: { symbol?: string; locale?: string },
): string {
  const symbol = options?.symbol ?? '¥';
  const locale = options?.locale ?? 'zh-CN';
  return `${symbol}${amount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** 按规格聚合并排序关联采购批次，生成总览/管理页直接使用的聚合模型。 */
export function buildSpecSummaries(
  specs: FilamentSpec[],
  batches: PurchaseBatch[],
): FilamentSpecSummary[] {
  const batchesBySpec = new Map<number, PurchaseBatch[]>();
  for (const batch of batches) {
    const list = batchesBySpec.get(batch.spec_id);
    if (list) list.push(batch);
    else batchesBySpec.set(batch.spec_id, [batch]);
  }

  return specs.map((spec) => {
    const specBatches = [...(batchesBySpec.get(spec.id) ?? [])].sort((a, b) =>
      (b.purchase_date || b.created_at).localeCompare(a.purchase_date || a.created_at),
    );

    let totalPurchased = 0;
    let unopened = 0;
    let opened = 0;
    let depleted = 0;
    let latestPrice: number | null = null;
    let latestDate = '';
    let latestChannel = '';

    for (const batch of specBatches) {
      totalPurchased += batch.quantity;
      unopened += batch.unopened_count;
      opened += batch.opened_count;
      depleted += batch.depleted_count;
      if (!latestDate && (batch.purchase_date || batch.created_at)) {
        latestDate = batch.purchase_date || batch.created_at.slice(0, 10);
        latestChannel = batch.channel;
      }
      if (latestPrice === null && batch.unit_price !== null) {
        latestPrice = batch.unit_price;
      }
    }

    const inStock = unopened + opened;
    const status = inStock === 0 ? 'depleted' : inStock === 1 ? 'low_stock' : 'in_stock';

    return {
      spec,
      batches: specBatches,
      total_purchased: totalPurchased,
      unopened_count: unopened,
      opened_count: opened,
      depleted_count: depleted,
      in_stock_count: inStock,
      latest_unit_price: latestPrice,
      latest_purchase_date: latestDate,
      latest_channel: latestChannel,
      has_multiple_batches: specBatches.length > 1,
      status,
    };
  });
}

/** 按三级筛选条件过滤并排序耗材规格列表。 */
export function filterAndSortSummaries(
  summaries: FilamentSpecSummary[],
  filters: FilamentFilters,
  sortLocale = 'zh-CN',
): FilamentSpecSummary[] {
  const kw = filters.keyword.trim().toLowerCase();

  const filtered = summaries.filter((item) => {
    const { spec } = item;

    if (!filters.showDepleted && filters.stockStatus !== 'depleted' && item.in_stock_count === 0) {
      return false;
    }
    if (filters.colorFamily && spec.color_family !== filters.colorFamily) return false;
    if (filters.material && spec.material !== filters.material) return false;
    if (filters.series && spec.series !== filters.series) return false;
    if (filters.brand && spec.brand !== filters.brand) return false;

    if (filters.stockStatus === 'unopened' && item.unopened_count === 0) return false;
    if (filters.stockStatus === 'opened' && item.opened_count === 0) return false;
    if (filters.stockStatus === 'low_stock' && item.in_stock_count !== 1) return false;
    if (filters.stockStatus === 'depleted' && item.in_stock_count !== 0) return false;

    if (kw) {
      const haystack = [
        spec.color_name,
        getSearchableAliases(spec.color_family),
        spec.official_code,
        getSearchableAliases(spec.material),
        spec.series,
        getSearchableAliases(spec.brand),
        spec.notes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(kw)) return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.sortBy) {
      case 'color_family': {
        const orderA = FAMILY_ORDER.get(a.spec.color_family as never) ?? 99;
        const orderB = FAMILY_ORDER.get(b.spec.color_family as never) ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        return a.spec.color_name.localeCompare(b.spec.color_name, sortLocale);
      }
      case 'name':
        return a.spec.color_name.localeCompare(b.spec.color_name, sortLocale);
      case 'brand':
        return a.spec.brand.localeCompare(b.spec.brand, sortLocale);
      case 'stock_desc':
        return b.in_stock_count - a.in_stock_count;
      case 'recent':
      default: {
        const dateA = a.latest_purchase_date || a.spec.updated_at;
        const dateB = b.latest_purchase_date || b.spec.updated_at;
        return dateB.localeCompare(dateA);
      }
    }
  });
}

/**
 * 严格遵循 PRD 5.5 口径计算全库统计：
 * - 当前持有卷数 = 未拆封 + 已拆封
 * - 在库颜色数：按（外观透明标志 + HEX 或颜色名）去重，不等于规格数
 * - 累计采购金额：统计全部有效单价批次（含已耗尽），缺失单价剔除并单独提示笔数
 */
export function computeVaultStats(
  summaries: FilamentSpecSummary[],
  batches: PurchaseBatch[],
  referenceDate = '2026-12-04',
): VaultStats {
  let inStockSpools = 0;
  let unopenedSpools = 0;
  let openedSpools = 0;
  let depletedSpools = 0;
  let inStockSpecs = 0;

  const uniqueColorKeys = new Set<string>();
  const uniqueMaterials = new Set<string>();
  const colorMap = new Map<string, DistributionItem>();
  const materialMap = new Map<string, DistributionItem>();
  const seriesMap = new Map<string, DistributionItem>();
  const brandMap = new Map<string, DistributionItem>();

  for (const item of summaries) {
    unopenedSpools += item.unopened_count;
    openedSpools += item.opened_count;
    depletedSpools += item.depleted_count;

    if (item.in_stock_count <= 0) continue;

    inStockSpecs += 1;
    inStockSpools += item.in_stock_count;
    uniqueMaterials.add(item.spec.material);

    const colorKey = `${item.spec.color_appearance === 'transparent' ? 'T' : 'S'}:${
      item.spec.color_hex ? item.spec.color_hex.toUpperCase() : item.spec.color_name
    }`;
    uniqueColorKeys.add(colorKey);

    accumulateDist(colorMap, item.spec.color_family, item.in_stock_count, item.spec.color_hex, item.spec.color_appearance === 'transparent');
    accumulateDist(materialMap, item.spec.material, item.in_stock_count);
    accumulateDist(seriesMap, item.spec.series || item.spec.material, item.in_stock_count);
    accumulateDist(brandMap, item.spec.brand, item.in_stock_count);
  }

  let totalSpend = 0;
  let missingPriceBatches = 0;
  let recent7dSpools = 0;
  const sevenDaysAgo = shiftDate(referenceDate, -7);

  for (const batch of batches) {
    if (batch.unit_price === null) {
      missingPriceBatches += 1;
    } else {
      totalSpend += batch.quantity * batch.unit_price;
    }
    if (batch.purchase_date && batch.purchase_date >= sevenDaysAgo) {
      recent7dSpools += batch.quantity;
    }
  }

  return {
    in_stock_spools: inStockSpools,
    unopened_spools: unopenedSpools,
    opened_spools: openedSpools,
    depleted_spools: depletedSpools,
    in_stock_colors: uniqueColorKeys.size,
    in_stock_specs: inStockSpecs,
    in_stock_materials: uniqueMaterials.size,
    recent_7d_spools: recent7dSpools,
    total_spend: totalSpend,
    missing_price_batches: missingPriceBatches,
    color_distribution: sortDist(colorMap),
    material_distribution: sortDist(materialMap),
    series_distribution: sortDist(seriesMap),
    brand_distribution: sortDist(brandMap),
  };
}

function accumulateDist(
  map: Map<string, DistributionItem>,
  label: string,
  spools: number,
  colorHex?: string,
  isTransparent?: boolean,
) {
  const existing = map.get(label);
  if (existing) {
    existing.spools += spools;
    existing.specs_count += 1;
  } else {
    map.set(label, {
      label,
      spools,
      specs_count: 1,
      color_hex: colorHex,
      is_transparent: isTransparent,
    });
  }
}

function sortDist(map: Map<string, DistributionItem>): DistributionItem[] {
  return [...map.values()].sort((a, b) => b.spools - a.spools);
}

function shiftDate(isoDate: string, deltaDays: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}
