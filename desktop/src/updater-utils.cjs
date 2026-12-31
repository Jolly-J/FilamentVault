/**
 * 文件职责：应用内自更新纯函数工具集，负责 SemVer 比较、Release 资产匹配、SHA-256 计算、可写能力探测与外链白名单校验。
 * 所属模块：desktop/src
 * 依赖边界：仅依赖 Node 内置模块（crypto/fs/path），不依赖 Electron 主进程对象，便于独立单元测试。
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ALLOWED_EXTERNAL_PREFIXES = [
  'https://github.com/Jolly-J/FilamentVault',
  'https://3d.charfloat.online',
];

/** 去除前导 v/V 后解析标准 SemVer（支持可选 prerelease）。 */
function parseSemver(raw) {
  if (typeof raw !== 'string') return null;
  const match = raw.trim().match(/^[vV]?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };
}

/** 比较两个 SemVer 字符串：a > b 返回 1，相等返回 0，a < b 返回 -1，非法输入返回 null。 */
function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return null;

  for (const key of ['major', 'minor', 'patch']) {
    if (pa[key] !== pb[key]) return pa[key] > pb[key] ? 1 : -1;
  }

  const aPre = pa.prerelease;
  const bPre = pb.prerelease;
  if (aPre.length === 0 && bPre.length === 0) return 0;
  // 按 SemVer 规范：正式版优先级高于带 prerelease 后缀的同版本号。
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;

  const len = Math.max(aPre.length, bPre.length);
  for (let i = 0; i < len; i += 1) {
    if (i >= aPre.length) return -1;
    if (i >= bPre.length) return 1;
    const ai = aPre[i];
    const bi = bPre[i];
    if (ai === bi) continue;
    const aNum = /^\d+$/.test(ai);
    const bNum = /^\d+$/.test(bi);
    if (aNum && bNum) return Number(ai) > Number(bi) ? 1 : -1;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return ai > bi ? 1 : -1;
  }
  return 0;
}

/** 按目标平台与架构从 GitHub Release assets 中筛选更新包与 SHA256SUMS.txt。 */
function selectReleaseAssets(assets, platform, arch) {
  const list = Array.isArray(assets) ? assets : [];
  let pattern = null;
  if (platform === 'darwin' && arch === 'arm64') {
    pattern = /-mac-arm64-update\.zip$/i;
  } else if (platform === 'darwin' && arch === 'x64') {
    pattern = /-mac-x64-update\.zip$/i;
  } else if (platform === 'win32' && arch === 'x64') {
    pattern = /-win-x64-setup\.exe$/i;
  }

  const updateAsset = pattern ? list.find((item) => item && typeof item.name === 'string' && pattern.test(item.name)) || null : null;
  const checksumAsset = list.find((item) => item && item.name === 'SHA256SUMS.txt') || null;
  return { updateAsset, checksumAsset };
}

/** 解析 SHA256SUMS.txt，兼容 `<hex>  <filename>` 与 `<hex> *<filename>` 两种格式。 */
function parseSha256Sums(text) {
  const map = new Map();
  if (typeof text !== 'string') return map;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
    if (!match) continue;
    const fileName = path.basename(match[2].trim());
    map.set(fileName, match[1].toLowerCase());
  }
  return map;
}

/** 流式计算本地文件 SHA-256（小写十六进制），避免大安装包一次性占满内存。 */
function computeFileSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex').toLowerCase()));
  });
}

/** 从 macOS 可执行文件路径向上定位最外层 `.app` 目录。 */
function resolveMacAppBundle(execPath) {
  if (typeof execPath !== 'string') return null;
  let current = path.resolve(execPath);
  while (true) {
    if (current.endsWith('.app')) return current;
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

/** 探测当前进程是否支持原位重启替换更新（拦截开发模式与 macOS 只读 DMG 运行）。 */
function detectSelfUpdateCapability({ isPackaged, platform, execPath, allowDev = false }) {
  if (!isPackaged && !allowDev) {
    return { canAutoUpdate: false, reason: 'dev_mode' };
  }

  if (platform === 'darwin') {
    const appPath = resolveMacAppBundle(execPath);
    if (!appPath) {
      return { canAutoUpdate: false, reason: 'unsupported_location' };
    }
    // 仍在挂载镜像（/Volumes/...）或无写权限目录中运行时，替换会直接失败，需提前引导移入「应用程序」。
    if (appPath.startsWith('/Volumes/')) {
      return { canAutoUpdate: false, reason: 'readonly_app_location', appPath };
    }
    try {
      fs.accessSync(path.dirname(appPath), fs.constants.W_OK);
      fs.accessSync(appPath, fs.constants.W_OK);
    } catch {
      return { canAutoUpdate: false, reason: 'readonly_app_location', appPath };
    }
    return { canAutoUpdate: true, reason: '', appPath };
  }

  if (platform === 'win32') {
    return { canAutoUpdate: true, reason: '', exePath: execPath };
  }

  return { canAutoUpdate: false, reason: 'unsupported_platform' };
}

/** 严格限制主进程可放行的外部链接域名，防止任意 URL 协议注入。 */
function isAllowedExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  return ALLOWED_EXTERNAL_PREFIXES.some((prefix) => rawUrl === prefix || rawUrl.startsWith(`${prefix}/`) || rawUrl.startsWith(`${prefix}?`) || rawUrl.startsWith(`${prefix}#`));
}

module.exports = {
  parseSemver,
  compareSemver,
  selectReleaseAssets,
  parseSha256Sums,
  computeFileSha256,
  resolveMacAppBundle,
  detectSelfUpdateCapability,
  isAllowedExternalUrl,
};
