/**
 * 文件职责：系统设置页面，整合运行形态与局域网开关、三态主题、官方色库同步维护、三级字典与数据备份。
 * 所属模块：frontend/src/pages
 * 依赖边界：薄层页面编排，复用 features/settings 下各独立设置卡片。
 */
import { AboutUpdateCard } from '@/features/settings/AboutUpdateCard';
import { AIConnectionCard } from '@/features/settings/AIConnectionCard';
import { CatalogSyncCard } from '@/features/settings/CatalogSyncCard';
import { DataManagementCard } from '@/features/settings/DataManagementCard';
import { HierarchyCatalogCard } from '@/features/settings/HierarchyCatalogCard';
import { LanguageCurrencyCard } from '@/features/settings/LanguageCurrencyCard';
import { RuntimeAccessCard } from '@/features/settings/RuntimeAccessCard';
import { ThemeSettingsCard } from '@/features/settings/ThemeSettingsCard';
import { useI18n } from '@/i18n/I18nContext';

/** 编排设置卡片，局域网和 AI 授权独立管理。 */
export function SettingsPage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('settingsTitle')}</h1>
        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
          {t('settingsSubtitle')}
        </p>
      </header>

      <ThemeSettingsCard />
      <LanguageCurrencyCard />
      <RuntimeAccessCard />
      <AIConnectionCard />
      <CatalogSyncCard />
      <HierarchyCatalogCard />
      <DataManagementCard />
      <AboutUpdateCard />
    </div>
  );
}
