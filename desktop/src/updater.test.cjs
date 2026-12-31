/**
 * 文件职责：验证自更新纯函数（SemVer/资产匹配/校验/白名单）及 mock GitHub Release 下载与 SHA-256 拦截链路。
 * 所属模块：desktop/src
 * 依赖边界：仅使用 Node 内置测试框架与本地回环 HTTP 服务，不访问外网。
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const {
  compareSemver,
  selectReleaseAssets,
  parseSha256Sums,
  computeFileSha256,
  isAllowedExternalUrl,
  detectSelfUpdateCapability,
} = require('./updater-utils.cjs');
const { createAppUpdater } = require('./updater.cjs');
const { buildMacApplyScript, buildWinApplyScript } = require('./updater-apply.cjs');

test('compareSemver 正确比较正式版、v 前缀与预发布版', () => {
  assert.equal(compareSemver('v0.4.0', '0.3.2'), 1);
  assert.equal(compareSemver('0.4.0', 'v0.4.0'), 0);
  assert.equal(compareSemver('0.3.9', '0.4.0'), -1);
  assert.equal(compareSemver('0.4.0', '0.4.0-rc.1'), 1);
  assert.equal(compareSemver('0.4.0-rc.2', '0.4.0-rc.1'), 1);
  assert.equal(compareSemver('invalid', '0.4.0'), null);
});

test('selectReleaseAssets 按平台筛选对应更新包与校验文件', () => {
  const assets = [
    { name: 'FilamentVault-0.4.0-mac-arm64.dmg', browser_download_url: 'https://example/a.dmg' },
    { name: 'FilamentVault-0.4.0-mac-arm64-update.zip', browser_download_url: 'https://example/a.zip' },
    { name: 'FilamentVault-0.4.0-win-x64-installer.zip', browser_download_url: 'https://example/w.zip' },
    { name: 'FilamentVault-0.4.0-win-x64-setup.exe', browser_download_url: 'https://example/w.exe' },
    { name: 'SHA256SUMS.txt', browser_download_url: 'https://example/sums' },
  ];

  const mac = selectReleaseAssets(assets, 'darwin', 'arm64');
  assert.equal(mac.updateAsset.name, 'FilamentVault-0.4.0-mac-arm64-update.zip');
  assert.equal(mac.checksumAsset.name, 'SHA256SUMS.txt');

  const win = selectReleaseAssets(assets, 'win32', 'x64');
  assert.equal(win.updateAsset.name, 'FilamentVault-0.4.0-win-x64-setup.exe');
  assert.equal(win.checksumAsset.name, 'SHA256SUMS.txt');
});

test('parseSha256Sums 与 computeFileSha256 正确解析并校验', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fv-sha-'));
  try {
    const file = path.join(dir, 'sample.bin');
    const content = Buffer.from('filament-vault-test');
    fs.writeFileSync(file, content);
    const expected = crypto.createHash('sha256').update(content).digest('hex');
    const sums = parseSha256Sums(`${expected}  ./sample.bin\n${expected} *other.exe\n`);
    assert.equal(sums.get('sample.bin'), expected);
    assert.equal(sums.get('other.exe'), expected);
    assert.equal(await computeFileSha256(file), expected);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('isAllowedExternalUrl 仅放行官方仓库与官网 HTTPS 链接', () => {
  assert.equal(isAllowedExternalUrl('https://github.com/Jolly-J/FilamentVault/releases'), true);
  assert.equal(isAllowedExternalUrl('https://3d.charfloat.online/manual/'), true);
  assert.equal(isAllowedExternalUrl('http://github.com/Jolly-J/FilamentVault'), false);
  assert.equal(isAllowedExternalUrl('https://evil.example/payload'), false);
  assert.equal(isAllowedExternalUrl('file:///etc/passwd'), false);
});

test('detectSelfUpdateCapability 识别只读 DMG 与开发态', () => {
  assert.deepEqual(
    detectSelfUpdateCapability({ isPackaged: false, platform: 'darwin', execPath: '/tmp/Electron' }),
    { canAutoUpdate: false, reason: 'dev_mode' },
  );
  const dmgCheck = detectSelfUpdateCapability({
    isPackaged: true,
    platform: 'darwin',
    execPath: '/Volumes/FilamentVault/耗材库.app/Contents/MacOS/耗材库',
  });
  assert.equal(dmgCheck.canAutoUpdate, false);
  assert.equal(dmgCheck.reason, 'readonly_app_location');
});

test('updater 脚本生成包含回滚与静默参数', () => {
  const macScript = buildMacApplyScript({
    currentAppPath: '/Applications/耗材库.app',
    extractedAppPath: '/tmp/staging/耗材库.app',
    parentPid: 1234,
    logPath: '/tmp/updater.log',
    cleanupDir: '/tmp/cleanup',
  });
  assert.match(macScript, /ditto|mv "\$BACKUP_APP" "\$TARGET_APP"/);
  assert.match(macScript, /open -n "\$TARGET_APP"/);

  const winScript = buildWinApplyScript({
    installerPath: 'C:\\Users\\demo\\setup.exe',
    fallbackExePath: 'C:\\Users\\demo\\AppData\\Local\\Programs\\耗材库\\耗材库.exe',
    parentPid: 5678,
    logPath: 'C:\\Users\\demo\\updater.log',
    cleanupDir: 'C:\\Users\\demo\\cleanup',
  });
  assert.match(winScript, /ArgumentList "\/S" -Wait -PassThru/);
  assert.match(winScript, /Programs\\filament-vault-desktop\\耗材库\.exe/);
});

test('createAppUpdater 对接 mock Release 校验 SHA-256 篡改失败', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fv-updater-test-'));
  const assetName = process.platform === 'darwin'
    ? `FilamentVault-0.4.1-mac-${process.arch}-update.zip`
    : 'FilamentVault-0.4.1-win-x64-setup.exe';
  const payload = Buffer.from('corrupted-payload-bytes');
  const wrongHash = '0'.repeat(64);

  const server = http.createServer((req, res) => {
    const port = server.address().port;
    if (req.url === '/latest') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        tag_name: 'v0.4.1',
        published_at: '2027-01-01T00:00:00Z',
        body: '测试发布说明',
        html_url: `http://127.0.0.1:${port}/release`,
        assets: [
          { name: assetName, size: payload.length, browser_download_url: `http://127.0.0.1:${port}/asset` },
          { name: 'SHA256SUMS.txt', size: 100, browser_download_url: `http://127.0.0.1:${port}/sums` },
        ],
      }));
      return;
    }
    if (req.url === '/asset') {
      res.writeHead(200, { 'Content-Length': payload.length });
      res.end(payload);
      return;
    }
    if (req.url === '/sums') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end(`${wrongHash}  ${assetName}\n`);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const origApi = process.env.FV_UPDATE_API_URL;
  const origAllow = process.env.FV_UPDATE_ALLOW_DEV;
  process.env.FV_UPDATE_API_URL = `http://127.0.0.1:${port}/latest`;
  process.env.FV_UPDATE_ALLOW_DEV = '1';

  try {
    const fakeApp = path.join(tmpDir, '耗材库.app');
    const fakeExec = path.join(fakeApp, 'Contents', 'MacOS', '耗材库');
    fs.mkdirSync(path.dirname(fakeExec), { recursive: true });
    fs.writeFileSync(fakeExec, '');

    const updater = createAppUpdater({
      app: {
        getVersion: () => '0.4.0',
        getPath: () => tmpDir,
        isPackaged: true,
        exit: () => {},
      },
      execPath: process.platform === 'darwin' ? fakeExec : process.execPath,
      onStateChange: () => {},
      beforeQuit: async () => {},
    });
    const checked = await updater.check({ silent: false });
    assert.equal(checked.status, 'available');
    assert.equal(checked.latestVersion, '0.4.1');

    const failed = await updater.download();
    assert.equal(failed.status, 'error');
    assert.match(failed.error, /SHA-256/);
  } finally {
    if (origApi === undefined) delete process.env.FV_UPDATE_API_URL;
    else process.env.FV_UPDATE_API_URL = origApi;
    if (origAllow === undefined) delete process.env.FV_UPDATE_ALLOW_DEV;
    else process.env.FV_UPDATE_ALLOW_DEV = origAllow;
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('createAppUpdater 主静态清单失败时自动回退备用 API', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fv-fallback-test-'));
  const server = http.createServer((req, res) => {
    if (req.url === '/manifest.json') {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    if (req.url === '/api-latest') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        tag_name: 'v0.4.2',
        published_at: '2027-01-01T00:00:00Z',
        html_url: 'https://github.com/Jolly-J/FilamentVault/releases/tag/v0.4.2',
        body: 'fallback ok',
        assets: [],
      }));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const origApi = process.env.FV_UPDATE_API_URL;
  const origFallback = process.env.FV_UPDATE_FALLBACK_URL;
  process.env.FV_UPDATE_API_URL = `http://127.0.0.1:${port}/manifest.json`;
  process.env.FV_UPDATE_FALLBACK_URL = `http://127.0.0.1:${port}/api-latest`;

  try {
    const updater = createAppUpdater({
      app: { getVersion: () => '0.4.0', getPath: () => tmpDir, isPackaged: true, exit: () => {} },
      onStateChange: () => {},
      beforeQuit: async () => {},
    });
    const checked = await updater.check({ silent: false });
    assert.equal(checked.status, 'available');
    assert.equal(checked.latestVersion, '0.4.2');
    assert.equal(checked.releaseNotes, 'fallback ok');
  } finally {
    if (origApi === undefined) delete process.env.FV_UPDATE_API_URL;
    else process.env.FV_UPDATE_API_URL = origApi;
    if (origFallback === undefined) delete process.env.FV_UPDATE_FALLBACK_URL;
    else process.env.FV_UPDATE_FALLBACK_URL = origFallback;
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
