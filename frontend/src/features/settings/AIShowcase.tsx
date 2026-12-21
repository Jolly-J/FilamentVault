/**
 * 文件职责：在设置页展示 AI 库存管理场景并提供可复制的示例对话。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：仅使用本地插图和语言包，不读取运行模式、授权状态或库存。
 */
import { useId, useState } from 'react';
import {
  ArrowRight, ChartNoAxesCombined, Check, CircleMinus, ClipboardCheck, Copy,
  ListChecks, MessageCircle, PackagePlus, Plus, Sparkles,
} from 'lucide-react';
import { MotionDialog } from '@/components/MotionOverlays';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';
import { OrderAttachments, OrderBreakdown, OrderIllustration } from './AIOrderExample';
import './ai-showcase.css';

const examples = [
  { id: 'order', icon: Sparkles, label: 'wallOrder', title: 'wallOrderTitle', accent: 'wallOrderAccent',
    ask: 'wallOrderQ', answer: 'wallOrderA', scope: 'aiEntry' },
  { id: 'stock', icon: MessageCircle, label: 'wallStock', title: 'wallStockTitle', accent: 'wallStockAccent',
    ask: 'wallStockQ', answer: 'wallStockA', scope: 'aiRead' },
  { id: 'kit', icon: PackagePlus, label: 'wallKit', title: 'wallKitTitle', accent: 'wallKitAccent',
    ask: 'wallKitQ', answer: 'wallKitA', scope: 'aiEntry' },
  { id: 'price', icon: ChartNoAxesCombined, label: 'wallPrice', title: 'wallPriceTitle',
    ask: 'wallPriceQ', answer: 'wallPriceA', scope: 'aiRead' },
  { id: 'use', icon: CircleMinus, label: 'wallUse', title: 'wallUseTitle',
    ask: 'wallUseQ', answer: 'wallUseA', scope: 'aiStock' },
  { id: 'parts', icon: ListChecks, label: 'wallParts', title: 'wallPartsTitle',
    ask: 'wallPartsQ', answer: 'wallPartsA', scope: 'aiRead' },
] as const;

type Example = (typeof examples)[number];

function PriceIllustration() {
  const id = useId();
  return (
    <span className="ai-price-line" aria-hidden="true">
      <svg viewBox="0 0 300 76" preserveAspectRatio="none">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity=".33" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 22 Q25 10 50 16 C95 24 106 60 150 60 S210 31 250 31 Q276 30 300 42 V76 H0Z"
          fill={`url(#${id})`} />
        <path d="M0 22 Q25 10 50 16 C95 24 106 60 150 60 S210 31 250 31 Q276 30 300 42"
          fill="none" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <span style={{ left: '16.67%', top: '21.05%' }}>¥49</span>
      <span style={{ left: '50%', top: '78.95%' }}>¥43</span>
      <span style={{ left: '83.33%', top: '40.79%' }}>¥46</span>
    </span>
  );
}

function PartsIllustration() {
  const { t } = useI18n();
  return (
    <span aria-hidden="true" className="ai-parts-list">
      <span><b>M3×10</b><span>8 / 8</span><Check size={15} strokeWidth={3} /></span>
      <span><b>608ZZ</b><span>2 / 4</span><strong>{t('wallLeft', { qty: 2 })}</strong></span>
    </span>
  );
}

/** 独立于 AI 配置的静态场景预览，任何入口点击都不会发起连接或执行命令。 */
export function AIShowcase() {
  const { t, locale } = useI18n();
  const [active, setActive] = useState<Example | null>(null);
  const [copy, setCopy] = useState<'idle' | 'done' | 'manual'>('idle');

  const copyExample = async (example: Example) => {
    try {
      await navigator.clipboard.writeText(t(example.ask));
      setCopy('done');
    } catch {
      // 普通 HTTP 局域网页面可能没有剪贴板 API，保留可直接选取的原文。
      setCopy('manual');
    }
  };

  return (
    <section className="ai-showcase" lang={locale} aria-label={t('wallTitle')}>
      <div className="ai-wall">
        {examples.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" className={`ai-scene ai-scene-${item.id}`}
              aria-haspopup="dialog"
              aria-label={`${t(item.label)} · ${t(item.title)}${'accent' in item ? t(item.accent) : ''} · ${t(item.id === 'order' ? 'wallOrderView' : 'wallView')}`}
              onClick={() => { setCopy('idle'); setActive(item); }}>
              <span className="ai-scene-tag"><Icon size={16} aria-hidden="true" />{t(item.label)}</span>
              <span className="ai-scene-title">
                {t(item.title)}
                {'accent' in item && <span>{t(item.accent)}</span>}
              </span>
              {item.id === 'order' ? <OrderIllustration />
                : item.id === 'price' ? <PriceIllustration /> : item.id === 'parts'
                ? <PartsIllustration /> : <span className="ai-scene-object" aria-hidden="true" />}
              {item.id === 'order' ? (
                <>
                  <span className="ai-order-desc">{t('wallOrderHow')}</span>
                  <span className="ai-scene-link">{t('wallOrderView')}<ArrowRight size={15} /></span>
                </>
              ) : item.id === 'stock' ? (
                <span className="ai-scene-link">{t('wallView')}<ArrowRight size={15} /></span>
              ) : <span className="ai-scene-open" aria-hidden="true"><Plus size={15} /></span>}
            </button>
          );
        })}
      </div>
      <p className="ai-examples-note">{t('wallNote')}</p>
      {active && (
        <MotionDialog open onClose={() => setActive(null)} title={t(active.label)}
          subtitle={t('wallDemo')} maxWidthClass={active.id === 'order' ? 'sm:max-w-lg' : 'sm:max-w-md'}>
          <div className="flex flex-col gap-4 text-sm leading-relaxed">
            <div className="max-w-[90%] self-end">
              <p className="mb-1.5 text-right text-xs text-muted-foreground">{t('wallUser')}</p>
              {active.id === 'order' && <OrderAttachments />}
              <p className="select-text rounded-2xl rounded-tr-sm bg-primary/10 px-4 py-3">{t(active.ask)}</p>
            </div>
            <div className={active.id === 'order' ? 'w-full' : 'max-w-[94%]'}>
              <p className="mb-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                <Sparkles size={14} />{t('wallAI')}
              </p>
              {active.id === 'order' ? <OrderBreakdown /> : (
                <p className="rounded-2xl rounded-tl-sm bg-muted/70 px-4 py-3">{t(active.answer)}</p>
              )}
            </div>
            {active.id === 'order' && (
              <p className="text-xs leading-relaxed text-muted-foreground">{t('wallOrderTip')}</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <span className="text-xs text-muted-foreground">{t('wallScope')} · {t(active.scope)}</span>
              <Button onClick={() => void copyExample(active)}>
                {copy === 'done' ? <ClipboardCheck /> : <Copy />}{t(copy === 'done' ? 'aiCopied' : 'wallCopy')}
              </Button>
            </div>
            {copy === 'manual' && <Textarea readOnly rows={4} value={t(active.ask)}
              aria-label={t('aiManual')} onFocus={(e) => e.target.select()}
              className="select-text rounded-xl border p-3" />}
          </div>
        </MotionDialog>
      )}
    </section>
  );
}
