/**
 * 文件职责：管理界面语言（跟随系统/简中/英文）与显示货币符号上下文，提供强类型 t() 与格式化辅助函数。
 * 所属模块：frontend/src/i18n
 * 依赖边界：仅依赖 i18n 字典/映射与浏览器 Storage/Navigator API，绝不修改数据库原始存储值。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  displayAccessoryCategory,
  displayAccessoryUnit,
  displayAppearance,
  displayBrand,
  displayChannel,
  displayColorFamily,
  displayColorName,
  displayMaterial,
  displayPackaging,
  displaySeriesLabel,
} from '@/i18n/labelMaps';
import { LOCALE_MESSAGES, type TranslationKey } from '@/i18n/locales';
import {
  CURRENCY_META_MAP,
  CURRENCY_STORAGE_KEY,
  LOCALE_STORAGE_KEY,
  type CurrencyCode,
  type CurrencyPreference,
  type LocaleCode,
  type LocalePreference,
} from '@/i18n/types';
import { formatCurrency, formatUnitPrice } from '@/utils/formatters';

interface I18nContextValue {
  localePreference: LocalePreference;
  systemLocale: LocaleCode;
  locale: LocaleCode;
  setLocalePreference: (pref: LocalePreference) => void;

  currencyPreference: CurrencyPreference;
  currency: CurrencyCode;
  currencySymbol: string;
  setCurrencyPreference: (pref: CurrencyPreference) => void;

  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  formatPrice: (price: number | null) => string;
  formatMoney: (amount: number) => string;

  labelColorFamily: (value: string) => string;
  labelMaterial: (value: string) => string;
  labelSeries: (value: string) => string;
  labelBrand: (value: string) => string;
  labelChannel: (value: string) => string;
  labelPackaging: (value: string) => string;
  labelAppearance: (value: string) => string;
  labelColorName: (value: string) => string;
  labelAccessoryCategory: (value: string) => string;
  labelAccessoryUnit: (value: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/** 检测系统语言：任意中文地区代码（zh / zh-CN / zh-Hans / zh-TW）识别为简体中文，其余一律回退英文。 */
export function detectSystemLocale(): LocaleCode {
  if (typeof navigator === 'undefined') return 'zh-CN';
  const candidate = (navigator.languages?.[0] || navigator.language || '').toLowerCase();
  return candidate.startsWith('zh') ? 'zh-CN' : 'en';
}

function readStoredLocalePref(): LocalePreference {
  try {
    const val = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (val === 'zh-CN' || val === 'en') return val;
  } catch {
    // 忽略本地存储读取异常
  }
  return 'system';
}

function readStoredCurrencyPref(): CurrencyPreference {
  try {
    const val = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (val && val in CURRENCY_META_MAP) return val as CurrencyCode;
  } catch {
    // 忽略本地存储读取异常
  }
  return 'auto';
}

/** 供非 React 模块（如 apiClient）读取当前已解析的界面语言，保证兜底报错同步多语言。 */
export function getResolvedLocale(): LocaleCode {
  const pref = readStoredLocalePref();
  return pref === 'system' ? detectSystemLocale() : pref;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [localePreference, setLocalePrefState] = useState<LocalePreference>(readStoredLocalePref);
  const [systemLocale, setSystemLocale] = useState<LocaleCode>(detectSystemLocale);
  const [currencyPreference, setCurrencyPrefState] = useState<CurrencyPreference>(readStoredCurrencyPref);

  const locale: LocaleCode = localePreference === 'system' ? systemLocale : localePreference;
  const currency: CurrencyCode = currencyPreference === 'auto' ? (locale === 'zh-CN' ? 'CNY' : 'USD') : currencyPreference;
  const currencySymbol = CURRENCY_META_MAP[currency].symbol;

  useEffect(() => {
    const messages = LOCALE_MESSAGES[locale];
    document.documentElement.lang = locale;
    document.title = messages.appPageTitle;
  }, [locale]);

  useEffect(() => {
    const onLanguageChange = () => setSystemLocale(detectSystemLocale());
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCALE_STORAGE_KEY) {
        setLocalePrefState(e.newValue === 'zh-CN' || e.newValue === 'en' ? e.newValue : 'system');
      } else if (e.key === CURRENCY_STORAGE_KEY) {
        setCurrencyPrefState(e.newValue && e.newValue in CURRENCY_META_MAP ? (e.newValue as CurrencyCode) : 'auto');
      }
    };
    window.addEventListener('languagechange', onLanguageChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('languagechange', onLanguageChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setLocalePreference = useCallback((pref: LocalePreference) => {
    setLocalePrefState(pref);
    try {
      if (pref === 'system') localStorage.removeItem(LOCALE_STORAGE_KEY);
      else localStorage.setItem(LOCALE_STORAGE_KEY, pref);
    } catch {
      // 忽略存储写入异常
    }
  }, []);

  const setCurrencyPreference = useCallback((pref: CurrencyPreference) => {
    setCurrencyPrefState(pref);
    try {
      if (pref === 'auto') localStorage.removeItem(CURRENCY_STORAGE_KEY);
      else localStorage.setItem(CURRENCY_STORAGE_KEY, pref);
    } catch {
      // 忽略存储写入异常
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const template = LOCALE_MESSAGES[locale][key] ?? LOCALE_MESSAGES['zh-CN'][key] ?? key;
      if (!vars) return template;
      return template
        .replace(/\{(\w+)\|([^|}]+)\|([^}]+)\}/g, (raw, name: string, singular: string, plural: string) => {
          if (!Object.prototype.hasOwnProperty.call(vars, name)) return raw;
          return Number(vars[name]) === 1 ? singular : plural;
        })
        .replace(/\{(\w+)\}/g, (raw, name: string) =>
          Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : raw,
        );
    },
    [locale],
  );

  const formatPrice = useCallback(
    (price: number | null) =>
      formatUnitPrice(price, {
        symbol: currencySymbol,
        unrecordedLabel: LOCALE_MESSAGES[locale].priceUnrecorded,
      }),
    [currencySymbol, locale],
  );

  const formatMoney = useCallback(
    (amount: number) =>
      formatCurrency(amount, {
        symbol: currencySymbol,
        locale: locale === 'zh-CN' ? 'zh-CN' : 'en-US',
      }),
    [currencySymbol, locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      localePreference,
      systemLocale,
      locale,
      setLocalePreference,
      currencyPreference,
      currency,
      currencySymbol,
      setCurrencyPreference,
      t,
      formatPrice,
      formatMoney,
      labelColorFamily: (v) => displayColorFamily(v, locale),
      labelMaterial: (v) => displayMaterial(v, locale),
      labelSeries: (v) => displaySeriesLabel(v, locale),
      labelBrand: (v) => displayBrand(v, locale),
      labelChannel: (v) => displayChannel(v, locale),
      labelPackaging: (v) => displayPackaging(v, locale),
      labelAppearance: (v) => displayAppearance(v, locale),
      labelColorName: (v) => displayColorName(v, locale),
      labelAccessoryCategory: (v) => displayAccessoryCategory(v, locale),
      labelAccessoryUnit: (v) => displayAccessoryUnit(v, locale),
    }),
    [
      localePreference,
      systemLocale,
      locale,
      setLocalePreference,
      currencyPreference,
      currency,
      currencySymbol,
      setCurrencyPreference,
      t,
      formatPrice,
      formatMoney,
    ],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
