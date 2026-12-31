/**
 * 文件职责：设置页「关于与更新」卡片，离线展示应用版本、构建元信息、运行环境、数据目录与仓库入口，并内嵌更新面板。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：复用 VaultContext、useAppUpdate、GlassSurface 与 UpdateStatusPanel。
 */
import { BookOpen, ExternalLink, FolderOpen, Info } from 'lucide-react';
import { useAppUpdate } from '@/app/UpdateContext';
import { useVault } from '@/app/VaultContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UpdateStatusPanel } from '@/features/settings/UpdateStatusPanel';
import { useI18n } from '@/i18n/I18nContext';

const REPO_URL = 'https://github.com/Jolly-J/FilamentVault';
const ISSUES_URL = `${REPO_URL}/issues`;

export function AboutUpdateCard() {
  const { t } = useI18n();
  const { runtimeInfo, backendConnected } = useVault();
  const { isDesktop, desktopMeta, currentVersion, hasAvailableUpdate, openDataDir, openGuidePdf, openExternal } = useAppUpdate();

  const runtimeLabel = !backendConnected
    ? t('aboutRuntimeOffline')
    : runtimeInfo?.runtime_mode === 'docker'
      ? t('aboutRuntimeDocker')
      : t('aboutRuntimeDesktop');

  const dataDir = desktopMeta?.dataDir || runtimeInfo?.data_dir || '';
  const buildCommit = runtimeInfo?.git_commit || '—';
  const buildTime = runtimeInfo?.build_time ? runtimeInfo.build_time.replace('T', ' ').replace('Z', ' UTC') : '—';
  const schemaVer = runtimeInfo?.schema_version ? `v${runtimeInfo.schema_version}` : '—';

  return (
    <GlassSurface id="about-update-card" className="flex flex-col gap-4 p-5 scroll-mt-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Info className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">{t('aboutTitle')}</h2>
              <Badge variant="secondary" className="font-mono">v{currentVersion}</Badge>
              {hasAvailableUpdate && <Badge>{t('aboutNewBadge')}</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{t('aboutSubtitle')}</p>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 rounded-2xl border border-border/60 bg-background/40 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">{t('aboutFieldRuntime')}</dt>
          <dd className="mt-0.5 font-medium">{runtimeLabel}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t('aboutFieldSchema')}</dt>
          <dd className="mt-0.5 font-mono font-medium">{schemaVer}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t('aboutFieldCommit')}</dt>
          <dd className="mt-0.5 font-mono font-medium">{buildCommit}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t('aboutFieldBuildTime')}</dt>
          <dd className="mt-0.5 font-mono font-medium">{buildTime}</dd>
        </div>
        {desktopMeta && (
          <>
            <div>
              <dt className="text-muted-foreground">{t('aboutFieldElectron')}</dt>
              <dd className="mt-0.5 font-mono font-medium">{desktopMeta.electronVersion}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('aboutFieldPlatform')}</dt>
              <dd className="mt-0.5 font-mono font-medium">{`${desktopMeta.platform} / ${desktopMeta.arch}`}</dd>
            </div>
          </>
        )}
        <div>
          <dt className="text-muted-foreground">{t('aboutFieldLicense')}</dt>
          <dd className="mt-0.5 font-medium">MIT License</dd>
        </div>
        {dataDir && (
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-muted-foreground">{t('aboutFieldDataDir')}</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2">
              <code className="break-all rounded-lg bg-muted/70 px-2 py-1 text-[11px]">{dataDir}</code>
              {isDesktop && (
                <Button size="xs" variant="outline" onClick={() => void openDataDir()}>
                  <FolderOpen className="h-3.5 w-3.5" />
                  {t('aboutOpenDataDirBtn')}
                </Button>
              )}
            </dd>
          </div>
        )}
      </dl>

      <UpdateStatusPanel />

      <div className="flex flex-wrap items-center gap-2">
        {isDesktop && (
          <Button size="xs" variant="ghost" onClick={() => void openGuidePdf()}>
            <BookOpen className="h-3.5 w-3.5" />
            {t('aboutGuideBtn')}
          </Button>
        )}
        <Button size="xs" variant="ghost" onClick={() => openExternal(REPO_URL)}>
          <ExternalLink className="h-3.5 w-3.5" />
          GitHub
        </Button>
        <Button size="xs" variant="ghost" onClick={() => openExternal(ISSUES_URL)}>
          <ExternalLink className="h-3.5 w-3.5" />
          {t('aboutIssuesBtn')}
        </Button>
      </div>
    </GlassSurface>
  );
}
