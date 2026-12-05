/**
 * 文件职责：从 frontend/public/logo.png 生成 Electron 打包所需的 icon.png、Windows icon.ico 与 macOS icon.icns。
 * 所属模块：desktop/scripts
 * 依赖边界：零外部图片库依赖，macOS 使用系统内置 sips/iconutil，Windows ICO 使用标准 PNG-in-ICO 封装。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(desktopDir, '..');
const srcLogo = path.join(rootDir, 'frontend', 'public', 'logo.png');
const buildDir = path.join(desktopDir, 'build');

if (!fs.existsSync(srcLogo)) {
  throw new Error(`未找到品牌 Logo 文件: ${srcLogo}`);
}

fs.mkdirSync(buildDir, { recursive: true });

/** 将 PNG 字节直接封装为 Vista+ 标准 ICO 文件（支持 256x256 真彩透明）。 */
function writePngAsIco(pngBuffer, icoPath) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);

  const entry = Buffer.alloc(16);
  entry.writeUInt8(0, 0);
  entry.writeUInt8(0, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuffer.length, 8);
  entry.writeUInt32LE(22, 12);

  fs.writeFileSync(icoPath, Buffer.concat([header, entry, pngBuffer]));
}

// 1. 生成 512x512 icon.png（用于窗口图标与通用回退）
const iconPng = path.join(buildDir, 'icon.png');
if (process.platform === 'darwin') {
  spawnSync('sips', ['-z', '512', '512', srcLogo, '--out', iconPng], { stdio: 'ignore' });
} else {
  fs.copyFileSync(srcLogo, iconPng);
}

// 2. 生成 Windows icon.ico（256x256 PNG-in-ICO）
const tmp256 = path.join(os.tmpdir(), `filament-vault-ico-${Date.now()}.png`);
try {
  if (process.platform === 'darwin') {
    spawnSync('sips', ['-z', '256', '256', srcLogo, '--out', tmp256], { stdio: 'ignore' });
    writePngAsIco(fs.readFileSync(tmp256), path.join(buildDir, 'icon.ico'));
  } else {
    writePngAsIco(fs.readFileSync(srcLogo), path.join(buildDir, 'icon.ico'));
  }
} finally {
  fs.rmSync(tmp256, { force: true });
}

// 3. 在 macOS 上使用系统 iconutil 生成多分辨率 icon.icns
if (process.platform === 'darwin') {
  const iconsetDir = path.join(os.tmpdir(), `filament-vault-${Date.now()}.iconset`);
  fs.mkdirSync(iconsetDir, { recursive: true });
  const sizes = [16, 32, 64, 128, 256, 512];
  try {
    for (const s of sizes) {
      spawnSync('sips', ['-z', String(s), String(s), srcLogo, '--out', path.join(iconsetDir, `icon_${s}x${s}.png`)], {
        stdio: 'ignore',
      });
      const doubleSize = s * 2;
      spawnSync(
        'sips',
        ['-z', String(doubleSize), String(doubleSize), srcLogo, '--out', path.join(iconsetDir, `icon_${s}x${s}@2x.png`)],
        { stdio: 'ignore' },
      );
    }
    const icnsOut = path.join(buildDir, 'icon.icns');
    const res = spawnSync('iconutil', ['-c', 'icns', iconsetDir, '-o', icnsOut], { stdio: 'inherit' });
    if (res.status !== 0) {
      throw new Error('iconutil 生成 icon.icns 失败');
    }
  } finally {
    fs.rmSync(iconsetDir, { recursive: true, force: true });
  }
}

console.log(`[desktop] 应用图标已生成至 ${buildDir}`);
