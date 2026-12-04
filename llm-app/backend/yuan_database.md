# 数据库设计文档（yuan_database）

903 张耀夫 · 2026-11-12 · MySQL 8.0 · 数据库名 `zyf_llm_app`

## 一、表关系

```
zyf_session 1 ──── n zyf_message
zyf_kb_doc  1 ──── n zyf_kb_chunk
```

- 一个会话包含多条消息，删除会话时消息级联删除
- 一篇知识库文档切分为多个分块，删除文档时分块级联删除
- 会话表额外保存 `summary` 字段，用于存放早期对话的压缩摘要

## 二、建表 SQL

```sql
CREATE DATABASE IF NOT EXISTS zyf_llm_app
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;

USE zyf_llm_app;

CREATE TABLE IF NOT EXISTS zyf_session (
    session_id INT UNSIGNED AUTO_INCREMENT COMMENT '会话ID',
    title VARCHAR(120) NOT NULL DEFAULT '新会话' COMMENT '会话标题',
    summary TEXT NULL COMMENT '更早对话的压缩摘要',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (session_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '会话表';

CREATE TABLE IF NOT EXISTS zyf_message (
    message_id BIGINT UNSIGNED AUTO_INCREMENT COMMENT '消息ID',
    session_id INT UNSIGNED NOT NULL COMMENT '所属会话',
    role ENUM('system', 'user', 'assistant') NOT NULL COMMENT '消息角色',
    content MEDIUMTEXT NOT NULL COMMENT '消息内容',
    prompt_tokens INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '提示词Token',
    completion_tokens INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '回复Token',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
    PRIMARY KEY (message_id),
    KEY idx_zyf_message_session (session_id, message_id),
    CONSTRAINT fk_zyf_message_session FOREIGN KEY (session_id)
        REFERENCES zyf_session (session_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '消息表';

CREATE TABLE IF NOT EXISTS zyf_kb_doc (
    doc_id INT UNSIGNED AUTO_INCREMENT COMMENT '文档ID',
    file_name VARCHAR(200) NOT NULL COMMENT '文件名',
    file_type VARCHAR(20) NOT NULL DEFAULT 'txt' COMMENT '文件类型',
    file_size INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '文件字节数',
    chunk_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '切分块数',
    status ENUM('parsing', 'ready', 'failed') NOT NULL DEFAULT 'parsing' COMMENT '解析状态',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
    PRIMARY KEY (doc_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '知识库文档表';

CREATE TABLE IF NOT EXISTS zyf_kb_chunk (
    chunk_id BIGINT UNSIGNED AUTO_INCREMENT COMMENT '分块ID',
    doc_id INT UNSIGNED NOT NULL COMMENT '所属文档',
    chunk_index INT UNSIGNED NOT NULL COMMENT '块序号（从0开始）',
    content VARCHAR(1200) NOT NULL COMMENT '分块文本',
    embedding JSON NOT NULL COMMENT '向量（1024维）',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (chunk_id),
    KEY idx_zyf_chunk_doc (doc_id),
    CONSTRAINT fk_zyf_chunk_doc FOREIGN KEY (doc_id)
        REFERENCES zyf_kb_doc (doc_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '知识库分块表';
```

## 三、字段说明

### zyf_session 会话表

| 字段 | 类型 | 说明 |
|---|---|---|
| session_id | INT UNSIGNED | 主键，自增 |
| title | VARCHAR(120) | 会话标题，新建时取首条提问前 24 字 |
| summary | TEXT | 早期对话压缩摘要，参与后续 system 提示词 |
| created_at / updated_at | DATETIME | 创建与最近活跃时间，列表按 updated_at 倒序 |

### zyf_message 消息表

| 字段 | 类型 | 说明 |
|---|---|---|
| message_id | BIGINT UNSIGNED | 主键，自增 |
| session_id | INT UNSIGNED | 外键，级联删除 |
| role | ENUM | user / assistant，system 提示词不落库 |
| content | MEDIUMTEXT | 消息正文 |
| prompt_tokens / completion_tokens | INT UNSIGNED | 该次调用消耗的 Token，来自接口 usage |
| created_at | DATETIME | 发送时间 |

### zyf_kb_doc 文档表

| 字段 | 类型 | 说明 |
|---|---|---|
| doc_id | INT UNSIGNED | 主键，自增 |
| file_name | VARCHAR(200) | 原始文件名 |
| file_type | VARCHAR(20) | txt / md / pdf |
| file_size | INT UNSIGNED | 字节数 |
| chunk_count | INT UNSIGNED | 切分块数 |
| status | ENUM | parsing / ready / failed |

### zyf_kb_chunk 分块表

