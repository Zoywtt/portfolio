# 接口文档（yuan_interface）

903 张耀夫 · 2026-11-12 · 服务地址 `http://localhost:8903`

## 一、通用约定

- 协议：HTTP / JSON，UTF-8
- 统一响应结构：

```json
{ "code": 0, "msg": "ok", "data": {} }
```

`code` 为 0 表示成功，非 0 为业务或系统错误，错误信息见 `msg`。

| code | 含义 |
|---|---|
| 0 | 成功 |
| 4001 | 消息为空 |
| 4002 | 消息超过 1000 字 |
| 4003 / 4004 | 会话 ID 或标题不合法 |
| 4005 | 会话不存在 |
| 4006 / 4007 | 未接收到文件 / 文件内容为空 |
| 4008 | 文档 ID 不合法 |
| 4009 | 检索内容为空 |
| 5001 | 大模型调用失败 |
| 5002 ~ 5006 | 会话相关数据库错误 |
| 5007 ~ 5010 | 知识库相关错误 |
| 5011 | 数据库连接失败 |

## 二、健康检查

### GET /api/health

响应：

```json
{ "code": 0, "msg": "ok", "data": { "db": true, "model": "deepseek-ai/DeepSeek-V4-Flash" } }
```

## 三、对话接口

### POST /api/ai/chat

请求体：

```json
{ "sessionId": 1, "message": "flex:1 是什么意思" }
```

- `sessionId` 可省略，省略时自动新建会话
- `message` 必填，最长 1000 字

处理流程：用户消息落库 → 上下文压缩判断 → bge-m3 向量化并检索 Top-4 → 拼接 system 提示词 → 调用大模型 → 回复落库。

响应 `data`：

```json
{
  "sessionId": 1,
  "answer": "根据知识库…… [1]",
  "sources": [
    { "no": 1, "fileName": "02-CSS3布局与响应式设计.md", "chunkIndex": 1, "score": 0.6633, "preview": "……" }
  ],
  "usage": { "prompt_tokens": 850, "completion_tokens": 311, "total_tokens": 1161 },
  "compressed": 0,
  "elapsed": 7428
}
```

字段说明：`compressed` 为本次压缩掉的消息条数，`elapsed` 为总耗时（毫秒）。

## 四、会话管理

### GET /api/sessions

响应 `data` 为数组：

```json
[{ "session_id": 1, "title": "CSS 里 flex:1 是什么意思？", "message_count": 4, "created_at": "2026-11-12 08:20:11", "updated_at": "2026-11-12 08:21:03" }]
```

### POST /api/sessions

请求：`{ "title": "新会话" }` → 响应 `data`：`{ "sessionId": 7, "title": "新会话" }`

### PATCH /api/sessions/:id

请求：`{ "title": "新标题" }` → 响应 `data`：`{ "sessionId": 7, "title": "新标题" }`

### DELETE /api/sessions/:id

响应 `data`：`{ "sessionId": 7 }`，消息随外键 `ON DELETE CASCADE` 一并删除。

### GET /api/sessions/:id/messages

响应 `data`：

```json
{
  "session": { "session_id": 1, "title": "……", "summary": null },
  "messages": [
    { "message_id": 1, "role": "user", "content": "……", "prompt_tokens": 0, "completion_tokens": 0, "created_at": "2026-11-12 08:20:11" }
  ]
}
```

## 五、知识库管理

### POST /api/kb/upload

`multipart/form-data`，字段名 `file`，支持 `.txt` / `.md` / `.pdf`，最大 5 MB。

响应 `data`：

```json
{ "docId": 7, "fileName": "07-性能优化.md", "chunkCount": 6, "fileSize": 3120 }
```

失败场景：类型不支持返回 4006；解析后内容为空返回 4007；向量化失败返回 5007，并把文档状态置为 `failed`。

### GET /api/kb/docs

响应 `data`：

```json
{
  "docs": [{ "doc_id": 1, "file_name": "01-HTML5与语义化结构.md", "file_type": "md", "file_size": 3015, "chunk_count": 5, "status": "ready", "created_at": "2026-11-12 08:26:00" }],
  "stats": { "doc_count": 6, "chunk_count": 39, "total_size": 18000 }
}
```

### DELETE /api/kb/docs/:id

响应 `data`：`{ "docId": 3 }`，分块随外键级联删除，同时清理服务端检索缓存。

### POST /api/kb/search

请求：`{ "query": "flex:1 是什么意思" }`

响应 `data` 为数组，按相似度降序，仅返回 `score >= 0.32` 的片段：

```json
[{ "docId": 2, "fileName": "02-CSS3布局与响应式设计.md", "chunkIndex": 1, "score": 0.6055, "content": "……" }]
```

## 六、商业评论情感分类

### POST /api/review/classify

前端只需上传评论原文，模型地址、模型名与 API Key 全部由后端从 `.env` 读取，浏览器拿不到密钥。

请求：

```json
{ "text": "菜品分量足，配送也快，下次还会再来。" }
```

响应 `data`：

```json
{
  "label": "好评",
  "confidence": 0.96,
  "reason": "正面评价口味与配送速度",
  "usage": { "prompt_tokens": 210, "completion_tokens": 32, "total_tokens": 242 }
}
```

字段约定：

| 字段 | 类型 | 说明 |
|---|---|---|
| label | string | 仅「好评 / 中评 / 差评」三者之一，模型返回非法值时后端兜底为「中评」 |
| confidence | number | 0.01 ~ 0.99 的置信度 |
| reason | string | 20 字以内的判断依据 |
| usage | object | 本次调用的 Token 用量 |

错误码：`4001` 评论为空、`4002` 单条超过 500 字、`5012` 大模型调用失败。

服务端终端会打印 `[发送给大模型]` 的完整请求体（含 `model`、`messages`、`temperature`、`max_tokens`）与 `[接收自大模型]` 的完整响应（含 `choices`、`usage`），可直接用于实验报告截图。

## 七、调试与留证

服务端在终端打印：

- 每次请求的方法与路径
- `[发送给大模型]` 完整 messages JSON
- `[接收自大模型]` 回复全文与 `[Token 用量]`
- `[上下文压缩]`、`[知识库上传]`、`[向量化]` 等关键节点日志

前端在浏览器控制台打印：

- `[发送给大模型]` 请求体
- `[接收自大模型]` 完整响应与命中片段
- `[请求失败]` / `[请求已中断]` 等异常信息
