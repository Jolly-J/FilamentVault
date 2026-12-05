/**
 * 文件职责：设置页三态外观主题切换卡片，使用 b5JgdlFFi 语义选中态与轻微点击弹簧反馈。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：仅依赖 ThemeContext、GlassSurface 与 motion/react。
 */
import { Monitor, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { GlassSurface } from '@/components/GlassSurface';
import { useTheme } from '@/app/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { cn } from '@/lib/utils';
import type { ThemeMode } from '@/types/api';
import { SPRING_SNAPPY } from '@/utils/motionPresets';

export function ThemeSettingsCard() {
  const { themeMode, systemPrefersDark, setThemeMode } = useTheme();
  const { t } = useI18n();

  const options: { id: ThemeMode; label: string; desc: string; icon: typeof Sun }[] = [
    {
      id: 'system',
      label: t('themeSystemLabel', {
        mode: systemPrefersDark ? t('themeModeDarkWord') : t('themeModeLightWord'),
      }),
      desc: t('themeSystemDesc'),
      icon: Monitor,
    },
    {
      id: 'light',
      label: t('themeLightLabel'),
      desc: t('themeLightDesc'),
      icon: Sun,
    },
    {
      id: 'dark',
      label: t('themeDarkLabel'),
      desc: t('themeDarkDesc'),
      icon: Moon,
    },
  ];

  return (
    <GlassSurface className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="text-base font-semibold">{t('themeTitle')}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{t('themeSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = themeMode === opt.id;
          return (
            <motion.button
              key={opt.id}
              type="button"
              whileTap={{ scale: 0.98, transition: SPRING_SNAPPY }}
              onClick={() => setThemeMode(opt.id)}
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
    </GlassSurface>
  );
}
