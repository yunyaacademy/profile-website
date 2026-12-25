# 首页后端

使用 Python 3.15.3、FastAPI 和 PostgreSQL 18.7。在 `src/backend` 下执行命令。

## 本地运行

1. 准备本地数据库 `profile`，开发账号需有建表权限。若没有 `.env.development.local`，从 `.env.example` 复制一份并填写本地连接串。已有配置可直接使用。
2. 确认终端没有指向其他数据库的 `DATABASE_URL`。系统环境变量优先，其次读取本目录的 `.env.development.local`，程序不会自动加载 `.env`。
3. 安装依赖、迁移并启动服务。

```sh
python3.15 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python migrate.py
fastapi run server.py --host 127.0.0.1 --port 8000
```

`ALLOWED_ORIGINS` 用逗号分隔，默认允许 `http://localhost:3000`。前端的 `NEXT_PUBLIC_API_BASE_URL` 填服务地址，路径中的 `/api` 由调用方拼接。

## 只读接口

[交互文档](http://127.0.0.1:8000/api/docs) · [OpenAPI](http://127.0.0.1:8000/api/openapi.json)

| 请求 | 返回 |
| --- | --- |
| `GET /api/home` | `profile` 为首屏、个人介绍和联系方式，`gallery` 为两排有序画廊，`skills` 和 `projects` 按展示顺序排列。已包含弹窗的 `details`。 |
| `GET /api/projects/{slug}` | 单个项目，例如 `/api/projects/ai-job-assistant`。未知项目返回 404。 |

- `intro_lines` 按首屏换行，`story` 和 `details` 按段落拆分。联系区使用 `email`，当前值仍为示例邮箱。
- 图片路径相对于前端站点根目录。画廊不含滚动用的重复项，`motion_url` 为 `null` 时只用静图。每个项目的 `images` 依次为两张小图和一张主图。
- 连接数据库失败或首页资料缺失时返回 503。接口不提供写入操作。

## 迁移与测试

[首次迁移](migrations/001_home_v2.sql) 建立 `home_profile`、`gallery_items`、`skills`、`projects` 四张表并写入首页 v2 内容。迁移与版本记录在同一事务中提交，失败会回滚。重跑时跳过 `schema_migrations` 中已有的文件。后续改动请按编号新增 SQL 文件，例如 `002_*.sql`。

运行 `python -m unittest discover -s tests -v`。测试账号需能创建 schema。测试只在本地数据库事务内创建独立的 `home_test`，结束后回滚，并对照 `../frontend/public` 检查素材。
