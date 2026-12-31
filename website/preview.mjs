/**
 * 文件职责：在本机预览构建后的官网和大文件下载。
 * 所属模块：website
 * 依赖边界：不加载应用的 Vite 配置或代理，不对外监听。
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
const root=fileURLToPath(new URL('../deploy/dist/website/', import.meta.url));
if(!existsSync(root+'index.html'))throw Error('请先运行 npm run build:website');
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {preview}=await import(require.resolve('vite'));
const server=await preview({root:fileURLToPath(new URL('.',import.meta.url)),configFile:false,envFile:false,appType:'mpa',build:{outDir:root},
  preview:{host:'127.0.0.1',port:4178,strictPort:true}});
server.printUrls();
