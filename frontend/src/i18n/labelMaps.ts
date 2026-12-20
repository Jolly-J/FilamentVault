/**
 * 文件职责：提供色系、材质、品牌、渠道、外观质感与双语色名的展示层无损映射（不改动底层存储值）。
 * 所属模块：frontend/src/i18n
 * 依赖边界：无副作用纯函数，仅依赖 i18n/types 与 types/api。
 */
import type { LocaleCode } from '@/i18n/types';
import type { ColorAppearance } from '@/types/api';

const COLOR_FAMILY_EN: Record<string, string> = {
  透明色: 'Transparent',
  白色系: 'White',
  灰色系: 'Gray',
  黑色系: 'Black',
  红色系: 'Red',
  橙色系: 'Orange',
  黄色系: 'Yellow',
  绿色系: 'Green',
  蓝色系: 'Blue',
  紫色系: 'Purple',
  粉色系: 'Pink',
  棕色系: 'Brown',
  多色: 'Multicolor',
  其他: 'Other',
};

const MATERIAL_EN: Record<string, string> = {
  工程料: 'Engineering',
  支撑材料: 'Support',
  其他: 'Other',
};

const BRAND_EN: Record<string, string> = {
  'eSUN / 易生': 'eSUN',
  'SUNLU / 三绿': 'SUNLU',
  'TINMORRY / 天瑞': 'TINMORRY',
  未知品牌: 'Unknown Brand',
};

const CHANNEL_EN: Record<string, string> = {
  拓竹官方商城: 'Bambu Store',
  京东: 'JD.com',
  淘宝: 'Taobao',
  抖音: 'Douyin',
  拼多多: 'Pinduoduo',
};

const PACKAGING_EN: Record<string, string> = {
  带盘装: 'With Spool',
  无盘装: 'Refill',
  '无盘装（Refill）': 'Refill',
};

const ACCESSORY_CATEGORY_EN: Record<string, string> = {
  螺丝与紧固件: 'Screws & Fasteners',
  热熔螺母: 'Heat-Set Inserts',
  磁铁: 'Magnets',
  轴承与机械件: 'Bearings & Hardware',
  电子与功能件: 'Electronics & Kits',
  打印易损件: 'Printer Consumables',
  辅助耗材与工具: 'Tools & Supplies',
  其他: 'Other',
};

const ACCESSORY_UNIT_EN: Record<string, string> = {
  颗: 'pcs',
  个: 'pcs',
  根: 'rods',
  米: 'm',
  盒: 'boxes',
  套: 'sets',
  支: 'tubes',
  瓶: 'btls',
  包: 'packs',
};

const APPEARANCE_ZH: Record<string, string> = {
  solid: '标准',
  matte: '哑光',
  transparent: '透明色',
  silk: '丝绸',
  glow: '夜光',
  gradient: '渐变',
  cf: '碳纤维',
  multicolor: '多色',
};

const APPEARANCE_EN: Record<string, string> = {
  solid: 'Solid',
  matte: 'Matte',
  transparent: 'Transparent',
  silk: 'Silk',
  glow: 'Glow',
  gradient: 'Gradient',
  cf: 'CF',
  multicolor: 'Multicolor',
};

const QUICK_COLOR_EN: Record<string, string> = {
  冰透无色: 'Clear Transparent',
  透明湖蓝: 'Transparent Cyan',
  透明翡翠绿: 'Transparent Emerald',
  透明琥珀橙: 'Transparent Amber',
  透明樱桃红: 'Transparent Cherry Red',
  透明烟灰: 'Transparent Smoke',
  象牙白: 'Ivory White',
  哑光黑: 'Matte Black',
  向日葵黄: 'Sunflower Yellow',
  钴蓝: 'Cobalt Blue',
  砖红: 'Brick Red',
  鼠尾草绿: 'Sage Green',
  可可棕: 'Cocoa Brown',
  浅卡其: 'Light Khaki',
  樱花粉: 'Sakura Pink',
  丝绸香槟金: 'Silk Champagne Gold',
  透明色: 'Transparent',
  白色: 'White',
  纯白: 'Pure White',
  米白: 'Cream White',
  黑色: 'Black',
  纯黑: 'Pure Black',
  灰色: 'Gray',
  深灰: 'Dark Gray',
  浅灰: 'Light Gray',
  红色: 'Red',
  中国红: 'Crimson Red',
  酒红: 'Wine Red',
  橘橙色: 'Tangerine',
  橙色: 'Orange',
  黄色: 'Yellow',
  绿色: 'Green',
  墨绿: 'Dark Green',
  薄荷绿: 'Mint Green',
  蓝色: 'Blue',
  浅蓝: 'Light Blue',
  天蓝: 'Sky Blue',
  宝石蓝: 'Sapphire Blue',
  深蓝: 'Navy Blue',
  紫色: 'Purple',
  粉色: 'Pink',
  棕色: 'Brown',
  金色: 'Gold',
  银色: 'Silver',
  古铜色: 'Bronze',
};

