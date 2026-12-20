/**
 * 文件职责：配置本机 AI 通道，提供无凭证的助手指令、权限和访问反馈。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：调用 runtimeApi 和 VaultContext，不读取系统文件或在浏览器保存访问密钥。
 */
import { useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import { useVault } from '@/app/VaultContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { AIShowcase } from '@/features/settings/AIShowcase';
import { useI18n } from '@/i18n/I18nContext';
import { aiAccessApi } from '@/services/runtimeApi';
import type { AIMode, AIStatus } from '@/types/catalog';

const scopes = {
  read: ['aiRead', 'aiReadHint'],
  entry: ['aiEntry', 'aiEntryHint'],
  stock: ['aiStock', 'aiStockHint'],
} as const;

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
  const { t, locale } = useI18n();
  const [state, setState] = useState<AIStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const request = useRef(0);
  const docker = runtimeInfo?.runtime_mode === 'docker';
  const local = backendConnected && runtimeInfo?.runtime_mode === 'desktop' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const enabled = !!state && state.mode !== 'off';
  const waiting = local && enabled && !state?.connected && !busy && !error;

  useEffect(() => {
    if (!local) return;
    let active = true;
    const load = async () => {
      if (document.hidden) return;
      const id = request.current;
      try {
        const next = await aiAccessApi();
        if (active && id === request.current) setState(next);
      } catch {
        if (active && id === request.current) setError(true);
      }
    };
    if (!busy && !error) void load();
    // 只在等待首次连接时轮询。授权变更后忽略此前的读请求。
    const timer = waiting ? window.setInterval(load, 3500) : undefined;
    if (!busy && !error) document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [local, waiting, busy, error]);

  // 所有访问方式共用静态场景。只有配置区域依赖实际服务状态和本机身份。
  const canConfigure = backendConnected && !!runtimeInfo;
  const update = async (mode?: AIMode | 'revoke') => {
    request.current++;
    setBusy(true);
    setCopy('idle');
    try {
      setState(await aiAccessApi(mode));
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
            disabled={busy || error || (!state?.available && !enabled)}
            onCheckedChange={(value) => void update(value ? 'read' : 'off')} />
        )}
      </div>
      <AIShowcase />
      {canConfigure && !docker && !local && <LocalAccessGuide />}
      {local && error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-xs text-destructive">
          {t('aiFailure')}
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void update()}>{t('aiRefresh')}</Button>
        </div>
      )}
      {local && state && !error && !state.available && <p className="text-xs">{t('aiUnavailable')}</p>}
      {local && state?.available && !error && state.mode !== 'off' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div className="flex-1 basis-52">
              <p className="text-sm font-medium">{t('aiScope')}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t(scopes[state.mode][1])}</p>
            </div>
            <Select value={state.mode} onValueChange={(value) => void update(value as AIMode)} disabled={busy}>
              <SelectTrigger aria-label={t('aiScope')} className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {Object.entries(scopes).map(([mode, labels]) => (
                    <SelectItem key={mode} value={mode}>{t(labels[0])}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/50 p-3.5">
            <div className="flex-1 basis-52">
              <p className="text-sm font-medium" aria-live="polite">{t(state.pending ? 'aiPending' : state.connected ? 'aiRecent' : state.paired ? 'aiPaired' : 'aiWaiting')}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t('aiStep')}</p>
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
        <details className="text-xs">
          <summary className="cursor-pointer font-medium">{t('aiHistory')}</summary>
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => void update()}>
            <RefreshCw />{t('aiRefresh')}
          </Button>
          {!state.events.length && <p className="text-muted-foreground">{t('aiNone')}</p>}
          {state.events.map((e, i) => (
            <div key={i} className="flex flex-wrap justify-between gap-2 border-t py-2">
              <time>{new Date(e.time).toLocaleString(locale)}</time>
              <code>{e.action}</code>
              <span className={e.success ? 'text-muted-foreground' : 'text-destructive'}>
                {t(e.success ? 'aiSuccess' : 'aiDenied')}
              </span>
            </div>
          ))}
        </details>
      )}
    </GlassSurface>
  );
}
