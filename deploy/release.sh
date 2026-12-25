#!/bin/bash
# 由 SSH 强制命令调用。标准输入仅接收构建产物，不接收 shell 脚本。
set -euo pipefail
umask 022
[[ ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([a-f0-9]{40})$ ]] || exit 64
sha=${BASH_REMATCH[1]}
cd /home/profile-website
exec 9>.deploy.lock
flock -w 60 9
previous=$(readlink src || true)
release=$(mktemp -d "releases/$sha.XXXXXXXX")
trap 'if [[ $(readlink src || true) != "$release" ]]; then rm -rf -- "$release"; fi' EXIT
chmod 755 "$release"
tar -xzf - --no-same-owner --no-same-permissions -C "$release"
test -s "$release/frontend/out/index.html"
test -s "$release/backend/server.py"
printf '%s\n' "$sha" > "$release/frontend/out/version.txt"

(
    cd "$release/backend"
    python3.15 -m venv .venv
    export PIP_CACHE_DIR=/var/cache/profile-website
    .venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt
    .venv/bin/python -m pip check
    set -a
    source /etc/profile-website/backend.env
    set +a
    .venv/bin/python migrate.py
    .venv/bin/python -c 'from server import app'
)

activate() {
    ln -sfn "$1" .next-release &&
    mv -Tf .next-release src &&
    sudo -n /usr/bin/systemctl restart profile-website-backend.service
}
healthy() {
    for i in {1..25}; do
        if curl -fs --max-time 5 http://127.0.0.1:8001/api/home |
           python3.15 -c 'import json,sys; d=json.load(sys.stdin); assert d["profile"]["name"] and d["projects"]' 2>/dev/null; then
            return 0
        fi
        sleep 1
    done
    return 1
}
if ! activate "$release" || ! healthy; then
    echo '服务未通过健康检查' >&2
    if [[ -n "$previous" ]]; then
        activate "$previous"
        healthy
        echo "已恢复代码 $previous" >&2
    fi
    exit 1
fi
# 只保留本次和上次成功的版本。
for dir in releases/*; do
    if [[ -d "$dir" && "$dir" != "$release" && "$dir" != "$previous" ]]; then
        rm -rf -- "$dir"
    fi
done
echo "已发布 $sha"
