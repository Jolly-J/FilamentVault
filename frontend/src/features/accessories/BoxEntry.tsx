/**
 * 文件职责：螺丝套装点选、粘贴、核对与整单提交。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：通过配件上下文访问库存，禁止直接请求后端。
 */
import { useState } from 'react';
import { Check, PackagePlus } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { MotionDialog } from '@/components/MotionOverlays';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/i18n/I18nContext';
import type { BoxPlan } from '@/types/accessory';
import { localDate } from '@/utils/accessoryHelpers';

const lengths = [4, 6, 8, 10, 12, 14, 16, 18, 20, 25, 30, 40, 50];

/** 只有服务端可以对整盒执行事务，离线演示不模拟写入。 */
export function BoxEntry() {
  const { backendConnected } = useVault();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (!backendConnected) return null;
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><PackagePlus />{t('boxAdd')}</Button>
      {open && <BoxDraft close={() => setOpen(false)} />}
    </>
  );
}

/** 桌面独立入口和手机新增菜单共用同一份整盒草稿。 */
export function BoxDraft({ close }: { close: () => void }) {
  const { t, currencySymbol, formatMoney } = useI18n();
  const { previewBox, commitBox } = useAccessories();
  const [name, setName] = useState(t('accScrew'));
  const [material, setMaterial] = useState('');
  const [location, setLocation] = useState('');
  const [thread, setThread] = useState('M3');
  const [selected, setSelected] = useState([6, 8, 10, 12, 16, 20]);
  const [each, setEach] = useState('');
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [paste, setPaste] = useState(false);
  const [text, setText] = useState('');
  const [price, setPrice] = useState('');
  const [plan, setPlan] = useState<BoxPlan | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const rows = selected.map((n) => ({ spec: thread + '×' + n, qty: custom[n] ?? each }));
  const complete = rows.length > 0 && rows.every((r) => /^[1-9]\d*$/.test(r.qty));
  const qty = rows.reduce((sum, r) => sum + Number(r.qty), 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (plan) {
        // 失败后保留核对结果，重试同一请求号不会重复入账。
        await commitBox(plan);
        close();
      } else {
        setPlan(await previewBox({
          name, location, material_finish: material, category: '螺丝与紧固件', unit: '颗',
          lines: paste ? text : rows.map((r) => r.spec + ' ' + r.qty).join('\n'),
          total_price: price, purchase_date: localDate(), channel: '',
        }));
      }
    } catch (err) {
      setError(err instanceof SyntaxError ? t('accLoadError') :
        err instanceof Error ? err.message : t('accToastOpFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <MotionDialog open onClose={() => { if (!busy) close(); }}
      title={t(plan ? 'boxReview' : 'boxAdd')} maxWidthClass="sm:max-w-xl">
      <form onSubmit={submit} className="flex flex-col gap-4">
        {plan ? <BoxReview plan={plan} /> : (
          <fieldset disabled={busy} className="grid min-w-0 gap-3 text-xs font-medium">
            <label className="grid gap-1.5">{t('accFormNameLabel')}
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1.5">{t('boxMaterial')}
                <Input placeholder="304" value={material} onChange={(e) => setMaterial(e.target.value)} />
              </label>
              <label className="grid gap-1.5">{t('accFormLocationLabel')}
                <Input placeholder="A3" value={location} onChange={(e) => setLocation(e.target.value)} />
              </label>
            </div>
            <div className="flex rounded-full bg-muted p-1">
              {(['boxPick','boxPaste'] as const).map((label, i) => (
                <Button key={label} type="button" className="flex-1" size="sm"
                  variant={paste === Boolean(i) ? 'outline' : 'ghost'}
                  aria-pressed={paste === Boolean(i)} onClick={() => { setPaste(Boolean(i)); setError(''); }}>
                  {t(label)}
                </Button>
              ))}
            </div>
            {paste ? (
              <label className="grid gap-2">{t('boxExample')}
                <Textarea required rows={4} maxLength={16384} value={text}
                  placeholder={'M3×6 50, M3x10 30, M4*8 10\nM3×6、8、10 各50颗'}
                  onChange={(e) => setText(e.target.value)} />
              </label>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="box-thread" className="text-xs">{t('boxThread')}</Label>
                    <Select
                      value={thread}
                      disabled={busy}
                      onValueChange={(value) => {
                        setThread(value);
                        setCustom({});
                      }}
                    >
                      <SelectTrigger id="box-thread" aria-label={t('boxThread')} className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {['M2', 'M2.5', 'M3', 'M4', 'M5', 'M6', 'M8'].map((size) => (
                            <SelectItem key={size} value={size}>{size}</SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <label className="flex items-center gap-2">{t('boxEach')}
                    <Input className="w-24" type="number" min="1" inputMode="numeric" placeholder="50"
                      value={each} onChange={(e) => { setEach(e.target.value); setCustom({}); }} />
                  </label>
                </div>
                <div className="grid gap-2">
                  {t('boxLength')}
                  <div className="flex flex-wrap gap-1">
                    {lengths.map((n) => {
                      const on = selected.includes(n);
                      return (
                        <Button key={n} type="button" aria-pressed={on} variant={on ? 'default' : 'outline'}
                          className="min-w-10 px-2 text-xs" onClick={() => setSelected(on
                            ? selected.filter((x) => x !== n) : [...selected,n].sort((a,b) => a-b))}>
                          {on && <Check className="size-3" />}{n}
                        </Button>
                      );
                    })}
                  </div>
                </div>
                {/* 手机每排两格，保留触控区域，规格与各自的可修改数量相邻。 */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {rows.map(({spec,qty: count}, i) => (
                    <label key={spec} className="grid gap-1 rounded-xl bg-muted/60 p-2">
                      <span className="font-mono text-sm font-semibold">{spec}</span>
                      <Input type="number" required min="1" inputMode="numeric" value={count}
                        onChange={(e) => setCustom({ ...custom, [selected[i]]: e.target.value })} />
                    </label>
                  ))}
                </div>
              </>
            )}
            <label className="flex flex-wrap items-center gap-2">
              {t('boxPaid', { symbol: currencySymbol })}
              <Input className="w-28" type="number" min="0" step="0.01" inputMode="decimal"
                value={price} onChange={(e) => setPrice(e.target.value)} />
              <span className="text-muted-foreground">{t(price ? 'boxBilled' : 'boxPriceHint')}</span>
            </label>
          </fieldset>
        )}
        {plan && plan.total_cents !== null && <p className="text-right text-xs">
          {t('boxOneBill', { price: formatMoney(plan.total_cents / 100) })}
        </p>}
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          {plan ? <Button variant="outline" type="button" disabled={busy}
            onClick={() => { setPlan(null); setError(''); }}>{t('boxBack')}</Button> :
            <span aria-live="polite" className="text-xs">{!paste && complete && t('boxCount', { count: rows.length, qty })}</span>}
          <Button type="submit" disabled={busy || (!plan && !(paste ? text.trim() : complete))}>
            {plan ? t('boxCommit') : t('boxReview')}
          </Button>
        </div>
      </form>
    </MotionDialog>
  );
}

function BoxReview({ plan }: { plan: BoxPlan }) {
  const { t } = useI18n();
  return (
    <>
      <p className="break-words font-medium">
        {[plan.input.name, plan.input.material_finish, plan.input.location].filter(Boolean).join(' · ')}
      </p>
      <div className="divide-y rounded-2xl bg-muted/50 px-3 text-sm">
        {plan.rows.map((row) => (
          <div className="flex flex-wrap items-center justify-between gap-2 py-2" key={row.spec_size}>
            <span className="font-mono font-semibold">{row.spec_size}</span>
            <span className="text-xs text-muted-foreground">{t(row.item_id ? 'accQuickRestock' : 'boxNew')}</span>
            <span className="tabular-nums">{row.before} + {row.quantity} → {row.after}</span>
          </div>
        ))}
      </div>
      <p>{t('boxCount', { count: plan.rows.length, qty: plan.total_qty })}
        {plan.total_cents === null && ' · ' + t('boxStockOnly')}</p>
    </>
  );
}
