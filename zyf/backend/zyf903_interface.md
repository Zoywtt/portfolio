# zyf903 接口文档（追加记录）

> 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 大模型：{DeepSeek-4.1-Flash}
> 统一响应格式：`{ "code": 0, "msg": "提示信息", "data": {...} }`，`code=0` 成功，非 0 失败。
> 所有接口支持跨域访问，服务地址：`http://localhost:8903`

---

## 2026-11-09 10:00 | GET /api/zyf_news

- 接口路径：`/api/zyf_news`
- HTTP 方法：`GET`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 | 示例 |
| --- | --- | --- | --- | --- |
| zyf_keyword | string | 否 | 按标题、摘要模糊搜索 | `芯片` |
| zyf_category | string | 否 | 按分类精确筛选 | `人工智能` |

请求示例：

```
GET /api/zyf_news?zyf_keyword=芯片&zyf_category=芯片硬件
```

- 响应格式：

```json
{
  "code": 0,
  "msg": "新闻列表获取成功",
  "data": {
    "zyf_total": 2,
    "zyf_list": [
      {
        "zyf_id": 2,
        "zyf_title": "国内首条 8 英寸碳化硅晶圆量产线通线",
        "zyf_category": "芯片硬件",
        "zyf_source": "中国电子报",
        "zyf_summary": "该产线主要面向新能源汽车与光伏逆变器市场，达产后年产能预计达到 30 万片。",
        "zyf_author": "zyf",
        "zyf_publish_time": "2026-11-07T06:10:00.000Z",
        "zyf_views": 954
      }
    ]
  }
}
```

- 修改时间：2026-11-09 10:00

---

## 2026-11-09 10:00 | GET /api/zyf_news/:zyf_id

- 接口路径：`/api/zyf_news/:zyf_id`
- HTTP 方法：`GET`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 | 示例 |
| --- | --- | --- | --- | --- |
| zyf_id | number | 是 | 新闻主键（路径参数） | `1` |

请求示例：

```
GET /api/zyf_news/1
```

- 响应格式：

```json
{
  "code": 0,
  "msg": "新闻详情获取成功",
  "data": {
    "zyf_news": {
      "zyf_id": 1,
      "zyf_title": "国产开源大模型发布多模态新版本，推理成本下降三成",
      "zyf_category": "人工智能",
      "zyf_source": "科技日报",
      "zyf_summary": "新版本在图文理解与长文本推理上同步升级，官方称同等效果下推理成本较上一代下降约 30%。",
      "zyf_content": "该开源模型团队发布了新一代多模态版本……",
      "zyf_author": "zyf",
      "zyf_publish_time": "2026-11-08T01:30:00.000Z",
      "zyf_views": 1286
    }
  }
}
```

失败示例（编号不存在）：

```json
{ "code": 404, "msg": "新闻不存在", "data": {} }
```

- 修改时间：2026-11-09 10:00

---

## 2026-11-09 10:00 | GET /api/zyf_news/categories

- 接口路径：`/api/zyf_news/categories`
- HTTP 方法：`GET`
- 请求参数：无

请求示例：

```
GET /api/zyf_news/categories
```

- 响应格式：

```json
{
  "code": 0,
  "msg": "分类获取成功",
  "data": {
    "zyf_categories": ["人工智能", "前沿科学", "操作系统", "新能源", "机器人", "航天科技", "芯片硬件", "通信技术"]
  }
}
```

- 修改时间：2026-11-09 10:00

---

## 2026-11-09 10:00 | POST /api/zyf_db/test

- 接口路径：`/api/zyf_db/test`
- HTTP 方法：`POST`
- 请求参数（JSON 请求体）：

| 参数 | 类型 | 必填 | 说明 | 示例 |
| --- | --- | --- | --- | --- |
| zyf_username | string | 是 | MySQL 用户名 | `root` |
| zyf_password | string | 是 | MySQL 密码 | `root` |

请求示例：

```json
{ "zyf_username": "root", "zyf_password": "root" }
```

- 响应格式（成功）：

```json
{
  "code": 0,
  "msg": "数据库连接成功",
  "data": {
    "zyf_user": "root@localhost",
    "zyf_database": "zyf_news_db",
    "zyf_version": "8.0.30"
  }
}
```

响应格式（失败）：

```json
{
  "code": 1,
  "msg": "连接失败：用户名或密码错误（ER_ACCESS_DENIED_ERROR）",
  "data": {}
}
```

- 修改时间：2026-11-09 10:00

---

## 2026-11-09 16:40 新增图文列表接口

### 接口一：获取图文列表

- 接口路径：`/api/zyf_gallery`
- HTTP 方法：`GET`
- 请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 | 示例 |
| --- | --- | --- | --- | --- |
| zyf_category | string | 否 | 分类名，留空返回全部 | `芯片硬件` |

请求示例：

```text
GET /api/zyf_gallery?zyf_category=芯片硬件
```

- 响应格式（成功）：

```json
{
  "code": 0,
  "msg": "图文列表获取成功",
  "data": {
    "zyf_total": 2,
    "zyf_list": [
      {
        "zyf_id": 2,
        "zyf_title": "国内首条 8 英寸碳化硅晶圆产线量产",
        "zyf_category": "芯片硬件",
        "zyf_image": "/images/zyf_news_wafer.jpg",
        "zyf_summary": "产线月产能达 1.2 万片，主要面向新能源汽车主驱电控，良率稳定在 92% 以上。",
        "zyf_location": "江苏无锡",
        "zyf_shoot_time": "2026-11-07T00:00:00.000Z",
        "zyf_views": 986
      }
    ]
  }
}
```

- 响应格式（失败）：

```json
{ "code": 500, "msg": "查询图文列表失败：数据库连接异常", "data": {} }
```

- 修改时间：2026-11-09 16:40

### 接口二：获取图文分类

- 接口路径：`/api/zyf_gallery/categories`
- HTTP 方法：`GET`
- 请求参数：无

- 响应格式（成功）：

```json
{
  "code": 0,
  "msg": "分类获取成功",
  "data": {
    "zyf_categories": ["AI 大模型", "卫星互联网", "操作系统", "新能源", "机器人", "航天航空", "芯片硬件"]
  }
}
```

- 响应格式（失败）：

```json
{ "code": 500, "msg": "查询图集分类失败：数据库连接异常", "data": {} }
```

- 修改时间：2026-11-09 16:40
