/**
 * 文件职责：简体中文语言包 —— 通用导航、按钮、分页、断连提示与操作反馈词条。
 * 所属模块：frontend/src/i18n/locales/zh-CN
 * 依赖边界：纯静态词条常量对象。
 */

export const commonZhCN = {
  appName: '耗材库',
  appSubtitle: 'Filament Vault',
  appPageTitle: '耗材库 · 3D打印耗材管理',
  navOverview: '总览',
  navLibrary: '耗材库',
  navStats: '统计分析',
  navSettings: '设置',
  navAriaMain: '主导航',
  navAriaMobile: '移动端底部导航',
  sidebarInStock: '当前在库',
  sidebarColors: '在库颜色',
  unitSpoolSuffix: ' 卷',
  unitSpoolSingleSuffix: ' 卷',
  unitColorSuffix: ' 种',
  unitTypeSuffix: ' 种',
  unitSpoolCompact: '{count} 卷',

  offlineTitle: '暂未连接到耗材库后端服务',
  offlineDescFallback: '请确认已在根目录运行 npm run dev 或启动 Go 后端服务（默认端口 8080）。',
  offlineRetry: '重试连接',
  offlineDemo: '进入离线演示',
  offlineConnectErr: '无法连接耗材库后端服务',
  apiRequestFailed: '请求失败，请稍后重试',

  btnCancel: '取消',
  btnSave: '保存',
  btnSaveChanges: '保存修改',
  btnConfirmDelete: '确认删除',
  btnAdd: '添加',
  btnEdit: '编辑',
  btnDelete: '删除',
  btnReset: '重置',
  btnUndo: '撤销',
  closeDialogAria: '关闭弹窗',
  closeDrawerAria: '关闭抽屉',

  pageSizeAria: '每页条数',
  pageSizeItem: '每页 {size} 条',
  prevPageAria: '上一页',
  nextPageAria: '下一页',

  swatchTransparent: '透明',
  swatchMulticolor: '多色',
  swatchSilk: '丝绸',

  toastUndone: '已撤销上一步操作',
  toastSyncFailedRollback: '操作同步失败，已自动回滚',
  toastCreatedFilament: '已新增「{name}」',
  toastSaveFilamentErr: '保存耗材失败',
  toastBatchAdded: '已追加采购批次',
  toastSpecUpdated: '已保存规格信息',
  toastBatchUpdated: '已更新采购记录',
  toastBatchDeleted: '已删除采购记录',
  toastOpenedOne: '已拆封 1 卷耗材',
  toastDepletedOne: '已将 1 卷标记为耗尽',
  toastMarkedDepletedMany: '已将 {count} 项耗材标为已耗尽',
  toastDeletedMany: '已删除 {count} 项耗材记录',
  toastOptionAdded: '已添加选项「{value}」',
  toastOptionRemoved: '已移除自定义选项',
  toastDemoRestored: '已恢复初始示例数据',
} as const;
