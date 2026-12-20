/**
 * 文件职责：提供配件预设分类与单位常量、库存预警判定、摘要聚合、筛选排序及统计纯函数。
 * 所属模块：frontend/src/utils
 * 依赖边界：无副作用纯函数，仅依赖 types/accessory。
 */
import { accessoryDimension } from '@/utils/accessoryGroups';
import type {
  AccessoryBatch,
  BoxPlan,
  AccessoryDistributionItem,
  AccessoryFilters,
  AccessoryItem,
  AccessoryItemSummary,
  AccessoryStats,
  AccessoryStockStatus,
} from '@/types/accessory';

/** 7 大内置预设五金与工具配件分类（支持用户自定义额外分类名称）。 */
export const PRESET_ACCESSORY_CATEGORIES = [
  '螺丝与紧固件',
  '热熔螺母',
  '磁铁',
  '轴承与机械件',
  '电子与功能件',
  '打印易损件',
  '辅助耗材与工具',
] as const;

/** 常用配件计数单位快捷预设。 */
export const PRESET_ACCESSORY_UNITS = ['颗', '个', '根', '米', '盒', '套', '支', '瓶', '包'] as const;

/** 配件库的默认库存视图，采购流水或统计跳转时也使用此入口。 */
export const DEFAULT_ACCESSORY_VIEW = 'cards';

/** 规格能直接用于选件时突出规格，适配机型和包装说明仍以品名为主。 */
export function accessoryHeading(item: Pick<AccessoryItem, 'name' | 'spec_size'>) {
  const spec = item.spec_size.trim();
  // 只识别完整的尺寸或轴承型号，避免把 X2D / P2S 之类的适配列表当作尺寸。
  const dimension = /^(?:M|ST|BT|D|Φ|Ø)?\s*\d+(?:\.\d+)?(?:\s*[x×*]\s*\d+(?:\.\d+)?)*(?:\s*mm)?$/i;
  const specFirst = (dimension.test(spec) && !/^\d+(?:\.\d+)?$/.test(spec))
    || /^\d{3,5}-?(?:ZZ|2Z|2RS|RS|Z)$/i.test(spec);
  const [primary, secondary] = specFirst ? [spec, item.name] : [item.name, spec];
  return { primary, secondary, specFirst, label: [primary, secondary].filter(Boolean).join(' · ') };
}

/** 计算单条配件的库存状态。 */
export function getAccessoryStockStatus(item: AccessoryItem): AccessoryStockStatus {
  if (item.quantity <= 0) return 'out_of_stock';
  if (item.low_stock_threshold > 0 && item.quantity <= item.low_stock_threshold) return 'low_stock';
  return 'in_stock';
}

/** 从采购记录的整单总价与购入数量折算单价，未记价返回 null。 */
export function getUnitPriceFromBatch(batch: AccessoryBatch): number | null {
  if (batch.total_price === null || batch.quantity <= 0) return null;
  return batch.total_price / batch.quantity;
}

/** 仅放行安全的 http/https 链接，防止 javascript: 等非法协议。 */
export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** 按配件 ID 聚合采购记录，生成前端展示用完整摘要。 */
export function buildAccessorySummaries(
  items: AccessoryItem[],
  batches: AccessoryBatch[],
  boxes: BoxPlan[] = [],
): AccessoryItemSummary[] {
  const batchesByItem = new Map<number, AccessoryBatch[]>();
  for (const batch of batches) {
    const list = batchesByItem.get(batch.item_id) ?? [];
    list.push(batch);
    batchesByItem.set(batch.item_id, list);
  }

  const byItem = new Map<number, BoxPlan[]>();
  for (const box of boxes) {
    for (const row of box.rows) {
      const list = byItem.get(row.item_id) ?? [];
      list.push(box);
      byItem.set(row.item_id, list);
    }
  }
  return items.map((item) => {
    const receipts = byItem.get(item.id) ?? [];
    const list = [...(batchesByItem.get(item.id) ?? [])].sort((a, b) => {
      if (b.purchase_date !== a.purchase_date) return b.purchase_date.localeCompare(a.purchase_date);
      return b.id - a.id;
    });
    // 只累加本规格的采购数。组合包没有独立单价，金额只计入整盒汇总。
    let totalPurchased = receipts.reduce((sum, b) =>
      sum + (b.rows.find((row) => row.item_id === item.id)?.quantity ?? 0), 0);
    let totalSpend = 0;
    for (const batch of list) {
      totalPurchased += batch.quantity;
      if (batch.total_price !== null) totalSpend += batch.total_price;
    }
    const latest = list[0];
    return {
      item,
      batches: list,
      boxes: receipts,
      status: getAccessoryStockStatus(item),
      total_purchased: totalPurchased,
      total_spend: totalSpend,
      latest_unit_price: latest ? getUnitPriceFromBatch(latest) : null,
      latest_purchase_date: latest?.purchase_date ?? '',
      latest_channel: latest?.channel ?? '',
    };
  });
}

