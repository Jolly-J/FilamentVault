/**
 * 文件职责：应用更新状态子面板，展示检查结果、Release 摘要、下载进度、校验状态与重启更新/降级下载按钮。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：仅消费 useAppUpdate 上下文与 UI 基础组件。
 */
import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FolderOpen,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAppUpdate } from '@/app/UpdateContext';
import { Button } from '@/components/ui/button';
import { ReleaseNotesView } from '@/features/settings/ReleaseNotesView';
import { useI18n } from '@/i18n/I18nContext';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** 将 GitHub UTC 时间按用户本机时区格式化为日期，避免东八区早间显示成前一天。 */
function formatReleaseDate(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date).replaceAll('/', '-');
}

export function UpdateStatusPanel() {
  const { t, locale } = useI18n();
  const {
    isDesktop,
    updateState,
    checkForUpdates,
    downloadUpdate,
    cancelDownload,
    installAndRestart,
    openDownloadDir,
    openExternal,
  } = useAppUpdate();
  const [notesOpen, setNotesOpen] = useState(false);

  const { status, latestVersion, publishedAt, releaseNotes, releaseUrl, progress, error, canAutoUpdate, autoUpdateDisabledReason, assetSize } = updateState;
  const isBusy = status === 'checking' || status === 'downloading' || status === 'verifying' || status === 'installing';

  const disabledHint = (() => {
    if (autoUpdateDisabledReason === 'readonly_app_location') return t('aboutAutoUpdateReadonlyHint');
    if (autoUpdateDisabledReason === 'dev_mode') return t('aboutAutoUpdateDevHint');
    if (!isDesktop || autoUpdateDisabledReason === 'web_mode') return t('aboutAutoUpdateWebHint');
    return '';
  })();

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-background/55 p-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-sm font-medium">{t('aboutUpdateSectionTitle')}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{t('aboutUpdateGithubHint')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={isBusy}
            onClick={() => void checkForUpdates(false)}
          >
            {status === 'checking' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            {status === 'checking' ? t('aboutCheckingBtn') : t('aboutCheckBtn')}
          </Button>
        </div>
      </div>

      {status === 'up-to-date' && (
        <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{t('aboutUpToDate', { version: updateState.currentVersion })}</span>
        </div>
      )}

      {status === 'available' && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-primary/25 bg-primary/5 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs">
              <span className="font-semibold text-foreground">
                {t('aboutNewVersionFound', { version: latestVersion })}
              </span>
              {publishedAt && (
                <span className="ml-2 text-muted-foreground tabular-nums">
                  {formatReleaseDate(publishedAt, locale)}
                </span>
              )}
              {assetSize > 0 && (
                <span className="ml-2 text-muted-foreground">({formatBytes(assetSize)})</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canAutoUpdate ? (
                <Button size="sm" onClick={() => void downloadUpdate()}>
                  <Download className="h-3.5 w-3.5" />
                  {t('aboutDownloadBtn')}
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => openExternal(releaseUrl)}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t('aboutOpenReleaseBtn')}
                </Button>
              )}
            </div>
          </div>

          {!canAutoUpdate && disabledHint && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300">{disabledHint}</p>
          )}

          {releaseNotes && (
            <div className="pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  className="-ml-2 text-muted-foreground hover:text-foreground"
                  onClick={() => setNotesOpen((v) => !v)}
                >
                  {notesOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  {notesOpen ? t('aboutHideNotes') : t('aboutShowNotes')}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => openExternal(releaseUrl)}
                >
                  <ExternalLink className="h-3 w-3" />
                  GitHub
                </Button>
              </div>
              {notesOpen && (
                <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-border/60 bg-background/85 p-3.5">
                  <ReleaseNotesView content={releaseNotes} onOpenLink={openExternal} />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {status === 'downloading' && (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-card/60 p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium">{t('aboutDownloading', { version: latestVersion })}</span>
            <span className="tabular-nums text-muted-foreground">
              {progress ? `${progress.percent.toFixed(1)}% · ${formatBytes(progress.transferred)} / ${formatBytes(progress.total || assetSize)} · ${formatBytes(progress.bytesPerSecond)}/s` : '0%'}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-150"
              style={{ width: `${Math.min(100, Math.max(0, progress?.percent ?? 0))}%` }}
            />
          </div>
          <div className="flex justify-end">
            <Button size="xs" variant="ghost" onClick={() => void cancelDownload()}>
              <X className="h-3.5 w-3.5" />
              {t('aboutCancelBtn')}
            </Button>
          </div>
        </div>
      )}

      {status === 'verifying' && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>{t('aboutVerifying')}</span>
        </div>
      )}

      {status === 'ready' && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{t('aboutReadyToRestart', { version: latestVersion })}</span>
          </div>
          <Button size="sm" onClick={() => void installAndRestart()}>
            <RotateCcw className="h-3.5 w-3.5" />
            {t('aboutRestartInstallBtn')}
          </Button>
        </div>
      )}

      {status === 'installing' && (
        <div className="flex items-center gap-2 text-xs text-primary">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{t('aboutInstalling')}</span>
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/8 p-3">
          <div className="flex items-start gap-2 text-xs text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="break-words">{error || t('aboutUpdateErrorFallback')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isDesktop && updateState.downloadDir && (
              <Button size="xs" variant="outline" onClick={() => void openDownloadDir()}>
                <FolderOpen className="h-3.5 w-3.5" />
                {t('aboutOpenDownloadDirBtn')}
              </Button>
            )}
            <Button size="xs" variant="outline" onClick={() => openExternal(releaseUrl)}>
              <ExternalLink className="h-3.5 w-3.5" />
              {t('aboutOpenReleaseBtn')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
