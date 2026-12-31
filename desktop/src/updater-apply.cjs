/**
 * 文件职责：封装 macOS/Windows 更新包预处理与 detached 重启替换脚本调度。
 * 所属模块：desktop/src
 * 依赖边界：仅依赖 Node 内置模块与系统原生工具（macOS ditto/plutil，Windows PowerShell），不触碰用户数据库目录。
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

/** 对 POSIX shell 单引号字面量做安全转义。 */
function shQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

/** 对 PowerShell 单引号字面量做安全转义。 */
function psQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

/** 规范化版本号便于比对（去除前导 v）。 */
function normalizeVersion(raw) {
  return String(raw || '').trim().replace(/^[vV]/, '');
}

/** 解压 macOS 更新 ZIP、尝试清除隔离属性并校验 Info.plist 版本号是否与目标版本一致。 */
function prepareMacUpdate({ zipPath, stagingDir, expectedVersion }) {
  fs.rmSync(stagingDir, { recursive: true, force: true });
  fs.mkdirSync(stagingDir, { recursive: true });

  // 使用 ditto 保留 .app 内部 Frameworks 符号链接与免费 ad-hoc 签名结构。
  const extract = spawnSync('ditto', ['-xk', zipPath, stagingDir], { encoding: 'utf8' });
  if (extract.status !== 0) {
    throw new Error(`解压 macOS 更新包失败：${(extract.stderr || '').trim() || `exit=${extract.status}`}`);
  }

  const entries = fs.readdirSync(stagingDir, { withFileTypes: true });
  const appEntry = entries.find((item) => item.isDirectory() && item.name.endsWith('.app'));
  if (!appEntry) {
    throw new Error('更新包内未找到有效的 .app 应用目录');
  }

  const extractedAppPath = path.join(stagingDir, appEntry.name);
  spawnSync('xattr', ['-dr', 'com.apple.quarantine', extractedAppPath], { stdio: 'ignore' });

  const infoPlist = path.join(extractedAppPath, 'Contents', 'Info.plist');
  if (!fs.existsSync(infoPlist)) {
    throw new Error('更新包缺少 Info.plist，无法校验版本');
  }

  const plistRes = spawnSync('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', infoPlist], {
    encoding: 'utf8',
  });
  if (plistRes.status !== 0) {
    throw new Error('读取更新包版本号失败');
  }

  const actualVer = normalizeVersion(plistRes.stdout);
  const wantVer = normalizeVersion(expectedVersion);
  if (wantVer && actualVer !== wantVer) {
    throw new Error(`更新包版本不匹配：包内为 ${actualVer || '未知'}，期望 ${wantVer}`);
  }

  return { extractedAppPath, bundleVersion: actualVer };
}

/** 生成 macOS 更新脚本文本（导出以便单元测试与真机排错检查）。 */
function buildMacApplyScript({ currentAppPath, extractedAppPath, parentPid, logPath, cleanupDir }) {
  const backupAppPath = `${currentAppPath}.bak-${Date.now()}`;
  return [
    '#!/bin/sh',
    'set -u',
    `LOG=${shQuote(logPath)}`,
    `PARENT_PID=${Number(parentPid) || 0}`,
    `TARGET_APP=${shQuote(currentAppPath)}`,
    `NEW_APP=${shQuote(extractedAppPath)}`,
    `BACKUP_APP=${shQuote(backupAppPath)}`,
    `CLEANUP_DIR=${shQuote(cleanupDir)}`,
    'exec >>"$LOG" 2>&1',
    'echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] 开始 macOS 更新: pid=$PARENT_PID target=$TARGET_APP"',
    'i=0',
    'while [ "$PARENT_PID" -gt 0 ] && kill -0 "$PARENT_PID" 2>/dev/null; do',
    '  i=$((i + 1))',
    '  if [ "$i" -ge 80 ]; then',
    '    echo "等待旧进程退出超时，终止覆盖"',
    '    exit 1',
    '  fi',
    '  sleep 0.25',
    'done',
    'if [ ! -d "$NEW_APP" ]; then',
    '  echo "未找到待安装新包: $NEW_APP"',
    '  exit 1',
    'fi',
    'if ! mv "$TARGET_APP" "$BACKUP_APP"; then',
    '  echo "备份旧应用失败，中止替换"',
    '  exit 1',
    'fi',
    'if ! mv "$NEW_APP" "$TARGET_APP"; then',
    '  echo "移入新应用失败，正在回滚旧版本"',
    '  mv "$BACKUP_APP" "$TARGET_APP" || true',
    '  exit 1',
    'fi',
    'rm -rf "$BACKUP_APP" "$CLEANUP_DIR" || true',
    'echo "替换完成，启动新版应用"',
    'open -n "$TARGET_APP" || true',
    '',
  ].join('\n');
}

