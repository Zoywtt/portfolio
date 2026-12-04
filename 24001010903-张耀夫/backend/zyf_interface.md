<!-- 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash -->

# 接口记录（追加写入，禁止覆盖历史内容）

## GET /api/health

- 接口路径：`/api/health`
- HTTP 方法：`GET`
- 请求参数：无
- 响应格式：

```json
{
  "code": 0,
  "msg": "服务运行正常",
  "data": {
    "status": "running",
    "time": "2026-11-30T08:00:00.000Z"
  }
}
```

- 修改时间：2026-11-30 15:58:14

## GET /api/database/defaults

- 接口路径：`/api/database/defaults`
- HTTP 方法：`GET`
- 请求参数：无
- 响应格式：

```json
{
  "code": 0,
  "msg": "获取默认数据库配置成功",
  "data": {
    "user": "root",
    "password": "<从 .env 读取，不在文档中明文记录>",
    "host": "localhost",
    "port": 3306
  }
}
```

- 修改时间：2026-11-30 16:20:01

## POST /api/database/connect

- 接口路径：`/api/database/connect`
- HTTP 方法：`POST`
- 请求参数（JSON）：

```json
{
  "user": "root",
  "password": "<数据库密码>"
}
```

- 成功响应：

```json
{
  "code": 0,
  "msg": "数据库连接成功",
  "data": {
    "version": "8.0.40",
    "connectionId": 12,
    "cost": 35
  }
}
```

- 失败响应：

```json
{
  "code": 1,
  "msg": "数据库连接失败：用户名或密码错误，请检查后重试",
  "data": {
    "errorCode": "ER_ACCESS_DENIED_ERROR"
  }
}
```

- 修改时间：2026-11-30 16:20:01
## GET /api/analytics/rose

- 接口路径：`/api/analytics/rose`
- HTTP 方法：`GET`
- 请求参数：无
- 响应格式：

```json
{
  "code": 0,
  "msg": "获取品类使用分布成功",
  "data": {
    "totalTimes": 160001,
    "categories": [
      {
        "id": 1,
        "name": "智能照明",
        "value": 24740,
        "records": 12445,
        "users": 2000,
        "launchMonth": 1,
        "reviewCount": 3308,
        "avgRating": 3.24,
        "avgReputation": 6.13
      }
    ]
  }
}
```

- 修改时间：2026-12-04 09:33:19

## GET /api/analytics/anscombe

- 接口路径：`/api/analytics/anscombe`
- HTTP 方法：`GET`
- 请求参数：无
- 响应格式：

```json
{
  "code": 0,
  "msg": "获取安斯库姆四重奏成功",
  "data": {
    "datasets": [
      {
        "name": "I",
        "points": [[10.0, 8.04], [8.0, 6.95], [13.0, 7.58]]
      }
    ]
  }
}
```

- 修改时间：2026-12-04 09:33:19

## GET /api/analytics/reviews

- 接口路径：`/api/analytics/reviews`
- HTTP 方法：`GET`
- 请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| keyword | string | 否 | 评价关键词，最长 60 字，同时匹配评价内容与品类名称 |
| sentiment | string | 否 | `all` 全部 / `good` 好评（4-5 星）/ `bad` 差评（1-2 星），默认 `all` |
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页条数，默认 9，最大 20 |

- 请求示例：`/api/analytics/reviews?keyword=联动&sentiment=good&page=1&pageSize=9`
- 响应格式：

```json
{
  "code": 0,
  "msg": "查询评价成功",
  "data": {
    "total": 5527,
    "page": 1,
    "pageSize": 9,
    "keyword": "联动",
    "sentiment": "good",
    "list": [
      {
        "id": 19979,
        "userId": 1644,
        "user": "用户1644",
        "category": "智能影音",
        "rating": 4,
        "reputation": 7.8,
        "date": "2026-12-28",
        "content": "体验不错，智能影音的联动比之前顺畅多了。"
      }
    ]
  }
}
```

- 修改时间：2026-12-04 09:33:19

---

## POST /api/assistant/chat

- 接口路径：`/api/assistant/chat`
- HTTP 方法：`POST`
- 请求格式：`application/json`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| message | string | 是 | 用户问题，最长 500 字 |
| history | array | 否 | 最近对话，最多 8 条，元素为 `{ role: "user"|"assistant", content: string }` |

- 请求示例：

```json
{
  "message": "8 个品类中哪个使用次数最多？",
  "history": [
    { "role": "user", "content": "这个项目是什么？" },
    { "role": "assistant", "content": "这是一个鸿蒙智能家居嵌入式介绍项目。" }
  ]
}
```

- 响应格式：

```json
{
  "code": 0,
  "msg": "回答成功",
  "data": {
    "reply": "根据 zyf_smart_home 的统计，智能安防全年使用 25,929 次，在 8 个品类中最多。",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "usage": {
      "prompt_tokens": 2180,
      "completion_tokens": 160,
      "total_tokens": 2340
    }
  }
}
```

- 说明：后端从 `.env` 读取 `LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`，API Key 不会返回前端；系统提示词包含项目说明与数据库实时统计摘要。
- 修改时间：2026-12-04 14:36:28

---
