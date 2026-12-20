/**
 * 文件职责：定义五金/配件库领域模型、统计分布结构、筛选排序状态及请求 DTO。
 * 所属模块：frontend/src/types
 * 依赖边界：纯 TypeScript 类型声明，与后端 model/accessory.go 严格对齐。
 */

/** 配件库存预警状态。 */
export type AccessoryStockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

/** 配件列表默认展示形态与采购流水页签。 */
export type AccessoryViewMode = 'table' | 'cards' | 'purchases';

/** 配件排序选项。 */
export type AccessorySortOption = 'recent' | 'name' | 'category' | 'stock_asc' | 'stock_desc';

/** 配件规格档案实体。 */
export interface AccessoryItem {
  id: number;
  category: string;
  name: string;
  spec_size: string;
  material_finish: string;
  unit: string;
  quantity: number;
  low_stock_threshold: number;
  location: string;
  purchase_url: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

/** 配件采购/补货批次实体（记录整单总价）。 */
export interface AccessoryBatch {
  id: number;
  item_id: number;
  purchase_date: string;
  channel: string;
  quantity: number;
  total_price: number | null;
  currency: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

/** 库存操作保留当时的名称、规格、单位，盘点与领用分开统计。 */
export interface StockEvent {
  id: number;
  item_id: number;
  name: string;
  spec_size: string;
  unit: string;
  mode: 'set' | 'delta';
  before_qty: number;
  after_qty: number;
  created_at: string;
  undone_at: string;
  can_undo: boolean;
}

/** 卡片页面的分组依据。 */
export type AccessoryGroup = 'all' | 'category' | 'size' | 'location' | 'kit';

/** 后端配件库完整快照。 */
export interface AccessorySnapshotData {
  boxes?: BoxPlan[];
  stock_boxes?: BoxPlan[];
  stock_events?: StockEvent[];
  adjustment_id?: number;
  items: AccessoryItem[];
  batches: AccessoryBatch[];
}

/** 按配件规格聚合后的前端展示摘要。 */
export interface AccessoryItemSummary {
  item: AccessoryItem;
  batches: AccessoryBatch[];
  boxes: BoxPlan[];
  status: AccessoryStockStatus;
  total_purchased: number;
  total_spend: number;
  latest_unit_price: number | null;
  latest_purchase_date: string;
  latest_channel: string;
}

/** 配件筛选条件。 */
export interface AccessoryFilters {
  family?: string;
  dimension?: string;
  unlocated?: boolean;
  keyword: string;
  category: string;
  location: string;
  stockStatus: 'all' | AccessoryStockStatus;
  sortBy: AccessorySortOption;
}

/** 配件统计分布项（按分类或按收纳位置）。 */
export interface AccessoryDistributionItem {
  label: string;
  items_count: number;
  total_quantity: number;
  total_spend: number;
}

/** 配件库统计口径汇总。 */
export interface AccessoryStats {
  total_items: number;
  in_stock_items: number;
  low_stock_items: number;
  out_of_stock_items: number;
  total_categories: number;
  total_locations: number;
  total_spend: number;
  missing_price_batches: number;
  category_distribution: AccessoryDistributionItem[];
  location_distribution: AccessoryDistributionItem[];
}

/** 新建配件请求体。 */
export interface CreateAccessoryInput {
  category: string;
  name: string;
  spec_size: string;
  material_finish: string;
  unit: string;
  quantity: number;
  low_stock_threshold: number;
  location: string;
  purchase_url: string;
  notes: string;
  record_purchase: boolean;
  purchase_date: string;
  channel: string;
  purchase_quantity: number;
  total_price: number | null;
  batch_notes: string;
}

/** 更新配件档案与库存请求体。 */
export interface UpdateAccessoryInput {
  category: string;
  name: string;
  spec_size: string;
  material_finish: string;
  unit: string;
  quantity: number;
  low_stock_threshold: number;
  location: string;
  purchase_url: string;
  notes: string;
}

/** 快捷领用或直接盘点设值负载。 */
export type AdjustAccessoryStockInput =
  | { mode: 'delta'; delta: number }
  | { mode: 'set'; quantity: number };

/** 补货入库请求体。 */
export interface AddAccessoryBatchInput {
  item_id: number;
  purchase_date: string;
  channel: string;
  quantity: number;
  total_price: number | null;
  notes: string;
}

/** 编辑历史采购记录请求体。 */
export interface UpdateAccessoryBatchInput {
  purchase_date: string;
  channel: string;
  quantity: number;
  total_price: number | null;
  notes: string;
}

/** 盒装螺丝的共同属性及原始清单，金额保留输入文本避免浮点舍入。 */
export interface BoxInput {
  name: string;
  category: string;
  material_finish: string;
  location: string;
  unit: string;
  purchase_date: string;
  channel: string;
  lines: string;
  total_price: string;
}

/** 服务端预览和回执，核对后原样提交。 */
export interface BoxPlan {
  request_id: string;
  revision: string;
  input: BoxInput;
  rows: { spec_size: string; item_id: number; quantity: number; before: number; after: number }[];
  total_qty: number;
  total_cents: number | null;
}