/** 启动 macOS detached 更新脚本，父进程随后退出以释放句柄。 */
function spawnMacApplyScript(opts) {
  const scriptPath = opts.scriptPath;
  fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
  fs.mkdirSync(path.dirname(opts.logPath), { recursive: true });
  fs.writeFileSync(scriptPath, buildMacApplyScript(opts), { encoding: 'utf8', mode: 0o700 });

  const child = spawn('/bin/sh', [scriptPath], {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  return scriptPath;
}

/** 生成 Windows PowerShell 静默更新脚本（带 UTF-8 BOM 兼容中文目录名）。 */
function buildWinApplyScript({ installerPath, fallbackExePath, parentPid, logPath, cleanupDir }) {
  return [
    "$ErrorActionPreference = 'Continue'",
    `$Log = ${psQuote(logPath)}`,
    `$ParentPid = ${Number(parentPid) || 0}`,
    `$Installer = ${psQuote(installerPath)}`,
    `$FallbackExe = ${psQuote(fallbackExePath || '')}`,
    `$CleanupDir = ${psQuote(cleanupDir)}`,
    'function Write-Log($msg) {',
    '  $ts = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")',
    '  Add-Content -Path $Log -Value "[$ts] $msg" -Encoding UTF8',
    '}',
    'Write-Log "开始 Windows 静默更新: pid=$ParentPid installer=$Installer"',
    'for ($i = 0; $i -lt 80; $i++) {',
    '  if ($ParentPid -le 0) { break }',
    '  if (-not (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { break }',
    '  Start-Sleep -Milliseconds 250',
    '}',
    'if (-not (Test-Path -LiteralPath $Installer)) {',
    '  Write-Log "未找到安装包: $Installer"',
    '  exit 1',
    '}',
    '$proc = Start-Process -FilePath $Installer -ArgumentList "/S" -Wait -PassThru',
    'Write-Log "NSIS 安装器退出码: $($proc.ExitCode)"',
    'if ($proc.ExitCode -ne 0) { exit $proc.ExitCode }',
    '$Candidates = @(',
    '  $FallbackExe,',
    '  (Join-Path $env:LOCALAPPDATA "Programs\\filament-vault-desktop\\耗材库.exe"),',
    '  (Join-Path $env:LOCALAPPDATA "Programs\\耗材库\\耗材库.exe")',
    ')',
    '$TargetExe = $Candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1',
    'if ($TargetExe) {',
    '  Write-Log "启动新版应用: $TargetExe"',
    '  Start-Process -FilePath $TargetExe | Out-Null',
    '} else {',
    '  Write-Log "未找到新版主程序，请从开始菜单手动启动"',
    '}',
    'if ($CleanupDir -and (Test-Path -LiteralPath $CleanupDir)) {',
    '  Start-Sleep -Seconds 1',
    '  Remove-Item -LiteralPath $CleanupDir -Recurse -Force -ErrorAction SilentlyContinue',
    '}',
    '',
  ].join('\r\n');
}

/** 启动 Windows detached PowerShell 更新脚本（隐藏窗口）。 */
function spawnWinApplyScript(opts) {
  const scriptPath = opts.scriptPath;
  fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
  fs.mkdirSync(path.dirname(opts.logPath), { recursive: true });
  // 写入 UTF-8 BOM 确保 Windows PowerShell 5.1 正确解析中文路径（如“耗材库”）。
  fs.writeFileSync(scriptPath, `\uFEFF${buildWinApplyScript(opts)}`, 'utf8');

  const child = spawn(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', scriptPath],
    {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    },
  );
  child.unref();
  return scriptPath;
}

module.exports = {
  prepareMacUpdate,
  buildMacApplyScript,
  spawnMacApplyScript,
  buildWinApplyScript,
  spawnWinApplyScript,
};
