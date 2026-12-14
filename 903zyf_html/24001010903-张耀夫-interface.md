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

## 2026-12-04 17:56:30 新增账号认证、品类与评价接口

- **使用模型**：DeepSeek-V4.1-Flash
- **认证方式**：登录 / 注册成功后返回 HS256 JWT（有效期 7 天），需要登录的接口在请求头携带 `Authorization: Bearer <token>`。
- **统一响应**：`{ "code": 0, "msg": "提示信息", "data": {...} }`，`code=0` 成功，非 0 失败；未登录或令牌失效返回 `code=401`。

### 1. 用户注册

- 接口路径：`/api/auth/register`
- HTTP 方法：`POST`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | string | 是 | 3-20 位字母、数字或下划线，唯一 |
| password | string | 是 | 6-32 位 |
| nickname | string | 是 | 1-20 个字符，用于评价展示 |
| city | string | 否 | 默认「杭州」 |
| houseType | string | 否 | 小户型 / 两居室 / 三居室 / 复式 / 别墅，默认两居室 |

- 请求示例：

```json
{
  "username": "zhangsan",
  "password": "123456",
  "nickname": "张三",
  "city": "杭州",
  "houseType": "三居室"
}
```

- 响应示例：

```json
{
  "code": 0,
  "msg": "注册成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "accountId": 10,
      "userId": 2009,
      "username": "zhangsan",
      "role": "user",
      "nickname": "张三",
      "city": "杭州",
      "houseType": "三居室",
      "registerDate": "2026-12-04"
    }
  }
}
```

- 说明：注册时在事务中同时写入 `zyf_home_user`（用户档案）与 `zyf_account`（登录账号），密码使用 scrypt 加盐哈希存储。
- 修改时间：2026-12-04 17:56:30

### 2. 用户登录

- 接口路径：`/api/auth/login`
- HTTP 方法：`POST`
- 请求参数：`username`（string，必填）、`password`（string，必填）
- 请求示例：

```json
{ "username": "demo", "password": "123456" }
```

- 响应示例：

```json
{
  "code": 0,
  "msg": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "accountId": 1,
      "userId": 2001,
      "username": "demo",
      "role": "user",
      "nickname": "演示账号",
      "city": "杭州",
      "houseType": "三居室",
      "registerDate": "2026-01-01",
      "createdAt": "2026-01-01"
    }
  }
}
```

- 修改时间：2026-12-04 17:56:30

### 3. 获取当前登录用户

- 接口路径：`/api/auth/me`
- HTTP 方法：`GET`
- 请求参数：无（请求头 `Authorization: Bearer <token>`）
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取当前用户成功",
  "data": {
    "user": {
      "accountId": 1,
      "userId": 2001,
      "username": "demo",
      "role": "user",
      "nickname": "演示账号",
      "city": "杭州",
      "houseType": "三居室",
      "registerDate": "2026-01-01",
      "createdAt": "2026-01-01"
    }
  }
}
```

- 修改时间：2026-12-04 17:56:30

### 4. 品类列表

- 接口路径：`/api/categories`
- HTTP 方法：`GET`
- 请求参数：无
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取品类列表成功",
  "data": {
    "total": 8,
    "totalTimes": 160001,
    "totalReviews": 20000,
    "list": [
      {
        "id": 1,
        "code": "lighting",
        "name": "智能照明",
        "launchMonth": 1,
        "description": "智能灯泡、灯带与场景开关",
        "records": 12445,
        "usageTimes": 24740,
        "users": 1859,
        "reviewCount": 3308,
        "avgRating": 3.24,
        "avgReputation": 6.13
      }
    ]
  }
}
```

- 说明：`list` 返回全部 8 个品类，统计数据来自 `zyf_usage_log` 与 `zyf_review` 实时汇总。
- 修改时间：2026-12-04 17:56:30

### 5. 品类详情

