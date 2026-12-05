/**
 * 文件职责：英文语言包 —— 采购流水筛选、表格列头与采购记录编辑弹窗词条。
 * 所属模块：frontend/src/i18n/locales/en
 * 依赖边界：纯静态词条常量对象。
 */

export const purchasesEn = {
  purchaseSearchPlaceholder: 'Search color, series, or batch notes...',
  purchaseMatAria: 'Filter purchases by material',
  purchaseMatAll: 'Material: All',
  purchaseBrandAria: 'Filter purchases by brand',
  purchaseBrandAll: 'Brand: All',
  purchaseChannelAria: 'Filter purchases by channel',
  purchaseChannelAll: 'Channel: All',

  purchaseEditAria: 'Edit purchase record',
  purchaseDeleteAria: 'Delete purchase record',
  purchaseTotalRows: '{count} batches',
  purchaseColDate: 'Date',
  purchaseColColor: 'Swatch',
  purchaseColName: 'Color Name',
  purchaseColBrandSeries: 'Brand / Series',
  purchaseColChannelPack: 'Channel / Pack',
  purchaseColQty: 'Qty',
  purchaseColUnitPrice: 'Unit Price',
  purchaseColSubtotal: 'Subtotal',
  purchaseColStatus: 'Status',
  purchaseColActions: 'Actions',
  purchaseStatusCompact: '{unopened}S / {opened}O / {depleted}E',

  purchaseEmptyTitle: 'No matching purchase records',
  purchaseEmptyDesc: 'Clear active filters or add a new spool batch.',
  purchaseEmptyAction: 'Reset Filters',
  purchaseDeleteConfirmTitle: 'Delete this purchase batch?',
  purchaseDeleteConfirmDesc: 'This permanently deletes the {name} ({date} · {qty} {qty|roll|rolls}) batch record.',

  purchaseModalTitle: 'Edit Purchase Record',
  purchaseValidMinQty: 'Total batch quantity must be at least 1 roll',
  purchasePricePlaceholder: 'Leave blank if unknown',
  purchaseEditPriceLabel: 'Unit Price ({symbol}, optional)',
  purchaseStateUnopened: 'Sealed',
  purchaseStateOpened: 'Opened',
  purchaseStateDepleted: 'Depleted',
  purchaseNotesLabel: 'Batch Notes',
  purchaseDeleteSecondConfirm: 'Confirm Delete',
  purchaseDeleteCancel: 'Keep',
  purchaseDeleteBtn: 'Delete Batch',
} as const;
