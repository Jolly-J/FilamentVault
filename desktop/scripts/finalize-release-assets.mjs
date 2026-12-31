/**
 * 文件职责：electron-builder 打包后将正式产物按 v<version>/ 归档，规范化 macOS 更新 ZIP、组装含双语教程的 Windows 首装 ZIP、生成 SHA256SUMS，并清理构建中间产物。
 * 所属模块：desktop/scripts
 * 依赖边界：仅使用 Node 内置模块（fs/path/crypto/zlib），不依赖外部 zip 命令，跨平台兼容中文文件名。
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(__dirname, '..');
const releaseDir = path.join(desktopDir, 'release');
const guidesDir = path.join(desktopDir, 'guides');
const version = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8')).version;
const versionDir = path.join(releaseDir, `v${version}`);

function getArg(name) {
  const hit = process.argv.find((item) => item.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : '';
}

function sha256Hex(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex').toLowerCase();
}

/** 预计算 CRC32 查找表，供纯 Node 写入标准 Deflate ZIP。 */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** 生成带 UTF-8 文件名标记（0x0800）的跨平台 ZIP，确保 Windows 资源管理器正确显示中文 PDF 名。 */
function writeUtf8Zip(outPath, entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, filePath } of entries) {
    const raw = fs.readFileSync(filePath);
    const compressed = zlib.deflateRawSync(raw, { level: 6 });
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(raw);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 flag
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);

    localParts.push(local, nameBuf, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);

    centralParts.push(central, nameBuf);
    offset += local.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  fs.writeFileSync(outPath, Buffer.concat([...localParts, centralBuf, eocd]));
}

function moveFile(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.rmSync(dest, { force: true });
  fs.renameSync(src, dest);
}

/** 清理 electron-builder 在 desktop/release/ 根目录遗留的中间构建产物，仅保留 v<semver>/ 版本归档目录。 */
function cleanupReleaseScratch() {
  for (const name of fs.readdirSync(releaseDir)) {
    if (
      name.endsWith('.blockmap') ||
      name === 'builder-debug.yml' ||
      name === 'builder-effective-config.yaml' ||
      name === 'mac-arm64' ||
      name === 'mac' ||
      name === 'win-unpacked'
    ) {
      fs.rmSync(path.join(releaseDir, name), { recursive: true, force: true });
    }
  }
}

function writeSums(sumsName, files) {
  const lines = files.map((filePath) => `${sha256Hex(filePath)}  ${path.basename(filePath)}`);
  const out = path.join(versionDir, sumsName);
  fs.writeFileSync(out, `${lines.join('\n')}\n`, 'utf8');
  console.log(`[release] 已生成校验清单: ${out}`);
}

const platform = getArg('platform');
const arch = getArg('arch') || (platform === 'mac' ? 'arm64' : 'x64');
fs.mkdirSync(versionDir, { recursive: true });

if (platform === 'mac') {
  const dmgName = `FilamentVault-${version}-mac-${arch}.dmg`;
  const rawZipName = `FilamentVault-${version}-mac-${arch}.zip`;
  const updateZipName = `FilamentVault-${version}-mac-${arch}-update.zip`;
  const dmgPath = path.join(versionDir, dmgName);
  const updateZipPath = path.join(versionDir, updateZipName);

  moveFile(path.join(releaseDir, dmgName), dmgPath);
  moveFile(path.join(releaseDir, rawZipName), updateZipPath);

  if (!fs.existsSync(dmgPath)) throw new Error(`未找到 macOS DMG: ${dmgPath}`);
  if (!fs.existsSync(updateZipPath)) throw new Error(`未找到 macOS 更新 ZIP: ${updateZipPath}`);

  writeSums(`SHA256SUMS-mac-${arch}.txt`, [dmgPath, updateZipPath]);
  cleanupReleaseScratch();
  console.log(`[release] macOS (${arch}) 产物已归档至: ${versionDir}`);
} else if (platform === 'win') {
  const setupName = `FilamentVault-${version}-win-${arch}-setup.exe`;
  const setupExe = path.join(versionDir, setupName);
  const installerZip = path.join(versionDir, `FilamentVault-${version}-win-${arch}-installer.zip`);

  moveFile(path.join(releaseDir, setupName), setupExe);
  if (!fs.existsSync(setupExe)) throw new Error(`未找到 Windows NSIS 安装器: ${setupExe}`);

  const entries = [{ name: setupName, filePath: setupExe }];
  for (const pdf of ['首次打开说明.pdf', 'First-Open-Guide.pdf']) {
    const pdfPath = path.join(guidesDir, pdf);
    if (!fs.existsSync(pdfPath)) throw new Error(`缺少首次打开说明 PDF: ${pdfPath}`);
    entries.push({ name: pdf, filePath: pdfPath });
  }

  writeUtf8Zip(installerZip, entries);
  writeSums(`SHA256SUMS-win-${arch}.txt`, [setupExe, installerZip]);
  cleanupReleaseScratch();
  console.log(`[release] Windows (${arch}) 首装 ZIP 与校验清单已归档至: ${versionDir}`);
} else {
  throw new Error('请指定 --platform=mac 或 --platform=win');
}
