# 许嘉禾的 AI 产品作品集

[在线预览](https://profile.guoxiaoqu.xyz) · [API 文档](https://profile.guoxiaoqu.xyz/api/docs) · [v1.0 版本说明](https://github.com/yunyaacademy/profile-website/releases/tag/v1.0)

面向桌面和手机的个人网站，展示专业技能和三个 AI 项目。点击或拖动头像可以触发表情，滚动页面可浏览双排画廊，点击「查看项目」可阅读项目详情。

前端使用 Next.js 和 TypeScript，后端使用 FastAPI 和 PostgreSQL。首页先展示静态内容，再从 API 加载最新数据。

## 本地预览

使用 Node.js 24.21.0，在仓库根目录执行以下命令。

```sh
cd src/frontend
cp -n .env.example .env.development.local
npm ci
npm run dev
```

打开 [本地首页](http://localhost:3000)。仅启动前端时，页面会提示正在显示静态版本。要加载数据库内容，请按[后端说明](src/backend/README.md)启动 API，再点击「重试」。

## 开发与部署

[前端与测试](src/frontend/README.md) · [数据库与接口](src/backend/README.md) · [技术架构与部署](docs/ARCHITECTURE.md)

推送到 `main` 后，[GitHub Actions](.github/workflows/deploy.yml) 会自动构建、部署前后端并检查线上版本。
