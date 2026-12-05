/**
 * 文件职责：设置页「运行模式与局域网访问」卡片，在本地便携版提供局域网访问热切换与手机扫码二维码，Docker 模式仅展示状态提示。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：依赖 runtimeApi、qrcode（纯本地生成 DataURL）与 VaultContext。
 */
import { useEffect, useState } from 'react';
import { Check, Copy, Laptop, Server, Smartphone, Wifi } from 'lucide-react';
import QRCode from 'qrcode';
import { GlassSurface } from '@/components/GlassSurface';
import { CollapsiblePresence } from '@/components/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useVault } from '@/app/VaultContext';
import { useI18n } from '@/i18n/I18nContext';
import { fetchRuntimeInfo, setLanAccessApi } from '@/services/runtimeApi';

export function RuntimeAccessCard() {
  const { backendConnected, runtimeInfo, setRuntimeInfo, showToast } = useVault();
  const { t } = useI18n();
  const [switching, setSwitching] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const lanUrls = runtimeInfo?.lan_urls ?? [];
  const primaryLanUrl = lanUrls[0] ?? '';

  useEffect(() => {
    if (!runtimeInfo?.lan_access_enabled || !primaryLanUrl) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    void QRCode.toDataURL(primaryLanUrl, {
      margin: 1,
      width: 168,
      color: { dark: '#111827', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [runtimeInfo?.lan_access_enabled, primaryLanUrl]);

  if (!backendConnected || !runtimeInfo) return null;

  if (runtimeInfo.runtime_mode === 'docker') {
    return (
      <GlassSurface className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Server className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">{t('runtimeDockerTitle')}</h2>
              <Badge variant="secondary">{t('runtimeDockerBadge')}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t('runtimeDockerDesc', { dir: runtimeInfo.data_dir })}
            </p>
          </div>
        </div>
      </GlassSurface>
    );
  }

  const handleToggleLan = async (enabled: boolean) => {
    setSwitching(true);
    try {
      const updated = await setLanAccessApi(enabled);
      setRuntimeInfo(updated);
      showToast(enabled ? t('runtimeToastLanOn') : t('runtimeToastLanOff'), 'success');
      // 后端 120ms 后重绑监听，延迟复查一次最新状态确保地址列表准确
      window.setTimeout(() => {
        void fetchRuntimeInfo().then(setRuntimeInfo).catch(() => {});
      }, 450);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('runtimeToastLanErr'), 'error');
    } finally {
      setSwitching(false);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      window.setTimeout(() => setCopiedUrl(null), 1800);
    } catch {
      showToast(t('runtimeToastCopyFallback', { url }), 'info');
    }
  };

  return (
    <GlassSurface className="p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Laptop className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">{t('runtimeDesktopTitle')}</h2>
              <Badge variant="secondary">{t('runtimeDesktopBadge', { port: runtimeInfo.port })}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t('runtimeDesktopDesc', { url: runtimeInfo.local_url })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-center">
          <Wifi className="h-4 w-4 text-muted-foreground" />
          <Switch
            aria-label={t('runtimeToggleAria')}
            checked={runtimeInfo.lan_access_enabled}
            disabled={switching}
            onCheckedChange={(checked) => void handleToggleLan(checked)}
          />
        </div>
      </div>

      <CollapsiblePresence show={runtimeInfo.lan_access_enabled}>
        <div className="pt-4">
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center">
            {qrDataUrl && (
              <div className="flex shrink-0 flex-col items-center gap-1.5 self-start sm:self-center">
                <img
                  src={qrDataUrl}
                  alt={t('runtimeQrAlt')}
                  className="h-28 w-28 rounded-xl border border-border bg-white p-1.5"
                />
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Smartphone className="h-3 w-3" />
                  {t('runtimeQrTitle')}
                </span>
              </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="text-xs font-medium text-foreground">
                {t('runtimeLanListTitle')}
              </span>
              {lanUrls.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {lanUrls.map((url) => (
                    <div
                      key={url}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card/80 px-3 py-1.5"
                    >
                      <code className="truncate text-xs font-medium">{url}</code>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => void handleCopy(url)}
                      >
                        {copiedUrl === url ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedUrl === url ? t('runtimeCopied') : t('runtimeCopy')}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t('runtimeNoLanIp', { port: runtimeInfo.port })}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                {t('runtimeWinFirewallTip')}
              </p>
            </div>
          </div>
        </div>
      </CollapsiblePresence>
    </GlassSurface>
  );
}
