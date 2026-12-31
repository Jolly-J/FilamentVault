#!/usr/bin/env bash
# 文件职责：一键构建内嵌 React 前端的跨平台单文件便携版（Windows amd64 / macOS arm64 / macOS amd64）并打包为含《首次打开说明》的 Release ZIP。
# 所属模块：deploy
# 依赖边界：仅依赖本机 go、pnpm 与 python3，打包完成后自动清理 backend/internal/webui/dist/ 保持仓库整洁。

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_VERSION="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "${ROOT_DIR}/package.json")"
RELEASE_DIR="${ROOT_DIR}/deploy/release/v${APP_VERSION}"
STAGE_DIR="${RELEASE_DIR}/_stage"
WEBUI_DIST_DIR="${ROOT_DIR}/backend/internal/webui/dist"
GIT_COMMIT="$(git -C "${ROOT_DIR}" rev-parse --short HEAD 2>/dev/null || echo unknown)"
BUILD_TIME="$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
GO_LDFLAGS="-s -w -X filament-vault/backend/internal/version.Version=${APP_VERSION} -X filament-vault/backend/internal/version.Commit=${GIT_COMMIT} -X filament-vault/backend/internal/version.BuildTime=${BUILD_TIME}"

cleanup() {
  rm -rf "${STAGE_DIR}"
  find "${WEBUI_DIST_DIR}" -mindepth 1 ! -name '.gitkeep' -delete 2>/dev/null || true
}
trap cleanup EXIT

echo "==> 初始化当前版本发布目录: ${RELEASE_DIR}"
rm -rf "${RELEASE_DIR}"
mkdir -p "${RELEASE_DIR}" "${STAGE_DIR}" "${ROOT_DIR}/backend/internal/catalogdata/brands"

echo "==> 同步 6 品牌标准色库快照至后端内嵌目录"
cp "${ROOT_DIR}/catalog/manifest.json" "${ROOT_DIR}/backend/internal/catalogdata/manifest.json"
cp "${ROOT_DIR}/catalog/brands/"*.json "${ROOT_DIR}/backend/internal/catalogdata/brands/"

echo "==> 构建 React 前端静态产物并注入后端 webui/dist"
(
  cd "${ROOT_DIR}/frontend"
  pnpm build
)
find "${WEBUI_DIST_DIR}" -mindepth 1 ! -name '.gitkeep' -delete
cp -R "${ROOT_DIR}/frontend/dist/." "${WEBUI_DIST_DIR}/"

build_zip() {
  local goos="$1"
  local goarch="$2"
  local zip_name="$3"
  local pkg_dir="${STAGE_DIR}/${goos}-${goarch}"
  mkdir -p "${pkg_dir}"

  echo "==> 编译 ${goos}/${goarch} 单文件可执行程序..."
  if [ "${goos}" = "windows" ]; then
    (cd "${ROOT_DIR}/backend" && CGO_ENABLED=0 GOOS=windows GOARCH="${goarch}" go build -ldflags="${GO_LDFLAGS}" -o "${pkg_dir}/耗材库.exe" ./cmd/server)
  else
    (cd "${ROOT_DIR}/backend" && CGO_ENABLED=0 GOOS="${goos}" GOARCH="${goarch}" go build -ldflags="${GO_LDFLAGS}" -o "${pkg_dir}/耗材库" ./cmd/server)
    chmod +x "${pkg_dir}/耗材库"
    cat > "${pkg_dir}/双击启动.command" <<'CMD'
#!/usr/bin/env bash
cd "$(dirname "$0")"
exec ./耗材库
CMD
    chmod +x "${pkg_dir}/双击启动.command"
  fi

  local cli="fv"
  if [ "${goos}" = "windows" ]; then cli="fv.exe"; fi
  (cd "${ROOT_DIR}/backend" && CGO_ENABLED=0 GOOS="${goos}" GOARCH="${goarch}" go build -trimpath -ldflags="${GO_LDFLAGS}" -o "${pkg_dir}/${cli}" ./cmd/fv)
  mkdir -p "${pkg_dir}/filament-vault"
  cp "${ROOT_DIR}/skills/filament-vault/SKILL.md" "${pkg_dir}/filament-vault/"

  [ -f "${ROOT_DIR}/docs/发布与使用/首次打开说明.html" ] && cp "${ROOT_DIR}/docs/发布与使用/首次打开说明.html" "${pkg_dir}/首次打开说明.html"
  [ -f "${ROOT_DIR}/docs/发布与使用/首次打开说明.md" ] && cp "${ROOT_DIR}/docs/发布与使用/首次打开说明.md" "${pkg_dir}/首次打开说明.md"

  python3 - "${pkg_dir}" "${RELEASE_DIR}/${zip_name}" <<'PY'
import os, sys, zipfile

src_dir, out_zip = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
    for name in sorted(os.listdir(src_dir)) + ["filament-vault/SKILL.md"]:
        full = os.path.join(src_dir, name)
        if not os.path.isfile(full):
            continue
        st = os.stat(full)
        zi = zipfile.ZipInfo(name)
        zi.flag_bits |= 0x800  # UTF-8 文件名标记，兼容 Windows 资源管理器与 macOS Finder
        zi.external_attr = (st.st_mode & 0xFFFF) << 16
        with open(full, 'rb') as fp:
            zf.writestr(zi, fp.read())
PY
}

build_zip "windows" "amd64" "filament-vault-windows-amd64.zip"
build_zip "darwin" "arm64" "filament-vault-macos-arm64.zip"
build_zip "darwin" "amd64" "filament-vault-macos-amd64.zip"

echo "==> 跨平台便携版打包完成，产物位于: ${RELEASE_DIR}"
ls -lh "${RELEASE_DIR}"
