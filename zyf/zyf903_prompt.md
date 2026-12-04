# zyf903 提示词记录

> 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}

## 2026-11-09 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
在当前项目根目录创建 AGENTS.md，写入以下规则。

## 项目结构与技术栈
- 前端：frontend/ 目录
  - 原生 HTML、CSS、JavaScript，禁止使用任何第三方库、框架、CDN 链接
  - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
    fonts/ 存放 iconfont 图标文件（如果有）
- 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，
  所有接口以 /api/ 为前缀，端口固定为 8903（你的学号后3位），
  并以 express.static 托管 frontend/ 目录
  后端支持所有跨域访问。
- 后端依赖安装：优先 cnpm i 包名；失败或超时则使用 npm i 包名
- 数据库：  MySQL （用户名root、密码：20051126Zyf*）
- 数据库凭据写入 backend/.env（变量名：DB_USER、DB_PASSWORD、
  DB_HOST、DB_NAME），不得出现在代码或 AGENTS.md 中；
  .env 同时加入 .gitignore
- 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据

## 命名与注释
- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）
  一律以 zyf_ 开头
- 每个文件头部包含注释块：
  姓名：【需修改：zyf】 | 学号：【需修改：903】 |
  时间：yyyy-mm-dd | 大模型：{DeepSeek-4.1-Flash}

## 记录文件（一律追加写入，禁止覆盖已有内容）
- zyf903_prompt.md（项目根目录）：每次向 AI 发出开发指令后，
  追加记录：时间 | 提示词全文 | 大模型名称
- backend/zyf903_interface.md：每次创建或修改接口后，追加：
  接口路径 | HTTP 方法 | 请求参数（含示例）|
  响应格式（含 JSON 示例）| 修改时间
- backend/zyf903_database.md：每次建表、改表或插入数据后，
  按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），
  要求仅凭此文件即可在新机器上完整重建数据库
- 统一 JSON 响应格式：{ "code": 0, "msg": "提示信息", "data": {...} }，
  code=0 表示成功，非 0 表示失败
## 前端约定
- 服务器返回的数据和错误信息输出到浏览器控制台（console.log /
  console.error）；
- 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；
  文件名包含 detail 的页面除外
```

---

## 2026-11-09 10:20 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
请初始化本项目：
1、 git init +.gitignore （排除node_modules、.env）+首次提交
2、按AGENTS.md 规则创建前后端目录骨架、安装依赖、
3、创建前端首页index.html，包括姓名**、学号**、项目名称、项目类别（自选、模仿），所有完成的html页面的超
链接。有canvas背景动画。主体是页面链接导航。页面美观。
44、创建readme.md，在根目录下，包括学号、姓名。
（三）运行和查看项目。
创建运行后台的bat文件，在根目录下。
（四）测试数据库链接（mysql数据库需要，sqllite不需要）。
创建database.html页面，输入用户名，密码，链接数据库，数据库使用mysql，成功和错误都有提示，默认用户名
root，密码root。
(五）完成科技新闻列表页面，新闻的数据存在数据库表里。网页显示后端接口链接和数据内容。
第1行,第1列100%|Windows (CRLF) UTF-B
```

---

## 2026-11-09 15:55 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
好的，加上这个兜底提示
```

补充上下文：新闻页使用 file:/// 直接打开导致接口请求失败（Failed to fetch），需在 news.html、database.html 中检测 file:// 协议并给出提示。

---

## 2026-11-09 16:20 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
能按照"C:\Users\64020\OneDrive\Desktop\h\works\portfolio.html"重新生成吗
```

补充上下文：参照该作品集的暗色工业/终端视觉风格，重做 frontend 下三个页面的 HTML 与 CSS，保持原生实现、zyf_ 命名与原有功能不变。

---

## 2026-11-09 16:40 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
)完成图文列表，图片可以使用网络图片或创建图片，创建一个新的表。
```

补充上下文：新建 MySQL 表 zyf_gallery 并插入 8 条图文数据，图片本地生成后存放于 frontend/images/，新增 /api/zyf_gallery 接口与 gallery.html 图文列表页。

---

## 2026-11-09 17:05 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
新闻列表新增链接跳转
```

补充上下文：新闻列表卡片改为可点击链接，跳转至 news_detail.html?zyf_id=编号，详情页调用 /api/zyf_news/:zyf_id 渲染标题、摘要与正文。

---

## 2026-11-09 17:20 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
在项目启动部分新增显示服务地址，首页，关闭服务等提示部分
```

补充上下文：后端启动时输出服务地址、首页与各页面地址、接口地址、打开方式与关闭服务提示，并监听 SIGINT 输出关闭提示；启动 bat 同步打印同样的信息。

---

## 2026-11-09 17:40 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
点开启动后端脚本后马上就关闭是什么情况
```

补充上下文：排查双击启动 bat 闪退问题，原因为 8903 端口被已运行服务占用且 bat 为 LF 换行导致 cmd 解析异常；修复为 CRLF 无 BOM 并增加端口占用检测分支。

---

