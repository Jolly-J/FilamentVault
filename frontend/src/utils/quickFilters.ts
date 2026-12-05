/**
 * 文件职责：根据当前视图模式与上游筛选条件，计算总览页上下文智能联动快捷芯片（材质 → 种类下钻 / 色系 / 品牌联动）。
 * 所属模块：frontend/src/utils
 * 依赖边界：无副作用纯函数，仅依赖 types/api 与 utils/bambuCatalog、colorFamily、formatters。
 */
import type { FilamentFilters, FilamentSpecSummary, OverviewViewMode } from '@/types/api';
import { BAMBU_MATERIAL_CATALOG } from '@/utils/bambuCatalog';
import { COLOR_FAMILIES } from '@/utils/colorFamily';
import { filterAndSortSummaries } from '@/utils/formatters';

export type QuickChipDimension = 'colorFamily' | 'material' | 'series' | 'brand';

export interface QuickChipItem {
  value: string; // 空字符串代表「全部」
  label: string;
  count: number;
  active: boolean;
}

export interface QuickChipsModel {
  dimension: QuickChipDimension;
  chips: QuickChipItem[];
  transparentShortcut: {
    visible: boolean;
    count: number;
    active: boolean;
  };
}

const MATERIAL_ORDER = new Map(BAMBU_MATERIAL_CATALOG.map((m, idx) => [m.material, idx]));
const FAMILY_ORDER = new Map(COLOR_FAMILIES.map((f, idx) => [f.name, idx]));

/**
 * 计算总览页下排快捷芯片模型：
 * 1. 计算基线数据时故意剥离当前芯片掌控的维度，确保切换同级芯片时其余可用选项不会消失；
 * 2. 只返回 count > 0 的真实有货选项，彻底消灭 0 库存死选项。
 */
export function buildContextualQuickChips(
  summaries: FilamentSpecSummary[],
  filters: FilamentFilters,
  viewMode: OverviewViewMode,
): QuickChipsModel {
  const dimension: QuickChipDimension =
    viewMode === 'color_groups'
      ? 'colorFamily'
      : viewMode === 'brand_groups'
        ? 'brand'
        : filters.material || viewMode === 'series_groups'
          ? 'series'
          : 'material';

  // 剥离当前芯片所控维度，保留其余全部筛选约束（如关键字、品牌、状态、是否显示已耗尽）。
  const baseFilters: FilamentFilters = {
    ...filters,
    ...(dimension === 'colorFamily' ? { colorFamily: '' } : {}),
    ...(dimension === 'material' ? { material: '', series: '' } : {}),
    ...(dimension === 'series' ? { series: '' } : {}),
    ...(dimension === 'brand' ? { brand: '' } : {}),
  };

  const baseList = filterAndSortSummaries(summaries, baseFilters);
  const countMap = new Map<string, number>();

  for (const item of baseList) {
    const key =
      dimension === 'colorFamily'
        ? item.spec.color_family || '其他'
        : dimension === 'material'
          ? item.spec.material || '其他'
          : dimension === 'brand'
            ? item.spec.brand || '未知品牌'
            : item.spec.series || item.spec.material || '未分类系列';
    countMap.set(key, (countMap.get(key) ?? 0) + 1);
  }

  const orderedEntries = [...countMap.entries()].sort(([aKey, aCnt], [bKey, bCnt]) => {
    if (dimension === 'colorFamily') {
      return (FAMILY_ORDER.get(aKey as never) ?? 99) - (FAMILY_ORDER.get(bKey as never) ?? 99);
    }
    if (dimension === 'material') {
      const diff = (MATERIAL_ORDER.get(aKey) ?? 99) - (MATERIAL_ORDER.get(bKey) ?? 99);
      return diff !== 0 ? diff : bCnt - aCnt;
    }
    return bCnt - aCnt;
  });

  const currentVal =
    dimension === 'colorFamily'
      ? filters.colorFamily
      : dimension === 'material'
        ? filters.material
        : dimension === 'brand'
          ? filters.brand
          : filters.series;

  const chips: QuickChipItem[] = [
    {
      value: '',
      label: '全部',
      count: baseList.length,
      active: currentVal === '',
    },
    ...orderedEntries.map(([key, count]) => ({
      value: key,
      label: key,
      count,
      active: currentVal === key,
    })),
  ];

  // 当主芯片列不是色系维度时，若当前基线内存在透明耗材则提供「仅看透明色」快捷切换。
  const transparentCount = baseList.filter(
    (item) => item.spec.color_family === '透明色',
  ).length;
  const showTransparentShortcut =
    dimension !== 'colorFamily' && (transparentCount > 0 || filters.colorFamily === '透明色');

  return {
    dimension,
    chips,
    transparentShortcut: {
      visible: showTransparentShortcut,
      count: transparentCount,
      active: filters.colorFamily === '透明色',
    },
  };
}
