/**
 * 文件职责：在项目根目录通过 `npm run dev` 一键同时启动 Go 后端（SQLite 持久化）与 Vite 前端开发服务器。
 * 所属模块：scripts
 * 依赖边界：仅使用 Node.js 内置模块，支持 macOS / Linux / Windows 在 VS Code 终端中 Ctrl+C 同步退出。
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');
const apiOnly = process.argv.includes('--api-only');
const isWin = process.platform === 'win32';

const children = [];
let shuttingDown = false;

function pipeWithPrefix(stream, prefix, target) {
  if (!stream) return;
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) target.write(`${prefix} ${buffer}\n`);
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(exitCode), 250);
}

function launchProcess(label, command, args, cwd, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...extraEnv },
    shell: isWin && command === 'pnpm',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  pipeWithPrefix(child.stdout, label, process.stdout);
  pipeWithPrefix(child.stderr, label, process.stderr);
  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`${label} 进程已退出 (code=${code ?? 0})，正在停止其余服务...`);
      shutdown(code ?? 0);
    }
  });
  children.push(child);
  return child;
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

console.log('==> 正在启动「耗材库」本地开发环境（后端 :8080 + 前端 :5173）...');

// 将同版本 CLI 与后端放在同一构建目录，开发模式也能走正式的本机接入流程。
const bin = path.join(backendDir, 'tmp', 'dev');
fs.mkdirSync(path.join(bin, 'filament-vault'), { recursive: true });
const built = spawnSync('go', ['build', '-o', bin + path.sep, './cmd/server', './cmd/fv'], {
  cwd: backendDir,
  stdio: 'inherit',
});
if (built.status !== 0) process.exit(built.status ?? 1);
fs.copyFileSync(path.join(rootDir, 'skills/filament-vault/SKILL.md'), path.join(bin, 'filament-vault/SKILL.md'));

launchProcess(
  '[后端]',
  path.join(bin, isWin ? 'server.exe' : 'server'),
  [],
  backendDir,
  {
    APP_RUNTIME_MODE: 'desktop',
    APP_NO_BROWSER: 'true',
    APP_DB_PATH: './data/filament_vault.db',
    GIN_MODE: 'release',
  },
);

if (!apiOnly) {
  launchProcess('[前端]', 'pnpm', ['dev'], frontendDir);
}
