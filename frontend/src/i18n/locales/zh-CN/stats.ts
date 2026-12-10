/**
 * 文件职责：简体中文语言包 —— 统计分析页面 KPI 卡片与分布统计卡词条。
 * 所属模块：frontend/src/i18n/locales/zh-CN
 * 依赖边界：纯静态词条常量对象。
 */

export const statsZhCN = {
  statsTitle: '统计分析',
  statsSubtitle: '库存卷数按「未拆封 + 已拆封」统计，累计采购金额涵盖全部有效价格批次（含已耗尽耗材）',

  statsKpiHolding: '当前持有卷数',
  statsKpiHoldingHint: '未拆 {unopened} · 已拆 {opened} · 耗尽 {depleted}',
  statsKpiColors: '在库颜色数',
  statsKpiColorsHint: '基于 {specs} 项规格按色值去重',
  statsKpiMaterials: '在库材质数',
  statsKpiMaterialsHint: '涵盖 {series} 个官方与自定义系列',
  statsKpiTotalSpend: '累计采购金额',
  statsKpiSpendHintWithMissing: '含已耗尽档案（{missing} 笔未计价）',
  statsKpiSpendHintClean: '汇总全部有效批次（含已耗尽）',

  statsDistColorTitle: '色系分布',
  statsDistColorSub: '按第一级色系汇总在库卷数与规格数',
  statsDistMaterialTitle: '材质分布',
  statsDistMaterialSub: 'PLA / PETG / ABS 等主材质库存占比',
  statsDistSeriesTitle: '官方种类 / 系列分布',
  statsDistSeriesSub: '如 PLA Basic、PLA Matte、PETG Translucent 等',
  statsDistBrandTitle: '品牌分布',
  statsDistBrandSub: '各品牌当前在库总卷数与规格数',
  statsDistEmpty: '暂无在库数据',
  statsDistSpecsCount: '{count} 规格',
  statsDistSpoolsPct: '{spools} 卷（{pct}%）',

  statsTabFilament: '打印线材',
  statsTabAccessories: '五金配件',
  statsCombinedTotal: '3D 打印总花销：{total}（线材 {filament} + 配件 {accessory}）',
  statsAccDistCatTitle: '配件分类分布',
  statsAccDistCatSub: '按五金与工具分类统计当前品种数与支出占比',
  statsAccDistLocTitle: '收纳位置分布',
  statsAccDistLocSub: '各零件盒与抽屉的存放品种及库存分布',
  statsAccLowStockTitle: '待补货预警清单',
  statsAccLowStockSub: '当前库存已低于预设阈值或已缺货的配件',
  statsAccLowStockEmpty: '全部配件库存充足',
  statsAccGoLibrary: '前往配件库处理',
  statsAccCatPct: '{items} 项（{spend}）',
} as const;
