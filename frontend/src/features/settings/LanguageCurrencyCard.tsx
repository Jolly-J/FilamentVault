/**
 * 文件职责：设置页「语言与货币符号」卡片，支持系统语言自动切换、手动切换语言及显示币种切换。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：仅依赖 I18nContext、i18n/types、GlassSurface 与 motion/react。
 */
import { Coins, Globe, Languages, Monitor } from 'lucide-react';
import { motion } from 'motion/react';
import { GlassSurface } from '@/components/GlassSurface';
import { useI18n } from '@/i18n/I18nContext';
import { CURRENCY_OPTIONS, type CurrencyPreference, type LocalePreference } from '@/i18n/types';
import { cn } from '@/lib/utils';
import { SPRING_SNAPPY } from '@/utils/motionPresets';

export function LanguageCurrencyCard() {
  const {
    localePreference,
    systemLocale,
    locale,
    setLocalePreference,
    currencyPreference,
    setCurrencyPreference,
    t,
  } = useI18n();

  const systemLangName = systemLocale === 'zh-CN' ? t('langNameZh') : t('langNameEn');
  const autoCurrencySymbol = locale === 'zh-CN' ? '¥' : '$';

  const langOptions: { id: LocalePreference; label: string; desc: string; icon: typeof Globe }[] = [
    {
      id: 'system',
      label: t('langOptionSystem', { lang: systemLangName }),
      desc: t('langOptionSystemDesc'),
      icon: Monitor,
    },
    {
      id: 'zh-CN',
      label: t('langOptionZh'),
      desc: t('langOptionZhDesc'),
      icon: Languages,
    },
    {
      id: 'en',
      label: t('langOptionEn'),
      desc: t('langOptionEnDesc'),
      icon: Globe,
    },
  ];

  const currencyChoices: { id: CurrencyPreference; label: string }[] = [
    { id: 'auto', label: t('currencyAuto', { symbol: autoCurrencySymbol }) },
    ...CURRENCY_OPTIONS.map((item) => ({
      id: item.code as CurrencyPreference,
      label: `${item.code} ${item.symbol}`,
    })),
  ];

  return (
    <GlassSurface className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="text-base font-semibold">{t('langCardTitle')}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{t('langCardSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {langOptions.map((opt) => {
          const Icon = opt.icon;
          const active = localePreference === opt.id;
          return (
            <motion.button
              key={opt.id}
              type="button"
              whileTap={{ scale: 0.98, transition: SPRING_SNAPPY }}
              onClick={() => setLocalePreference(opt.id)}
              aria-pressed={active}
              className={cn(
                'flex flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-colors',
                active
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                  : 'border-border bg-background/50 hover:bg-muted/60',
              )}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="text-xs font-semibold">{opt.label}</span>
              <span
                className={cn(
                  'text-[11px] leading-snug',
                  active ? 'text-primary-foreground/85' : 'text-muted-foreground',
                )}
              >
                {opt.desc}
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 border-t border-border/60 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Coins className="h-3.5 w-3.5" />
          <span>{t('currencyLabel')}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {currencyChoices.map((choice) => {
            const active = currencyPreference === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => setCurrencyPreference(choice.id)}
                aria-pressed={active}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                    : 'border-border bg-background/50 text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                {choice.label}
              </button>
            );
          })}
        </div>
      </div>
    </GlassSurface>
  );
}
