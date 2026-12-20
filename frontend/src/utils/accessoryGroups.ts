/**
 * 文件职责：按实际库存拆分紧固件和磁铁尺寸，生成规格矩阵与独立配件。
 * 所属模块：frontend/src/utils
 * 依赖边界：仅计算展示分组，禁止合并库存或写回规格。
 */
import type { AccessoryItem, AccessoryItemSummary } from '@/types/accessory';

/** 识别可比较的螺纹和直径，避免把适配机型与包装重量误作长度。 */
export function accessoryDimension(item: AccessoryItem) {
  const spec = item.spec_size.toUpperCase().replace(/\s/g, '').replace(/[X*]/g, '×').replace(/MM$/, '');
  const match = /^(M|ST|BT|D|Φ|Ø)?(\d+(?:\.\d+)?)(?:×(\d+(?:\.\d+)?)(?:×\d+(?:\.\d+)?)?)?$/.exec(spec);
  if (!match) return;
  const prefix = match[1] || (/磁铁|磁石|magnet/i.test(item.name + item.category) ? 'D' : '');
  if (!prefix) return;
  const size = Number(match[2]);
  const family = (/[DΦØ]/.test(prefix) ? 'Ø' : prefix) + size;
  return { family, dimension: match[3] ? Number(match[3]) + ' mm' : '', size };
}

const numeric = new Intl.Collator(undefined, { numeric: true });

/** 同名同材质同位置且不同尺寸才放在同一矩阵，重名重规格保持独立。 */
export function splitMatrices(items: AccessoryItemSummary[]) {
  const buckets = new Map<string, AccessoryItemSummary[]>();
  const singles: AccessoryItemSummary[] = [];
  for (const s of items) {
    const i = s.item;
    const d = accessoryDimension(i);
    if (!d?.dimension && !(/^\d{3,5}(?:-?(?:ZZ|2Z|2RS|RS|Z))?$/i.test(i.spec_size) && /轴承|bearing/i.test(i.name))) {
      singles.push(s);
      continue;
    }
    const key = JSON.stringify([i.category, i.name, i.material_finish, i.unit, i.location]);
    const group = buckets.get(key) ?? [];
    group.push(s);
    buckets.set(key, group);
  }
  const matrices = [];
  for (const [key, rows] of buckets) {
    if (rows.length < 2 || new Set(rows.map((s) => s.item.spec_size)).size !== rows.length) {
      singles.push(...rows);
      continue;
    }
    rows.sort((a, b) => {
      const x = accessoryDimension(a.item), y = accessoryDimension(b.item);
      return x && y ? x.size - y.size || parseFloat(x.dimension) - parseFloat(y.dimension)
        : numeric.compare(a.item.spec_size, b.item.spec_size);
    });
    matrices.push({ key, rows });
  }
  return { matrices, singles };
}

/** 旧版逐项补录没有盒号。只按明确写有套装且拆盒的相同完整备注归组，不创建关联或采购。 */
export function legacyKits(rows: AccessoryItemSummary[]) {
  const groups = new Map<string, AccessoryItemSummary[]>();
  for (const s of rows) {
    const note = s.item.notes.trim();
    if (!/套装|组合包|套件|kit|assortment/i.test(note) || !/拆分|拆盒|分拆|unpacked|split/i.test(note)) continue;
    const list = groups.get(note) ?? [];
    list.push(s);
    groups.set(note, list);
  }
  return [...groups].filter(([, list]) => list.length > 1);
}
