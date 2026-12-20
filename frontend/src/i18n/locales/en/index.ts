/**
 * 文件职责：聚合导出英文语言包，并在编译期严格校验与简体中文语言包键名 100% 对齐。
 * 所属模块：frontend/src/i18n/locales/en
 * 依赖边界：仅依赖 zh-CN 键名类型与本目录下 5 个英文词条文件。
 */
import type { TranslationBundle } from '@/i18n/locales/zh-CN';
import { aiShowcaseEn } from '@/i18n/locales/en/aiShowcase';
import { accessoriesEn } from '@/i18n/locales/en/accessories';
import { commonEn } from '@/i18n/locales/en/common';
import { filamentsEn } from '@/i18n/locales/en/filaments';
import { purchasesEn } from '@/i18n/locales/en/purchases';
import { settingsEn } from '@/i18n/locales/en/settings';
import { statsEn } from '@/i18n/locales/en/stats';

export const enMessages = {
  ...commonEn,
  ...filamentsEn,
  ...purchasesEn,
  ...accessoriesEn,
  ...statsEn,
  ...aiShowcaseEn,
  ...settingsEn,
} satisfies TranslationBundle;
