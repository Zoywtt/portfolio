<!-- 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash -->

# 鸿蒙智能家居嵌入式介绍

- **学号**：24001010903
- **姓名**：张耀夫
- **项目名称**：鸿蒙智能家居嵌入式介绍
- **项目类别**：自选 / 模仿

## 项目简介

本项目是《高级网页设计》课程的实践项目。前端使用原生 HTML、CSS、JavaScript 实现，除课程允许的 ECharts（已放到 `frontend/js/` 本地加载）外不使用第三方库和 CDN；后端使用 Node.js + Express 提供 RESTful 接口并托管前端静态资源；数据库使用 MySQL。项目包含 9 个前台页面和 1 个后台管理页面，支持品类列表与详情、评价提交、注册登录、个人中心、后台三实体增删改查与仪表盘统计。

## 页面清单

| 页面 | 文件 | 说明 |
| --- | --- | --- |
| 项目首页 | `index.html` | 项目信息、页面导航、Canvas 粒子背景、主题切换 |
| 项目详情 | `portfolio.html` | 作品集风格的项目介绍与演示视频 |
| 数据库连接 | `database.html` | MySQL 连通性测试 |
| 数据查询 | `analytics.html` | 品类玫瑰图、安斯库姆四重奏、评价搜索、AI 助手 |
| 品类列表 | `list.html` | 8 个品类卡片、汇总统计、关键词筛选 |
| 品类详情 | `detail.html?id=` | 月度趋势、评分分布、评价分页与提交 |
| 登录 | `login.html` | 演示账号 / 管理员一键填充、JWT 登录 |
| 注册 | `register.html` | 创建账号并自动登录 |
| 个人中心 | `profile.html` | 资料修改、密码修改、我的评价 |
| 后台管理 | `admin.html` | 仪表盘、品类 / 评价 / 用户三实体 CRUD、搜索、分页 |

> `detail.html` 为详情页，不在首页卡片中重复列出。

## 目录结构

```
903zyf_html/
├─ frontend/                前端
│  ├─ index.html            项目首页
│  ├─ portfolio.html        项目详情 / 作品集
│  ├─ database.html         数据库连接页
│  ├─ analytics.html        数据查询与 AI 助手
│  ├─ list.html             品类列表
│  ├─ detail.html           品类详情
│  ├─ login.html            登录
│  ├─ register.html         注册
│  ├─ profile.html          个人中心
│  ├─ admin.html            后台管理
│  ├─ css/                  样式（zyf_style / zyf_pages / zyf_analytics / zyf_admin）
│  ├─ js/                   脚本（zyf_auth / zyf_list / zyf_detail / zyf_login / zyf_admin 等）
│  ├─ fonts/                iconfont 图标与本地 Web 字体
│  ├─ images/               图片资源
│  └─ media/                作品集图片与媒体资源
├─ backend/                 后端
│  ├─ zyf_app.js            Express 服务入口（端口 9903）
│  ├─ routes/               路由
│  ├─ controllers/          控制器（含 zyf_adminController.js）
│  ├─ models/               MySQL 连接池
│  ├─ .env                  数据库凭据（不提交到 Git）
│  ├─ zyf_interface.md      接口记录（开发版）
│  └─ zyf_database.md       数据库 SQL 记录（开发版）
├─ screenshots/             报告截图
├─ 24001010903-张耀夫-prompt.md      提示词记录（提交版）
├─ 24001010903-张耀夫-interface.md   接口记录（提交版，与 backend 同步）
├─ 24001010903-张耀夫-database.md    数据库 SQL 记录（提交版，与 backend 同步）
├─ zyf_test.md              测试记录与问题修复记录
├─ start.bat                一键启动后端并打开前端首页
├─ AGENTS.md                项目规则
└─ readme.md                项目说明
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

## 演示账号

| 角色 | 用户名 | 密码 | 说明 |
| --- | --- | --- | --- |
| 普通用户 | `demo` | `123456` | 个人中心、评价提交 |
| 管理员 | `zhangyaofu` | `123456` | 后台管理、三实体 CRUD |

登录页提供“一键填充”和“填充管理员”按钮。管理员登录后自动进入 `admin.html`。

## 数据库配置

数据库使用 MySQL，凭据写入 `backend/.env`（该文件已加入 `.gitignore`）：

```
DB_USER=
DB_PASSWORD=
DB_HOST=localhost
DB_NAME=zyf_smart_home
JWT_SECRET=
```

建表与测试数据见 `24001010903-张耀夫-database.md`，仅凭该文件即可在新机器上重建数据库。

## 记录文件

- `24001010903-张耀夫-prompt.md`：提示词记录（提交版，追加写入）
- `24001010903-张耀夫-interface.md`：接口记录（提交版）
- `24001010903-张耀夫-database.md`：数据库 SQL 记录（提交版）
- `backend/zyf_interface.md`、`backend/zyf_database.md`：开发过程中的同步副本
- `zyf_test.md`：接口测试、页面测试、兼容性测试与问题修复记录

## 提交打包

压缩源码包时排除 `backend/.env`、`node_modules/` 和 `~$` 开头的 Word 临时文件；`.gitignore` 已忽略这些路径。`backend/.env` 仅保留在本地用于运行，内含数据库口令与 LLM API Key，不得打包或提交。

## 发布方式

本项目采用指导书“项目发布（二选一）”中的 Git 发布方式：

- GitHub：<https://github.com/Zoywtt/portfolio>
- Gitee：<https://gitee.com/Zhang_yao_fu/advanced-web-design>
- GitHub Pages（静态前端）：<https://zoywtt.github.io/portfolio/>

后端与 MySQL 按课程要求在本地 `9903` 端口运行；GitHub Pages 为静态预览，数据页面需本地启动后端后使用。
