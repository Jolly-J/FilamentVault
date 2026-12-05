/**
 * 文件职责：按色系、材质、产品种类或品牌分组展示耗材色卡网格，支持平滑 layout 重排。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：复用 FilamentCard、Badge、BrandLogo、ColorSwatch 与 utils/colorFamily、utils/bambuCatalog。
 */
import { AnimatePresence, motion } from 'motion/react';
import { BrandLogo } from '@/components/BrandLogo';
import { ColorSwatch } from '@/components/ColorSwatch';
import { Badge } from '@/components/ui/badge';
import { FilamentCard } from '@/features/filaments/FilamentCard';
import { useI18n } from '@/i18n/I18nContext';
import type { FilamentSpecSummary } from '@/types/api';
import { BAMBU_MATERIAL_CATALOG } from '@/utils/bambuCatalog';
import { COLOR_FAMILIES } from '@/utils/colorFamily';
import { SPRING_GENTLE } from '@/utils/motionPresets';

export type FilamentGroupBy = 'color_family' | 'material' | 'series' | 'brand';

export interface ColorGroupGridProps {
  summaries: FilamentSpecSummary[];
  groupBy?: FilamentGroupBy;
  onSelectSpec: (specId: number) => void;
}

interface GroupBucket {
  key: string;
  label: string;
  subLabel?: string;
  swatchHex?: string;
  isTransparent?: boolean;
  items: FilamentSpecSummary[];
}

const MATERIAL_ORDER = new Map(BAMBU_MATERIAL_CATALOG.map((m, idx) => [m.material, idx]));

/** 按选定维度（色系 / 材质 / 种类）将耗材规格聚合成有序分组列表。 */
function buildGroupBuckets(
  summaries: FilamentSpecSummary[],
  groupBy: FilamentGroupBy,
): GroupBucket[] {
  const map = new Map<string, FilamentSpecSummary[]>();

  for (const item of summaries) {
    const key =
      groupBy === 'color_family'
        ? item.spec.color_family || '其他'
        : groupBy === 'material'
          ? item.spec.material || '其他'
          : groupBy === 'brand'
            ? item.spec.brand || '未知品牌'
            : item.spec.series || item.spec.material || '未分类系列';
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }

  if (groupBy === 'color_family') {
    const ordered: GroupBucket[] = COLOR_FAMILIES.filter((m) => map.has(m.name)).map((m) => ({
      key: m.name,
      label: m.name,
      swatchHex: m.swatchHex,
      isTransparent: m.isTransparent,
      items: map.get(m.name)!,
    }));
    for (const [key, items] of map.entries()) {
      if (!COLOR_FAMILIES.some((m) => m.name === key)) {
        ordered.push({
          key,
          label: key,
          swatchHex: items[0]?.spec.color_hex || '#CBD5E1',
          items,
        });
      }
    }
    return ordered;
  }

  if (groupBy === 'material') {
    return [...map.entries()]
      .sort(([aKey, aItems], [bKey, bItems]) => {
        const orderA = MATERIAL_ORDER.get(aKey) ?? 99;
        const orderB = MATERIAL_ORDER.get(bKey) ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        const spoolsA = aItems.reduce((s, x) => s + x.in_stock_count, 0);
        const spoolsB = bItems.reduce((s, x) => s + x.in_stock_count, 0);
        return spoolsB - spoolsA;
      })
      .map(([key, items]) => ({
        key,
        label: key,
        items,
      }));
  }

  if (groupBy === 'brand') {
    return [...map.entries()]
      .sort(([aKey, aItems], [bKey, bItems]) => {
        const spoolsA = aItems.reduce((s, x) => s + x.in_stock_count, 0);
        const spoolsB = bItems.reduce((s, x) => s + x.in_stock_count, 0);
        if (spoolsB !== spoolsA) return spoolsB - spoolsA;
        return aKey.localeCompare(bKey, 'zh-CN');
      })
      .map(([key, items]) => ({
        key,
        label: key,
        items,
      }));
  }

  // 按产品种类/系列分组：先按材质预设序归拢，同材质下按在库卷数降序。
  return [...map.entries()]
    .sort(([, aItems], [, bItems]) => {
      const matA = MATERIAL_ORDER.get(aItems[0]?.spec.material ?? '') ?? 99;
      const matB = MATERIAL_ORDER.get(bItems[0]?.spec.material ?? '') ?? 99;
      if (matA !== matB) return matA - matB;
      const spoolsA = aItems.reduce((s, x) => s + x.in_stock_count, 0);
      const spoolsB = bItems.reduce((s, x) => s + x.in_stock_count, 0);
      return spoolsB - spoolsA;
    })
    .map(([key, items]) => ({
      key,
      label: key,
      subLabel: items[0]?.spec.material,
      items,
    }));
}

export function ColorGroupGrid({
  summaries,
  groupBy = 'color_family',
  onSelectSpec,
}: ColorGroupGridProps) {
  const { t, labelColorFamily, labelMaterial, labelBrand, labelSeries } = useI18n();
  const orderedGroups = buildGroupBuckets(summaries, groupBy);

  const formatGroupLabel = (raw: string) => {
    if (groupBy === 'color_family') return labelColorFamily(raw);
    if (groupBy === 'material') return labelMaterial(raw);
    if (groupBy === 'brand') return labelBrand(raw);
    return labelSeries(raw);
  };

  return (
    <div className="flex flex-col gap-6">
      <AnimatePresence mode="popLayout" initial={false}>
        {orderedGroups.map((group) => {
          const groupSpools = group.items.reduce((sum, x) => sum + x.in_stock_count, 0);
          return (
            <motion.section
              key={`${groupBy}:${group.key}`}
              layout="position"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: SPRING_GENTLE }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  {group.swatchHex ? (
                    <ColorSwatch
                      hex={group.swatchHex}
                      appearance={group.isTransparent ? 'transparent' : 'solid'}
                      size="xs"
                      showBadge={false}
                    />
                  ) : groupBy === 'brand' ? (
                    <BrandLogo brand={group.label} size="sm" />
                  ) : groupBy === 'series' &&
                    group.subLabel &&
                    group.subLabel !== group.label ? (
                    <Badge variant="secondary">{labelMaterial(group.subLabel)}</Badge>
                  ) : null}
                  <h2 className="text-sm font-semibold tracking-tight">{formatGroupLabel(group.label)}</h2>
                  <span className="text-xs text-muted-foreground">
                    {t('groupSummary', { specs: group.items.length, spools: groupSpools })}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
                <AnimatePresence mode="popLayout" initial={false}>
                  {group.items.map((item) => (
                    <FilamentCard key={item.spec.id} summary={item} onSelect={onSelectSpec} />
                  ))}
                </AnimatePresence>
              </div>
            </motion.section>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
