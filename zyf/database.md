# AI 新闻数据库说明（Supabase）

- 姓名：zyf ｜ 学号：903 ｜ 时间：2026-11-23 ｜ 大模型：{DeepSeek-4.1-Flash}
- 用途：`frontend/news.html`（AI 新闻列表）与 `frontend/news_detail.html`（AI 新闻详情）的只读数据源。

---

## 1. 项目信息

| 项目 | 值 |
| --- | --- |
| 组织 / 项目名 | zyf903 AI 新闻 |
| 项目 ref | `iohewpciwjokgiscicvq` |
| 项目 URL | `https://iohewpciwjokgiscicvq.supabase.co` |
| 区域 | ap-southeast-2 |
| 数据库 | PostgreSQL（Supabase 托管） |
| Schema | `public` |
| 数据表 | `public.zyf_ai_news` |
| REST 基地址 | `https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_ai_news` |

### 公开 anon key（前端直连使用，可公开）

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvaGV3cGNpd2pva2dpc2NpY3ZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MTQ4NTQsImV4cCI6MjExMDk5MDg1NH0.HTwGnnKZZMZI8dJf365StFe3oLiMfsj2CPDw-6j5jsM
```

> 该 key 的 `role` 为 `anon`。表已开启 RLS 且只授予 `SELECT` 权限，所以拿到该 key 也只能读取，无法新增、修改或删除数据（实测结果见第 6 节）。
> 前端配置位置：`frontend/js/zyf_supabase.js` 中的 `zyf_config.zyf_anon_key`。

---

## 2. 表结构：public.zyf_ai_news

| 字段 | 类型 | 约束 / 默认值 | 说明 |
| --- | --- | --- | --- |
| `zyf_id` | bigint | identity，主键 | 新闻编号 |
| `zyf_title` | text | not null | 标题 |
| `zyf_summary` | text | not null | 摘要 |
| `zyf_content` | text | not null | 正文（以空行分段） |
| `zyf_source` | text | not null | 来源媒体 |
| `zyf_author` | text | not null，默认 `编辑部` | 作者 |
| `zyf_category` | text | not null | 分类 |
| `zyf_cover_url` | text | 可空 | 封面图（本地相对路径，如 `images/zyf_news_robot.jpg`） |
| `zyf_origin_url` | text | 可空 | 原文链接 |
| `zyf_tags` | text[] | not null，默认 `{}` | 标签数组 |
| `zyf_read_count` | integer | not null，默认 0，`>= 0` | 阅读量 |
| `zyf_featured` | boolean | not null，默认 false | 是否精选 |
| `zyf_publish_time` | timestamptz | not null | 发布时间 |
| `zyf_created_at` | timestamptz | not null，默认 `now()` | 入库时间 |

---

## 3. 索引

| 索引名 | 字段 | 类型 | 用途 |
| --- | --- | --- | --- |
| `zyf_ai_news_pkey` | `zyf_id` | btree（主键） | 详情页按编号查询 |
| `zyf_ai_news_publish_time_idx` | `zyf_publish_time desc` | btree | 列表默认按时间倒序 |
| `zyf_ai_news_category_idx` | `zyf_category` | btree | 分类筛选 |
| `zyf_ai_news_category_publish_idx` | `zyf_category, zyf_publish_time desc` | btree | 分类 + 时间排序组合查询 |
| `zyf_ai_news_tags_idx` | `zyf_tags` | gin | 标签包含查询 |

---

## 4. RLS 策略与权限

```sql
alter table public.zyf_ai_news enable row level security;

revoke all on public.zyf_ai_news from anon, authenticated;
grant select on public.zyf_ai_news to anon, authenticated;

create policy zyf_ai_news_anon_select
  on public.zyf_ai_news
  for select
  to anon, authenticated
  using (true);