/** 同一尺寸允许输入 x、* 或乘号，数字字段去除多余零。 */
export function normalizeSpecSearch(value: string) {
  return value.toLowerCase().replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1×')
    .replace(/\d+(?:\.\d+)?/g, (n) => n.replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
}

/** 根据关键词、分类、收纳位置与状态筛选并排序配件列表。 */
export function filterAndSortAccessories(
  summaries: AccessoryItemSummary[],
  filters: AccessoryFilters,
  collatorLocale: string,
): AccessoryItemSummary[] {
  const kw = filters.keyword.trim().toLowerCase();

  const filtered = summaries.filter(({ item, status }) => {
    if (filters.category && item.category !== filters.category) return false;
    if (filters.unlocated && item.location.trim()) return false;
    if (filters.family) {
      const d = accessoryDimension(item);
      if (d?.family !== filters.family || (filters.dimension && filters.dimension !== d.dimension)) return false;
    }
    if (filters.location && item.location !== filters.location) return false;
    if (filters.stockStatus !== 'all' && status !== filters.stockStatus) return false;
    if (!kw) return true;
    return (
      item.name.toLowerCase().includes(kw) ||
      normalizeSpecSearch(item.spec_size).includes(normalizeSpecSearch(kw)) ||
      item.material_finish.toLowerCase().includes(kw) ||
      item.category.toLowerCase().includes(kw) ||
      item.location.toLowerCase().includes(kw) ||
      item.notes.toLowerCase().includes(kw)
    );
  });

  const collator = new Intl.Collator(collatorLocale, { numeric: true, sensitivity: 'base' });
  const sorted = [...filtered];

  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'name':
        return collator.compare(`${a.item.name} ${a.item.spec_size}`, `${b.item.name} ${b.item.spec_size}`);
      case 'category': {
        const cmp = collator.compare(a.item.category, b.item.category);
        return cmp !== 0 ? cmp : collator.compare(a.item.spec_size, b.item.spec_size);
      }
      case 'stock_asc':
        return a.item.quantity - b.item.quantity || b.item.id - a.item.id;
      case 'stock_desc':
        return b.item.quantity - a.item.quantity || b.item.id - a.item.id;
      case 'recent':
      default:
        return b.item.updated_at.localeCompare(a.item.updated_at) || b.item.id - a.item.id;
    }
  });

  return sorted;
}

/** 计算配件库统计 KPI、按分类分布与按收纳位置分布。 */
export function computeAccessoryStats(
  summaries: AccessoryItemSummary[],
  batches: AccessoryBatch[],
  boxes: BoxPlan[] = [],
): AccessoryStats {
  let inStockItems = 0;
  let lowStockItems = 0;
  let outOfStockItems = 0;
  let totalSpend = 0;
  let missingPriceBatches = 0;

  const categoryMap = new Map<string, AccessoryDistributionItem>();
  const locationMap = new Map<string, AccessoryDistributionItem>();

  for (const b of batches) {
    if (b.total_price === null) {
      missingPriceBatches += 1;
    } else {
      totalSpend += b.total_price;
    }
  }

  for (const s of summaries) {
    if (s.status === 'out_of_stock') {
      outOfStockItems += 1;
    } else {
      inStockItems += 1;
      if (s.status === 'low_stock') lowStockItems += 1;
    }

    const catKey = s.item.category || '其他';
    const catCur = categoryMap.get(catKey) ?? {
      label: catKey,
      items_count: 0,
      total_quantity: 0,
      total_spend: 0,
    };
    catCur.items_count += 1;
    catCur.total_quantity += s.item.quantity;
    catCur.total_spend += s.total_spend;
    categoryMap.set(catKey, catCur);

    const locKey = s.item.location.trim();
    if (locKey) {
      const locCur = locationMap.get(locKey) ?? {
        label: locKey,
        items_count: 0,
        total_quantity: 0,
        total_spend: 0,
      };
      locCur.items_count += 1;
      locCur.total_quantity += s.item.quantity;
      locCur.total_spend += s.total_spend;
      locationMap.set(locKey, locCur);
    }
  }

  // 按下单时的分类和位置归集，每个盒号只计算一次。
  for (const box of boxes) {
    const amount = (box.total_cents ?? 0) / 100;
    totalSpend += amount;
    const cat = categoryMap.get(box.input.category);
    const loc = locationMap.get(box.input.location);
    if (cat) cat.total_spend += amount;
    if (loc) loc.total_spend += amount;
  }

  const byCountDesc = (a: AccessoryDistributionItem, b: AccessoryDistributionItem) =>
    b.items_count - a.items_count || b.total_spend - a.total_spend;

  return {
    total_items: summaries.length,
    in_stock_items: inStockItems,
    low_stock_items: lowStockItems,
    out_of_stock_items: outOfStockItems,
    total_categories: categoryMap.size,
    total_locations: locationMap.size,
    total_spend: totalSpend,
    missing_price_batches: missingPriceBatches,
    category_distribution: [...categoryMap.values()].sort(byCountDesc),
    location_distribution: [...locationMap.values()].sort(byCountDesc),
  };
}

/** 新增和补货使用本地日历日期，避免东八区凌晨默认到昨天。 */
export function localDate() {
  return new Date().toLocaleDateString('sv-SE');
}
