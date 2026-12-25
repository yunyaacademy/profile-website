#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -s src/frontend/out/index.html
# 只传 Git 跟踪的后端文件和静态导出目录，不包含开发机上的 .env 或虚拟环境。
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/backend" "$stage/frontend"
git archive HEAD:src/backend | tar -xf - -C "$stage/backend" --exclude='.env*'
cp -R src/frontend/out "$stage/frontend/out"
COPYFILE_DISABLE=1 tar -czf - -C "$stage" backend frontend
