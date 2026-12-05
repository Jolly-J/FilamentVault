/**
 * 文件职责：语言包注册中心；后续扩展繁体中文、日语、德语等只需在此挂载对应字典目录。
 * 所属模块：frontend/src/i18n/locales
 * 依赖边界：聚合所有语言包字典，无副作用。
 */
import type { LocaleCode } from '@/i18n/types';
import { enMessages } from '@/i18n/locales/en';
import { zhCNMessages, type TranslationBundle, type TranslationKey } from '@/i18n/locales/zh-CN';

export type { TranslationKey, TranslationBundle };

export const LOCALE_MESSAGES: Record<LocaleCode, TranslationBundle> = {
  'zh-CN': zhCNMessages,
  en: enMessages,
};

export const SUPPORTED_LOCALES: { code: LocaleCode; nativeLabel: string }[] = [
  { code: 'zh-CN', nativeLabel: '简体中文' },
  { code: 'en', nativeLabel: 'English' },
];
