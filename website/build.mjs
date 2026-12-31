/**
 * 文件职责：以公开素材和版本清单构建独立静态站，自动读取版本号、校验值并装配发行文件。
 * 所属模块：website
 * 依赖边界：只读取指定公开素材、desktop/package.json 与安装包目录，不访问库存、环境凭证或云服务。
 */
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join, isAbsolute } from 'node:path';
import { readFileSync as read, copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { navigation, footer } from './shared.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const out = join(root, 'deploy/dist/website');
const require = createRequire(join(root, 'frontend/package.json'));
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const icons = require('lucide-react');
const text = name => read(join(here, name), 'utf8');

// 版本号优先级：环境变量 WEBSITE_VERSION > desktop/package.json。
const desktopPkg = JSON.parse(read(join(root, 'desktop/package.json'), 'utf8'));
const rawVersion = (process.env.WEBSITE_VERSION || desktopPkg.version || '').trim().replace(/^v/, '');
if (!rawVersion) throw Error('未能解析官网版本号，请检查 WEBSITE_VERSION 或 desktop/package.json');
const version = rawVersion;
const url = 'https://3d.charfloat.online';

// 安装包目录优先级：环境变量 WEBSITE_RELEASE_DIR（相对路径按仓库根解析） > desktop/release/v<version>。
const envReleaseDir = (process.env.WEBSITE_RELEASE_DIR || '').trim();
const releaseDir = envReleaseDir
  ? (isAbsolute(envReleaseDir) ? envReleaseDir : resolve(root, envReleaseDir))
  : join(root, `desktop/release/v${version}`);
const requirePackages = process.env.WEBSITE_REQUIRE_PACKAGES === '1';
const keepRemoteVideo = process.env.WEBSITE_KEEP_VIDEO === '1';

/**
 * 解析安装包目录下的 SHA256SUMS.txt，建立「文件名 -> 小写校验值」映射。
 * 兼容一个或多个空格以及二进制模式下的 `*filename` 前缀。
 */
function loadChecksums(dir) {
  const map = new Map();
  const sumFile = join(dir, 'SHA256SUMS.txt');
  if (!existsSync(sumFile)) return map;
  const content = read(sumFile, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const match = line.trim().match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
    if (match) map.set(match[2].trim(), match[1].toLowerCase());
  }
  return map;
}

const checksums = loadChecksums(releaseDir);
const packages = [
  {
    type: 'win',
    name: 'Windows · x64',
    file: `FilamentVault-${version}-win-x64-installer.zip`,
    size: 0,
    hash: checksums.get(`FilamentVault-${version}-win-x64-installer.zip`) || '',
    description: '解压后先看首次打开说明，再运行 setup.exe 安装；旧便携版数据自动保留。未使用商业代码签名。',
  },
  {
    type: 'mac',
    name: 'Mac · Apple 芯片',
    file: `FilamentVault-${version}-mac-arm64.dmg`,
    size: 0,
    hash: checksums.get(`FilamentVault-${version}-mac-arm64.dmg`) || '',
    description: '适用于 M 系列芯片。打开 DMG，将「耗材库」拖入「应用程序」。本地签名，未经 Apple 公证。',
  },
];

function target(name) {
  const file = join(out, name);
  mkdirSync(dirname(file), { recursive: true });
  return file;
}
function copy(from, to) { copyFileSync(join(root, from), target(to)); }
function page(name, html) { writeFileSync(target(name), html); }

// 构建前清理旧的 release 目录，避免历史版本安装包残留。
rmSync(join(out, 'release'), { recursive: true, force: true });

for (const pkg of packages) {
  const pkgPath = join(releaseDir, pkg.file);
  const exists = existsSync(pkgPath);
  if (!exists || !pkg.hash) {
    if (requirePackages) {
      throw Error(`缺少已校验的安装包或 SHA256SUMS.txt 条目：${pkgPath}`);
    }
    pkg.local = false;
    console.warn('未提供已校验的本地安装包，将标示为 GitHub 下载', pkg.name);
    continue;
  }
  // 防止外观相同的本地测试包或损坏下载包被当作正式包分发。
  const file = read(pkgPath);
  const actualHash = createHash('sha256').update(file).digest('hex');
  if (actualHash !== pkg.hash) {
    throw Error(`安装包校验失败：${pkgPath}（期望 ${pkg.hash}，实际 ${actualHash}）`);
  }
  pkg.size = (file.length / 1e6).toFixed(1);
  pkg.local = true;
  copyFileSync(pkgPath, target(`release/${version}/${pkg.type}/${pkg.file}`));
}

// 官网单独锁定演示版本，制作中的新片不会随本地“当前宣传片”入口自动切换；
// CI 环境无 docs/ 时可通过 WEBSITE_KEEP_VIDEO=1 保留 HTML 中的视频入口并复用服务器现有视频。
const demoDir = 'docs/宣传素材/01-宣传片版本/V08-白色界面校音-90秒';
const video = join(demoDir, '08-耗材库-白色横屏90秒.mp4');
const portrait = join(demoDir, '08-耗材库-白色竖屏90秒.mp4');
const hasLocalVideo = existsSync(join(root, video));
const hasLocalPortrait = hasLocalVideo && existsSync(join(root, portrait));
let hasVideo = hasLocalVideo;
let hasPortrait = hasLocalPortrait;
if (hasLocalVideo) {
  const captions = read(join(root, demoDir, '08-团子-口播字幕.srt'), 'utf8');
  copy(video, 'media/demo.mp4');
  if (hasLocalPortrait) copy(portrait, 'media/portrait.mp4');
  page('media/demo.vtt', 'WEBVTT\n\n' + captions.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2'));
} else if (keepRemoteVideo) {
  hasVideo = true;
  hasPortrait = true;
}

for (const name of readdirSync(join(here, 'media')).filter(n => n.endsWith('.webp'))) {
  copy('website/media/' + name, 'media/' + name);
}
copy('frontend/public/logo.png', 'media/logo.png');
copy('frontend/src/features/settings/ai-reel.webp', 'media/reel.webp');
const github = text('media/github.svg').replace('fill="#0f172a"', 'fill="currentColor"').replace('<svg ', '<svg width="20" height="20" aria-hidden="true" ');
for (const brand of ['bambulab.svg', 'polymaker.svg', 'esun.png', 'r3d.png', 'sunlu.png', 'tinmorry.png']) {
  copy('frontend/public/brands/' + brand, 'media/' + brand);
}
for (const name of ['base.css', 'navbar.css', 'hero.css', 'motion.css', 'common.js', 'home.js', 'home.css', 'manual/manual.css', 'manual/manual.js']) {
  copy('website/' + name, name);
}
for (const name of ['index.html', 'manual/index.html']) {
  const html = text(name).replace('<!--nav-->', navigation(name.includes('manual/')))
    .replace('<!--footer-->', footer(version, packages))
    .replaceAll('[i:Github]', github)
    .replaceAll('{{version}}', version).replaceAll('{{site}}', url)
    .replace(/<!--video-->([\s\S]*?)<!--endvideo-->/g, hasVideo ? '$1' : '')
    .replace('<!--portrait-->', hasPortrait ? '<source media="(orientation:portrait)" src="/media/portrait.mp4" type="video/mp4">' : '')
    .replace(/\[i:(\w+)\]/g, (_, key) => renderToStaticMarkup(createElement(icons[key], { size: 20, strokeWidth: 1.85, 'aria-hidden': true })));
  page(name, html);
}
page('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${url}/sitemap.xml\n`);
page('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc></url><url><loc>${url}/manual/</loc></url></urlset>`);
console.log('静态官网已生成', out, '版本', version, '本地安装包', packages.filter(p => p.local).length, '视频', hasVideo, hasLocalVideo ? '(local)' : (keepRemoteVideo ? '(remote-kept)' : '(off)'));
