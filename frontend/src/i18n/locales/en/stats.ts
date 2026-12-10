/**
 * 文件职责：英文语言包 —— 统计分析页面 KPI 卡片与分布统计卡词条。
 * 所属模块：frontend/src/i18n/locales/en
 * 依赖边界：纯静态词条常量对象，保持单行 KPI 提示词精简。
 */

export const statsEn = {
  statsTitle: 'Analytics',
  statsSubtitle: 'In-stock rolls count Sealed + Opened; total spend includes all priced batches (including depleted)',

  statsKpiHolding: 'Spools in Stock',
  statsKpiHoldingHint: '{unopened} sealed · {opened} open · {depleted} empty',
  statsKpiColors: 'Unique Colors',
  statsKpiColorsHint: 'Deduplicated from {specs} active {specs|spec|specs}',
  statsKpiMaterials: 'Materials',
  statsKpiMaterialsHint: 'Across {series} official & custom series',
  statsKpiTotalSpend: 'Total Spend',
  statsKpiSpendHintWithMissing: 'Incl. depleted ({missing} unpriced)',
  statsKpiSpendHintClean: 'All priced batches (incl. depleted)',

  statsDistColorTitle: 'Color Distribution',
  statsDistColorSub: 'In-stock rolls and specs grouped by color family',
  statsDistMaterialTitle: 'Material Breakdown',
  statsDistMaterialSub: 'Share of PLA, PETG, ABS, and specialty polymers',
  statsDistSeriesTitle: 'Series / Finish Breakdown',
  statsDistSeriesSub: 'e.g. PLA Basic, PLA Matte, PETG Translucent',
  statsDistBrandTitle: 'Brand Breakdown',
  statsDistBrandSub: 'Current rolls and specs per filament brand',
  statsDistEmpty: 'No in-stock data yet',
  statsDistSpecsCount: '{count} {count|spec|specs}',
  statsDistSpoolsPct: '{spools} {spools|roll|rolls} ({pct}%)',

  statsTabFilament: 'Filaments',
  statsTabAccessories: 'Accessories',
  statsCombinedTotal: 'Combined 3D Printing Spend: {total} (Filaments {filament} + Hardware {accessory})',
  statsAccDistCatTitle: 'Hardware Category Breakdown',
  statsAccDistCatSub: 'Tracked item varieties and spend by accessory category',
  statsAccDistLocTitle: 'Storage Bin Distribution',
  statsAccDistLocSub: 'Items organized across bins and drawers',
  statsAccLowStockTitle: 'Restock Watchlist',
  statsAccLowStockSub: 'Items at or below alert threshold',
  statsAccLowStockEmpty: 'All accessories are sufficiently stocked',
  statsAccGoLibrary: 'Open Accessories',
  statsAccCatPct: '{items} {items|item|items} ({spend})',
} as const;
