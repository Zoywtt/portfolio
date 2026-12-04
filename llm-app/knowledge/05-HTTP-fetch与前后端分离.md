# HTTP、fetch 与前后端分离

## HTTP 基础

HTTP 是请求-响应式协议。请求由方法、路径、请求头、请求体组成；响应由状态码、响应头、响应体组成。

常用方法语义：GET 查询、POST 新建或提交、PUT 整体更新、PATCH 局部更新、DELETE 删除。GET 请求不应修改服务端数据，且参数放在 URL 中；POST 的数据放在请求体里。

常见状态码：200 成功、201 已创建、204 无内容、400 参数错误、401 未认证、403 无权限、404 资源不存在、429 请求过于频繁、500 服务器内部错误。

`Content-Type: application/json` 表示请求体是 JSON；上传文件必须使用 `multipart/form-data`，并让浏览器自动生成 boundary，不能手动设置该请求头。

## 前后端分离与跨域

前后端分离指前端只负责页面与交互，后端只提供接口，二者通过 HTTP 通信。浏览器出于同源策略限制，协议、域名、端口任一不同即为跨域。跨域请求默认被拦截，需要在服务端返回 CORS 响应头，例如 `Access-Control-Allow-Origin: *`。

涉及自定义请求头（如 Authorization）或 JSON 请求体时，浏览器会先发 `OPTIONS` 预检请求，服务端必须正确响应预检，否则真实请求不会发出。

## Express 中间层

Node.js 配合 Express 可以快速搭建中间层，典型结构是：`server.js` 作为入口，`routes/` 放接口路由，`lib/` 放公共能力，`.env` 保存密钥。

关键中间件：

```javascript
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "..", "frontend")));
```

`express.static` 让后端同时托管前端页面，访问 `http://localhost:端口/chat.html` 即可打开页面，避免 `file://` 打开时的跨域与本地文件读取限制。

中间层的价值有三点：隐藏 API Key，密钥只存在服务端 `.env`；统一处理跨域、超时、错误码与日志；对请求做校验与限流，保护上游模型服务。

## 统一响应格式

接口统一返回 `{ code, msg, data }`：`code` 为 0 表示成功，非 0 表示业务失败。前端先判断 `code`，再取 `data`，错误时展示 `msg`。这种约定让所有接口的错误处理逻辑一致。

## fetch 实践

```javascript
const zyf_resp = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId: 1, message: "你好" })
});
const zyf_json = await zyf_resp.json();
if (zyf_json.code !== 0) { throw new Error(zyf_json.msg); }
```

注意 `fetch` 不会因 4xx/5xx 自动抛错，必须检查 `response.ok`，并结合业务 `code` 双重判断。

## 流式输出

需要逐字显示时使用 SSE：服务端设置 `Content-Type: text/event-stream`，每个增量以 `data: {...}\n\n` 推送并 `flush`；前端用 `response.body.getReader()` 读取并逐块解析。相比轮询，SSE 单向、基于 HTTP、实现简单，适合大模型增量输出。

## 安全要点

密钥不得出现在前端代码与 Git 历史中，`.env` 必须写入 `.gitignore`；上传接口要限制文件类型与大小；所有用户输入在拼接进 HTML 前要转义；对外接口应加频率限制，避免额度被刷。
