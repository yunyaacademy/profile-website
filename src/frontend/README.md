# 个人网站首页

使用 Node.js 24.21.0，在 `src/frontend` 下执行 `npm ci`、`npm run dev`。生产环境执行 `npm run build`，将生成的 `out/` 交给 Nginx。

## 验证

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

如果已经安装 Google Chrome，可跳过浏览器下载，使用 `CHROME_CHANNEL=chrome npm test`。测试通过 Python 3 在本机 38134 端口临时提供静态文件服务。

## 头像与素材

- [Figma v2](../../docs/UI.md#v2) 提供页面布局。[MotionSites Mina](https://motionsites.ai/design/living-portrait-hero) 的[本地设计提示词](../../assets/ui-design-prompt/首页设计参考-1.md)第 6 节提供表情文件映射和 WebGL 网格算法。
- `app/Portrait.tsx` 管理引擎生命周期。`app/portrait-engine.js` 将 58 个原始图片 ID 映射为同名本地 WebP，先载入基础表情，后载入待机动作。GPU 同时缓存最多 10 张完整贴图。无 WebGL 时可切换整张表情图，关闭网格形变。
- 触摸屏上轻点五官或头发、横向拖动头像可交互，纵向手势保留页面滚动。系统偏好减少动态效果时停用自动眨眼、待机表演、画廊运动、滚动叠卡和进入动画。
- `public/gallery` 使用模板提供的 21 张预览，20 张动图已转为 WebP，另 1 张源文件为静图。`public/projects` 存放求职、宠物店客服、娱乐推荐三组原创概念插图，每组两张小图和一张主图。详见[首页项目插图提示词](../../assets/ui-design-prompt/首页项目插图.md)。联系邮箱需在 `app/page.tsx` 中替换。

## 部署

推送到 main 且改动前端或部署工作流时，[GitHub Actions](../../.github/workflows/deploy.yml) 会构建静态页面，用受限 rsync 密钥同步到服务器的前端目录。服务端将该密钥限制在 `/home/profile-website/src/frontend/out`。工作流使用 PROFILE_HOST、PROFILE_PORT、PROFILE_DEPLOY_KEY 和 PROFILE_KNOWN_HOSTS 四个仓库密钥。域名解析、HTTPS 证书和后端服务不由此工作流管理。
