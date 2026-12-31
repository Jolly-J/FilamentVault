/**
 * 文件职责：配置本机 AI 通道，提供无凭证的助手指令、权限和访问反馈。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：调用 runtimeApi 和 VaultContext，不读取系统文件或在浏览器保存访问密钥。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bot, Check, Copy, ExternalLink } from 'lucide-react';
import { useVault } from '@/app/VaultContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { AIPermissionLevels } from '@/features/settings/AIPermissionLevels';
import { AIRequestHistory } from '@/features/settings/AIRequestHistory';
import { AIShowcase } from '@/features/settings/AIShowcase';
import { useI18n } from '@/i18n/I18nContext';
import { aiAccessApi } from '@/services/runtimeApi';
import type { AIMode, AIStatus } from '@/types/catalog';

// 含空格和特殊字符的安装路径也应能直接用于 POSIX shell 或 Windows PowerShell。
function quoteCommand(path: string) {
  return path.endsWith('.exe')
    ? "& '" + path.replaceAll("'", "''") + "'"
    : "'" + path.replaceAll("'", "'\\''") + "'";
}

/** 局域网入口只说明配置方式，不读取本机授权信息或自动跳转。 */
function LocalAccessGuide() {
  const { t } = useI18n();
  // 保留当前网页端口。开发时后端端口只提供 API，设置页由 Vite 提供。
  const url = new URL('/#settings', window.location.origin);
  url.hostname = '127.0.0.1';

  return (
    <div className="space-y-3 rounded-2xl bg-muted/50 p-4 text-sm">
      <div>
        <h3 className="font-medium">{t('aiWhyLocal')}</h3>
        <p className="mt-1 break-words leading-relaxed text-muted-foreground">
          {t('aiLan', { host: window.location.host })}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{t('aiHostStep')}</p>
          <code className="mt-1 block select-all break-all text-xs">{url.href}</code>
        </div>
        {/* 手机打开回环链接会访问手机自身，窄屏只展示可选取的电脑端地址。 */}
        <div className="hidden sm:block">
          <a
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
            href={url.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink aria-hidden="true" />{t('aiOpenLocal')}
          </a>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">{t('aiLoopback')}</p>
    </div>
  );
}

/** 本机开关与局域网开关彼此独立。远端设备不加载本机路径和操作历史。 */
export function AIConnectionCard() {
  const { runtimeInfo, backendConnected } = useVault();
  const { t } = useI18n();
  const [state, setState] = useState<AIStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stale, setStale] = useState(false);
  const request = useRef(0);
  const loading = useRef(false);
  const docker = runtimeInfo?.runtime_mode === 'docker';
  const local = backendConnected && runtimeInfo?.runtime_mode === 'desktop' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const enabled = !!state && state.mode !== 'off';
  const waiting = enabled && !state?.connected;
  const canConfigure = backendConnected && !!runtimeInfo;

  const refresh = useCallback(async (manual = false) => {
    if (!local || busy || (document.hidden && !manual) || (loading.current && !manual)) return;
    const id = ++request.current;
    loading.current = true;
    if (manual) setRefreshing(true);
    try {
      const next = await aiAccessApi();
      if (id !== request.current) return;
      setState(next);
      setUpdatedAt(new Date());
      setStale(false);
      setError(false);
    } catch {
      // 后台刷新失败保留上一次有效记录，不把失败误报为空历史。
      if (id === request.current) setStale(true);
    } finally {
      if (id === request.current) loading.current = false;
      if (manual) setRefreshing(false);
    }
  }, [local, busy]);

  useEffect(() => {
    if (!local || busy || error) return;
    const load = () => void refresh();
    load();
    document.addEventListener('visibilitychange', load);
    return () => {
      request.current++;
      loading.current = false;
      document.removeEventListener('visibilitychange', load);
    };
  }, [local, busy, error, refresh]);

  useEffect(() => {
    if (!local || !enabled || busy || error) return;
    // 首次配对需要及时反馈。已连接时降低频率，仅在设置页可见时更新请求记录。
    const timer = window.setInterval(() => void refresh(), waiting ? 3500 : 15000);
    return () => window.clearInterval(timer);
  }, [local, enabled, waiting, busy, error, refresh]);

  const update = async (mode: AIMode | 'revoke') => {
    request.current++;
    setBusy(true);
    setCopy('idle');
    try {
      setState(await aiAccessApi(mode));
      setUpdatedAt(new Date());
      setStale(false);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };
  const prompt = state?.cli ? t('aiText', { cli: quoteCommand(state.cli) }) : '';
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopy('copied');
    } catch {
      setCopy('manual');
    }
  };

  return (
    <GlassSurface className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Bot className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold">{t('aiTitle')}</h2>
              {!local && !docker && <Badge variant="secondary">{t('aiLocalOnly')}</Badge>}
              {local && state && !error && (
                <Badge variant="secondary">{t(enabled ? 'aiOn' : 'aiOff')}</Badge>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {t(!canConfigure ? 'wallOffline' : docker ? 'aiNas' : 'aiWhen')}
              {local && !enabled && state?.available && <span className="block">{t('aiIntro')}</span>}
            </p>
          </div>
        </div>
        {local && (
          <Switch aria-label={t('aiToggle')} checked={enabled}
            disabled={busy || error || stale || (!state?.available && !enabled)}
            onCheckedChange={(value) => void update(value ? 'read' : 'off')} />
        )}
      </div>
      <AIShowcase />
      {canConfigure && !docker && !local && <LocalAccessGuide />}
      {local && (error || (stale && !(enabled || state?.events.length))) && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-xs text-destructive">
          {t('aiFailure')}
          <Button size="sm" variant="outline" disabled={busy || refreshing} onClick={() => void refresh(true)}>{t('aiRefresh')}</Button>
        </div>
      )}
      {local && state && !error && !state.available && <p className="text-xs">{t('aiUnavailable')}</p>}
      {local && state?.available && !error && state.mode !== 'off' && (
        <>
          <AIPermissionLevels mode={state.mode} busy={busy || stale}
            hasGrant={state.paired || state.pending} onChange={(mode) => void update(mode)} />
          {state.needs_repair && !state.pending && !state.connected && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div className="space-y-1">
                <p className="font-medium">{t('aiNeedsRepairTitle')}</p>
                <p className="leading-relaxed opacity-90">{t('aiNeedsRepairDesc')}</p>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/50 p-3.5">
            <div className="flex-1 basis-52">
              <p className="text-sm font-medium" aria-live="polite">
                {t(state.pending ? 'aiPending' : state.needs_repair ? 'aiNeedsRepairStatus' : state.connected ? 'aiAccessReady' : state.paired ? 'aiPaired' : 'aiWaiting')}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{t(state.pending ? 'aiPairHint' : state.connected ? 'aiReadyHint' : 'aiStep')}</p>
            </div>
            <Button onClick={() => void copyPrompt()} disabled={busy || !prompt}>
              {copy === 'copied' ? <Check /> : <Copy />}{t(copy === 'copied' ? 'aiCopied' : 'aiCopy')}
            </Button>
            {copy === 'manual' && <textarea className="w-full rounded-xl border p-3 text-sm" rows={5}
              aria-label={t('aiManual')} value={prompt} readOnly onFocus={(e) => e.target.select()} />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex-1 basis-56 text-xs text-muted-foreground">{t('aiPrivacy')}</p>
            {(state.paired || state.pending) && (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void update('revoke')}>
                {t('aiRevoke')}
              </Button>
            )}
          </div>
        </>
      )}
      {local && state && !error && (enabled || state.events.length > 0) && (
        <AIRequestHistory events={state.events} updatedAt={updatedAt} stale={stale}
          refreshing={busy || refreshing} onRefresh={() => void refresh(true)} />
      )}
    </GlassSurface>
  );
}
