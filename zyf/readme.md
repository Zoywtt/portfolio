# 科技新闻速览系统

- 学号：903
- 姓名：zyf

## 项目简介

基于原生 HTML / CSS / JavaScript + Node.js(Express) + MySQL 的科技新闻速览系统。前端通过后端接口读取数据库中的科技新闻数据，并提供数据库连接自检页面。

- 项目类别：自选
- 后端端口：8903
- 接口前缀：`/api`
- 数据库：MySQL，库名 `zyf_news_db`，主表 `zyf_news`

## 目录结构

```
zyf/
├─ frontend/                前端（原生 HTML / CSS / JS，无任何第三方库、CDN）
│  ├─ index.html            首页（个人信息 + 页面导航 + Canvas 粒子背景动画）
│  ├─ news.html             科技新闻列表页（展示后端接口链接与数据内容）
│  ├─ database.html         数据库连接测试页
│  ├─ css/                  样式文件
│  ├─ js/                   脚本文件
│  ├─ fonts/                iconfont 图标文件（如有）
│  └─ images/               图片资源
├─ backend/                 后端（Node.js + Express，RESTful + MVC）
│  ├─ app.js                服务入口，跨域 + 静态托管 + 路由挂载
│  ├─ config/               数据库连接池配置
│  ├─ models/               数据模型
│  ├─ controllers/          控制器
│  ├─ routes/               路由
│  ├─ sql/                  数据库初始化脚本
│  ├─ .env                  数据库凭据（不纳入版本管理）
│  └─ zyf903_interface.md   接口文档
├─ 启动后端.bat              一键启动后端服务
├─ AGENTS.md                项目开发规范
└─ zyf903_prompt.md         提示词记录
```

## 运行步骤

1. 确保本机已安装 Node.js 与 MySQL，且 MySQL 服务已启动。
2. 在 `backend/` 下创建 `.env`（可复制 `.env.example`），填写 `DB_USER`、`DB_PASSWORD`、`DB_HOST`、`DB_NAME`。
3. 首次运行需初始化数据库：执行 `backend/sql/zyf_init.sql`，或按 `backend/zyf903_database.md` 中的 SQL 按顺序执行。
4. 安装依赖：`cd backend && npm i`（优先 `cnpm i`，失败或超时再用 `npm i`）。
5. 启动服务：双击项目根目录的 `启动后端.bat`，或在 `backend/` 下执行 `npm start`。
6. 浏览器访问：http://localhost:8903

## 接口一览

| 接口路径 | 方法 | 说明 |
| --- | --- | --- |
| `/api/zyf_news` | GET | 新闻列表，支持 `zyf_keyword`、`zyf_category` 参数 |
| `/api/zyf_news/:zyf_id` | GET | 新闻详情 |
| `/api/zyf_news/categories` | GET | 新闻分类列表 |
| `/api/zyf_db/test` | POST | 数据库连接测试 |

统一响应格式：

```json
{ "code": 0, "msg": "操作成功", "data": {} }
```