```

- 仅存在 `SELECT` 策略，**没有** INSERT / UPDATE / DELETE 策略。
- 同时 `revoke all` 后只 `grant select`，即使未来误加写策略，匿名角色也没有写权限。
- `get_advisors(type=security)` 检查结果为 0 条告警。

---

## 5. 查询示例

### 5.1 REST（前端实际使用的方式）

列表（按时间倒序 + 分页 + 总数）：

```bash
curl "https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_ai_news?select=*&order=zyf_publish_time.desc,zyf_id.desc&limit=6&offset=0" \
  -H "apikey: <ANON_KEY>" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "Prefer: count=exact"
# 响应头 Content-Range 形如 0-5/20，末段即总数
```

按分类筛选：

```bash
curl "https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_ai_news?select=*&zyf_category=eq.AI%20%E8%8A%AF%E7%89%87&order=zyf_publish_time.desc" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <ANON_KEY>"
```

关键字搜索（标题 / 摘要 / 正文 ilike）：

```bash
curl "https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_ai_news?select=*&or=(zyf_title.ilike.*机器人*,zyf_summary.ilike.*机器人*,zyf_content.ilike.*机器人*)" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <ANON_KEY>"
```

详情：

```bash
curl "https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_ai_news?select=*&zyf_id=eq.8&limit=1" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <ANON_KEY>"
```

### 5.2 前端 JS（fetch）

```js
const zyf_url = 'https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_ai_news?select=*&order=zyf_publish_time.desc&limit=6';
const zyf_res = await fetch(zyf_url, {
  headers: { apikey: ZYF_ANON_KEY, Authorization: `Bearer ${ZYF_ANON_KEY}` }
});
const zyf_rows = await zyf_res.json();
```

### 5.3 SQL（Supabase SQL Editor / MCP）

```sql
-- 分类分布
select zyf_category, count(*) as zyf_count
from public.zyf_ai_news
group by zyf_category
order by zyf_count desc;

-- 关键词检索
select zyf_id, zyf_title, zyf_publish_time
from public.zyf_ai_news
where zyf_title ilike '%机器人%' or zyf_summary ilike '%机器人%'
order by zyf_publish_time desc;

-- 精选新闻
select zyf_id, zyf_title from public.zyf_ai_news where zyf_featured order by zyf_publish_time desc;
```

---

## 6. 鉴权实测结果（2026-11-23）

使用上文的 anon key 直接访问 REST 接口：

| 操作 | 请求 | 结果 |
| --- | --- | --- |
| 查询列表 | `GET /rest/v1/zyf_ai_news?select=...&limit=2` | HTTP 200，正常返回 2 条数据 |
| 新增 | `POST /rest/v1/zyf_ai_news` | HTTP 401，`42501 permission denied for table zyf_ai_news`（提示 GRANT INSERT） |
| 修改 | `PATCH /rest/v1/zyf_ai_news?zyf_id=eq.1` | HTTP 401，`42501 permission denied for table zyf_ai_news`（提示 GRANT UPDATE） |
| 删除 | `DELETE /rest/v1/zyf_ai_news?zyf_id=eq.1` | HTTP 401，`42501 permission denied for table zyf_ai_news`（提示 GRANT DELETE） |

结论：匿名 key 只能读，不能写。

---

## 7. 执行记录

### 7.1 建表（MCP migration `create_zyf_ai_news_table`）

```sql
create table if not exists public.zyf_ai_news (
  zyf_id bigint generated always as identity primary key,
  zyf_title text not null,
  zyf_summary text not null,
  zyf_content text not null,
  zyf_source text not null,
  zyf_author text not null default '编辑部',
  zyf_category text not null,
  zyf_cover_url text,
  zyf_origin_url text,
  zyf_tags text[] not null default '{}',
  zyf_read_count integer not null default 0 check (zyf_read_count >= 0),
  zyf_featured boolean not null default false,
  zyf_publish_time timestamptz not null,
  zyf_created_at timestamptz not null default now()
);

comment on table public.zyf_ai_news is 'AI 新闻资讯表（zyf903 前端直连 Supabase 只读展示）';

