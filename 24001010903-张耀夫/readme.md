<!-- 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash -->

# 鸿蒙智能家居嵌入式介绍

- **学号**：24001010903
- **姓名**：张耀夫
- **项目名称**：鸿蒙智能家居嵌入式介绍
- **项目类别**：自选 / 模仿

## 项目简介

本项目是《高级网页设计》课程的实践项目，前端使用原生 HTML、CSS、JavaScript 实现，不使用第三方库与 CDN；后端使用 Node.js + Express 提供 RESTful 接口，并托管前端静态资源。项目包含 MySQL 数据库连接测试页面，可输入用户名与密码验证数据库连通性。

## 目录结构

```
24001010903-张耀夫/
├─ frontend/            前端
│  ├─ index.html        项目首页（模仿 portfolio.html 外观 + 项目信息 + 页面导航 + Canvas 动画）
│  ├─ portfolio.html    个人作品集（外观模仿来源，已复制到本项目）
│  ├─ database.html     数据库连接页（MySQL 连通性测试）
│  ├─ css/              样式文件
│  ├─ js/               脚本文件
│  ├─ fonts/            iconfont 图标、本地 Web 字体
│  ├─ images/           照片与图片资源（zyf_smart_home.jpg）
│  └─ media/            作品集图片资源（portrait、blog1-6）
├─ backend/             后端
│  ├─ zyf_app.js        Express 服务入口（端口 9903）
│  ├─ routes/           路由
│  ├─ controllers/      控制器
│  ├─ models/           数据模型（MySQL 连接池）
│  ├─ .env              数据库凭据（不提交到 Git）
│  ├─ zyf_interface.md  接口记录
│  └─ zyf_database.md   数据库建表与测试数据记录
├─ start.bat            一键启动后端并打开前端首页
├─ zyf_prompt.md        提示词记录
├─ AGENTS.md            项目规则
└─ readme.md            项目说明
```

## 本地运行

Windows 下直接双击根目录的 `start.bat`，脚本会自动启动后端并在浏览器打开前端首页。

也可以在命令行中启动：

```bash
cd backend
npm install
npm start
```

启动后访问 <http://localhost:9903>，前端页面由 Express 直接托管；接口统一以 `/api` 为前缀，例如 `GET /api/health`。

## 数据库配置

数据库使用 MySQL，凭据写入 `backend/.env`（该文件已加入 `.gitignore`）：

```
DB_USER=
DB_PASSWORD=
DB_HOST=localhost
DB_NAME=
```

## 记录文件

- `zyf_prompt.md`：提示词记录（追加写入）
- `backend/zyf_interface.md`：接口记录（追加写入）
- `backend/zyf_database.md`：数据库 SQL 记录（追加写入）