const SERIES_EN: Record<string, string> = {
  未分类系列: 'Uncategorized',
  黑灰白: 'Monochrome',
  'PLA 哑光': 'PLA Matte',
  'PLA 普通': 'PLA Basic',
  'PLA 基础': 'PLA Basic',
  'PLA 透明': 'PLA Translucent',
  'PLA 丝绸': 'PLA Silk',
  'PLA 高速': 'PLA High Speed',
  'PETG 普通': 'PETG Basic',
  'PETG 基础': 'PETG Basic',
  'PETG 哑光': 'PETG Matte',
  'PETG 透明': 'PETG Translucent',
  'PETG 半透明': 'PETG Translucent',
  'ABS 普通': 'ABS Basic',
  'TPU 95A': 'TPU 95A',
};

const SERIES_TOKEN_EN: Array<[RegExp, string]> = [
  [/半透明/g, 'Translucent'],
  [/透明/g, 'Translucent'],
  [/哑光/g, 'Matte'],
  [/普通/g, 'Basic'],
  [/基础/g, 'Basic'],
  [/丝绸/g, 'Silk'],
  [/高速/g, 'High Speed'],
  [/夜光/g, 'Glow'],
  [/渐变/g, 'Gradient'],
  [/碳纤维/g, 'CF'],
  [/玻纤/g, 'GF'],
  [/金属/g, 'Metallic'],
  [/工程/g, 'Engineering'],
  [/支撑/g, 'Support'],
];

/** 映射第一级色系名称用于展示；筛选提交仍沿用底层值保证数据库一致。 */
export function displayColorFamily(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  return COLOR_FAMILY_EN[value] ?? value;
}

/** 映射材质大类显示名。 */
export function displayMaterial(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  return MATERIAL_EN[value] ?? value;
}

/** 映射产品系列/质感分组标签（优先精确字典，其次替换常见中文质感后缀，兼容用户历史中文系列）。 */
export function displaySeriesLabel(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  if (SERIES_EN[value]) return SERIES_EN[value];
  if (MATERIAL_EN[value]) return MATERIAL_EN[value];
  let mapped = value;
  for (const [pattern, replacement] of SERIES_TOKEN_EN) {
    mapped = mapped.replace(pattern, replacement);
  }
  return mapped.replace(/\s+/g, ' ').trim();
}

/**
 * 手机只显示一次系列中已有的材质前缀，例如「PLA 哑光」。
 * 入参均为本地化后的展示名，不据此推断或修改材质、系列字段。
 */
export function compactMaterialLabel(material: string, series: string): string {
  if (!series || series === material) return material;
  if (!material || series.startsWith(material + ' ') || series.startsWith(material + '-')) return series;
  return [material, series].join(' · ');
}

/** 映射耗材品牌显示名。 */
export function displayBrand(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  return BRAND_EN[value] ?? value;
}

/** 映射购买渠道显示名。 */
export function displayChannel(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  return CHANNEL_EN[value] ?? value;
}

/** 映射包装类型显示名。 */
export function displayPackaging(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  return PACKAGING_EN[value] ?? value;
}

/** 映射外观/质感标签。 */
export function displayAppearance(appearance: ColorAppearance | string, locale: LocaleCode): string {
  if (locale === 'zh-CN') return APPEARANCE_ZH[appearance] ?? appearance;
  return APPEARANCE_EN[appearance] ?? appearance;
}

/** 映射色名：英文模式下自动提取形如「卡其色 (Beige)」括号内的英文，兼容快速参考色与自定义名称。 */
export function displayColorName(name: string, locale: LocaleCode): string {
  const trimmed = name.trim();
  if (!trimmed || locale === 'zh-CN') return trimmed;
  if (QUICK_COLOR_EN[trimmed]) return QUICK_COLOR_EN[trimmed];
  const parenMatch = trimmed.match(/^[\u4e00-\u9fff\s/+-]+\(\s*([A-Za-z0-9][A-Za-z0-9\s\-+/'&.]*)\s*\)$/);
  if (parenMatch) return parenMatch[1].trim();
  return trimmed;
}

/** 映射配件分类显示名。 */
export function displayAccessoryCategory(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  return ACCESSORY_CATEGORY_EN[value] ?? value;
}

/** 映射配件单位显示名。 */
export function displayAccessoryUnit(value: string, locale: LocaleCode): string {
  if (!value || locale === 'zh-CN') return value;
  return ACCESSORY_UNIT_EN[value] ?? value;
}

/** 返回某个字段值在中英双语下可能用于搜索匹配的所有关键词，提升英文筛选命中率。 */
export function getSearchableAliases(value: string): string {
  if (!value) return '';
  const seriesAlias = displaySeriesLabel(value, 'en');
  const extras = [
    COLOR_FAMILY_EN[value],
    MATERIAL_EN[value],
    seriesAlias !== value ? seriesAlias : undefined,
    BRAND_EN[value],
    CHANNEL_EN[value],
    PACKAGING_EN[value],
    ACCESSORY_CATEGORY_EN[value],
    ACCESSORY_UNIT_EN[value],
    QUICK_COLOR_EN[value],
  ].filter(Boolean);
  return extras.length > 0 ? `${value} ${extras.join(' ')}` : value;
}
