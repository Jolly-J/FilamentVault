/**
 * 文件职责：维护第一级「颜色管理」的色系体系（含透明色、基础色系、多色）及 HEX 自动归类与浅色描边判断纯函数。
 * 所属模块：frontend/src/utils
 * 依赖边界：纯函数工具，仅依赖 types/api，无副作用。
 */
import type { ColorAppearance } from '@/types/api';

export type ColorFamily =
  | '透明色'
  | '白色系'
  | '灰色系'
  | '黑色系'
  | '红色系'
  | '橙色系'
  | '黄色系'
  | '绿色系'
  | '蓝色系'
  | '紫色系'
  | '粉色系'
  | '棕色系'
  | '多色'
  | '其他';

export interface ColorFamilyMeta {
  name: ColorFamily;
  swatchHex: string;
  isTransparent?: boolean;
}

/** 第一级颜色管理全量有序色系，用于色系分组展示与筛选。 */
export const COLOR_FAMILIES: ColorFamilyMeta[] = [
  { name: '透明色', swatchHex: '#E2F1FF', isTransparent: true },
  { name: '白色系', swatchHex: '#F3F2EE' },
  { name: '灰色系', swatchHex: '#94A3B8' },
  { name: '黑色系', swatchHex: '#1F242D' },
  { name: '红色系', swatchHex: '#DC4C46' },
  { name: '橙色系', swatchHex: '#F97316' },
  { name: '黄色系', swatchHex: '#F4CE52' },
  { name: '绿色系', swatchHex: '#4E9A6D' },
  { name: '蓝色系', swatchHex: '#4B82E6' },
  { name: '紫色系', swatchHex: '#8B5CF6' },
  { name: '粉色系', swatchHex: '#F4A6B8' },
  { name: '棕色系', swatchHex: '#7D6352' },
  { name: '多色', swatchHex: '#EC4899' },
  { name: '其他', swatchHex: '#CBD5E1' },
];

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** 判断字符串是否为标准 6 位 HEX 颜色值（如 #795548）。 */
export function isValidHexColor(hex: string): boolean {
  return HEX_PATTERN.test(hex.trim());
}

/**
 * 判断颜色是否属于高亮度浅色（如象牙白、浅灰白、浅卡其）。
 * 浅色色样必须补充细描边，避免在浅色玻璃或白底卡片上视觉融化。
 */
export function isLightColor(hex: string): boolean {
  if (!isValidHexColor(hex)) return true;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.8;
}

/** 根据外观类型与 HEX 自动归类第一级色系：无彩色改用 RGB 色度差（Chroma）防浅色误判，棕色与粉红结合明度/饱和度精准区分。 */
export function inferColorFamily(hex: string, appearance: ColorAppearance = 'solid'): ColorFamily {
  if (appearance === 'transparent') return '透明色';
  if (appearance === 'multicolor') return '多色';

  const normalized = hex.trim();
  if (!isValidHexColor(normalized)) {
    return '其他';
  }

  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const delta = max - min;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  // 1. 黑/白/灰采用 RGB 色度差 delta，避免 HSL 对高亮暖白（如 #F7F3ED）放大饱和度导致误判为橙色
  if (l <= 0.16 || (max <= 0.27 && delta <= 0.08)) return '黑色系';
  if (l >= 0.87 && delta <= 0.11) return '白色系';
  if (delta <= 0.08 || (s <= 0.14 && delta <= 0.14)) return '灰色系';

  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  // 2. 棕色系：仅低中明度或低饱和度的暖色/古铜色归棕色，高饱和亮橙（如 #FD620C）不误入棕色
  if ((h >= 12 && h <= 56 && l < 0.45 && s < 0.65) || (h >= 15 && h <= 45 && l < 0.56 && s < 0.5)) {
    return '棕色系';
  }

  // 3. 红色 / 粉色：中偏高明度或偏玫红浅调归粉色系，正红/深红归红色系
  if (h < 15 || h >= 335) {
    return l >= 0.6 || (h >= 340 && l >= 0.57 && b > g * 1.15) ? '粉色系' : '红色系';
  }
  if (h >= 305) return l >= 0.52 ? '粉色系' : '紫色系';

  // 4. 其余彩色按色相划分（橙色上限收紧到 38°，让金色归入黄色系）
  if (h < 38) return '橙色系';
  if (h < 68) return '黄色系';
  if (h < 168) return '绿色系';
  if (h < 252) return '蓝色系';
  return '紫色系';
}
