/**
 * 文件职责：英文语言包 —— 通用导航、按钮、分页、断连提示与操作反馈词条。
 * 所属模块：frontend/src/i18n/locales/en
 * 依赖边界：纯静态词条常量对象。
 */

export const commonEn = {
  appName: 'FilamentVault',
  appSubtitle: 'Spool Inventory',
  appPageTitle: 'FilamentVault · 3D Printing Filament Manager',
  navOverview: 'Overview',
  navLibrary: 'Filaments',
  navStats: 'Analytics',
  navSettings: 'Settings',
  navAriaMain: 'Main navigation',
  navAriaMobile: 'Mobile bottom navigation',
  sidebarInStock: 'In Stock',
  sidebarColors: 'Colors',
  unitSpoolSuffix: ' rolls',
  unitSpoolSingleSuffix: ' roll',
  unitColorSuffix: ' colors',
  unitTypeSuffix: ' types',
  unitSpoolCompact: '{count} {count|roll|rolls}',

  offlineTitle: 'Backend service is unavailable',
  offlineDescFallback: 'Make sure npm run dev is running in the project root or the Go backend (port 8080) is started.',
  offlineRetry: 'Retry',
  offlineDemo: 'Offline Demo',
  offlineConnectErr: 'Unable to reach FilamentVault backend',
  apiRequestFailed: 'Request failed, please try again later',

  btnCancel: 'Cancel',
  btnSave: 'Save',
  btnSaveChanges: 'Save Changes',
  btnConfirmDelete: 'Delete',
  btnAdd: 'Add',
  btnEdit: 'Edit',
  btnDelete: 'Delete',
  btnReset: 'Reset',
  btnUndo: 'Undo',
  closeDialogAria: 'Close dialog',
  closeDrawerAria: 'Close drawer',

  pageSizeAria: 'Rows per page',
  pageSizeItem: '{size} / page',
  prevPageAria: 'Previous page',
  nextPageAria: 'Next page',

  swatchTransparent: 'Clear',
  swatchMulticolor: 'Multi',
  swatchSilk: 'Silk',

  toastUndone: 'Last action undone',
  toastSyncFailedRollback: 'Sync failed, reverted automatically',
  toastCreatedFilament: 'Added "{name}"',
  toastSaveFilamentErr: 'Failed to save filament',
  toastBatchAdded: 'Purchase batch added',
  toastSpecUpdated: 'Filament spec saved',
  toastBatchUpdated: 'Purchase record updated',
  toastBatchDeleted: 'Purchase record removed',
  toastOpenedOne: 'Unsealed 1 spool',
  toastDepletedOne: 'Marked 1 spool depleted',
  toastMarkedDepletedMany: 'Marked {count} {count|spec|specs} as depleted',
  toastDeletedMany: 'Deleted {count} filament {count|spec|specs}',
  toastOptionAdded: 'Added option "{value}"',
  toastOptionRemoved: 'Removed custom option',
  toastDemoRestored: 'Restored sample demo data',
} as const;