- 接口路径：`/api/categories/:id`
- HTTP 方法：`GET`
- 请求参数：路径参数 `id`（品类编号 1-8）
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取品类详情成功",
  "data": {
    "category": {
      "id": 1,
      "code": "lighting",
      "name": "智能照明",
      "launchMonth": 1,
      "description": "智能灯泡、灯带与场景开关"
    },
    "stats": {
      "usageRecords": 12445,
      "usageTimes": 24740,
      "users": 1859,
      "minutes": 828953,
      "reviewCount": 3308,
      "avgRating": 3.24,
      "avgReputation": 6.13
    },
    "monthly": [
      { "month": 1, "times": 2000, "records": 1000, "users": 300, "minutes": 66845 }
    ],
    "ratingDistribution": [
      { "rating": 5, "count": 697 },
      { "rating": 4, "count": 844 }
    ],
    "latestReviews": [
      {
        "id": 19996,
        "userId": 1933,
        "user": "用户1933",
        "rating": 5,
        "reputation": 9.5,
        "date": "2026-12-25",
        "content": "智能照明联动很顺畅，回家自动开灯开空调，非常省心。"
      }
    ]
  }
}
```

- 说明：`monthly` 固定返回 12 个月（无数据的月份补 0）；`latestReviews` 返回最新 6 条。
- 修改时间：2026-12-04 17:56:30

### 6. 品类评价分页查询

- 接口路径：`/api/categories/:id/reviews`
- HTTP 方法：`GET`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页条数，默认 5，最大 20 |

- 响应示例：

```json
{
  "code": 0,
  "msg": "获取品类评价成功",
  "data": {
    "total": 3308,
    "page": 1,
    "pageSize": 5,
    "list": [
      {
        "id": 19996,
        "userId": 1933,
        "user": "用户1933",
        "rating": 5,
        "reputation": 9.5,
        "date": "2026-12-25",
        "content": "智能照明联动很顺畅，回家自动开灯开空调，非常省心。"
      }
    ]
  }
}
```

- 修改时间：2026-12-04 17:56:30

### 7. 获取个人资料

- 接口路径：`/api/user/profile`
- HTTP 方法：`GET`
- 请求参数：无（请求头 `Authorization: Bearer <token>`）
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取个人资料成功",
  "data": {
    "user": {
      "accountId": 1,
      "userId": 2001,
      "username": "demo",
      "role": "user",
      "nickname": "演示账号",
      "city": "杭州",
      "houseType": "三居室",
      "registerDate": "2026-01-01",
      "createdAt": "2026-01-01"
    },
    "stats": { "reviewCount": 0, "avgRating": 0, "categoryCount": 0 }
  }
}
```

- 修改时间：2026-12-04 17:56:30

### 8. 修改个人资料 / 密码

- 接口路径：`/api/user/profile`
- HTTP 方法：`PUT`
- 请求参数（均可选，至少传一项）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| nickname | string | 否 | 1-20 个字符 |
| city | string | 否 | 1-30 个字符 |
| houseType | string | 否 | 小户型 / 两居室 / 三居室 / 复式 / 别墅 |
| currentPassword | string | 修改密码时必填 | 当前密码 |
| newPassword | string | 否 | 新密码，6-32 位 |

- 请求示例：

```json
{ "nickname": "新昵称", "city": "上海", "houseType": "两居室" }
```

- 响应示例：

```json
{
  "code": 0,
  "msg": "个人资料已更新",
  "data": {
    "user": {
      "accountId": 1,
      "userId": 2001,
      "username": "demo",
      "role": "user",
      "nickname": "新昵称",
      "city": "上海",
      "houseType": "两居室",
      "registerDate": "2026-01-01",
      "createdAt": "2026-01-01"
    }
  }
}
```

- 修改时间：2026-12-04 17:56:30

### 9. 我的评价

