/**
 * 文件职责：桌面端应用内自更新状态机，对接 GitHub Releases 检查、下载进度、SHA-256 校验与重启替换调度。
 * 所属模块：desktop/src
 * 依赖边界：依赖 Node 内置 http/https/fs/path 与同目录 updater-utils/updater-apply；通过回调向外广播状态。
 */
const fs = require('node:fs');
const path = require('node:path');
const {
  compareSemver,
  selectReleaseAssets,
  parseSha256Sums,
  computeFileSha256,
  detectSelfUpdateCapability,
} = require('./updater-utils.cjs');
const { prepareMacUpdate, spawnMacApplyScript, spawnWinApplyScript } = require('./updater-apply.cjs');
const { fetchText, downloadFile } = require('./updater-http.cjs');

const DEFAULT_MANIFEST_URL = 'https://github.com/Jolly-J/FilamentVault/releases/latest/download/latest-release.json';
const DEFAULT_API_URL = 'https://api.github.com/repos/Jolly-J/FilamentVault/releases/latest';
const DEFAULT_RELEASE_PAGE = 'https://github.com/Jolly-J/FilamentVault/releases/latest';
const SILENT_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

/** 按顺序拉取更新元数据：优先静态直链避开匿名 API 限流，失败时自动降级到 GitHub REST API。 */
async function fetchReleaseMetadata(urls, allowLocalHttp) {
  let lastErr;
  for (const url of urls) {
    try {
      const text = await fetchText(url, { allowLocalHttp });
      return JSON.parse(text);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('检查更新失败，请稍后重试');
}

/** 创建绑定当前 Electron 应用实例的自更新控制器。 */
function createAppUpdater({ app, onStateChange, beforeQuit, execPath = process.execPath }) {
  const customApiUrl = process.env.FV_UPDATE_API_URL;
  const fallbackUrls = process.env.FV_UPDATE_FALLBACK_URL ? [process.env.FV_UPDATE_FALLBACK_URL] : [];
  const metadataUrls = customApiUrl
    ? [customApiUrl, ...fallbackUrls]
    : [DEFAULT_MANIFEST_URL, DEFAULT_API_URL];
  const allowLocalHttp = Boolean(customApiUrl);
  const currentVersion = app.getVersion();
  const updatesRoot = path.join(app.getPath('userData'), 'updates');
  const checkStateFile = path.join(updatesRoot, 'check-state.json');
  const capability = detectSelfUpdateCapability({
    isPackaged: app.isPackaged,
    platform: process.platform,
    execPath,
    allowDev: process.env.FV_UPDATE_ALLOW_DEV === '1',
  });

  let state = {
    status: 'idle',
    currentVersion,
    latestVersion: '',
    publishedAt: '',
    releaseNotes: '',
    releaseUrl: DEFAULT_RELEASE_PAGE,
    assetName: '',
    assetSize: 0,
    progress: null,
    downloadDir: '',
    canAutoUpdate: capability.canAutoUpdate,
    autoUpdateDisabledReason: capability.reason || '',
    lastCheckedAt: '',
    error: '',
  };

  let releaseMeta = null;
  let prepared = null;
  let cancelActiveDownload = null;

  const emit = (patch) => {
    state = { ...state, ...patch };
    onStateChange?.(state);
    return state;
  };

  const readLastAutoCheck = () => {
    try {
      const parsed = JSON.parse(fs.readFileSync(checkStateFile, 'utf8'));
      return Number(parsed.lastCheckedAtMs) || 0;
    } catch {
      return 0;
    }
  };

  const writeLastAutoCheck = (ms) => {
    try {
      fs.mkdirSync(updatesRoot, { recursive: true });
      fs.writeFileSync(checkStateFile, JSON.stringify({ lastCheckedAtMs: ms }), 'utf8');
    } catch {
      // 忽略缓存写入异常，不影响更新检查主流程。
    }
  };

  /** 检查 GitHub 最新正式 Release；静默模式遵循 6 小时缓存且失败不弹窗报错。 */
  async function check({ silent = false } = {}) {
    if (['checking', 'downloading', 'verifying', 'installing'].includes(state.status)) return state;
    if (silent && Date.now() - readLastAutoCheck() < SILENT_CHECK_INTERVAL_MS) return state;

    if (!silent) emit({ status: 'checking', error: '' });
    try {
      const data = await fetchReleaseMetadata(metadataUrls, allowLocalHttp);
      const tag = String(data.tag_name || '').trim();
      const cmp = compareSemver(tag, currentVersion);
      if (cmp === null) throw new Error(`无效的远程版本号：${tag || '空'}`);

      const nowMs = Date.now();
      writeLastAutoCheck(nowMs);
      const nowIso = new Date(nowMs).toISOString();
      const { updateAsset, checksumAsset } = selectReleaseAssets(data.assets, process.platform, process.arch);
      const releaseUrl = typeof data.html_url === 'string' && data.html_url.startsWith('http') ? data.html_url : DEFAULT_RELEASE_PAGE;

      if (cmp <= 0) {
        releaseMeta = null;
        prepared = null;
        return emit({
          status: 'up-to-date',
          latestVersion: tag.replace(/^[vV]/, ''),
          publishedAt: data.published_at || '',
          releaseNotes: data.body || '',
          releaseUrl,
          assetName: '',
          assetSize: 0,
          progress: null,
          lastCheckedAt: nowIso,
          error: '',
        });
      }

      releaseMeta = { tag, updateAsset, checksumAsset, releaseUrl };
      prepared = null;
      return emit({
        status: 'available',
        latestVersion: tag.replace(/^[vV]/, ''),
        publishedAt: data.published_at || '',
        releaseNotes: data.body || '',
        releaseUrl,
        assetName: updateAsset?.name || '',
        assetSize: Number(updateAsset?.size) || 0,
        progress: null,
        lastCheckedAt: nowIso,
        error: '',
      });
    } catch (err) {
      if (silent) return state;
      return emit({
        status: 'error',
        error: err instanceof Error ? err.message : '检查更新失败，请稍后重试',
      });
    }
  }

  /** 下载当前平台更新资产并执行强制 SHA-256 校验（macOS 同步完成解压与 Info.plist 校验）。 */
  async function download() {
    if (!releaseMeta?.updateAsset) {
      return emit({ status: 'error', error: '当前 Release 缺少本平台可用的更新安装包，请前往 GitHub 手动下载' });
    }
    if (!state.canAutoUpdate) {
      return emit({ status: 'error', error: '当前运行环境不支持应用内替换，请前往 GitHub 下载最新安装包' });
    }
    if (['downloading', 'verifying', 'installing'].includes(state.status)) return state;

    const verDir = path.join(updatesRoot, state.latestVersion);
    const assetPath = path.join(verDir, releaseMeta.updateAsset.name);
    fs.rmSync(verDir, { recursive: true, force: true });
    fs.mkdirSync(verDir, { recursive: true });

    emit({
      status: 'downloading',
      downloadDir: verDir,
      progress: { percent: 0, transferred: 0, total: Number(releaseMeta.updateAsset.size) || 0, bytesPerSecond: 0 },
      error: '',
    });

    try {
      await downloadFile(releaseMeta.updateAsset.browser_download_url, assetPath, {
        allowLocalHttp,
        onProgress: (progress) => emit({ progress }),
        registerCancel: (fn) => { cancelActiveDownload = fn; },
      });
      cancelActiveDownload = null;

      emit({ status: 'verifying' });
      if (!releaseMeta.checksumAsset) {
        throw new Error('当前 Release 缺少 SHA256SUMS.txt 校验文件，已中止自动更新');
      }
      const sumsText = await fetchText(releaseMeta.checksumAsset.browser_download_url, { allowLocalHttp });
      const checksums = parseSha256Sums(sumsText);
      const expectedHash = checksums.get(releaseMeta.updateAsset.name);
      if (!expectedHash) {
        throw new Error(`SHA256SUMS.txt 中未找到 ${releaseMeta.updateAsset.name} 的校验值`);
      }
      const actualHash = await computeFileSha256(assetPath);
      if (actualHash !== expectedHash) {
        fs.rmSync(assetPath, { force: true });
        throw new Error('更新包 SHA-256 校验不匹配，文件可能已损坏或被篡改');
      }

      if (process.platform === 'darwin') {
        const stagingDir = path.join(verDir, 'staging');
        const { extractedAppPath } = prepareMacUpdate({
          zipPath: assetPath,
          stagingDir,
          expectedVersion: state.latestVersion,
        });
        prepared = { verDir, assetPath, extractedAppPath };
      } else {
        prepared = { verDir, assetPath };
      }

      return emit({ status: 'ready', progress: { percent: 100, transferred: state.assetSize, total: state.assetSize, bytesPerSecond: 0 } });
    } catch (err) {
      cancelActiveDownload = null;
      if (err instanceof Error && err.message === 'DOWNLOAD_CANCELLED') {
        fs.rmSync(verDir, { recursive: true, force: true });
        return emit({ status: 'available', progress: null, error: '' });
      }
      return emit({
        status: 'error',
        error: err instanceof Error ? err.message : '下载或校验更新失败',
      });
    }
  }

  function cancelDownload() {
    if (cancelActiveDownload) cancelActiveDownload();
    return state;
  }

  /** 停止 Go 后端侧车并拉起 detached 脚本执行覆盖替换与重启。 */
  async function installAndRestart() {
    if (state.status !== 'ready' || !prepared) {
      return emit({ status: 'error', error: '更新包尚未准备就绪' });
    }
    emit({ status: 'installing', error: '' });
    try {
      await beforeQuit?.();
      const logPath = path.join(updatesRoot, 'updater.log');
      if (process.platform === 'darwin') {
        spawnMacApplyScript({
          currentAppPath: capability.appPath,
          extractedAppPath: prepared.extractedAppPath,
          parentPid: process.pid,
          logPath,
          cleanupDir: prepared.verDir,
          scriptPath: path.join(updatesRoot, 'apply-update.sh'),
        });
      } else if (process.platform === 'win32') {
        spawnWinApplyScript({
          installerPath: prepared.assetPath,
          fallbackExePath: capability.exePath,
          parentPid: process.pid,
          logPath,
          cleanupDir: prepared.verDir,
          scriptPath: path.join(updatesRoot, 'apply-update.ps1'),
        });
      } else {
        throw new Error('当前平台不支持应用内重启更新');
      }
      app.exit(0);
      return state;
    } catch (err) {
      return emit({
        status: 'error',
        error: err instanceof Error ? err.message : '启动更新安装器失败',
      });
    }
  }

  return {
    getState: () => state,
    check,
    download,
    cancelDownload,
    installAndRestart,
  };
}

module.exports = { createAppUpdater };
