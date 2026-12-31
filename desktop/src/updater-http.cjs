/**
 * 文件职责：封装自更新模块专用的 HTTPS（及本机测试 HTTP）文本请求与带进度/可取消的文件下载。
 * 所属模块：desktop/src
 * 依赖边界：仅依赖 Node 内置 http/https/fs 模块；默认强制 HTTPS，仅显式覆盖测试源时放行本机回环 HTTP。
 */
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');

const REQUEST_TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 5;

/** 判断是否允许 HTTP：默认强制 HTTPS，仅环境变量覆盖的本机测试源放行 HTTP。 */
function validateRequestUrl(rawUrl, allowLocalHttp) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol === 'https:') return parsed;
  const isLoopback = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (allowLocalHttp && parsed.protocol === 'http:' && isLoopback) return parsed;
  throw new Error(`不安全的更新请求协议：${parsed.protocol}`);
}

/** 发起支持重定向的文本 GET 请求。 */
function fetchText(rawUrl, { allowLocalHttp = false, redirects = 0 } = {}) {
  const parsed = validateRequestUrl(rawUrl, allowLocalHttp);
  const mod = parsed.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const acceptHeader = parsed.hostname === 'api.github.com'
      ? 'application/vnd.github+json'
      : 'application/json, text/plain, */*';
    const req = mod.get(parsed, {
      headers: {
        'User-Agent': 'FilamentVault-Desktop-Updater',
        Accept: acceptHeader,
      },
      timeout: REQUEST_TIMEOUT_MS,
    }, (res) => {
      const code = res.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(code) && res.headers.location) {
        res.resume();
        if (redirects >= MAX_REDIRECTS) {
          reject(new Error('更新请求重定向次数过多'));
          return;
        }
        const nextUrl = new URL(res.headers.location, parsed).toString();
        fetchText(nextUrl, { allowLocalHttp, redirects: redirects + 1 }).then(resolve, reject);
        return;
      }
      if (code < 200 || code >= 300) {
        res.resume();
        if (code === 403) reject(new Error('GitHub API 请求受限（可能触发匿名限流），请稍后重试或手动打开 Release 页面'));
        else reject(new Error(`请求更新源失败（HTTP ${code}）`));
        return;
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('连接 GitHub 更新源超时，请检查网络环境')));
    req.on('error', reject);
  });
}

/** 下载文件到本地并节流汇报进度，支持外部取消。 */
function downloadFile(rawUrl, destPath, { allowLocalHttp = false, onProgress, registerCancel, redirects = 0 }) {
  const parsed = validateRequestUrl(rawUrl, allowLocalHttp);
  const mod = parsed.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    let settled = false;
    let fileStream = null;
    const finishErr = (err) => {
      if (settled) return;
      settled = true;
      if (fileStream) fileStream.destroy();
      fs.rmSync(destPath, { force: true });
      reject(err);
    };

    const req = mod.get(parsed, {
      headers: { 'User-Agent': 'FilamentVault-Desktop-Updater' },
      timeout: REQUEST_TIMEOUT_MS,
    }, (res) => {
      const code = res.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(code) && res.headers.location) {
        res.resume();
        if (redirects >= MAX_REDIRECTS) {
          finishErr(new Error('下载重定向次数过多'));
          return;
        }
        const nextUrl = new URL(res.headers.location, parsed).toString();
        downloadFile(nextUrl, destPath, { allowLocalHttp, onProgress, registerCancel, redirects: redirects + 1 }).then(resolve, reject);
        return;
      }
      if (code < 200 || code >= 300) {
        res.resume();
        finishErr(new Error(`下载更新包失败（HTTP ${code}）`));
        return;
      }

      const total = Number(res.headers['content-length']) || 0;
      let transferred = 0;
      const startedAt = Date.now();
      let lastReportAt = 0;
      fileStream = fs.createWriteStream(destPath);

      const report = (force = false) => {
        const now = Date.now();
        if (!force && now - lastReportAt < 150) return;
        lastReportAt = now;
        const elapsedSec = Math.max(0.05, (now - startedAt) / 1000);
        const percent = total > 0 ? Math.min(100, Math.round((transferred / total) * 1000) / 10) : 0;
        onProgress?.({ percent, transferred, total, bytesPerSecond: Math.round(transferred / elapsedSec) });
      };

      res.on('data', (chunk) => {
        transferred += chunk.length;
        report(false);
      });
      res.on('error', finishErr);
      fileStream.on('error', finishErr);
      fileStream.on('finish', () => {
        if (settled) return;
        settled = true;
        report(true);
        fileStream.close(() => resolve({ transferred, total }));
      });
      res.pipe(fileStream);
    });

    registerCancel?.(() => {
      const cancelErr = new Error('DOWNLOAD_CANCELLED');
      req.destroy(cancelErr);
      finishErr(cancelErr);
    });
    req.on('timeout', () => req.destroy(new Error('下载更新包超时，请检查网络连接')));
    req.on('error', finishErr);
  });
}

module.exports = {
  validateRequestUrl,
  fetchText,
  downloadFile,
};
