/**
 * 文件职责：聚合导出英文语言包，并在编译期严格校验与简体中文语言包键名 100% 对齐。
 * 所属模块：frontend/src/i18n/locales/en
 * 依赖边界：仅依赖 zh-CN 键名类型与本目录下各业务域英文词条文件。
 */
import type { TranslationBundle } from '@/i18n/locales/zh-CN';
import { aiAccessEn } from '@/i18n/locales/en/aiAccess';
import { aiShowcaseEn } from '@/i18n/locales/en/aiShowcase';
import { accessoryBrowserEn } from '@/i18n/locales/en/accessoryBrowser';
import { accessoriesEn } from '@/i18n/locales/en/accessories';
import { commonEn } from '@/i18n/locales/en/common';
import { libraryEn } from '@/i18n/locales/en/library';
import { filamentsEn } from '@/i18n/locales/en/filaments';
import { purchasesEn } from '@/i18n/locales/en/purchases';
import { settingsEn } from '@/i18n/locales/en/settings';
import { statsEn } from '@/i18n/locales/en/stats';

export const enMessages = {
  ...commonEn,
  ...libraryEn,
  ...filamentsEn,
  ...purchasesEn,
  ...accessoryBrowserEn,
  ...accessoriesEn,
  ...statsEn,
  ...aiAccessEn,
  ...aiShowcaseEn,
  ...settingsEn,
} satisfies TranslationBundle;
