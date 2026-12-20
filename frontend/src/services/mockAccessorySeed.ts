/**
 * 文件职责：提供无后端离线演示态的配件库初始示例数据与 localStorage 持久化读写。
 * 所属模块：frontend/src/services
 * 依赖边界：仅在用户主动选择离线演示模式时使用，严禁在连接后端时读取。
 */
import type { AccessorySnapshotData } from '@/types/accessory';

const ACCESSORY_DEMO_STORAGE_KEY = 'filament_vault_accessories_demo_v1';

export function createAccessorySeedData(): AccessorySnapshotData {
  const now = '2026-12-08T10:00:00Z';
  return {
    items: [
      {
        id: 1,
        category: '螺丝与紧固件',
        name: '内六角杯头螺丝',
        spec_size: 'M3×10',
        material_finish: '304不锈钢',
        unit: '颗',
        quantity: 68,
        low_stock_threshold: 20,
        location: 'A盒-3格',
        purchase_url: '',
        notes: '最常用结构连接件，Voron / Gridfinity 高频消耗',
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        category: '螺丝与紧固件',
        name: '沉头自攻螺丝',
        spec_size: 'BT2×6',
        material_finish: '发黑碳钢',
        unit: '颗',
        quantity: 12,
        low_stock_threshold: 15,
        location: 'A盒-1格',
        purchase_url: '',
        notes: '适配拓竹官方外壳小孔位，快缺货注意补货',
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        category: '热熔螺母',
        name: '滚花热熔铜螺母',
        spec_size: 'M3×4×5',
        material_finish: '黄铜',
        unit: '颗',
        quantity: 110,
        low_stock_threshold: 25,
        location: 'B盒-2格',
        purchase_url: '',
        notes: '烙铁 220°C 压入 PLA/PETG 孔位（预留孔 4.6mm）',
        created_at: now,
        updated_at: now,
      },
      {
        id: 4,
        category: '磁铁',
        name: '强力圆形钕磁铁',
        spec_size: 'D6×2',
        material_finish: 'N52 镀镍',
        unit: '颗',
        quantity: 45,
        low_stock_threshold: 15,
        location: 'C盒-1格',
        purchase_url: '',
        notes: 'Gridfinity 底座与磁吸盒盖通用尺寸',
        created_at: now,
        updated_at: now,
      },
      {
        id: 5,
        category: '轴承与机械件',
        name: '深沟球轴承',
        spec_size: '608ZZ',
        material_finish: '轴承钢',
        unit: '个',
        quantity: 16,
        low_stock_threshold: 4,
        location: '抽屉2-左',
        purchase_url: '',
        notes: '料盘滚轮支架、解压陀螺常用',
        created_at: now,
        updated_at: now,
      },
      {
        id: 6,
        category: '打印易损件',
        name: '硬化钢热端喷嘴',
        spec_size: '0.4mm',
        material_finish: '硬化钢',
        unit: '个',
        quantity: 2,
        low_stock_threshold: 2,
        location: '工具箱-上层',
        purchase_url: '',
        notes: '打印 CF 碳纤/夜光料专用',
        created_at: now,
        updated_at: now,
      },
      {
        id: 7,
        category: '电子与功能件',
        name: 'LED 暖白贴片灯带',
        spec_size: '5V USB',
        material_finish: '2700K 暖白',
        unit: '套',
        quantity: 4,
        low_stock_threshold: 2,
        location: '抽屉3-右',
        purchase_url: '',
        notes: '灯箱/小夜灯打印件配套',
        created_at: now,
        updated_at: now,
      },
      {
        id: 8,
        category: '辅助耗材与工具',
        name: '可变色硅胶干燥剂',
        spec_size: '10g/小包',
        material_finish: '橙变绿指示',
        unit: '包',
        quantity: 0,
        low_stock_threshold: 5,
        location: '干燥箱柜',
        purchase_url: '',
        notes: '已用完，待随单补货',
        created_at: now,
        updated_at: now,
      },
    ],
    batches: [
      {
        id: 1,
        item_id: 1,
        purchase_date: '2026-11-18',
        channel: '淘宝',
        quantity: 100,
        total_price: 8.8,
        currency: 'CNY',
        notes: '100 颗袋装',
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        item_id: 3,
        purchase_date: '2026-11-22',
        channel: '拼多多',
        quantity: 150,
        total_price: 14.5,
        currency: 'CNY',
        notes: '含 M3×4×5 150 颗盒装',
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        item_id: 4,
        purchase_date: '2026-12-01',
        channel: '淘宝',
        quantity: 60,
        total_price: 16.0,
        currency: 'CNY',
        notes: 'N52 强磁',
        created_at: now,
        updated_at: now,
      },
      {
        id: 4,
        item_id: 6,
        purchase_date: '2026-10-15',
        channel: '拓竹官方商城',
        quantity: 2,
        total_price: 138.0,
        currency: 'CNY',
        notes: '原厂热端组件备用',
        created_at: now,
        updated_at: now,
      },
    ],
  };
}

export function loadAccessoryDemoData(): AccessorySnapshotData {
  try {
    const raw = window.localStorage.getItem(ACCESSORY_DEMO_STORAGE_KEY);
    if (!raw) {
      const seed = createAccessorySeedData();
      saveAccessoryDemoData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AccessorySnapshotData>;
    if (!Array.isArray(parsed.items) || !Array.isArray(parsed.batches)) {
      const seed = createAccessorySeedData();
      saveAccessoryDemoData(seed);
      return seed;
    }
    return { items: parsed.items, batches: parsed.batches, stock_events: parsed.stock_events ?? [] };
  } catch {
    return createAccessorySeedData();
  }
}

export function saveAccessoryDemoData(data: AccessorySnapshotData): void {
  try {
    window.localStorage.setItem(ACCESSORY_DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 忽略浏览器隐身模式配额限制
  }
}

export function resetAccessoryDemoData(): AccessorySnapshotData {
  const seed = createAccessorySeedData();
  saveAccessoryDemoData(seed);
  return seed;
}
