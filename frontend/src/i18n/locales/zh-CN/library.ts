/**
 * 文件职责：耗材库首页、分组、统计与采购摘要词条。
 * 所属模块：frontend/src/i18n/locales/zh-CN
 * 依赖边界：仅定义静态展示词条，不改变库存数据。
 */

/** 耗材库首页文案。 */
export const libraryZhCN = {
  addFilamentBtn: '新增耗材',

  kpiInStockSpools: '在库卷数',
  kpiInStockColors: '在库颜色数',
  kpiInStockMaterials: '在库材质',
  kpiRecent7d: '近7天+{count}',
  kpiTotalSpend: '累计采购金额',

  viewCard: '色卡',
  viewColor: '色系',
  viewMaterial: '材质',
  viewSeries: '种类',
  viewBrand: '品牌',
  onlyTransparentChip: '仅看透明色',
  filterAllChip: '全部',
  cardCountLabel: '共 {count} 张色卡',
  overviewEmptyTitle: '没有符合条件的耗材',
  overviewEmptyDesc: '尝试清空筛选条件，或直接新增一卷新耗材。',
  overviewEmptyAction: '清空筛选',

  librarySubtitle: '管理你的 3D 打印耗材，随时掌握库存、颜色与采购动态',
  libraryTitle: '耗材库',
  libraryTabList: '列表',
  libraryTabGrid: '卡片',
  filterGroupBy: '分组方式',
  filterUngrouped: '不分组',
  librarySearchPurchases: '搜索采购流水',
  libraryTabPurchases: '采购流水',
  libraryLedgerSummary: '当前筛选 {rows} 笔采购 · 共 {spools} 卷 · 已知支出 {spend}',
  libraryLedgerMissing: '（另有 {count} 笔未填单价）',
  libraryStockSummary: '共 {spools} 卷在库 · {colors} 种颜色 · {materials} 种材质',
  libraryEmptyTitle: '当前筛选下无匹配记录',
  libraryEmptyDesc: '可重置筛选条件或点击右上角新增耗材。',
  libraryEmptyAction: '重置筛选',
  libraryBatchDeleteTitle: '确认删除选中的 {count} 项耗材？',
  libraryBatchDeleteDesc: '删除后将同步清理所选规格关联的全部采购批次记录。',

  sideRecentPurchases: '最近采购',
  sideViewAll: '查看全部',
  sideStockFocus: '库存关注',
  sideStockFocusHint: '当前仅剩 1 卷的规格',
  sideFilterLowStock: '筛选低库存',
  sideNoLowStock: '暂无仅剩 1 卷的低库存耗材',
  sideDateMissing: '日期未填',
} as const;
