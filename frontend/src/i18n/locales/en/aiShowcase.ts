/**
 * 文件职责：AI 功能展示墙英文标题与示例对话。
 * 所属模块：frontend/src/i18n/locales/en
 * 依赖边界：只包含演示文案，不依赖实际库存。
 */

/** 仅供预览和复制的场景示例。 */
export const aiShowcaseEn = {
  wallNote: 'Select a card to see a sample conversation. All figures are illustrative.',
  wallTitle: 'What can AI do for me?',
  wallView: 'See an example',
  wallDemo: 'Example only · Sample data, no inventory changes',
  wallUser: 'You',
  wallAI: 'AI assistant',
  wallScope: 'Access required',
  wallCopy: 'Copy prompt',
  wallLeft: '{qty} short',
  wallOffline: 'Offline demo. Connect to FilamentVault for setup instructions.',
  wallStock: 'Inventory search',
  wallStockTitle: 'Rainbow PLA.',
  wallStockAccent: 'How many left?',
  wallStockQ: 'How many spools of rainbow PLA do I have left? Any open ones?',
  wallStockA: 'You have 3 spools left. Two are sealed and one is open. Use the open one first.',
  wallKit: 'Screw kits',
  wallKitTitle: 'Six sizes.',
  wallKitAccent: 'One entry.',
  wallKitQ: 'I bought 50 each of M3×6, 8, 10, 12, 16 and 20 in 304 stainless steel. The kit cost ¥29.90. Prepare a stock entry for bin A3.',
  wallKitA: 'Six sizes, 300 screws total. I’ll add each size separately and log the ¥29.90 purchase once. Please confirm before I save.',
  wallPrice: 'Price history',
  wallPriceTitle: 'When did I pay less?',
  wallPriceQ: 'Compare my last three purchases of the same 1 kg black PLA. Which was cheapest?',
  wallPriceA: 'The last three prices were ¥49, ¥43 and ¥46 per spool. The second was cheapest, ¥3 less than the latest purchase.',
  wallUse: 'Log usage',
  wallUseTitle: 'Used 4 inserts.',
  wallUseQ: 'I used 4 M3×4×5 heat-set inserts from bin B2 for a bracket. Log them for me.',
  wallUseA: 'Bin B2 has 24 matching inserts. Removing 4 will leave 20. Confirm the deduction?',
  wallParts: 'Parts check',
  wallPartsTitle: 'What’s missing?',
  wallPartsQ: 'This model needs 8 M3×10 cap screws and 4 608ZZ bearings. Do I have enough?',
  wallPartsA: 'You have all 8 screws, but only 2 of the 4 bearings. You’ll need 2 more 608ZZ bearings.',
} as const;
