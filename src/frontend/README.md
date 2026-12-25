# 个人网站首页

## 本地联调

1. 按[后端说明](../backend/README.md)准备本地 PostgreSQL、虚拟环境和迁移，启动 FastAPI。确认 [首页接口](http://127.0.0.1:8000/api/home) 能返回数据。
2. 在 `src/frontend` 使用 Node.js 24.21.0 执行 `npm ci`。若没有 `.env.development.local`，从 `.env.example` 复制一份。默认 `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`，不含 `/api`。留空时使用同源地址。
3. 执行 `npm run dev`，打开 [http://localhost:3000](http://localhost:3000)。如更换前端地址，请将对应来源加入后端的 `ALLOWED_ORIGINS` 并重启后端。

首屏预渲染 [静态内容](app/home-fallback.json)，浏览器随后请求一次 `GET /api/home`。项目弹窗复用返回的 `details`。在开发者工具中查看 `main` 的 `data-source`，成功后由 `static` 变为 `api`。请求失败、超过 8 秒或数据格式无效时保留静态内容并提供重试。静态内容不会随数据库自动更新，发布前请同步检查其中的个人资料、邮箱和项目。

## 验证

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

如果已经安装 Google Chrome，可跳过浏览器下载，使用 `CHROME_CHANNEL=chrome npm test`。Playwright 自动启动测试用 FastAPI（38135），只读访问已迁移的本地开发库，并在 38134 端口提供单独构建的 `out-test/`。测试结束后两个临时服务自动退出。常规构建仍输出到 `out/`。

## 头像与素材

- [Figma v2](../../docs/UI.md#v2) 提供页面布局。[MotionSites Mina](https://motionsites.ai/design/living-portrait-hero) 的[本地设计提示词](../../assets/ui-design-prompt/首页设计参考-1.md)第 6 节提供表情文件映射和 WebGL 网格算法。
- `app/Portrait.tsx` 管理引擎生命周期。`app/portrait-engine.js` 将 58 个原始图片 ID 映射为同名本地 WebP，先载入基础表情，后载入待机动作。GPU 同时缓存最多 10 张完整贴图。无 WebGL 时可切换整张表情图，关闭网格形变。
- 触摸屏上轻点五官或头发、横向拖动头像可交互，纵向手势保留页面滚动。系统偏好减少动态效果时停用自动眨眼、待机表演、画廊运动、滚动叠卡和进入动画。
- `public/gallery` 使用模板提供的 21 张预览，20 张动图已转为 WebP，另 1 张源文件为静图。`public/projects` 存放求职、宠物店客服、娱乐推荐三组原创概念插图，每组两张小图和一张主图。详见[首页项目插图提示词](../../assets/ui-design-prompt/首页项目插图.md)。联系邮箱由 `home_profile.email` 提供。

## 部署

推送到 main 且改动前端或部署工作流时，[GitHub Actions](../../.github/workflows/deploy.yml) 会构建静态页面，用受限 rsync 密钥同步到服务器的前端目录。服务端将该密钥限制在 `/home/profile-website/src/frontend/out`。工作流使用 PROFILE_HOST、PROFILE_PORT、PROFILE_DEPLOY_KEY 和 PROFILE_KNOWN_HOSTS 四个仓库密钥。域名解析、HTTPS 证书和后端服务不由此工作流管理。
