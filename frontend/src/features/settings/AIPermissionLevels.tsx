/**
 * 文件职责：用三档滑杆预览和切换累进式 AI 操作权限。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：仅展示权限与确认提示，由接入卡片提交变更。
 */
import { useId, useRef, useState, type CSSProperties } from 'react';
import { Minus, Plus, ShieldCheck } from 'lucide-react';
import { Slider } from 'radix-ui';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';
import type { AIMode } from '@/types/catalog';
import './ai-permission.css';

const levels = [
  { mode: 'read', tier: 'aiLevelOne', name: 'aiRead', hint: 'aiReadHint' },
  { mode: 'entry', tier: 'aiLevelTwo', name: 'aiEntry', hint: 'aiEntryHint' },
  { mode: 'stock', tier: 'aiLevelThree', name: 'aiStock', hint: 'aiStockHint' },
] as const;

type Level = (typeof levels)[number];

/** 只允许在已开启接入时切换；变更会撤销已发放的密钥。 */
interface AIPermissionLevelsProps {
  mode: Exclude<AIMode, 'off'>;
  busy: boolean;
  hasGrant: boolean;
  onChange: (level: Level['mode']) => void;
}

// 固定轨迹避免刷新活动记录时重新随机排布。仅在最高档挂载，不占用 JS 动画循环。
const motes = Array.from({ length: 26 }, (_, i) => {
  const angle = (i * 137.5 * Math.PI) / 180;
  const radius = 23 + (i * 13) % 19;
  return {
    '--dx': Math.round(Math.cos(angle) * radius) + 'px',
    '--dy': Math.round(Math.sin(angle) * radius * 0.88) + 'px',
    '--size': (i % 6 === 0 ? 7 : 2 + i % 3) + 'px',
    '--delay': -((i * 0.313) % 2.2) + 's',
    '--speed': (1.65 + i % 7 * 0.15) + 's',
  } as CSSProperties;
});

// 高档轨道持续上浮的微光，和首次抵达高档的扩散粒子分开计时。
const embers = Array.from({ length: 22 }, (_, i) => ({
  left: (3 + (i * 41) % 91) + '%',
  '--lift': -(10 + (i * 19) % 20) + 'px',
  '--wind': ((i * 7) % 17 - 5) + 'px',
  '--delay': -((i * .231) % 2.9) + 's',
  '--speed': (1.45 + (i * 13) % 9 * .18) + 's',
} as CSSProperties));

function Sparks() {
  return (
    <span className="ai-sparks" aria-hidden="true">
      {motes.map((style, i) => <i key={i} style={style} />)}
    </span>
  );
}

/** 滑动中只预览。已配对的助手需要用户确认后才会撤销旧授权。 */
export function AIPermissionLevels({ mode, busy, hasGrant, onChange }: AIPermissionLevelsProps) {
  const { t } = useI18n();
  const title = useId();
  const hint = useId();
  const dragging = useRef(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<Level | null>(null);
  const current = levels.findIndex((level) => level.mode === mode);
  const value = preview ?? current;
  const level = levels[value];

  const choose = (index: number) => {
    const next = levels[index];
    if (busy || !next || index === current) {
      setPreview(null);
      return;
    }
    if (hasGrant) {
      setPreview(index);
      setConfirm(next);
    } else {
      setPreview(null);
      onChange(next.mode);
    }
  };

  const reset = () => {
    dragging.current = false;
    setPreview(null);
    setConfirm(null);
  };

  return (
    <section className="@container border-t pt-4" aria-labelledby={title}>
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-6">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold" id={title}>{t('aiScope')}</h3>
          <p id={hint} className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(level.hint)}</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0" />{t('aiAllSafe')}
          </p>
        </div>
        <div className="ai-level" data-mode={level.mode}>
          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="icon-sm" disabled={busy || value === 0}
              aria-label={t('aiLower')} onClick={() => choose(value - 1)}><Minus /></Button>
            <div className="text-center leading-tight" aria-live="polite">
              <span className="ai-level-label">{t(level.tier)}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{t(level.name)}</span>
            </div>
            <Button type="button" variant="ghost" size="icon-sm" disabled={busy || value === 2}
              aria-label={t('aiRaise')} onClick={() => choose(value + 1)}><Plus /></Button>
          </div>
          <Slider.Root className="ai-level-slider" min={0} max={2} step={1} value={[value]} disabled={busy}
            onPointerDown={() => { dragging.current = true; }}
            onPointerUp={() => { dragging.current = false; setPreview(null); }}
            onPointerCancel={reset}
            onValueChange={([index]) => { if (dragging.current) setPreview(index); }}
            onValueCommit={([index]) => choose(index)}>
            <Slider.Track className="ai-level-track">
              <Slider.Range className="ai-level-fill" />
              {level.mode === 'stock' && (
                <span className="ai-embers" aria-hidden="true">
                  {embers.map((style, i) => <i key={i} style={style} />)}
                </span>
              )}
              <span className="ai-level-ticks" aria-hidden="true"><i /><i /><i /></span>
            </Slider.Track>
            <Slider.Thumb className="ai-level-thumb" aria-labelledby={title} aria-describedby={hint}
              aria-valuetext={t(level.tier) + ' · ' + t(level.name)}>
              {level.mode === 'stock' && <Sparks />}
            </Slider.Thumb>
          </Slider.Root>
        </div>
      </div>
      {confirm && (
        <ConfirmDialog open title={t('aiChangeTitle', { level: t(confirm.tier) })}
          description={t('aiChangeDetail')} confirmLabel={t('aiChangeConfirm')}
          onCancel={reset} onConfirm={() => { reset(); onChange(confirm.mode); }} />
      )}
    </section>
  );
}
