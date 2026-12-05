/**
 * 文件职责：管理 Electron 内置 Go 后端侧车（Sidecar）的端口探测、进程拉起、健康检查与优雅关闭。
 * 所属模块：desktop/src
 * 依赖边界：仅依赖 Node 内置模块与 Electron app，不编写业务逻辑。
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const { app } = require('electron');

const PREFERRED_PORT = 18080;
const HEALTH_TIMEOUT_MS = 15000;

let sidecarProcess = null;

/** 探测从 preferredPort 起的可用本地端口，避免与开发期 npm run dev 的 8080 端口冲突。 */
function findAvailablePort(startPort = PREFERRED_PORT, maxAttempts = 30) {
  return new Promise((resolve, reject) => {
    let port = startPort;
    const tryListen = () => {
      if (port >= startPort + maxAttempts) {
        reject(new Error(`未能找到可用本地端口（${startPort}-${port}）`));
        return;
      }
      const server = net.createServer();
      server.unref();
      server.once('error', () => {
        port += 1;
        tryListen();
      });
      server.once('listening', () => {
        const chosen = port;
        server.close(() => resolve(chosen));
      });
      server.listen(port, '127.0.0.1');
    };
    tryListen();
  });
}

/** 根据开发/打包环境解析内置 Go 后端可执行文件路径。 */
function resolveSidecarBinary() {
  const binaryName = process.platform === 'win32' ? 'filament-vault-server.exe' : 'filament-vault-server';
  const baseDir = app.isPackaged
    ? path.join(process.resourcesPath, 'bin')
    : path.join(__dirname, '..', 'resources', 'bin');
  return path.join(baseDir, binaryName);
}

/** 轮询 /api/v1/health 直到 Go 服务完全就绪。 */
function waitForHealth(port, timeoutMs = HEALTH_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const check = () => {
      if (sidecarProcess && sidecarProcess.exitCode !== null) {
        reject(new Error(`内置耗材库服务异常退出（exitCode=${sidecarProcess.exitCode}）`));
        return;
      }
      const req = http.get(`http://127.0.0.1:${port}/api/v1/health`, (res) => {
        res.resume();
        if (res.statusCode === 200) {
          resolve();
          return;
        }
        retry();
      });
      req.setTimeout(1000, () => {
        req.destroy();
        retry();
      });
      req.on('error', retry);
    };

    const retry = () => {
      if (Date.now() > deadline) {
        reject(new Error('等待内置耗材库服务启动超时'));
        return;
      }
      setTimeout(check, 90);
    };

    check();
  });
}

/** 启动内置 Go 后端，将 SQLite 数据库落盘至系统应用数据目录，升级客户端不丢失数据。 */
async function startBackendSidecar() {
  const binaryPath = resolveSidecarBinary();
  if (!fs.existsSync(binaryPath)) {
    throw new Error(`未找到内置后端程序：${binaryPath}`);
  }

  const dataDir = path.join(app.getPath('userData'), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'filament_vault.db');
  const port = await findAvailablePort(PREFERRED_PORT);

  sidecarProcess = spawn(binaryPath, [], {
    cwd: dataDir,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
    env: {
      ...process.env,
      APP_RUNTIME_MODE: 'desktop',
      APP_NO_BROWSER: 'true',
      APP_ADDR: `:${port}`,
      APP_DB_PATH: dbPath,
      GIN_MODE: 'release',
    },
  });

  sidecarProcess.on('exit', () => {
    sidecarProcess = null;
  });

  await waitForHealth(port);
  return {
    port,
    url: `http://127.0.0.1:${port}`,
    dataDir,
    dbPath,
  };
}

/** 优雅关闭内置 Go 后端，确保 SQLite WAL 安全刷盘后退出。 */
function stopBackendSidecar() {
  if (!sidecarProcess || sidecarProcess.exitCode !== null) return Promise.resolve();
  const proc = sidecarProcess;
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      sidecarProcess = null;
      resolve();
    };
    const timer = setTimeout(() => {
      try {
        proc.kill('SIGKILL');
      } catch {
        // 忽略已退出进程异常
      }
      done();
    }, 3000);

    proc.once('exit', () => {
      clearTimeout(timer);
      done();
    });

    try {
      proc.kill('SIGTERM');
    } catch {
      clearTimeout(timer);
      done();
    }
  });
}

module.exports = {
  startBackendSidecar,
  stopBackendSidecar,
};
