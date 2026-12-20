/**
 * 文件职责：组合独立卡片、规格矩阵与按位置、分类或整盒回执排列的库存。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：分组仅用于浏览，点击时按配件编号操作。
 */
import { useAccessories } from '@/app/AccessoryContext';
import { EmptyState } from '@/components/EmptyState';
import { GlassSurface } from '@/components/GlassSurface';
import { AccessoryCard } from './AccessoryCard';
import { AccessoryMatrix } from './AccessoryMatrix';
import { useI18n } from '@/i18n/I18nContext';
import type { AccessoryGroup, AccessoryItemSummary, BoxPlan } from '@/types/accessory';
import { accessoryDimension, legacyKits, splitMatrices } from '@/utils/accessoryGroups';

type Rows = AccessoryItemSummary[];

/** 按真实可用宽度填列，单个规格不拉伸占满全行。 */
function Parts({ items, matrix }: { items: Rows; matrix: boolean }) {
  const { openDetail, openAdjustModal, openRestockModal, adjustStock } = useAccessories();
  const { matrices, singles } = matrix ? splitMatrices(items) : { matrices: [], singles: items };
  return (
    <>
      {matrices.map((m) => <AccessoryMatrix key={m.key} rows={m.rows} />)}
      {singles.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))]">
          {singles.map((s) => (
            <AccessoryCard key={s.item.id} summary={s} onSelect={openDetail}
              onQuickMinus={(id) => void adjustStock(id, { mode: 'delta', delta: -1 })}
              onAdjust={openAdjustModal} onRestock={openRestockModal} />
          ))}
        </div>
      )}
    </>
  );
}

/** 展示原始入库数量和当前共享库存，不能把某规格的全部余量归属到单个盒子。 */
function Kits({ items }: { items: Rows }) {
  const { data, summaries, openDetail, resetFilters } = useAccessories();
  const { t, formatMoney, labelAccessoryUnit, labelChannel } = useI18n();
  const visible = new Map(items.map(({ item }) => [item.id, item]));
  const existing = new Set(data.items.map((i) => i.id));
  const all: BoxPlan[] = [...(data.boxes ?? []), ...(data.stock_boxes ?? [])];
  const kits = all.filter((b) => b.rows.some((r) => visible.has(r.item_id)))
    .sort((a, b) => b.input.purchase_date.localeCompare(a.input.purchase_date));
  const noted = legacyKits(summaries);
  const legacy = noted.map(([note, rows]) => ({
    note, rows: rows.filter((s) => visible.has(s.item.id)),
  })).filter((group) => group.rows.length);
  if (!all.length && !noted.length) return <EmptyState title={t('accKitNone')} description={t('accKitHint')} />;
  if (!kits.length && !legacy.length) return <EmptyState title={t('accEmptyTitle')} description={t('accEmptyDesc')}
    actionLabel={t('accEmptyAction')} onAction={resetFilters} />;
  return (
    <>
      <p className="text-xs text-muted-foreground">{t('accKitNote')}</p>
      {legacy.map(({ note, rows }) => (
        <section key={note} className="flex flex-col gap-3">
          <div>
            <h2 className="font-semibold">{note.split(/[，,。]/)[0]}</h2>
            <p className="text-xs text-muted-foreground">
              {t('accKitLegacy')} · {t('accChoices', { count: rows.length })}
            </p>
          </div>
          <Parts items={rows} matrix />
        </section>
      ))}
      {kits.map((box) => (
        <GlassSurface key={box.request_id} variant="card" className="p-3 md:p-4">
          <div className="flex flex-wrap items-start justify-between gap-1 text-sm">
            <div>
              <h3 className="font-semibold">{[box.input.name, box.input.material_finish].filter(Boolean).join(' · ')}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {[box.input.purchase_date, labelChannel(box.input.channel), box.input.location,
                  t('accChoices', { count: box.rows.length })].filter(Boolean).join(' · ')}
              </p>
            </div>
            <strong>{box.total_cents == null ? t('accPriceNone') : formatMoney(box.total_cents / 100)}</strong>
          </div>
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
            {box.rows.map((row) => {
              const item = visible.get(row.item_id);
              if (!item && existing.has(row.item_id)) return null;
              return (
                <button key={row.item_id} className="rounded-xl bg-muted/60 p-2 text-left text-xs hover:bg-muted disabled:opacity-60"
                  disabled={!item} onClick={() => openDetail(row.item_id)}>
                  <strong className="block text-sm">{row.spec_size}</strong>
                  <span className={item?.quantity === 0 ? 'text-destructive' : 'text-muted-foreground'}>
                    {item ? t('accKitStock', { qty: row.quantity, stock: item.quantity, unit: labelAccessoryUnit(item.unit) })
                      : t('accKitDeleted')}
                  </span>
                </button>
              );
            })}
          </div>
        </GlassSurface>
      ))}
    </>
  );
}

/** 默认汇合同系列尺寸；按位置、分类、规格查看时保留相同的操作入口。 */
export function AccessoryGroups({ group, items }: { group: AccessoryGroup; items: Rows }) {
  const { t, labelAccessoryCategory } = useI18n();
  if (group === 'kit') return <Kits items={items} />;
  if (group === 'all') return <Parts items={items} matrix />;
  const groups = new Map<string, Rows>();
  for (const s of items) {
    const key = group === 'category' ? labelAccessoryCategory(s.item.category)
      : group === 'location' ? s.item.location || t('accNoLocation')
      : accessoryDimension(s.item)?.family || s.item.spec_size || t('accOthers');
    const bucket = groups.get(key) ?? [];
    bucket.push(s);
    groups.set(key, bucket);
  }
  return (
    <>
      {[...groups].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })).map(([key, rows]) => (
        <section key={key} className="flex min-w-0 flex-col gap-3">
          <h2 className="text-sm font-semibold break-words">{key}
            <span className="ml-2 text-xs font-normal text-muted-foreground">{t('accChoices', { count: rows.length })}</span>
          </h2>
          <Parts items={rows} matrix={group !== 'location'} />
        </section>
      ))}
    </>
  );
}