create index if not exists zyf_ai_news_publish_time_idx on public.zyf_ai_news (zyf_publish_time desc);
create index if not exists zyf_ai_news_category_idx on public.zyf_ai_news (zyf_category);
create index if not exists zyf_ai_news_category_publish_idx on public.zyf_ai_news (zyf_category, zyf_publish_time desc);
create index if not exists zyf_ai_news_tags_idx on public.zyf_ai_news using gin (zyf_tags);

alter table public.zyf_ai_news enable row level security;
revoke all on public.zyf_ai_news from anon, authenticated;
grant select on public.zyf_ai_news to anon, authenticated;

drop policy if exists zyf_ai_news_anon_select on public.zyf_ai_news;
create policy zyf_ai_news_anon_select
  on public.zyf_ai_news
  for select
  to anon, authenticated
  using (true);
```

执行结果：`{"success":true}`。

### 7.2 灌数据（MCP migration `seed_zyf_ai_news_20_rows`）

一次性 `insert` 20 条 AI 新闻，字段顺序：

```sql
insert into public.zyf_ai_news
  (zyf_title, zyf_summary, zyf_content, zyf_source, zyf_author, zyf_category,
   zyf_cover_url, zyf_origin_url, zyf_tags, zyf_read_count, zyf_featured, zyf_publish_time)
values
  (...), (...), ... ;  -- 共 20 组
```

执行结果：`{"success":true}`。

### 7.3 数据分布校验

按分类统计（SQL `group by` 实测）：

| 分类 | 条数 | 最早发布 | 最晚发布 |
| --- | --- | --- | --- |
| 大模型 | 3 | 2026-10-28 | 2026-11-21 |
| AI 芯片 | 3 | 2026-08-27 | 2026-11-18 |
| 具身智能 | 3 | 2026-08-19 | 2026-11-20 |
| AIGC 创作 | 3 | 2026-08-13 | 2026-11-11 |
| AI 医疗 | 2 | 2026-08-30 | 2026-10-22 |
| AI 安全 | 2 | 2026-09-09 | 2026-10-09 |
| 开源生态 | 2 | 2026-09-16 | 2026-11-07 |
| 自动驾驶 | 2 | 2026-09-02 | 2026-11-03 |
| **合计** | **20** | 2026-08-13 | 2026-11-21 |

### 7.4 前端连通性实测

- 列表页 `news.html`：显示「共 20 条新闻」，首屏 6 张卡片；分类分布图 8 根柱；下拉 9 个选项；「加载更多」后 6 → 12 条；关键词「机器人」搜索结果 2 条。
- 详情页 `news_detail.html?zyf_id=8`：分类、时间、来源、编号、FEATURED、封面图、标签、3 段正文、原文链接均正确渲染。
- 不存在的编号 `zyf_id=9999`：页面显示「未找到编号为 9999 的新闻，可能已被删除。」
- 两个页面控制台均无 error 级别日志。

---

## 8. 前端文件对应关系

| 文件 | 作用 |
| --- | --- |
| `frontend/js/zyf_supabase.js` | Supabase 配置与 REST 请求封装（列表、详情、分类统计） |
| `frontend/js/zyf_news.js` | 列表页：筛选、分页、分类分布图 |
| `frontend/js/zyf_news_detail.js` | 详情页：按 `zyf_id` 查询并渲染 |
| `frontend/vendor/chart.umd.min.js` | 本地化的 Chart.js（分类分布图） |

---

# 九、AI 聊天模块（Supabase Edge Function）

- 页面：`frontend/ai_chat.html` + `frontend/css/zyf_ai_chat.css` + `frontend/js/zyf_chat.js`
- 函数：`zyf_ai_chat`（slug `zyf_ai_chat`，区域 ap-southeast-2，`verify_jwt = true`）
- 调用地址：`https://iohewpciwjokgiscicvq.supabase.co/functions/v1/zyf_ai_chat`
- 与新闻模块共用同一个项目 ref / 同一个公开 anon key。

## 9.1 数据表

### 9.1.1 会话表 `public.zyf_chat_sessions`

