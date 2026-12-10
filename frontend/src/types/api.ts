/**
 * 文件职责：定义与领域模型及前后端契约对齐的 TypeScript 数据类型、三级管理维度及前端视图状态类型。
 * 所属模块：frontend/src/types
 * 依赖边界：纯 TypeScript 类型声明，不包含运行时逻辑。
 */

/** 后端所有接口统一返回的 JSON 响应信封。 */
export interface ApiResponse<T> {
  code: number;
  message: string;
  data?: T;
}

/** GET /api/v1/health 响应数据体。 */
export interface HealthStatus {
  app_name: string;
  version?: string;
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
  timestamp: string;
}

/** 耗材外观效果：标准纯色、透明色、丝绸光泽、哑光质感、多色渐层。 */
export type ColorAppearance = 'solid' | 'transparent' | 'silk' | 'matte' | 'multicolor';

/** 一级管理维度：耗材规格实体（对应首页一张独立色卡）。 */
export interface FilamentSpec {
  id: number;
  brand: string; // 第三级：品牌
  material: string; // 第二级：材质（PLA / PETG / ABS 等，与 series 严格独立）
  series: string; // 第二级：种类/产品系列（如 PLA Matte、PETG Translucent）
  color_name: string; // 第一级：颜色名称
  official_code: string;
  color_hex: string;
  color_family: string; // 第一级：色系（含「透明色」）
  color_appearance: ColorAppearance;
  nominal_weight_g: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

/** 采购批次与卷数状态实体（同一规格可关联多笔不同单价/渠道的采购批次）。 */
export interface PurchaseBatch {
  id: number;
  spec_id: number;
  purchase_date: string;
  channel: string;
  quantity: number;
  unit_price: number | null; // null 代表单价未记录，金额统计时剔除并单独计数
  currency: string;
  packaging: string;
  unopened_count: number;
  opened_count: number;
  depleted_count: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

/** 库存状态衍生分类。 */
export type SpecStockStatus = 'in_stock' | 'low_stock' | 'depleted';

/** 按规格聚合后的前端展示模型，供色卡、表格、详情和统计复用。 */
export interface FilamentSpecSummary {
  spec: FilamentSpec;
  batches: PurchaseBatch[];
  total_purchased: number;
  unopened_count: number;
  opened_count: number;
  depleted_count: number;
  in_stock_count: number;
  latest_unit_price: number | null;
  latest_purchase_date: string;
  latest_channel: string;
  has_multiple_batches: boolean;
  status: SpecStockStatus;
}

/** 可自定义字典类别，对应三级管理维度及购买渠道。 */
export type OptionCategory = 'brand' | 'material' | 'series' | 'channel';

export interface CustomOption {
  id: number;
  category: OptionCategory;
  value: string;
  parent_material?: string; // 仅 series 使用，关联所属二级材质
  sort_order: number;
  created_at: string;
}

/** 分布统计项（用于一级颜色、二级材质/种类、三级品牌图表）。 */
export interface DistributionItem {
  label: string;
  spools: number;
  specs_count: number;
  color_hex?: string;
  is_transparent?: boolean;
}

/** 全库统计口径汇总。 */
export interface VaultStats {
  in_stock_spools: number;
  unopened_spools: number;
  opened_spools: number;
  depleted_spools: number;
  in_stock_colors: number;
  in_stock_specs: number;
  in_stock_materials: number;
  recent_7d_spools: number;
  total_spend: number;
  missing_price_batches: number;
  color_distribution: DistributionItem[];
  material_distribution: DistributionItem[];
  series_distribution: DistributionItem[];
  brand_distribution: DistributionItem[];
}

export type ThemeMode = 'system' | 'light' | 'dark';
export type NavTab = 'overview' | 'library' | 'accessories' | 'stats' | 'settings';
export type OverviewViewMode =
  | 'cards'
  | 'color_groups'
  | 'material_groups'
  | 'series_groups'
  | 'brand_groups';
export type LibraryViewMode = 'table' | 'cards' | 'purchases';
export type SortOption = 'recent' | 'color_family' | 'name' | 'brand' | 'stock_desc';

/** 耗材总览与耗材库共享的三级筛选条件。 */
export interface FilamentFilters {
  keyword: string;
  colorFamily: string; // 第一级：颜色/透明色
  material: string; // 第二级：材质
  series: string; // 第二级：种类/系列
  brand: string; // 第三级：品牌
  stockStatus: 'all' | 'unopened' | 'opened' | 'low_stock' | 'depleted';
  showDepleted: boolean;
  sortBy: SortOption;
}

/** 撤销操作快照，允许在状态变更或删除后一键回退。 */
export interface UndoSnapshot {
  label: string;
  specs: FilamentSpec[];
  batches: PurchaseBatch[];
  options: CustomOption[];
}

/** 新建耗材 + 首批采购表单负载。 */
export interface CreateFilamentInput {
  brand: string;
  material: string;
  series: string;
  color_name: string;
  official_code: string;
  color_hex: string;
  color_family: string;
  color_appearance: ColorAppearance;
  nominal_weight_g: number;
  spec_notes: string;
  purchase_date: string;
  channel: string;
  quantity: number;
  unit_price: number | null;
  packaging: string;
  initial_status: 'unopened' | 'opened';
  batch_notes: string;
}

/** 仅更新耗材规格属性。 */
export interface UpdateSpecInput {
  brand: string;
  material: string;
  series: string;
  color_name: string;
  official_code: string;
  color_hex: string;
  color_family: string;
  color_appearance: ColorAppearance;
  nominal_weight_g: number;
  notes: string;
}

/** 为已有规格追加采购批次。 */
export interface AddBatchInput {
  spec_id: number;
  purchase_date: string;
  channel: string;
  quantity: number;
  unit_price: number | null;
  packaging: string;
  initial_status: 'unopened' | 'opened';
  notes: string;
}

/** 编辑采购批次信息及卷数状态。 */
export interface UpdateBatchInput {
  purchase_date: string;
  channel: string;
  unit_price: number | null;
  packaging: string;
  unopened_count: number;
  opened_count: number;
  depleted_count: number;
  notes: string;
}
