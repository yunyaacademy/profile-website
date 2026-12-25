# 技术架构

## 前端
+ node.js 24.21.0
+ Next.js
+ TypeScript

## 后端
+ Python 3.15.3
+ FastAPI

## 数据库
+ PostgreSQL 18.7

## 部署

[线上首页](https://profile.guoxiaoqu.xyz) · [API 文档](https://profile.guoxiaoqu.xyz/api/docs) · [线上提交号](https://profile.guoxiaoqu.xyz/version.txt)

### 前后端服务

- [Nginx 站点配置](../deploy/profile.nginx) 位于 `/etc/nginx/sites-available/profile.guoxiaoqu.xyz`，由 `sites-enabled` 启用。静态页面来自 Next.js 导出的 `out/`。域名下的 `/api` 与 `/api/*` 代理到 `127.0.0.1:8001`。服务器的 8000 端口由其他站点占用，本地开发仍用 8000。
- [systemd 服务](../deploy/profile-website-backend.service) 位于 `/etc/systemd/system/profile-website-backend.service`，以 `profile-web` 用户开机启动，在[后端目录](#服务器后端部署目录)执行 `.venv/bin/fastapi run server.py --host 127.0.0.1 --port 8001`。
- 服务器的 `/etc/profile-website/backend.env` 保存 `DATABASE_URL` 与 `ALLOWED_ORIGINS`，仅 root 和服务组可读。数据库通过回环地址连接。应用和迁移共用配置，不随版本包分发。
- HTTP 跳转 HTTPS，保留 ACME 验证路径。Certbot 采用 `/var/lib/letsencrypt` 作为 webroot，`certbot.timer` 定期续期。[续期钩子](../deploy/renew-nginx.sh) 安装到 `/etc/letsencrypt/renewal-hooks/deploy/profile-nginx`，仅在本站证书更新后检查并重载 Nginx。

### 自动化部署

每次向 `main` 推送，或对 `main` 手动运行[工作流](../.github/workflows/deploy.yml)，都会触发以下步骤。

1. 使用 Node.js 24.21.0 执行 `npm ci`、类型检查和静态构建。工作流显式设置生产 API 地址。
2. [打包脚本](../deploy/package.sh) 将静态导出和 Git 中的后端代码通过 SSH 发送给 `profile-web`。部署使用仓库 Secrets `PROFILE_HOST`、`PROFILE_PORT`、`PROFILE_KNOWN_HOSTS`、`PROFILE_DEPLOY_KEY`，通过 `gh secret set` 管理。公钥强制执行 `/usr/local/bin/profile-website-deploy`，该账号的 sudo 权限只允许重启本站后端。
3. [服务端发布脚本](../deploy/release.sh) 在 `releases/` 创建独立版本与虚拟环境，安装依赖并执行增量迁移。准备完成后原子切换 `src` 软链接，重启后端并检查本机首页接口。
4. 保留当前与上一个成功版本。本机后端启动或健康检查失败时切回上一版代码。数据库迁移不自动回退，后续变更需兼容上一版。工作流另行检查公网提交号、首页、首页 API 与项目详情。
5. 需要撤回已上线的代码时，将对应回退提交推送到 `main`。工作流会拒绝用旧提交覆盖最新版本。Nginx、systemd、续期钩子和服务端发布脚本由服务器管理员维护，仓库中的配置副本变更需单独安装。

### 运维检查

```sh
systemctl is-active profile-website-backend nginx certbot.timer
journalctl -u profile-website-backend -n 50 --no-pager
curl -fsS http://127.0.0.1:8001/api/home
readlink /home/profile-website/src
certbot renew --cert-name profile.guoxiaoqu.xyz --dry-run --run-deploy-hooks
```

## 域名
+ 域名：profile.guoxiaoqu.xyz
+ https 证书与自动续期：Let's Encrypt + certbot

## 服务器项目目录
+ /home/profile-website

## 服务器后端部署目录
+ /home/profile-website/src/backend

## 服务器前端部署目录
+ /home/profile-website/src/frontend/out