| 字段 | 类型 | 约束 / 默认值 | 说明 |
| --- | --- | --- | --- |
| `zyf_id` | uuid | 主键，默认 `gen_random_uuid()` | 会话编号 |
| `zyf_user_id` | uuid | not null | 归属用户（= `auth.uid()`） |
| `zyf_title` | text | not null，默认 `新的对话` | 标题（取首条消息前 24 字） |
| `zyf_model` | text | 可空 | 使用的模型 |
| `zyf_created_at` | timestamptz | not null，默认 `now()` | 创建时间 |
| `zyf_updated_at` | timestamptz | not null，默认 `now()` | 最近一条消息时间 |

索引：`zyf_chat_sessions_user_idx (zyf_user_id, zyf_updated_at desc)`。

### 9.1.2 消息表 `public.zyf_chat_messages`

| 字段 | 类型 | 约束 / 默认值 | 说明 |
| --- | --- | --- | --- |
| `zyf_id` | bigint | identity，主键 | 消息编号 |
| `zyf_session_id` | uuid | not null，外键 → `zyf_chat_sessions(zyf_id)`，`on delete cascade` | 所属会话 |
| `zyf_user_id` | uuid | not null | 归属用户（= `auth.uid()`） |
| `zyf_role` | text | not null，`check in ('user','assistant','system')` | 角色 |
| `zyf_content` | text | not null | 消息内容 |
| `zyf_model` | text | 可空 | 生成该条回复的模型 |
| `zyf_created_at` | timestamptz | not null，默认 `now()` | 创建时间 |

索引：`zyf_chat_messages_session_idx (zyf_session_id, zyf_created_at asc)`、`zyf_chat_messages_user_idx (zyf_user_id, zyf_created_at desc)`。

### 9.1.3 私有配置表 `public.zyf_ai_config`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `zyf_key` | text 主键 | 配置名（如 `LLM_BASE_URL`、`LLM_MODEL`） |
| `zyf_value` | text | 配置值 |
| `zyf_updated_at` | timestamptz | 更新时间 |

用途：存放 Edge Function 的非公开运行配置；RLS 开启且**不建任何策略**，`anon` / `authenticated` 无任何权限，只有 `service_role` 可读（`grant select ... to service_role`）。大模型密钥在此基础上「已在 secret 中配置」：函数优先读取 secret `LLM_API_KEY`，secret 缺失时才回退读取本表。

## 9.2 RLS 策略

```sql
alter table public.zyf_chat_sessions enable row level security;
alter table public.zyf_chat_messages enable row level security;
alter table public.zyf_ai_config enable row level security;

revoke all on public.zyf_chat_sessions from anon;
revoke all on public.zyf_chat_messages from anon;
revoke all on public.zyf_ai_config from anon, authenticated;

grant select, insert, update, delete on public.zyf_chat_sessions to authenticated;
grant select, insert, update, delete on public.zyf_chat_messages to authenticated;
grant select on public.zyf_ai_config to service_role;

-- 会话：只能读写自己的
create policy zyf_chat_sessions_owner_select on public.zyf_chat_sessions
  for select to authenticated using (auth.uid() = zyf_user_id);
create policy zyf_chat_sessions_owner_insert on public.zyf_chat_sessions
  for insert to authenticated with check (auth.uid() = zyf_user_id);
create policy zyf_chat_sessions_owner_update on public.zyf_chat_sessions
  for update to authenticated using (auth.uid() = zyf_user_id) with check (auth.uid() = zyf_user_id);
create policy zyf_chat_sessions_owner_delete on public.zyf_chat_sessions
  for delete to authenticated using (auth.uid() = zyf_user_id);

-- 消息：只能读写自己的，且插入时会话必须属于自己
create policy zyf_chat_messages_owner_select on public.zyf_chat_messages
  for select to authenticated using (auth.uid() = zyf_user_id);
create policy zyf_chat_messages_owner_insert on public.zyf_chat_messages
  for insert to authenticated
  with check (
    auth.uid() = zyf_user_id
    and exists (
      select 1 from public.zyf_chat_sessions zyf_s
      where zyf_s.zyf_id = zyf_session_id and zyf_s.zyf_user_id = auth.uid()
    )
  );
create policy zyf_chat_messages_owner_delete on public.zyf_chat_messages
  for delete to authenticated using (auth.uid() = zyf_user_id);
```

