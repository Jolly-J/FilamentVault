/**
 * 文件职责：耗材库首页、分组、统计与采购摘要词条。
 * 所属模块：frontend/src/i18n/locales/en
 * 依赖边界：仅定义静态展示词条，不改变库存数据。
 */

/** 耗材库首页文案。 */
export const libraryEn = {
  addFilamentBtn: 'Add Filament',

  kpiInStockSpools: 'Spools in Stock',
  kpiInStockColors: 'Active Colors',
  kpiInStockMaterials: 'Materials',
  kpiRecent7d: '7d +{count}',
  kpiTotalSpend: 'Total Spend',

  viewCard: 'Swatches',
  viewColor: 'Colors',
  viewMaterial: 'Material',
  viewSeries: 'Series',
  viewBrand: 'Brand',
  onlyTransparentChip: 'Transparent',
  filterAllChip: 'All',
  cardCountLabel: '{count} swatches',
  overviewEmptyTitle: 'No matching filaments',
  overviewEmptyDesc: 'Clear active filters or add a new spool to your vault.',
  overviewEmptyAction: 'Clear Filters',

  librarySubtitle: 'Track 3D printing spools, swatches, and restock history at a glance',
  libraryTitle: 'Filament Library',
  libraryTabList: 'List',
  libraryTabGrid: 'Cards',
  filterGroupBy: 'Group by',
  filterUngrouped: 'No grouping',
  librarySearchPurchases: 'Search purchases',
  libraryTabPurchases: 'Purchases',
  libraryLedgerSummary: '{rows} {rows|batch|batches} · {spools} {spools|roll|rolls} · Spend {spend}',
  libraryLedgerMissing: ' ({count} unpriced)',
  libraryStockSummary: '{spools} {spools|roll|rolls} in stock · {colors} {colors|color|colors} · {materials} {materials|material|materials}',
  libraryEmptyTitle: 'No matching records',
  libraryEmptyDesc: 'Reset filters or click Add Filament in the top right.',
  libraryEmptyAction: 'Reset Filters',
  libraryBatchDeleteTitle: 'Delete {count} selected filaments?',
  libraryBatchDeleteDesc: 'All purchase batches linked to the selected specs will also be removed.',

  sideRecentPurchases: 'Recent Restocks',
  sideViewAll: 'View All',
  sideStockFocus: 'Low Stock Watch',
  sideStockFocusHint: 'Specs with only 1 roll left',
  sideFilterLowStock: 'Filter Low',
  sideNoLowStock: 'No single-roll low stock items',
  sideDateMissing: 'No date',
} as const;
