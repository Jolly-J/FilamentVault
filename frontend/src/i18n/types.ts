/**
 * 文件职责：定义前端标准语言包（i18n）与货币符号切换的类型、存储键和默认枚举常量。
 * 所属模块：frontend/src/i18n
 * 依赖边界：纯类型与只读常量定义，不依赖业务状态与 UI 组件。
 */

export type LocaleCode = 'zh-CN' | 'en';
export type LocalePreference = 'system' | LocaleCode;

export type CurrencyCode = 'CNY' | 'USD' | 'EUR' | 'GBP' | 'JPY';
export type CurrencyPreference = 'auto' | CurrencyCode;

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  zhName: string;
  enName: string;
}

export const LOCALE_STORAGE_KEY = 'filament-vault-locale';
export const CURRENCY_STORAGE_KEY = 'filament-vault-currency';

export const CURRENCY_OPTIONS: CurrencyMeta[] = [
  { code: 'CNY', symbol: '¥', zhName: '人民币', enName: 'CNY' },
  { code: 'USD', symbol: '$', zhName: '美元', enName: 'USD' },
  { code: 'EUR', symbol: '€', zhName: '欧元', enName: 'EUR' },
  { code: 'GBP', symbol: '£', zhName: '英镑', enName: 'GBP' },
  { code: 'JPY', symbol: '¥', zhName: '日元', enName: 'JPY' },
];

export const CURRENCY_META_MAP: Record<CurrencyCode, CurrencyMeta> = {
  CNY: CURRENCY_OPTIONS[0],
  USD: CURRENCY_OPTIONS[1],
  EUR: CURRENCY_OPTIONS[2],
  GBP: CURRENCY_OPTIONS[3],
  JPY: CURRENCY_OPTIONS[4],
};