- 接口路径：`/api/user/reviews`
- HTTP 方法：`GET`
- 请求参数：无（请求头 `Authorization: Bearer <token>`）
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取我的评价成功",
  "data": {
    "total": 1,
    "list": [
      {
        "id": 20001,
        "categoryId": 1,
        "category": "智能照明",
        "rating": 5,
        "reputation": 10,
        "date": "2026-12-04",
        "content": "联动顺畅，体验良好。"
      }
    ]
  }
}
```

- 修改时间：2026-12-04 17:56:30

### 10. 提交品类评价

- 接口路径：`/api/reviews`
- HTTP 方法：`POST`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| categoryId | number | 是 | 品类编号 1-8 |
| rating | number | 是 | 1-5 星 |
| content | string | 是 | 5-200 个字符 |

- 请求示例：

```json
{ "categoryId": 1, "rating": 5, "content": "联动顺畅，回家自动开灯，非常省心。" }
```

- 响应示例：

```json
{
  "code": 0,
  "msg": "评价提交成功",
  "data": {
    "review": {
      "id": 20001,
      "categoryId": 1,
      "category": "智能照明",
      "userId": 2001,
      "rating": 5,
      "reputation": 10,
      "date": "2026-12-04",
      "content": "联动顺畅，回家自动开灯，非常省心。"
    }
  }
}
```

- 说明：需登录；同一用户对同一品类每天限提交一条，口碑分按 `评分 × 2` 自动换算（满分 10）。
- 修改时间：2026-12-04 17:56:30

---

# 后台管理接口（2026-12-04 追加）

> 以下接口均需在请求头携带 `Authorization: Bearer <token>`，且账号角色必须为 `admin`；普通用户返回 HTTP 403。

## GET /api/admin/dashboard

- 接口路径：`/api/admin/dashboard`
- HTTP 方法：`GET`
- 请求参数：无
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取仪表盘数据成功",
  "data": {
    "stats": { "categories": 8, "users": 2008, "reviews": 20002, "usageRecords": 80000, "accounts": 8, "avgRating": 3.47 },
    "categories": [{ "id": 1, "name": "智能照明", "times": 24740, "reviews": 3308, "avgRating": 3.24 }],
    "monthly": [{ "month": 1, "reviews": 1663, "avgRating": 3.44 }],
    "ratings": [{ "rating": 5, "count": 4000 }]
  }
}
```

- 修改时间：2026-12-04 19:10:00

## GET /api/admin/categories

- 接口路径：`/api/admin/categories?keyword=&page=1&pageSize=10`
- HTTP 方法：`GET`
- 请求参数：`keyword` 可选，匹配名称/编码/说明；`page` 默认 1；`pageSize` 默认 10，最大 50
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取品类管理列表成功",
  "data": {
    "total": 8,
    "page": 1,
    "pageSize": 10,
    "list": [{ "id": 1, "code": "lighting", "name": "智能照明", "launchMonth": 1, "description": "照明控制", "times": 24740, "reviews": 3308, "avgRating": 3.24 }]
  }
}
```

- 修改时间：2026-12-04 19:10:00

## POST /api/admin/categories

- 接口路径：`/api/admin/categories`
- HTTP 方法：`POST`
- 请求参数（JSON）：`{ "code": "lighting", "name": "智能照明", "launchMonth": 1, "description": "照明控制" }`
- 响应示例：`{ "code": 0, "msg": "品类新增成功", "data": { "id": 9 } }`
- 修改时间：2026-12-04 19:10:00

## PUT /api/admin/categories/:id

- 接口路径：`/api/admin/categories/1`
- HTTP 方法：`PUT`
- 请求参数（JSON）：同新增品类
- 响应示例：`{ "code": 0, "msg": "品类修改成功", "data": { "id": 1 } }`
- 修改时间：2026-12-04 19:10:00

## DELETE /api/admin/categories/:id

- 接口路径：`/api/admin/categories/9`
- HTTP 方法：`DELETE`
- 请求参数：路径参数 `id`
- 响应示例：`{ "code": 0, "msg": "品类及关联数据已删除", "data": { "id": 9, "reviews": 0, "usageRecords": 0 } }`
- 说明：事务删除该品类下的评价与使用记录。
- 修改时间：2026-12-04 19:10:00

## GET /api/admin/reviews

- 接口路径：`/api/admin/reviews?keyword=&rating=&categoryId=&page=1&pageSize=10`
- HTTP 方法：`GET`
- 请求参数：`keyword` 匹配内容/用户昵称/品类名；`rating` 1-5；`categoryId` 品类编号；分页参数同上
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取评价管理列表成功",
  "data": {
    "total": 20002,
    "page": 1,
    "pageSize": 10,
    "list": [{ "id": 1, "userId": 2001, "user": "演示账号", "categoryId": 1, "category": "智能照明", "rating": 5, "reputation": 10, "date": "2026-12-04", "content": "联动顺畅" }]
  }
}
```

