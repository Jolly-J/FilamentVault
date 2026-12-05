/**
 * 文件职责：简体中文语言包 —— 采购流水筛选、表格列头与采购记录编辑弹窗词条。
 * 所属模块：frontend/src/i18n/locales/zh-CN
 * 依赖边界：纯静态词条常量对象。
 */

export const purchasesZhCN = {
  purchaseSearchPlaceholder: '搜索颜色、系列或采购备注...',
  purchaseMatAria: '按材质筛选采购',
  purchaseMatAll: '材质：全部',
  purchaseBrandAria: '按品牌筛选采购',
  purchaseBrandAll: '品牌：全部',
  purchaseChannelAria: '按渠道筛选采购',
  purchaseChannelAll: '渠道：全部',

  purchaseEditAria: '编辑采购记录',
  purchaseDeleteAria: '删除采购记录',
  purchaseTotalRows: '共 {count} 笔采购',
  purchaseColDate: '购买日期',
  purchaseColColor: '颜色',
  purchaseColName: '颜色名称',
  purchaseColBrandSeries: '品牌 / 种类',
  purchaseColChannelPack: '渠道 / 包装',
  purchaseColQty: '数量',
  purchaseColUnitPrice: '成交单价',
  purchaseColSubtotal: '批次小计',
  purchaseColStatus: '状态分布',
  purchaseColActions: '快捷操作',
  purchaseStatusCompact: '未拆{unopened} / 已拆{opened} / 耗尽{depleted}',

  purchaseEmptyTitle: '没有匹配的采购记录',
  purchaseEmptyDesc: '请尝试清空筛选条件或新增耗材采购。',
  purchaseEmptyAction: '重置筛选',
  purchaseDeleteConfirmTitle: '确认删除这笔采购记录？',
  purchaseDeleteConfirmDesc: '将删除 {name}（{date} · {qty} 卷）的采购记录，删除后无法恢复。',

  purchaseModalTitle: '编辑采购记录',
  purchaseValidMinQty: '批次总卷数至少为 1 卷',
  purchasePricePlaceholder: '未知可留空',
  purchaseEditPriceLabel: '单卷成交价（{symbol}，可留空）',
  purchaseStateUnopened: '未拆封',
  purchaseStateOpened: '已拆封',
  purchaseStateDepleted: '已耗尽',
  purchaseNotesLabel: '采购备注',
  purchaseDeleteSecondConfirm: '确认删除',
  purchaseDeleteCancel: '取消删除',
  purchaseDeleteBtn: '删除该记录',
} as const;
