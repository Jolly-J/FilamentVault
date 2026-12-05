#!/usr/bin/env bash
# 文件职责：在 macOS 本机一键交叉编译 Go linux/amd64 二进制与前端 dist 静态产物，汇总至 deploy/dist/ 供上传极空间 Z4。
# 所属模块：deploy
# 依赖边界：仅依赖本机 go 与 pnpm，不依赖本机 Docker。

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${ROOT_DIR}/deploy/dist"

echo "==> 清理旧打包目录: ${OUT_DIR}"
rm -rf "${OUT_DIR}"
mkdir -p "${OUT_DIR}/bin" "${OUT_DIR}/web" "${ROOT_DIR}/backend/internal/catalogdata/brands"

echo "==> 同步 6 品牌标准色库快照至后端内嵌目录"
cp "${ROOT_DIR}/catalog/manifest.json" "${ROOT_DIR}/backend/internal/catalogdata/manifest.json"
cp "${ROOT_DIR}/catalog/brands/"*.json "${ROOT_DIR}/backend/internal/catalogdata/brands/"

echo "==> 交叉编译 Go 后端 (linux/amd64, CGO_ENABLED=0)"
(
  cd "${ROOT_DIR}/backend"
  CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o "${OUT_DIR}/bin/filament-server" ./cmd/server
)

echo "==> 构建 React 前端静态产物"
(
  cd "${ROOT_DIR}/frontend"
  pnpm build
)

cp -R "${ROOT_DIR}/frontend/dist/." "${OUT_DIR}/web/"
cp "${ROOT_DIR}/deploy/nginx.conf" "${OUT_DIR}/nginx.conf"
if [[ -n "${ZSPACE_DATA_DIR:-}" ]]; then
  # 将公开模板中的占位变量展开为当前环境指定的真实宿主机路径，仅写入未入库的 deploy/dist/
  PLACEHOLDER='${ZSPACE_DATA_DIR:-/tmp/zfsv3/nvme13/<your-zspace-id>/data/filament-vault}'
  SRC="${ROOT_DIR}/deploy/docker-compose.zspace.yml" \
    DST="${OUT_DIR}/docker-compose.yml" \
    ZSPACE_PLACEHOLDER="${PLACEHOLDER}" \
    ZSPACE_TARGET="${ZSPACE_DATA_DIR%/}" \
    python3 -c 'import os, pathlib; src = pathlib.Path(os.environ["SRC"]).read_text("utf-8"); pathlib.Path(os.environ["DST"]).write_text(src.replace(os.environ["ZSPACE_PLACEHOLDER"], os.environ["ZSPACE_TARGET"]), "utf-8")'
else
  cp "${ROOT_DIR}/deploy/docker-compose.zspace.yml" "${OUT_DIR}/docker-compose.yml"
fi

echo "==> 打包完成，产物位于: ${OUT_DIR}"