- 修改时间：2026-12-04 19:10:00

## POST /api/admin/reviews

- 接口路径：`/api/admin/reviews`
- HTTP 方法：`POST`
- 请求参数（JSON）：`{ "userId": 2001, "categoryId": 1, "rating": 5, "content": "后台新增评价", "date": "2026-12-04" }`
- 响应示例：`{ "code": 0, "msg": "评价新增成功", "data": { "id": 20003 } }`
- 修改时间：2026-12-04 19:10:00

## PUT /api/admin/reviews/:id

- 接口路径：`/api/admin/reviews/20003`
- HTTP 方法：`PUT`
- 请求参数（JSON）：同新增评价
- 响应示例：`{ "code": 0, "msg": "评价修改成功", "data": { "id": 20003 } }`
- 修改时间：2026-12-04 19:10:00

## DELETE /api/admin/reviews/:id

- 接口路径：`/api/admin/reviews/20003`
- HTTP 方法：`DELETE`
- 请求参数：路径参数 `id`
- 响应示例：`{ "code": 0, "msg": "评价删除成功", "data": { "id": 20003 } }`
- 修改时间：2026-12-04 19:10:00

## GET /api/admin/users

- 接口路径：`/api/admin/users?keyword=&page=1&pageSize=10`
- HTTP 方法：`GET`
- 请求参数：`keyword` 匹配昵称/城市/用户 ID；分页参数同上
- 响应示例：

```json
{
  "code": 0,
  "msg": "获取用户管理列表成功",
  "data": {
    "total": 2008,
    "page": 1,
    "pageSize": 10,
    "list": [{ "id": 2001, "nickname": "演示账号", "city": "杭州", "houseType": "三居室", "registerDate": "2026-01-01", "status": 1, "reviews": 2, "username": "demo", "role": "user" }]
  }
}
```

- 修改时间：2026-12-04 19:10:00

## POST /api/admin/users

- 接口路径：`/api/admin/users`
- HTTP 方法：`POST`
- 请求参数（JSON）：`{ "nickname": "后台新增用户", "city": "杭州", "houseType": "三居室", "registerDate": "2026-12-04", "status": 1 }`
- 响应示例：`{ "code": 0, "msg": "用户新增成功", "data": { "id": 2009 } }`
- 修改时间：2026-12-04 19:10:00

## PUT /api/admin/users/:id

- 接口路径：`/api/admin/users/2009`
- HTTP 方法：`PUT`
- 请求参数（JSON）：同新增用户
- 响应示例：`{ "code": 0, "msg": "用户修改成功", "data": { "id": 2009 } }`
- 修改时间：2026-12-04 19:10:00

## DELETE /api/admin/users/:id

- 接口路径：`/api/admin/users/2009`
- HTTP 方法：`DELETE`
- 请求参数：路径参数 `id`
- 响应示例：`{ "code": 0, "msg": "用户及关联数据已删除", "data": { "id": 2009, "reviews": 0, "usageRecords": 0 } }`
- 说明：事务删除该用户的评价、使用记录与登录账号；当前登录账号、演示账号 2001 和管理员账号受保护。
- 修改时间：2026-12-04 19:10:00

---

## POST /api/assistant/chat（评价检索增强）

- 接口路径：`/api/assistant/chat`
- HTTP 方法：`POST`
- 请求参数：不变（`message`、`history`）
- 变更内容：上下文新增最近 10 条评价（含用户昵称）；按提问中的评价关键词检索 `zyf_review` 并关联 `zyf_home_user`，使助手能回答“谁评价了某条内容”。
- 响应结构：不变，仍为 `{ "code": 0, "msg": "回答成功", "data": { "reply": "...", "model": "...", "usage": {} } }`
- 验证示例：提问“都有哪些用户评价‘高级网页设计夯爆了！！’”，返回用户“张耀夫”，5 星、口碑分 9.9、日期 2026-12-07。
- 修改时间：2026-12-07 15:34:39

---