说明：

- 匿名角色 `anon` 没有任何权限（连 SELECT 都没有），直接拿 anon key 读表会返回 `401 42501 permission denied`。
- 聊天页首次进入时由 Edge Function 自动创建一个随机邮箱/随机密码的「访客账号」（管理员接口 `email_confirm: true`），前端把返回的 access/refresh token 存在 localStorage，之后所有读写都带该用户 JWT，由上面的 `auth.uid()` 策略隔离；刷新页面用 refresh token 续期，历史记录重新从表中拉取。

## 9.3 Edge Function 调用方式

请求：`POST https://iohewpciwjokgiscicvq.supabase.co/functions/v1/zyf_ai_chat`

公共请求头：

```text
apikey: <ANON_KEY>
Authorization: Bearer <ANON_KEY 或用户 access_token>
Content-Type: application/json
```

### 9.3.1 申请访客身份

请求体：

```json
{ "zyf_action": "guest_login" }
```

响应示例：

```json
{
  "code": 0,
  "msg": "访客登录成功",
  "data": {
    "zyf_access_token": "<JWT>",
    "zyf_refresh_token": "<refresh_token>",
    "zyf_expires_in": 3600,
    "zyf_user_id": "5de6ce70-011b-4781-8533-255f2e5a50a6"
  }
}
```

（`Authorization` 这里用 anon key 本身即可，因为 anon key 也是合法 JWT。）

### 9.3.2 发送消息 / 继续对话

请求体：

```json
{
  "zyf_session_id": "5f9c61df-2d99-4522-af94-c39b557643d3",
  "zyf_content": "用三点说明当前 AI 行业趋势"
}
```

`zyf_session_id` 可省略，省略时函数会自动新建会话（标题取消息前 24 字）。

响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "zyf_session_id": "5f9c61df-2d99-4522-af94-c39b557643d3",
    "zyf_user_message": { "zyf_id": 1, "zyf_role": "user", "zyf_content": "…" },
    "zyf_reply_message": { "zyf_id": 2, "zyf_role": "assistant", "zyf_content": "…" },
    "zyf_model": "deepseek-ai/DeepSeek-V4-Flash"
  }
}
```

### 9.3.3 错误码

| code | HTTP | 含义 / 前端提示 |
| --- | --- | --- |
| 40001 / 40002 / 40003 | 400 | 消息为空 / 超过 4000 字 / 请求体非 JSON |
| 40102 / 40103 | 401 | 缺少登录凭证 / 未完成访客登录 |
| 40101 | 502 | 大模型密钥无效或失效 |
| 42901 | 429 | 大模型限流或额度不足 |
| 40401 | 404 | 会话不存在或无权访问 |
| 50003 | 500 | 服务端未配置大模型密钥 |
| 50004 ~ 50006 | 500 | 创建会话 / 保存消息 / 保存回复失败 |
| 50201 / 50202 | 502 | 上游返回异常 / 返回内容为空 |
| 50401 | 504 | 大模型超时 |

### 9.3.4 前端直接查询历史（受 RLS 保护）

```bash
# 会话列表
curl "https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_chat_sessions?select=zyf_id,zyf_title,zyf_updated_at&order=zyf_updated_at.desc" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <USER_ACCESS_TOKEN>"

# 某个会话的消息
curl "https://iohewpciwjokgiscicvq.supabase.co/rest/v1/zyf_chat_messages?select=zyf_role,zyf_content&zyf_session_id=eq.<SESSION_ID>&order=zyf_created_at.asc" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <USER_ACCESS_TOKEN>"
```

## 9.4 建表执行记录

MCP migration：`create_zyf_chat_tables`（`{"success":true}`），按顺序执行：

```sql
create table public.zyf_ai_config (
  zyf_key text primary key,
  zyf_value text not null,
  zyf_updated_at timestamptz not null default now()
);

