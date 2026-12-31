/**
 * 文件职责：定义多品牌标准色库、GitHub 同步预览/结果及双形态运行时状态 TypeScript 类型。
 * 所属模块：frontend/src/types
 * 依赖边界：仅包含纯类型声明，可复用 types/api 中的 ColorAppearance。
 */
import type { ColorAppearance } from '@/types/api';

export interface CatalogColor {
  id: number;
  catalog_key: string;
  brand_slug: string;
  brand: string;
  material: string;
  series: string;
  finish: string;
  name: string;
  official_code: string;
  hex: string;
  appearance: ColorAppearance;
  source: 'official' | 'custom';
  user_overridden: boolean;
  hidden: boolean;
  deprecated: boolean;
  updated_at: string;
}

export interface CatalogBrandSummary {
  brand_slug: string;
  brand: string;
  official_count: number;
  custom_count: number;
  visible_count: number;
}

export interface CatalogState {
  version: string;
  source_url: string;
  last_synced: string;
  summaries: CatalogBrandSummary[];
  colors: CatalogColor[];
}

export interface CatalogSyncPreview {
  remote_version: string;
  current_version: string;
  new_colors: number;
  updated_colors: number;
  deprecated_colors: number;
  skipped_user_edited: number;
  new_brands: string[];
  new_materials: string[];
  total_incoming_count: number;
}

export interface CatalogSyncResult {
  preview: CatalogSyncPreview;
  state: CatalogState;
}

export interface CatalogBundle {
  manifest: {
    schema_version: number;
    version: string;
    updated_at: string;
    brands: Array<{
      slug: string;
      brand: string;
      file: string;
      count: number;
      version: string;
    }>;
  };
  brands: Array<{
    slug: string;
    brand: string;
    version: string;
    materials?: string[];
    colors: Array<{
      id: string;
      material: string;
      series?: string;
      finish?: string;
      official_code?: string;
      name: string;
      hex: string;
      appearance?: string;
    }>;
  }>;
}

export interface CreateCatalogColorInput {
  brand: string;
  material: string;
  series?: string;
  finish?: string;
  name: string;
  official_code?: string;
  hex: string;
  appearance?: ColorAppearance;
}

export interface UpdateCatalogColorInput {
  name?: string;
  hex?: string;
  series?: string;
  finish?: string;
  official_code?: string;
  appearance?: ColorAppearance;
  hidden?: boolean;
}

export type RuntimeMode = 'docker' | 'desktop';

export interface RuntimeInfo {
  runtime_mode: RuntimeMode;
  lan_access_enabled: boolean;
  port: number;
  local_url: string;
  lan_urls: string[] | null;
  data_dir: string;
  app_version?: string;
  git_commit?: string;
  build_time?: string;
  schema_version?: number;
}

/** AI 专用接口的操作范围，不修改局域网网页访问模式。 */
export type AIMode = 'off' | 'read' | 'entry' | 'stock';

/** 仅设置页可读的本机状态，不包含凭证。 */
export interface AIStatus {
  connected: boolean;
  paired: boolean;
  pending: boolean;
  needs_repair?: boolean;
  available: boolean;
  mode: AIMode;
  cli?: string;
  events: { time: string; action: string; success: boolean }[];
}