| 字段 | 类型 | 说明 |
|---|---|---|
| chunk_id | BIGINT UNSIGNED | 主键，自增 |
| doc_id | INT UNSIGNED | 外键，级联删除 |
| chunk_index | INT UNSIGNED | 块序号，用于展示「第 N 块」 |
| content | VARCHAR(1200) | 分块文本，约 360 字 |
| embedding | JSON | bge-m3 生成的 1024 维向量数组 |

> 说明：向量检索由 Node 服务端对 JSON 数组做余弦相似度计算，结果缓存于进程内存，上传或删除文档后自动失效。数据量较大时可改用 MySQL 8.0 的 `VECTOR` 类型或专用向量库。

## 四、测试数据（不少于 8 条）

```sql
USE zyf_llm_app;

-- 会话：2 条
INSERT INTO zyf_session (session_id, title, summary) VALUES
(1, 'CSS 里 flex:1 是什么意思？', NULL),
(2, 'RAG 的完整链路分哪几个阶段？', '用户询问 RAG 链路，已按解析、切分、向量化、检索、生成五阶段作答。');

-- 消息：6 条
INSERT INTO zyf_message (session_id, role, content, prompt_tokens, completion_tokens) VALUES
(1, 'user', 'CSS 里 flex:1 是什么意思？请结合知识库回答', 0, 0),
(1, 'assistant', '`flex: 1` 是 `flex-grow: 1; flex-shrink: 1; flex-basis: 0%` 的简写，表示子项平分剩余空间 [1]。', 850, 311),
(1, 'user', '再举一个布局上的例子', 0, 0),
(1, 'assistant', '侧边栏用 `flex: 0 0 260px`，内容区用 `flex: 1`，即可实现固定侧栏加自适应主体 [1]。', 920, 168),
(2, 'user', 'RAG 的完整链路分哪几个阶段？', 0, 0),
(2, 'assistant', '解析、切分、向量化、存储与检索、生成五个阶段 [1]。', 812, 96);

-- 知识库文档：3 条
INSERT INTO zyf_kb_doc (doc_id, file_name, file_type, file_size, chunk_count, status) VALUES
(1, '01-HTML5与语义化结构.md', 'md', 3015, 5, 'ready'),
(2, '02-CSS3布局与响应式设计.md', 'md', 3240, 6, 'ready'),
(3, '04-数据可视化Canvas-SVG-ECharts.md', 'md', 2980, 8, 'ready');

-- 知识库分块：3 条（embedding 实际为 1024 维数组，此处仅示例前若干位）
INSERT INTO zyf_kb_chunk (doc_id, chunk_index, content, embedding) VALUES
(2, 1, 'Flex 布局：flex: 1 是 flex-grow: 1; flex-shrink: 1; flex-basis: 0% 的简写，表示子项平分剩余空间。', '[0.0123, -0.0456, 0.0789]'),
(2, 2, 'min-width: 0 是 flex 子项中被低估的细节：默认 min-width: auto 会让子项无法收缩，导致长文本撑破布局。', '[0.0234, -0.0567, 0.0891]'),
(3, 4, 'Canvas 是位图画布，没有 DOM 节点；SVG 是矢量图，每个图形都是 DOM 节点，可绑定事件与 CSS。', '[0.0345, -0.0678, 0.0912]');

-- 验证
SELECT 'session' AS t, COUNT(*) AS n FROM zyf_session
UNION ALL SELECT 'message', COUNT(*) FROM zyf_message
UNION ALL SELECT 'kb_doc', COUNT(*) FROM zyf_kb_doc
UNION ALL SELECT 'kb_chunk', COUNT(*) FROM zyf_kb_chunk;
```

以上共 14 条测试数据（2 会话 + 6 消息 + 3 文档 + 3 分块），满足不少于 8 条的要求。

## 五、常用查询

```sql
-- 会话列表（含消息条数，按最近活跃排序）
SELECT s.session_id, s.title, s.updated_at,
       (SELECT COUNT(*) FROM zyf_message m WHERE m.session_id = s.session_id) AS message_count
FROM zyf_session s
ORDER BY s.updated_at DESC;

-- 某会话的历史消息
SELECT message_id, role, content, created_at
FROM zyf_message
WHERE session_id = 1
ORDER BY message_id ASC;

-- 会话 Token 消耗统计
SELECT session_id, SUM(prompt_tokens) AS pt, SUM(completion_tokens) AS ct
FROM zyf_message
GROUP BY session_id;

-- 知识库规模
SELECT COUNT(*) AS doc_count, SUM(chunk_count) AS chunk_count
FROM zyf_kb_doc WHERE status = 'ready';
```
