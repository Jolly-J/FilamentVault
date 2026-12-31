/**
 * 文件职责：声明 Vite 客户端类型及构建期注入的全局应用版本常量。
 * 所属模块：frontend/src
 * 依赖边界：仅包含 TypeScript 全局环境类型声明。
 */
/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
