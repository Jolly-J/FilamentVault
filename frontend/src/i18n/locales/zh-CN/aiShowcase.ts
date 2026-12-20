/**
 * 文件职责：AI 功能展示墙中文标题与示例对话。
 * 所属模块：frontend/src/i18n/locales/zh-CN
 * 依赖边界：只包含演示文案，不依赖实际库存。
 */

/** 仅供预览和复制的场景示例。 */
export const aiShowcaseZhCN = {
  wallNote: '点开卡片查看示例对话。图中的价格和数量均为示例。',
  wallTitle: 'AI 能帮我做什么？',
  wallView: '查看对话示例',
  wallDemo: '示例对话 · 使用模拟数据，不会修改库存',
  wallUser: '你',
  wallAI: 'AI 助手',
  wallScope: '所需权限',
  wallCopy: '复制示例问法',
  wallLeft: '还缺 {qty} 个',
  wallOffline: '当前为离线演示，连接耗材库后可查看接入方式。',
  wallStock: '库存查询',
  wallStockTitle: '彩虹 PLA，',
  wallStockAccent: '还剩几卷？',
  wallStockQ: '帮我查一下彩虹 PLA 还有几卷，哪些已经拆封了？',
  wallStockA: '还有 3 卷。2 卷未拆封，1 卷已经拆封，可以先用这卷。',
  wallKit: '整盒入库',
  wallKitTitle: '6 种规格，',
  wallKitAccent: '一次入库。',
  wallKitQ: '一盒 304 内六角杯头螺丝，M3×6、8、10、12、16、20 各 50 颗，整盒 29.90 元，放在 A3。帮我整理入库明细。',
  wallKitA: '共 6 种规格、300 颗。按规格分别增加库存，整盒只记一笔 29.90 元的采购。确认后再入库。',
  wallPrice: '采购比价',
  wallPriceTitle: '哪次买得最划算？',
  wallPriceQ: '对比最近三次买同款 1 kg 黑色 PLA 的单价，哪次最便宜？',
  wallPriceA: '最近三次每卷分别是 49 元、43 元和 46 元。第二次最便宜，比最近一次每卷少花 3 元。',
  wallUse: '领用扣减',
  wallUseTitle: '用掉 4 颗热熔螺母。',
  wallUseQ: '刚装完一个支架，用了 B2 盒里 4 颗 M3×4×5 热熔螺母，帮我记一下。',
  wallUseA: 'B2 盒里有 24 颗这种螺母。扣掉 4 颗后还剩 20 颗。确认扣减吗？',
  wallParts: '备料核对',
  wallPartsTitle: '开打之前，还缺什么？',
  wallPartsQ: '这个模型需要 8 颗 M3×10 杯头螺丝和 4 个 608ZZ 轴承。现有库存够吗？',
  wallPartsA: '螺丝有 8 颗，刚好够。608ZZ 轴承只有 2 个，还需要补 2 个。',
} as const;