## 2026-11-09 18:00 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
现在点击启动后端脚本显示如图，我的期望是先显示后端服务部分，若是启动成功显示已启动部分，只显示一个页面看起来能整洁一些。在代码默认的mysql密码部分修改为20051126Zyf*
```

补充上下文：启动脚本改为同一窗口前台运行 node，先显示后端服务信息，再由后端输出已启动横幅与关闭提示；database.html 与重置逻辑的默认 MySQL 密码改为真实密码。

---

## 2026-11-23 16:20 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
在 zyf 这个项目里完成一个「AI 新闻列表」功能，服务器端用 Supabase。

硬性边界：
- 只修改 zyf/frontend 目录下的内容；zyf/backend 只能读，绝对不要改。
- 先阅读 zyf/AGENTS.md 与 zyf/readme.md，遵守该项目的命名与代码规范；提示词记录写入该项目规定的位置。
- frontend 里已有 news.html、news_detail.html、css/、js/，在现有页面结构和风格基础上改造，不要另起一套与之冲突的样式。

功能要求：
1. 用 Supabase MCP 在项目里建表存放 AI 新闻（字段自定，至少覆盖标题、摘要、正文或详情、来源、分类、封面图、发布时间、原文链接等），并写入 20 条有业务意义的 AI 新闻模拟数据，分类和发布时间要分散开，不要凑数。
2. 列表页展示新闻，支持按分类筛选或关键字搜索，分页或加载更多二选一；详情页展示单条新闻完整内容。数据全部来自 Supabase，不允许前端写死。
3. 表要开启 RLS，并提供匿名只读策略，前端用项目的公开 anon key 直连，保证别人拿到 key 也只能读不能改。
4. 页面用到的 CDN 资源（样式框架、图标、字体、图表等）全部下载到本地目录后在页面里本地引用，不保留任何外链。
5. 在 zyf/database.md 写清数据库信息：项目 ref 与 URL、anon key、表名与字段结构、索引、RLS 策略、可用的查询示例，以及建表与灌数据的执行记录。

完成后告诉我：表名与字段、20 条数据的分类分布、前端页面路径与访问方式、本地化保存了哪些 CDN 文件、RLS 与鉴权实际验证结果、database.md 的位置。若建表、写入或前端连库任何一步失败，说明具体报错，不要假称成功。
```

补充上下文：新建 Supabase 表 zyf_ai_news 存放 AI 新闻，开启 RLS 并只保留匿名只读策略；改造 news.html / news_detail.html 为直连 Supabase REST 接口的 AI 新闻列表与详情页；所需 CDN 资源本地化保存到 frontend/vendor；数据库说明写入 zyf/database.md。

---

## 2026-11-26 10:10 | 大模型：DeepSeek-4.1-Flash

提示词全文：

```text
在 zyf 项目里新增一个基于 Supabase 的 AI 聊天网页（同项目 ref iohewpciwjokgiscicvq），要求如下。

核心要求：
1. 对 LLM 的调用必须放在 Supabase Edge Function 里执行，前端不能直接请求 LLM 服务商、不能出现任何 API key。
2. LLM 的 API key 作为 Edge Function 的环境变量/secret 保存，不进前端代码、不进仓库、不写进 database.md 正文（如需提及只写“已在 secret 中配置”）。用户说之前发过这个 key，请先在本机已有配置里找（例如 llm-app 后端的环境变量或 .env 文件），找到就直接用；确实找不到再回报，不要瞎猜或编造。
3. 聊天页面放在 frontend 目录，沿用该项目现有页面的风格与规范（先读 zyf/AGENTS.md）；纯前端实现，不发散改其他目录。
4. 会话与消息存到 Supabase 表（例如会话表 + 消息表），字段与表命名按项目 zyf_ 前缀规范；开启 RLS，保证匿名/普通用户无法越权读写他人数据。
5. 交互上至少要有：发送消息、显示历史对话、加载中状态、错误提示（接口失败、限流、key 失效都要有可读反馈），刷新后历史仍在。
6. 页面用到的 CDN 资源一律下载到本地引用，不保留外链。
7. 数据库层面的改动记录到 zyf/database.md（新表结构、RLS、函数调用方式、示例），提示词按规范追加到 zyf903_prompt.md。

已知情况：Supabase MCP 已认证可用，项目级接口正常，组织级无权限；Edge Function 的 secret 可能无法通过 MCP 写入，如果确实写不进去，不要卡死也不要假装成功——改用可行的方式（CLI 或 Management API），并把需要用户手动操作的具体步骤列清楚后回报。

完成后告诉我：聊天页路径与访问方式、Edge Function 名称与调用方式、新建了哪些表及 RLS 策略、key 的存放位置与验证方式（确认前端包体里搜不到 key）、实际跑通的一次对话结果。任何一步失败请给出真实报错。
```

补充上下文：新增 frontend/ai_chat.html 聊天页；Supabase Edge Function 命名为 zyf_ai_chat，负责访客账号签发、消息落库与硅基流动大模型调用；新建 zyf_chat_sessions、zyf_chat_messages、zyf_ai_config 三张表并按 zyf_user_id 做 RLS 隔离；LLM 密钥不入前端与仓库。
