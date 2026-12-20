/**
 * 文件职责：聚合导出简体中文完整语言包，并定义全局词条键名联合类型 TranslationKey。
 * 所属模块：frontend/src/i18n/locales/zh-CN
 * 依赖边界：仅聚合本目录下各业务域词条文件。
 */
import { aiAccessZhCN } from '@/i18n/locales/zh-CN/aiAccess';
import { aiShowcaseZhCN } from '@/i18n/locales/zh-CN/aiShowcase';
import { accessoryBrowserZhCN } from '@/i18n/locales/zh-CN/accessoryBrowser';
import { accessoriesZhCN } from '@/i18n/locales/zh-CN/accessories';
import { commonZhCN } from '@/i18n/locales/zh-CN/common';
import { libraryZhCN } from '@/i18n/locales/zh-CN/library';
import { filamentsZhCN } from '@/i18n/locales/zh-CN/filaments';
import { purchasesZhCN } from '@/i18n/locales/zh-CN/purchases';
import { settingsZhCN } from '@/i18n/locales/zh-CN/settings';
import { statsZhCN } from '@/i18n/locales/zh-CN/stats';

export const zhCNMessages = {
  ...commonZhCN,
  ...libraryZhCN,
  ...filamentsZhCN,
  ...purchasesZhCN,
  ...accessoryBrowserZhCN,
  ...accessoriesZhCN,
  ...statsZhCN,
  ...aiAccessZhCN,
  ...aiShowcaseZhCN,
  ...settingsZhCN,
} as const;

export type TranslationKey = keyof typeof zhCNMessages;
export type TranslationBundle = Record<TranslationKey, string>;
