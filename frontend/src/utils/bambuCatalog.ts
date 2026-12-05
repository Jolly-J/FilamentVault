/**
 * 文件职责：内置拓竹 Bambu Lab 官方完整材质与种类清单、常用品牌/渠道、透明色与常规色板预设。
 * 所属模块：frontend/src/utils
 * 依赖边界：纯静态数据常量与查询辅助函数，支撑第二级（材质/种类）与第三级（品牌）管理。
 */
import type { ColorAppearance, CustomOption } from '@/types/api';

export interface MaterialCatalogEntry {
  material: string;
  description: string;
  seriesList: string[];
}

/**
 * 拓竹 Bambu Lab 官方全系材质与对应种类/产品系列清单。
 * 保持 material（材质）与 series（种类）严格分离，供字典初始化与联动选择使用。
 */
export const BAMBU_MATERIAL_CATALOG: MaterialCatalogEntry[] = [
  {
    material: 'PLA',
    description: '日常易打、色彩最丰富的基础与美学系列',
    seriesList: [
      'PLA Basic',
      'PLA Matte',
      'PLA Silk',
      'PLA Silk+',
      'PLA Translucent',
      'PLA Metal',
      'PLA Marble',
      'PLA Sparkle',
      'PLA Glow',
      'PLA Wood',
      'PLA Galaxy',
      'PLA Aero',
      'PLA Tough',
      'PLA-CF',
      'PLA-GF',
    ],
  },
  {
    material: 'PETG',
    description: '兼顾韧性、耐温性与透明光学表现的通用工程料',
    seriesList: ['PETG HF', 'PETG Basic', 'PETG Translucent', 'PETG-CF'],
  },
  {
    material: 'ABS',
    description: '高耐热与抗冲击结构件材质（需封箱打印）',
    seriesList: ['ABS', 'ABS-GF'],
  },
  {
    material: 'ASA',
    description: '抗紫外线与耐候室外工程材质',
    seriesList: ['ASA', 'ASA Aero', 'ASA-CF'],
  },
  {
    material: 'TPU',
    description: '柔韧弹性体材料（含支持 AMS 的高硬度 TPU）',
    seriesList: ['TPU 95A HF', 'TPU 95A', 'TPU for AMS', 'TPU 90A', 'TPU 85A'],
  },
  {
    material: 'PA',
    description: '尼龙高强度耐磨工程材料',
    seriesList: ['PAHT-CF', 'PA6-CF', 'PA6-GF', 'PA12-CF'],
  },
  {
    material: 'PC',
    description: '聚碳酸酯高耐温高冲击材质',
    seriesList: ['PC', 'PC FR', 'PC-CF'],
  },
  {
    material: '工程料',
    description: '特种高温与高模量碳纤维增强材料',
    seriesList: ['PET-CF', 'PPA-CF', 'PPS-CF'],
  },
  {
    material: '支撑材料',
    description: '专用易剥离或水溶支撑耗材',
    seriesList: ['Support for PLA/PETG', 'Support for PLA', 'Support for PA/PET', 'PVA', 'BVOH'],
  },
];

export const DEFAULT_BRANDS = [
  'Bambu Lab',
  'R3D',
  'eSUN / 易生',
  'Polymaker',
  'SUNLU / 三绿',
  'TINMORRY / 天瑞',
];

export const DEFAULT_CHANNELS = [
  '拓竹官方商城',
  '京东',
  '淘宝',
  '抖音',
  '拼多多',
];

export const PACKAGING_OPTIONS = ['带盘装', '无盘装'] as const;

export interface ColorPreset {
  name: string;
  hex: string;
  appearance: ColorAppearance;
}

/** 透明色专项快捷预设（覆盖无色冰透与常用有色半透耗材）。 */
export const TRANSPARENT_COLOR_PRESETS: ColorPreset[] = [
  { name: '冰透无色', hex: '#F1F5F9', appearance: 'transparent' },
  { name: '透明湖蓝', hex: '#38BDF8', appearance: 'transparent' },
  { name: '透明翡翠绿', hex: '#34D399', appearance: 'transparent' },
  { name: '透明琥珀橙', hex: '#FB923C', appearance: 'transparent' },
  { name: '透明樱桃红', hex: '#F87171', appearance: 'transparent' },
  { name: '透明烟灰', hex: '#94A3B8', appearance: 'transparent' },
];

/** 常规实体与特殊效果快捷预设色。 */
export const SOLID_COLOR_PRESETS: ColorPreset[] = [
  { name: '象牙白', hex: '#ECE9DF', appearance: 'solid' },
  { name: '哑光黑', hex: '#22262E', appearance: 'matte' },
  { name: '向日葵黄', hex: '#F1C94A', appearance: 'solid' },
  { name: '钴蓝', hex: '#4B82E6', appearance: 'solid' },
  { name: '砖红', hex: '#CC5A54', appearance: 'solid' },
  { name: '鼠尾草绿', hex: '#94AA86', appearance: 'matte' },
  { name: '可可棕', hex: '#866D5B', appearance: 'matte' },
  { name: '浅卡其', hex: '#D3C2B0', appearance: 'matte' },
  { name: '樱花粉', hex: '#F4C2CD', appearance: 'solid' },
  { name: '丝绸香槟金', hex: '#D4B475', appearance: 'silk' },
];

/** 判断系列名称是否属于官方透明系列，便于表单自动联动外观为「透明色」。 */
export function isTranslucentSeriesName(series: string): boolean {
  const lower = series.toLowerCase();
  return lower.includes('translucent') || lower.includes('透明');
}

/** 生成用于初始化字典表（custom_options）的拓竹全系与默认选项。 */
export function buildInitialOptions(): CustomOption[] {
  const now = '2026-12-01T00:00:00Z';
  const result: CustomOption[] = [];
  let nextId = 1;

  BAMBU_MATERIAL_CATALOG.forEach((entry, matIdx) => {
    result.push({
      id: nextId++,
      category: 'material',
      value: entry.material,
      sort_order: (matIdx + 1) * 10,
      created_at: now,
    });
    entry.seriesList.forEach((series, serIdx) => {
      result.push({
        id: nextId++,
        category: 'series',
        value: series,
        parent_material: entry.material,
        sort_order: (serIdx + 1) * 10,
        created_at: now,
      });
    });
  });

  DEFAULT_BRANDS.forEach((brand, idx) => {
    result.push({
      id: nextId++,
      category: 'brand',
      value: brand,
      sort_order: (idx + 1) * 10,
      created_at: now,
    });
  });

  DEFAULT_CHANNELS.forEach((channel, idx) => {
    result.push({
      id: nextId++,
      category: 'channel',
      value: channel,
      sort_order: (idx + 1) * 10,
      created_at: now,
    });
  });

  return result;
}
