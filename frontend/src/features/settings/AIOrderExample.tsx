/**
 * 文件职责：将两笔模拟订单汇总成卡片，并在示例对话中按目标库展示明细。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：不接收真实图片，不调用库存或授权接口。
 */
import { ReceiptText, ScanLine } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/i18n/I18nContext';
import './ai-order.css';

// 模拟订单中的每行都已知实付小计，数量按各自的计量单位展示。
const orders = [
  {
    id: 'filament', tab: 'navLibrary', store: 'wallOrderJD', countLabel: 'wallOrderRolls',
    date: '2026-12-02 14:36',
    lines: [
      ['wallOrderBlack', '1 kg', 4, 156],
      ['wallOrderWhite', '1 kg', 3, 117],
      ['wallOrderClear', '1 kg', 3, 126],
      ['wallOrderBlue', '1 kg', 2, 138],
    ],
  },
  {
    id: 'parts', tab: 'navAccessories', store: 'wallOrderTaobao', countLabel: 'wallOrderPieces',
    date: '2026-12-03 09:18',
    lines: [
      ['wallOrderScrew', 'M3×6', 50, 5],
      ['wallOrderScrew', 'M3×10', 50, 6],
      ['wallOrderScrew', 'M3×16', 50, 7],
      ['wallOrderScrew', 'M3×20', 50, 8],
      ['wallOrderNut', 'M3', 100, 8],
      ['wallOrderInsert', 'M3×4×5', 40, 12],
      ['wallOrderBearing', '608ZZ', 10, 20],
      ['wallOrderMagnet', 'D6×2', 50, 10],
    ],
  },
] as const;

const receipts = orders.map((order) => ({
  ...order,
  count: order.lines.reduce<number>((sum, line) => sum + line[2], 0),
  paid: order.lines.reduce<number>((sum, line) => sum + line[3], 0),
}));
const paid = receipts.reduce((sum, order) => sum + order.paid, 0);
const rows = receipts.reduce((sum, order) => sum + order.lines.length, 0);

/** 主卡合并展示两笔订单，金额固定为示例订单的人民币实付金额。 */
export function OrderIllustration() {
  const { t } = useI18n();
  return (
    <span aria-hidden="true" className="ai-order-art">
      <span className="ai-receipt">
        <span className="ai-receipt-head"><ReceiptText size={16} />{t('wallOrderSummary')}</span>
        {receipts.map((order) => (
          <span key={order.id} className="ai-receipt-item">
            <span className={'ai-receipt-thumb ai-receipt-' + order.id} />
            <span>
              <b>{t(order.countLabel, { count: order.count })}</b>
              <small>{t(order.store)} · {order.date.slice(5, 10)}</small>
            </span>
            <b>¥{order.paid}</b>
          </span>
        ))}
        <span className="ai-receipt-row">{t('wallOrderPaid')}<strong>¥{paid}.00</strong></span>
      </span>
      <span className="ai-order-result"><ScanLine size={16} />{t('wallOrderReview', { rows })}</span>
    </span>
  );
}

/** 示例聊天中的两张订单附件，渠道、数量与下方入库清单一致。 */
export function OrderAttachments() {
  const { t } = useI18n();
  return (
    <div className="mb-2 flex flex-wrap justify-end gap-2">
      {receipts.map((order) => (
        <div className="flex items-center gap-2 rounded-xl border bg-muted/50 p-2 text-xs" key={order.id}>
          <span className={'ai-receipt-thumb ai-receipt-' + order.id} />
          <div>
            <p className="font-semibold">{t(order.store)} · ¥{order.paid}</p>
            <p className="text-muted-foreground">{t(order.countLabel, { count: order.count })}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/** 切换查看耗材与配件明细，仅演示确认前的核对过程。 */
export function OrderBreakdown() {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl rounded-tl-sm bg-muted/50 p-3 sm:p-4">
      <p>{t('wallOrderA', { rows, paid, rolls: receipts[0].count, parts: receipts[1].count })}</p>
      <Tabs defaultValue="filament" className="mt-3">
        <TabsList aria-label={t('wallOrderSummary')} className="w-full bg-background">
          {receipts.map((order) => (
            <TabsTrigger key={order.id} value={order.id} className="text-xs">
              {t(order.tab)} · {order.lines.length}
            </TabsTrigger>
          ))}
        </TabsList>
        {receipts.map((order) => (
          <TabsContent value={order.id} key={order.id} className="text-xs tabular-nums">
            <div className="mb-2 flex flex-wrap justify-between gap-1">
              <span>{t(order.store)} · {order.date}</span>
              <b>{t(order.countLabel, { count: order.count })} · ¥{order.paid}</b>
            </div>
            <ul className="divide-y border-y">
              {order.lines.map(([label, size, quantity, amount]) => (
                <li className="flex items-center gap-2 py-2" key={label + size}>
                  <span className="min-w-0 flex-1">{t(label)} <span className="text-muted-foreground">{size}</span></span>
                  <span>{t(order.id === 'filament' ? 'wallOrderSpools' : 'wallOrderUnits', { count: quantity })}</span>
                  <b className="w-10 text-right"><span className="sr-only">{t('wallOrderPaid')}</span>¥{amount}</b>
                </li>
              ))}
            </ul>
          </TabsContent>
        ))}
      </Tabs>
      <p className="mt-3">{t('wallOrderConfirm')}</p>
    </div>
  );
}