create table public.zyf_chat_sessions (
  zyf_id uuid primary key default gen_random_uuid(),
  zyf_user_id uuid not null,
  zyf_title text not null default '新的对话',
  zyf_model text,
  zyf_created_at timestamptz not null default now(),
  zyf_updated_at timestamptz not null default now()
);
create index zyf_chat_sessions_user_idx on public.zyf_chat_sessions (zyf_user_id, zyf_updated_at desc);

create table public.zyf_chat_messages (
  zyf_id bigint generated always as identity primary key,
  zyf_session_id uuid not null references public.zyf_chat_sessions (zyf_id) on delete cascade,
  zyf_user_id uuid not null,
  zyf_role text not null check (zyf_role in ('user', 'assistant', 'system')),
  zyf_content text not null,
  zyf_model text,
  zyf_created_at timestamptz not null default now()
);
create index zyf_chat_messages_session_idx on public.zyf_chat_messages (zyf_session_id, zyf_created_at asc);
create index zyf_chat_messages_user_idx on public.zyf_chat_messages (zyf_user_id, zyf_created_at desc);
```

随后执行 9.2 中的 RLS 语句，并补授权：

```sql
grant select on public.zyf_ai_config to service_role;
```

（建表后 `service_role` 默认没有该表 SELECT 权限，缺少这一句时函数读取配置会失败，已在实测中定位并修复。）

## 9.5 Edge Function 部署记录

- 部署方式：Supabase MCP `deploy_edge_function`，`name = zyf_ai_chat`、`entrypoint_path = index.ts`、`verify_jwt = true`。
- 当前版本：v2（第一次部署 v1 因 anon key 的 JWT 没有 `sub` 声明导致访客登录被拒，修正为「guest_login 只校验 JWT 合法性，对话接口才要求 `role=authenticated` 且有 `sub`」后重新部署）。
- 状态：`ACTIVE`。
- 运行时依赖：仅使用 `fetch` 与 `Deno.serve`，无第三方依赖、无 import map。
- 服务端配置（不写明文）：密钥「已在 secret 中配置」；`LLM_BASE_URL`、`LLM_MODEL` 等非敏感配置可放 secret 或 `zyf_ai_config`。

## 9.6 实测结果（2026-11-26）

| 测试 | 方式 | 结果 |
| --- | --- | --- |
| 访客登录 | `POST /functions/v1/zyf_ai_chat` `{zyf_action:"guest_login"}` | HTTP 200，`code=0`，返回 token 与 `zyf_user_id` |
| 一轮真实对话 | 携带用户 token `{zyf_content:"你好，请用一句话介绍你自己…"}` | HTTP 200，`code=0`，模型 `deepseek-ai/DeepSeek-V4-Flash` 返回中文回复，会话与两条消息均落库 |
| 匿名越权读表 | `GET /rest/v1/zyf_chat_sessions` + anon key | HTTP 401，`42501 permission denied for table zyf_chat_sessions` |
| 用户隔离 | 访客 A 建 2 个会话后，访客 B 查询会话表 | HTTP 200，返回 `[]`（看不到 A 的数据） |
| 刷新保留历史 | 浏览器发送消息后 F5 | 对话与左侧会话列表均恢复，控制台无 error |
| 前端密钥扫描 | 在 `frontend/` 全目录搜索 `sk-`、`siliconflow`、密钥片段 | 仅命中一句提示文案中的变量名 `LLM_API_KEY`，无任何密钥值 |
| 网络安全监控 | `get_advisors(security)` | 仅 1 条 INFO：`zyf_ai_config` 启用了 RLS 但无策略（本表设计为仅 service_role 可读，符合预期） |

## 9.7 与聊天模块相关的前端文件

| 文件 | 作用 |
| --- | --- |
| `frontend/ai_chat.html` | 聊天页结构：会话列表 + 对话区 + 输入区 |
| `frontend/css/zyf_ai_chat.css` | 聊天气泡、会话列表、加载动画等样式 |
| `frontend/js/zyf_chat.js` | 访客登录/续期、历史加载、发送消息、错误提示、网络重试 |

