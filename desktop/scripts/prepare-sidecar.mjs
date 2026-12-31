/**
 * 文件职责：复用 frontend/ 与 backend/ 唯一源码，校验统一版本号后构建前端并编译注入版本元信息的 Go 桌面侧车二进制。
 * 所属模块：desktop/scripts
 * 依赖边界：仅调用现有 pnpm/go/git 工具链；无论成功或失败都会恢复 backend/internal/webui/dist 为干净态。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(desktopDir, '..');
const frontendDir = path.join(rootDir, 'frontend');
const backendDir = path.join(rootDir, 'backend');
const embedDistDir = path.join(backendDir, 'internal', 'webui', 'dist');
const outBinDir = path.join(desktopDir, 'resources', 'bin');

const TARGET_MAP = {
  'mac-arm64': { goos: 'darwin', goarch: 'arm64', ext: '' },
  'mac-x64': { goos: 'darwin', goarch: 'amd64', ext: '' },
  'win-x64': { goos: 'windows', goarch: 'amd64', ext: '.exe' },
};

function readVersion(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')).version;
}

function resolveBuildMetadata() {
  const rootVer = readVersion(path.join(rootDir, 'package.json'));
  const frontVer = readVersion(path.join(frontendDir, 'package.json'));
  const desktopVer = readVersion(path.join(desktopDir, 'package.json'));
  if (!rootVer || rootVer !== frontVer || rootVer !== desktopVer) {
    throw new Error(`版本号不一致：root=${rootVer}, frontend=${frontVer}, desktop=${desktopVer}`);
  }
  const gitRes = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: rootDir, encoding: 'utf8' });
  const commit = gitRes.status === 0 ? gitRes.stdout.trim() || 'unknown' : 'unknown';
  const buildTime = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  return { version: rootVer, commit, buildTime };
}

function resolveTarget() {
  const arg = process.argv.find((item) => item.startsWith('--target='));
  if (arg) {
    const key = arg.slice('--target='.length);
    if (!TARGET_MAP[key]) {
      throw new Error(`不支持的目标平台: ${key}，可选: ${Object.keys(TARGET_MAP).join(', ')}`);
    }
    return { key, ...TARGET_MAP[key] };
  }
  if (process.platform === 'win32') return { key: 'win-x64', ...TARGET_MAP['win-x64'] };
  const key = process.arch === 'arm64' ? 'mac-arm64' : 'mac-x64';
  return { key, ...TARGET_MAP[key] };
}

function run(cmd, args, options = {}) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', ...options });
  if (res.status !== 0) {
    throw new Error(`命令执行失败: ${cmd} ${args.join(' ')}`);
  }
}

function resetEmbedDist() {
  fs.rmSync(embedDistDir, { recursive: true, force: true });
  fs.mkdirSync(embedDistDir, { recursive: true });
  fs.writeFileSync(path.join(embedDistDir, '.gitkeep'), '', 'utf8');
}

const target = resolveTarget();
const meta = resolveBuildMetadata();
const ldflags = [
  '-s -w',
  `-X filament-vault/backend/internal/version.Version=${meta.version}`,
  `-X filament-vault/backend/internal/version.Commit=${meta.commit}`,
  `-X filament-vault/backend/internal/version.BuildTime=${meta.buildTime}`,
].join(' ');

console.log(`[desktop] 准备构建侧车后端（平台: ${target.key}, 版本: ${meta.version}, 提交: ${meta.commit}）...`);

// 1. 构建唯一前端源码（Windows 下 pnpm 为 .cmd 批处理，需通过 shell 调用；后续 go 为原生二进制，不可开 shell 以免拆分 -ldflags 参数）
run('pnpm', ['build'], { cwd: frontendDir, shell: process.platform === 'win32' });

// 2. 临时将 frontend/dist 拷贝至 backend/internal/webui/dist 供 go:embed 打包
try {
  fs.rmSync(embedDistDir, { recursive: true, force: true });
  fs.cpSync(path.join(frontendDir, 'dist'), embedDistDir, { recursive: true });

  // 清理旧目标二进制，避免 mac/win 产物混放
  fs.rmSync(outBinDir, { recursive: true, force: true });
  fs.mkdirSync(outBinDir, { recursive: true });

  const outBinary = path.join(outBinDir, `filament-vault-server${target.ext}`);
  run('go', ['build', '-trimpath', `-ldflags=${ldflags}`, '-o', outBinary, './cmd/server'], {
    cwd: backendDir,
    env: {
      ...process.env,
      CGO_ENABLED: '0',
      GOOS: target.goos,
      GOARCH: target.goarch,
    },
  });

  // 与侧车一同分发，不改系统 PATH 或用户的 AI 客户端配置。
  const cli = path.join(outBinDir, `fv${target.ext}`);
  run('go', ['build', '-trimpath', `-ldflags=${ldflags}`, '-o', cli, './cmd/fv'], {
    cwd: backendDir,
    env: { ...process.env, CGO_ENABLED: '0', GOOS: target.goos, GOARCH: target.goarch },
  });
  fs.mkdirSync(path.join(outBinDir, 'filament-vault'), { recursive: true });
  fs.copyFileSync(path.join(rootDir, 'skills/filament-vault/SKILL.md'), path.join(outBinDir, 'filament-vault/SKILL.md'));
  if (target.goos !== 'windows') {
    fs.chmodSync(cli, 0o755);
    fs.chmodSync(outBinary, 0o755);
  }
  console.log(`[desktop] 侧车二进制已生成: ${outBinary}`);
} finally {
  // 3. 无论成功与否均清空内嵌前端产物，确保源码开发态与 Docker 分离构建不受影响
  resetEmbedDist();
}
