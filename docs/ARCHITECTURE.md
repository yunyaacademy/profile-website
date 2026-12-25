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

**前端页面**
+ Nginx（Next.js 生成 out 文件夹，进行静态部署）

**后端 API**
+ Nginx 反向代理
    + 后端 API 都以 /api 开头
    + 在服务器上配置 Nginx 反向代理，对于[域名](#域名)，把所有 /api 开头的请求都转交给本机后端 API 服务（http://localhost:8000)

+ Systemd 常驻服务
    + 在服务器上写一份 profile-website-backend.service 文件，存放到 /etc/systemd/system/ 文件夹下。
    + 服务名称：profile-website-backend
    + 工作目录：[服务器后端部署目录](#服务器后端部署目录)
    + 运行环境：[服务器后端部署目录](#服务器后端部署目录)/.venv
    + 启动命令：fastapi run server.py
    + 其他要求：常驻系统运行、开机自启动

**自动化部署**
帮我写一份 deploy.yml，存到 .github/workflows，要求：

执行时机：每次 main 分支合并到新代码时
工作流程：
+ SSH 连接服务器。如需配置 secrets、variables 等 github 环境变量，使用 gh cli 进行配置
+ 前端部署：构建前端页面，拷贝到[服务器前端部署目录](#服务器前端部署目录)
+ 后端部署：更新[后端代码](#服务器后端部署目录)，systemctl restart profile-website-backend 重启后端服务

## 域名
+ 域名：profile.guoxiaoqu.xyz
+ https 证书与自动续期：Let's Encrypt + certbot

## 服务器项目目录
+ /home/profile-website

## 服务器后端部署目录
+ /home/profile-website/src/backend

## 服务器前端部署目录
+ /home/profile-website/src/frontend/out
