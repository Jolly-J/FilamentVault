/**
 * 文件职责：在设置页顶部切换浅色、深色和自动模式，并说明实际生效的主题。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：统一使用共享 Tabs，系统外观监听和偏好保存由 ThemeContext 管理。
 */
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/i18n/I18nContext';

const options = [
  ['light', 'themeLightLabel', Sun],
  ['dark', 'themeDarkLabel', Moon],
  ['system', 'themeSystemLabel', Monitor],
] as const;

/** 选中项表示用户偏好，自动模式下仅说明文字随系统外观变化。 */
export function ThemeSettingsCard() {
  const { themeMode, resolvedTheme, setThemeMode } = useTheme();
  const { t } = useI18n();
  const mode = t(resolvedTheme === 'dark' ? 'themeDarkLabel' : 'themeLightLabel');

  return (
    <GlassSurface className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
      <div>
        <h2 className="text-base font-semibold">{t('themeTitle')}</h2>
        <p aria-live="polite" className="mt-0.5 text-xs text-muted-foreground">
          {t(themeMode === 'system' ? 'themeSystemDesc' : 'themeFixedDesc', { mode })}
        </p>
      </div>
      <Tabs
        value={themeMode}
        onValueChange={(value) => {
          if (value === 'light' || value === 'dark' || value === 'system') setThemeMode(value);
        }}
      >
        {/* 手机端单行等宽分配三个选项，避免纵向堆叠。 */}
        <TabsList aria-label={t('themeTitle')} className="max-sm:w-full max-sm:group-data-horizontal/tabs:h-11">
          {options.map(([id, label, Icon]) => (
            <TabsTrigger key={id} value={id} className="sm:px-3">
              <Icon aria-hidden="true" />
              {t(label)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </GlassSurface>
  );
}
