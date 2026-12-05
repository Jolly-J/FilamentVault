/**
 * 文件职责：设置页「官方色库与同步」卡片，支持 GitHub / jsDelivr 镜像检查更新预览、无损合并与本地 JSON 导入导出。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：复用 BrandLogo、catalogApi、CatalogColorBrowser 与 VaultContext，绝不覆盖用户自定义项。
 */
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Download, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { GlassSurface } from '@/components/GlassSurface';
import { AnimatedHeight, CollapsiblePresence } from '@/components/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useVault } from '@/app/VaultContext';
import { CatalogColorBrowser } from '@/features/settings/CatalogColorBrowser';
import { useI18n } from '@/i18n/I18nContext';
import {
  applyCatalogSyncApi,
  checkCatalogUpdateApi,
  exportCatalogBundleApi,
  importCatalogBundleApi,
  restoreOfficialCatalogApi,
} from '@/services/catalogApi';
import type { CatalogBundle, CatalogSyncPreview } from '@/types/catalog';

const SOURCE_PRESETS = [
  {
    labelKey: 'catalogPresetJsdelivr' as const,
    url: 'https://cdn.jsdelivr.net/gh/Jolly-J/FilamentVault@main/catalog/manifest.json',
  },
  {
    labelKey: 'catalogPresetGithub' as const,
    url: 'https://raw.githubusercontent.com/Jolly-J/FilamentVault/main/catalog/manifest.json',
  },
];

export function CatalogSyncCard() {
  const { backendConnected, catalogState, setCatalogState, reloadVault, requestConfirm, showToast } = useVault();
  const { t, labelBrand } = useI18n();
  const [sourceUrl, setSourceUrl] = useState(catalogState?.source_url ?? SOURCE_PRESETS[0].url);
  const [preview, setPreview] = useState<CatalogSyncPreview | null>(null);
  const [busy, setBusy] = useState<'check' | 'sync' | 'import' | 'export' | 'restore' | null>(null);
  const [browserOpen, setBrowserOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (catalogState?.source_url) {
      setSourceUrl(catalogState.source_url);
    }
  }, [catalogState?.source_url]);

  if (!backendConnected || !catalogState) return null;

  const totalOfficial = catalogState.summaries.reduce((s, b) => s + b.official_count, 0);
  const totalCustom = catalogState.summaries.reduce((s, b) => s + b.custom_count, 0);

  const handleCheck = async () => {
    setBusy('check');
    try {
      const p = await checkCatalogUpdateApi(sourceUrl.trim());
      setPreview(p);
      showToast(t('catalogToastChecked'), 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('catalogToastCheckErr'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleApplySync = async () => {
    setBusy('sync');
    try {
      const res = await applyCatalogSyncApi(sourceUrl.trim());
      setCatalogState(res.state);
      setPreview(null);
      await reloadVault();
      showToast(
        t('catalogToastSynced', {
          added: res.preview.new_colors,
          updated: res.preview.updated_colors,
          skipped: res.preview.skipped_user_edited,
        }),
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('catalogToastSyncErr'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleExport = async (includeCustom: boolean) => {
    setBusy('export');
    try {
      const bundle = await exportCatalogBundleApi(includeCustom);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `filament-catalog-${bundle.manifest.version || 'custom'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(t('catalogToastExported'), 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('catalogToastExportErr'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('import');
    try {
      const parsed = JSON.parse(await file.text()) as CatalogBundle;
      const res = await importCatalogBundleApi(parsed);
      setCatalogState(res.state);
      setPreview(null);
      await reloadVault();
      showToast(
        t('catalogToastImported', {
          added: res.preview.new_colors,
          updated: res.preview.updated_colors,
        }),
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('catalogToastImportErr'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleRestoreDefaults = () => {
    requestConfirm({
      title: t('catalogRestoreTitle'),
      description: t('catalogRestoreDesc'),
      confirmLabel: t('catalogRestoreConfirm'),
      onConfirm: () => {
        setBusy('restore');
        void restoreOfficialCatalogApi()
          .then((next) => {
            setCatalogState(next);
            setPreview(null);
            showToast(t('catalogToastRestored'), 'success');
          })
          .catch((err: unknown) => {
            showToast(err instanceof Error ? err.message : t('catalogToastRestoreErr'), 'error');
          })
          .finally(() => setBusy(null));
      },
    });
  };

  return (
    <GlassSurface className="flex flex-col gap-4 p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">{t('catalogTitle')}</h2>
            <Badge variant="secondary">
              {t('catalogVersionBadge', { version: catalogState.version || t('catalogVersionBuiltin') })}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t('catalogSubtitle', { official: totalOfficial, custom: totalCustom })}
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setBrowserOpen((v) => !v)}
        >
          {browserOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {browserOpen ? t('catalogToggleOpen') : t('catalogToggleClosed')}
        </Button>
      </div>

      {/* 6 品牌快捷概览 */}
      <div className="flex flex-wrap gap-2">
        {catalogState.summaries.map((sum) => (
          <div
            key={sum.brand_slug}
            className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-2.5 py-1.5 text-xs"
          >
            <BrandLogo brand={sum.brand} size="xs" />
            <span className="font-medium">{labelBrand(sum.brand)}</span>
            <span className="text-muted-foreground">
              {t('catalogBrandCount', { count: sum.visible_count })}
            </span>
          </div>
        ))}
      </div>

      {/* 同步源配置与操作区 */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {t('catalogSourceLabel')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SOURCE_PRESETS.map((preset) => (
              <Button
                key={preset.labelKey}
                type="button"
                size="xs"
                variant={sourceUrl === preset.url ? 'secondary' : 'ghost'}
                onClick={() => setSourceUrl(preset.url)}
              >
                {t(preset.labelKey)}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://cdn.jsdelivr.net/gh/Jolly-J/FilamentVault@main/catalog/manifest.json"
            className="h-9 flex-1 font-mono text-xs"
          />
          <Button type="button" size="sm" disabled={busy !== null} onClick={() => void handleCheck()}>
            <RefreshCw className={busy === 'check' ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            {t('catalogCheckBtn')}
          </Button>
        </div>

        <AnimatedHeight>
          <CollapsiblePresence show={preview !== null}>
            {preview && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-primary/25 bg-primary/8 p-3 text-xs sm:flex-row sm:items-center">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    {t('catalogRemoteVersion', {
                      version: preview.remote_version,
                      total: preview.total_incoming_count,
                    })}
                  </div>
                  <p className="text-muted-foreground">
                    {t('catalogPreviewDiff', {
                      added: preview.new_colors,
                      updated: preview.updated_colors,
                      deprecated: preview.deprecated_colors,
                      skipped: preview.skipped_user_edited,
                    })}
                  </p>
                </div>
                <Button type="button" size="sm" disabled={busy !== null} onClick={() => void handleApplySync()}>
                  {t('catalogApplySyncBtn')}
                </Button>
              </div>
            )}
          </CollapsiblePresence>
        </AnimatedHeight>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={busy !== null}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            {t('catalogImportBtn')}
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={busy !== null}
            onClick={() => void handleExport(true)}
          >
            <Download className="h-3.5 w-3.5" />
            {t('catalogExportBtn')}
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={busy !== null}
            onClick={handleRestoreDefaults}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('catalogRestoreBtn')}
          </Button>
        </div>
      </div>

      <AnimatedHeight>
        <CollapsiblePresence show={browserOpen}>
          <CatalogColorBrowser state={catalogState} onStateChange={setCatalogState} />
        </CollapsiblePresence>
      </AnimatedHeight>
    </GlassSurface>
  );
}
