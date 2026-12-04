# LLM 应用设计实验 · 课程知识库问答（RAG 方向）

903 张耀夫 · 《高级网页设计》课堂实践

## 一、项目简介

本项目是一个前后端分离的 LLM 应用：学生用自然语言提问课程相关问题，系统先在本课程知识库中做向量检索，再把命中的知识片段拼入提示词，由 `deepseek-ai/DeepSeek-V4-Flash` 生成带引用编号的回答。

- 应用方向：RAG 知识库检索增强生成
- 前端：原生 HTML / CSS / JavaScript，无框架、无 CDN
- 中间层：Node.js 24 + Express，端口 8903（学号后三位 903 前加 8）
- 大模型：硅基流动 `deepseek-ai/DeepSeek-V4-Flash`
- 向量模型：`BAAI/bge-m3`（1024 维）
- 数据层：MySQL 8.0

## 二、目录结构

```
llm-app/
├── backend/                 Express 中间层
│   ├── server.js            入口：跨域、静态托管、路由、统一错误处理
│   ├── lib/                 配置、数据库、模型调用、会话、RAG
│   ├── routes/              ai / sessions / kb 三组接口
│   ├── sql/schema.sql       建表脚本
│   ├── init_db.js           初始化数据库与数据表
│   ├── seed_kb.js           批量导入 knowledge 目录文档
│   ├── .env                 密钥与数据库配置（不提交）
│   ├── .env.example         配置模板
│   ├── yuan_interface.md    接口文档
│   └── yuan_database.md     数据库文档（建表 SQL + 测试数据）
├── frontend/                原生前端
│   ├── index.html           项目首页
│   ├── chat.html            AI 聊天页
│   ├── kb.html              知识库管理页
│   ├── css/zyf_style.css    共享样式
│   └── js/zyf_markdown.js   自研 Markdown 渲染器
├── knowledge/               课程知识库原始文档（6 篇 Markdown）
├── yuanlei_prompt.md        提示词记录
├── package.json
└── README.md
```

## 三、启动步骤

1. 安装依赖（在 `llm-app` 目录下）：

```bash
npm install
```

2. 初始化数据库（需本机 MySQL 8.0，账号密码写在 `backend/.env`）：

```bash
npm run initdb
```

3. 导入知识库文档（首次执行，会把 `knowledge/` 下 6 篇文档切分、向量化并入库）：

```bash
npm run seed
```

4. 启动服务：

```bash
npm start
```

5. 浏览器访问：

```
http://localhost:8903/
```

## 四、功能清单

### 聊天页 `/chat.html`

- 多轮对话，历史消息写入 MySQL，刷新后自动恢复上次会话
- RAG 检索：Top-4 知识片段拼入 system 提示词，回答带 [1][2] 引用编号，气泡下方展示来源与相似度
- Markdown 渲染：标题、列表、代码块、表格、引用，自研解析器，无第三方库
- 发送中显示打字动画，可点击「停止」通过 AbortController 中断
- 会话侧边栏：新建、双击重命名、删除、按更新时间排序
- 上下文压缩：消息超过 14 条时，把较早对话摘要写入 `zyf_session.summary`，只保留最近 8 条原文
- 控制台输出发给大模型与收到大模型的完整数据

### 知识库页 `/kb.html`

- 点击或拖拽上传 TXT / Markdown / PDF，单文件限 5 MB
- 服务端解析 → 按约 360 字切块（重叠 60 字）→ bge-m3 向量化 → 写入 MySQL
- 文档列表展示类型、大小、分块数、状态、上传时间，可删除（分块级联删除）
- 检索测试：输入问题直接查看命中片段与相似度分数，低于 0.32 的片段被丢弃

## 五、接口一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/health | 健康检查（数据库 + 模型） |
| POST | /api/ai/chat | 对话（含 RAG 检索、上下文压缩） |
| GET | /api/sessions | 会话列表 |
| POST | /api/sessions | 新建会话 |
| PATCH | /api/sessions/:id | 重命名会话 |
| DELETE | /api/sessions/:id | 删除会话 |
| GET | /api/sessions/:id/messages | 历史消息 |
| POST | /api/kb/upload | 上传并解析入库 |
| GET | /api/kb/docs | 文档列表与统计 |
| DELETE | /api/kb/docs/:id | 删除文档 |
| POST | /api/kb/search | 检索测试 |

所有接口统一返回 `{ code, msg, data }`，`code` 为 0 表示成功。

## 六、测试用例

| 编号 | 场景 | 预期 |
|---|---|---|
| 1 | 正常提问「flex:1 是什么意思」 | 回答引用 CSS 文档，附 [1] 编号与来源标签 |
| 2 | 输入为空点击发送 | 不发送，无请求 |
| 3 | 输入超过 1000 字 | 返回 code 4002 提示消息过长 |
| 4 | 点击「停止」 | 前端提示已停止生成，控制台记录 AbortError |
| 5 | 新建会话后提问 | 生成新会话，标题取问题前 24 字 |
| 6 | 重命名会话 | 侧边栏与顶部标题同步更新 |
| 7 | 删除会话 | 会话与消息一并删除，列表刷新 |
| 8 | 上传 md 文件 | 返回分块数，文档列表出现新记录 |
| 9 | 上传 exe 文件 | 返回 4006，提示仅支持 txt/md/pdf |
| 10 | 连续对话 8 轮以上 | 消息超过 14 条触发压缩，提示已压缩条数 |
| 11 | 知识库为空时提问 | 回答说明知识库无直接依据，给出通用建议 |
| 12 | 刷新页面 | 恢复上次会话与历史消息 |

## 七、安全说明

- API Key 只存在于 `backend/.env`，前端代码与 Git 记录中均无密钥
- `.env` 已加入 `.gitignore`
- 上传限制类型与大小，文件仅在内存中解析，不落磁盘
- 前端所有用户内容以 `textContent` 或转义后渲染，防止 XSS
