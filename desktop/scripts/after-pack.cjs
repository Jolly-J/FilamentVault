/**
 * 文件职责：electron-builder afterPack 钩子，补齐内置 Go 二进制权限并在 macOS 上执行免费 ad-hoc 签名。
 * 所属模块：desktop/scripts
 * 依赖边界：仅用于打包后处理，确保 Apple Silicon 无付费证书时不会因缺失签名直接报「已损坏」。
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;

  const appName = `${context.packager.appInfo.productFilename}.app`;
  const appPath = path.join(context.appOutDir, appName);
  const sidecarPath = path.join(appPath, 'Contents', 'Resources', 'bin', 'filament-vault-server');

  if (fs.existsSync(sidecarPath)) {
    fs.chmodSync(sidecarPath, 0o755);
  }

  // 仅在宿主机为 macOS 时执行免费 ad-hoc 深度签名（涵盖内置 Go 侧车与 Electron Frameworks）
  if (process.platform === 'darwin') {
    const res = spawnSync('codesign', ['--force', '--deep', '--sign', '-', appPath], {
      stdio: 'inherit',
    });
    if (res.status !== 0) {
      throw new Error(`macOS ad-hoc 签名失败: ${appPath}`);
    }
    console.log(`[desktop] 已完成免费 ad-hoc 签名: ${appPath}`);
  }
};
