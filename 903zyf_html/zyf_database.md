<!-- 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash -->

# 数据库记录（追加写入，禁止覆盖历史内容）

> 当前尚未建表。每次建表、改表或插入测试数据后，按执行顺序在此追加完整 SQL。

---

## 2026-12-04 09:16:18 智能家居数据库初始化（zyf_smart_home）

- **使用模型**：DeepSeek-V4.1-Flash
- **执行内容**：创建 zyf_smart_home 库；zyf_category（8 条）、zyf_home_user（2000 条）、zyf_usage_log（80000 条）、zyf_review（20000 条），合计 10 万条业务数据。
- **数据趋势**：使用记录按月 2000→12000 递增，活跃用户 600→2000，品类 2→8；评价月均评分 2.19→4.34，口碑分 4.03→8.33。
- **重建方式**：在新机器执行下方 SQL 即可完整重建。

```sql
-- ============================================================
-- 智能家居使用与评价数据库初始化脚本（zyf_smart_home）
-- 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
-- 说明：执行本文件即可在新机器完整重建数据库（8 品类 / 2000 用户 / 80000 使用记录 / 20000 评价）
-- ============================================================

CREATE DATABASE IF NOT EXISTS zyf_smart_home
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE zyf_smart_home;

DROP TABLE IF EXISTS zyf_review;
DROP TABLE IF EXISTS zyf_usage_log;
DROP TABLE IF EXISTS zyf_home_user;
DROP TABLE IF EXISTS zyf_category;

SET SESSION cte_max_recursion_depth = 1000000;

-- ------------------------------------------------------------
-- 1. 品类维度表
-- ------------------------------------------------------------
CREATE TABLE zyf_category (
    zyf_id TINYINT UNSIGNED NOT NULL COMMENT '品类主键',
    zyf_code VARCHAR(30) NOT NULL COMMENT '品类编码',
    zyf_name VARCHAR(50) NOT NULL COMMENT '品类名称',
    zyf_launch_month TINYINT NOT NULL COMMENT '本年度上线月份',
    zyf_description VARCHAR(200) NOT NULL DEFAULT '' COMMENT '品类说明',
    zyf_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (zyf_id),
    UNIQUE KEY zyf_uk_category_code (zyf_code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '智能家居品类维度表';

INSERT INTO zyf_category (zyf_id, zyf_code, zyf_name, zyf_launch_month, zyf_description) VALUES
(1, 'lighting', '智能照明', 1, '智能灯泡、灯带与场景开关'),
(2, 'security', '智能安防', 1, '摄像头、门窗传感器与报警联动'),
(3, 'climate', '智能温控', 2, '空调伴侣、温湿度传感器与恒温控制'),
(4, 'av', '智能影音', 2, '智能音箱、电视与背景音乐'),
(5, 'curtain', '智能窗帘', 3, '电动窗帘与遮阳联动'),
(6, 'cleaning', '智能清洁', 5, '扫地机器人与洗地机'),
(7, 'kitchen', '智能厨电', 7, '智能冰箱、烤箱与烟灶联动'),
(8, 'lock', '智能门锁', 9, '指纹锁、猫眼与临时密码');

-- ------------------------------------------------------------
-- 2. 用户维度表（2000 条，确定性公式生成）
-- ------------------------------------------------------------
CREATE TABLE zyf_home_user (
    zyf_id INT UNSIGNED NOT NULL COMMENT '用户主键',
    zyf_nickname VARCHAR(50) NOT NULL COMMENT '用户昵称',
    zyf_city VARCHAR(30) NOT NULL COMMENT '所在城市',
    zyf_house_type VARCHAR(20) NOT NULL COMMENT '户型',
    zyf_register_date DATE NOT NULL COMMENT '注册日期',
    zyf_status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1正常 0停用',
    zyf_created_at DATETIME NOT NULL COMMENT '创建时间',
    PRIMARY KEY (zyf_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '智能家居用户维度表';

INSERT INTO zyf_home_user (zyf_id, zyf_nickname, zyf_city, zyf_house_type, zyf_register_date, zyf_status, zyf_created_at)
WITH RECURSIVE zyf_seq (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM zyf_seq WHERE n < 2000
)
SELECT n,
    CONCAT('用户', LPAD(n, 4, '0')),
    ELT(1 + MOD(n, 10), '北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '南京', '西安', '沈阳'),
    ELT(1 + MOD(n, 4), '小户型', '两居室', '三居室', '复式'),
    DATE_ADD('2025-01-01', INTERVAL MOD(n * 7, 364) DAY),
    1,
    DATE_ADD(DATE_ADD('2025-01-01', INTERVAL MOD(n * 7, 364) DAY), INTERVAL MOD(n * 331, 86400) SECOND)
FROM zyf_seq;

-- ------------------------------------------------------------
-- 3. 使用记录表（80000 条：按月 2000→12000 递增，品类由 2 类扩展到 8 类）
-- ------------------------------------------------------------
CREATE TABLE zyf_usage_log (
    zyf_id BIGINT UNSIGNED NOT NULL COMMENT '使用记录主键',
    zyf_user_id INT UNSIGNED NOT NULL COMMENT '用户ID',
    zyf_category_id TINYINT UNSIGNED NOT NULL COMMENT '品类ID',
    zyf_usage_date DATE NOT NULL COMMENT '使用日期',
    zyf_month TINYINT NOT NULL COMMENT '使用月份（1-12）',
    zyf_usage_count INT NOT NULL COMMENT '当天使用次数',
    zyf_duration_minutes INT NOT NULL COMMENT '当天使用总时长（分钟）',
    zyf_device_count TINYINT NOT NULL COMMENT '涉及设备数',
    zyf_created_at DATETIME NOT NULL COMMENT '记录时间',
    PRIMARY KEY (zyf_id),
    KEY zyf_idx_usage_month (zyf_month, zyf_category_id),
    KEY zyf_idx_usage_user (zyf_user_id),
    KEY zyf_idx_usage_date (zyf_usage_date),
    CONSTRAINT zyf_fk_usage_user FOREIGN KEY (zyf_user_id) REFERENCES zyf_home_user (zyf_id),
    CONSTRAINT zyf_fk_usage_category FOREIGN KEY (zyf_category_id) REFERENCES zyf_category (zyf_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '智能家居使用记录表';

INSERT INTO zyf_usage_log (zyf_id, zyf_user_id, zyf_category_id, zyf_usage_date, zyf_month, zyf_usage_count, zyf_duration_minutes, zyf_device_count, zyf_created_at)
WITH RECURSIVE zyf_seq (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM zyf_seq WHERE n < 80000
),
zyf_base AS (
    SELECT n,
        CASE
            WHEN n <= 2000 THEN 1
            WHEN n <= 4800 THEN 2
            WHEN n <= 8400 THEN 3
            WHEN n <= 12800 THEN 4
            WHEN n <= 18100 THEN 5
            WHEN n <= 24300 THEN 6
            WHEN n <= 31300 THEN 7
            WHEN n <= 39200 THEN 8
            WHEN n <= 47900 THEN 9
            WHEN n <= 57400 THEN 10
            WHEN n <= 68000 THEN 11
            ELSE 12
        END AS zyf_m
    FROM zyf_seq
),
zyf_dated AS (
    SELECT n, zyf_m,
        DATE(CONCAT('2026-', LPAD(zyf_m, 2, '0'), '-', LPAD(1 + MOD(n * 11, 28), 2, '0'))) AS zyf_d
    FROM zyf_base
)
SELECT n,
    1 + MOD(n * 17,
        CASE zyf_m
            WHEN 1 THEN 600
            WHEN 2 THEN 800
            WHEN 3 THEN 1000
            WHEN 4 THEN 1150
            WHEN 5 THEN 1300
            WHEN 6 THEN 1450
            WHEN 7 THEN 1600
            WHEN 8 THEN 1720
            WHEN 9 THEN 1830
            WHEN 10 THEN 1920
            WHEN 11 THEN 1980
            ELSE 2000
        END),
    CASE zyf_m
        WHEN 1 THEN 1 + MOD(n * 11 + zyf_m, 2)
        WHEN 2 THEN 1 + MOD(n * 11 + zyf_m, 4)
        WHEN 3 THEN 1 + MOD(n * 11 + zyf_m, 5)
        WHEN 4 THEN 1 + MOD(n * 11 + zyf_m, 5)
        WHEN 5 THEN 1 + MOD(n * 11 + zyf_m, 6)
        WHEN 6 THEN 1 + MOD(n * 11 + zyf_m, 6)
        WHEN 7 THEN 1 + MOD(n * 11 + zyf_m, 7)
        WHEN 8 THEN 1 + MOD(n * 11 + zyf_m, 7)
        ELSE 1 + MOD(n * 11 + zyf_m, 8)
    END,
    zyf_d,
    zyf_m,
    1 + MOD(n, 3),
    15 + MOD(n * 17, 105),
    1 + MOD(n, 3),
    DATE_ADD(zyf_d, INTERVAL MOD(n * 137, 86400) SECOND)
FROM zyf_dated;

-- ------------------------------------------------------------
-- 4. 评价表（20000 条：月均评分约 2.2→4.3，口碑同步由差到好）
-- ------------------------------------------------------------
CREATE TABLE zyf_review (
    zyf_id BIGINT UNSIGNED NOT NULL COMMENT '评价主键',
    zyf_user_id INT UNSIGNED NOT NULL COMMENT '用户ID',
    zyf_category_id TINYINT UNSIGNED NOT NULL COMMENT '品类ID',
    zyf_month TINYINT NOT NULL COMMENT '评价月份（1-12）',
    zyf_review_date DATE NOT NULL COMMENT '评价日期',
    zyf_rating TINYINT NOT NULL COMMENT '评分：1-5 星',
    zyf_reputation_score DECIMAL(3, 1) NOT NULL COMMENT '口碑分：0-10',
    zyf_content VARCHAR(200) NOT NULL COMMENT '评价内容',
    zyf_created_at DATETIME NOT NULL COMMENT '评价时间',
    PRIMARY KEY (zyf_id),
    KEY zyf_idx_review_month (zyf_month),
    KEY zyf_idx_review_rating (zyf_rating),
    KEY zyf_idx_review_category (zyf_category_id),
    CONSTRAINT zyf_fk_review_user FOREIGN KEY (zyf_user_id) REFERENCES zyf_home_user (zyf_id),
    CONSTRAINT zyf_fk_review_category FOREIGN KEY (zyf_category_id) REFERENCES zyf_category (zyf_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '智能家居用户评价表';

INSERT INTO zyf_review (zyf_id, zyf_user_id, zyf_category_id, zyf_month, zyf_review_date, zyf_rating, zyf_reputation_score, zyf_content, zyf_created_at)
WITH RECURSIVE zyf_seq (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM zyf_seq WHERE n < 20000
),
zyf_base AS (
    SELECT n,
        CASE
            WHEN n <= 800 THEN 1
            WHEN n <= 1800 THEN 2
            WHEN n <= 3000 THEN 3
            WHEN n <= 4350 THEN 4
            WHEN n <= 5850 THEN 5
            WHEN n <= 7450 THEN 6
            WHEN n <= 9200 THEN 7
            WHEN n <= 11050 THEN 8
            WHEN n <= 13000 THEN 9
            WHEN n <= 15100 THEN 10
            WHEN n <= 17400 THEN 11
            ELSE 12
        END AS zyf_m,
        MOD(n * 37 + 11, 100) AS zyf_score
    FROM zyf_seq
),
zyf_rated AS (
    SELECT n, zyf_m,
        CASE zyf_m
            WHEN 1 THEN CASE WHEN zyf_score < 28 THEN 1 WHEN zyf_score < 68 THEN 2 WHEN zyf_score < 88 THEN 3 WHEN zyf_score < 97 THEN 4 ELSE 5 END
            WHEN 2 THEN CASE WHEN zyf_score < 24 THEN 1 WHEN zyf_score < 62 THEN 2 WHEN zyf_score < 84 THEN 3 WHEN zyf_score < 96 THEN 4 ELSE 5 END
            WHEN 3 THEN CASE WHEN zyf_score < 20 THEN 1 WHEN zyf_score < 54 THEN 2 WHEN zyf_score < 79 THEN 3 WHEN zyf_score < 94 THEN 4 ELSE 5 END
            WHEN 4 THEN CASE WHEN zyf_score < 16 THEN 1 WHEN zyf_score < 46 THEN 2 WHEN zyf_score < 73 THEN 3 WHEN zyf_score < 92 THEN 4 ELSE 5 END
            WHEN 5 THEN CASE WHEN zyf_score < 12 THEN 1 WHEN zyf_score < 38 THEN 2 WHEN zyf_score < 66 THEN 3 WHEN zyf_score < 89 THEN 4 ELSE 5 END
            WHEN 6 THEN CASE WHEN zyf_score < 9 THEN 1 WHEN zyf_score < 30 THEN 2 WHEN zyf_score < 58 THEN 3 WHEN zyf_score < 85 THEN 4 ELSE 5 END
            WHEN 7 THEN CASE WHEN zyf_score < 7 THEN 1 WHEN zyf_score < 23 THEN 2 WHEN zyf_score < 50 THEN 3 WHEN zyf_score < 81 THEN 4 ELSE 5 END
            WHEN 8 THEN CASE WHEN zyf_score < 5 THEN 1 WHEN zyf_score < 17 THEN 2 WHEN zyf_score < 42 THEN 3 WHEN zyf_score < 76 THEN 4 ELSE 5 END
            WHEN 9 THEN CASE WHEN zyf_score < 4 THEN 1 WHEN zyf_score < 13 THEN 2 WHEN zyf_score < 35 THEN 3 WHEN zyf_score < 71 THEN 4 ELSE 5 END
            WHEN 10 THEN CASE WHEN zyf_score < 3 THEN 1 WHEN zyf_score < 10 THEN 2 WHEN zyf_score < 28 THEN 3 WHEN zyf_score < 65 THEN 4 ELSE 5 END
            WHEN 11 THEN CASE WHEN zyf_score < 2 THEN 1 WHEN zyf_score < 7 THEN 2 WHEN zyf_score < 21 THEN 3 WHEN zyf_score < 57 THEN 4 ELSE 5 END
            ELSE CASE WHEN zyf_score < 1 THEN 1 WHEN zyf_score < 4 THEN 2 WHEN zyf_score < 14 THEN 3 WHEN zyf_score < 47 THEN 4 ELSE 5 END
        END AS zyf_rating
    FROM zyf_base
),
zyf_final AS (
    SELECT n, zyf_m, zyf_rating,
        DATE(CONCAT('2026-', LPAD(zyf_m, 2, '0'), '-', LPAD(1 + MOD(n * 13, 28), 2, '0'))) AS zyf_d,
        CASE zyf_m
            WHEN 1 THEN 1 + MOD(n * 13 + zyf_m, 2)
            WHEN 2 THEN 1 + MOD(n * 13 + zyf_m, 4)
            WHEN 3 THEN 1 + MOD(n * 13 + zyf_m, 5)
            WHEN 4 THEN 1 + MOD(n * 13 + zyf_m, 5)
            WHEN 5 THEN 1 + MOD(n * 13 + zyf_m, 6)
            WHEN 6 THEN 1 + MOD(n * 13 + zyf_m, 6)
            WHEN 7 THEN 1 + MOD(n * 13 + zyf_m, 7)
            WHEN 8 THEN 1 + MOD(n * 13 + zyf_m, 7)
            ELSE 1 + MOD(n * 13 + zyf_m, 8)
        END AS zyf_category_id
    FROM zyf_rated
)
SELECT t.n,
    1 + MOD(t.n * 17, 2000),
    t.zyf_category_id,
    t.zyf_m,
    t.zyf_d,
    t.zyf_rating,
    ROUND(t.zyf_rating * 2 - 0.5 + MOD(t.n, 4) * 0.1, 1),
    CASE t.zyf_rating
        WHEN 1 THEN ELT(1 + MOD(t.n, 2),
            CONCAT('用起来太糟心了，', c.zyf_name, '经常掉线，App 响应也慢。'),
            CONCAT('安装后就后悔了，', c.zyf_name, '联动基本没法用。'))
        WHEN 2 THEN ELT(1 + MOD(t.n, 2),
            CONCAT(c.zyf_name, '功能倒是有，但经常断连，设置也麻烦。'),
            CONCAT('不太推荐，', c.zyf_name, '的稳定性还需要改进。'))
        WHEN 3 THEN ELT(1 + MOD(t.n, 2),
            CONCAT(c.zyf_name, '基础功能能用，稳定性和价格都一般。'),
            CONCAT('中规中矩吧，', c.zyf_name, '没有想象中那么智能。'))
        WHEN 4 THEN ELT(1 + MOD(t.n, 2),
            CONCAT(c.zyf_name, '整体挺方便，偶尔有小问题，不影响日常使用。'),
            CONCAT('体验不错，', c.zyf_name, '的联动比之前顺畅多了。'))
        ELSE ELT(1 + MOD(t.n, 2),
            CONCAT(c.zyf_name, '联动很顺畅，回家自动开灯开空调，非常省心。'),
            CONCAT('强烈推荐，', c.zyf_name, '响应快，老人小孩都会用。'))
    END,
    DATE_ADD(t.zyf_d, INTERVAL MOD(t.n * 211, 86400) SECOND)
FROM zyf_final t
JOIN zyf_category c ON c.zyf_id = t.zyf_category_id;
```

---

## 2026-12-04 09:28:47 新增安斯库姆四重奏数据表

- **使用模型**：DeepSeek-V4.1-Flash
- **执行内容**：创建 zyf_anscombe_point 表并写入 4 组共 44 条标准数据点，供数据查询页的安斯库姆四重奏图表使用。
```sql
-- 安斯库姆四重奏数据表（44 条标准数据点）
USE zyf_smart_home;

DROP TABLE IF EXISTS zyf_anscombe_point;

CREATE TABLE zyf_anscombe_point (
    zyf_id TINYINT UNSIGNED NOT NULL COMMENT '数据点主键',
    zyf_dataset TINYINT UNSIGNED NOT NULL COMMENT '数据集编号 1-4，对应 I-IV',
    zyf_x DECIMAL(3, 1) NOT NULL COMMENT 'x 值',
    zyf_y DECIMAL(4, 2) NOT NULL COMMENT 'y 值',
    PRIMARY KEY (zyf_id),
    KEY zyf_idx_anscombe_dataset (zyf_dataset)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '安斯库姆四重奏标准数据表';

INSERT INTO zyf_anscombe_point (zyf_id, zyf_dataset, zyf_x, zyf_y) VALUES
(1, 1, 10.0, 8.04), (2, 1, 8.0, 6.95), (3, 1, 13.0, 7.58), (4, 1, 9.0, 8.81),
(5, 1, 11.0, 8.33), (6, 1, 14.0, 9.96), (7, 1, 6.0, 7.24), (8, 1, 4.0, 4.26),
(9, 1, 12.0, 10.84), (10, 1, 7.0, 4.82), (11, 1, 5.0, 5.68),
(12, 2, 10.0, 9.14), (13, 2, 8.0, 8.14), (14, 2, 13.0, 8.74), (15, 2, 9.0, 8.77),
(16, 2, 11.0, 9.26), (17, 2, 14.0, 8.10), (18, 2, 6.0, 6.13), (19, 2, 4.0, 3.10),
(20, 2, 12.0, 9.13), (21, 2, 7.0, 7.26), (22, 2, 5.0, 4.74),
(23, 3, 10.0, 7.46), (24, 3, 8.0, 6.77), (25, 3, 13.0, 12.74), (26, 3, 9.0, 7.11),
(27, 3, 11.0, 7.81), (28, 3, 14.0, 8.84), (29, 3, 6.0, 6.08), (30, 3, 4.0, 5.39),
(31, 3, 12.0, 8.15), (32, 3, 7.0, 6.42), (33, 3, 5.0, 5.73),
(34, 4, 8.0, 6.58), (35, 4, 8.0, 5.76), (36, 4, 8.0, 7.71), (37, 4, 8.0, 8.84),
(38, 4, 8.0, 8.47), (39, 4, 8.0, 7.04), (40, 4, 8.0, 5.25), (41, 4, 19.0, 12.50),
(42, 4, 8.0, 5.56), (43, 4, 8.0, 7.91), (44, 4, 8.0, 6.89);
```

---

## 2026-12-04 17:47:20 新增账号表与演示账号

- **使用模型**：DeepSeek-V4.1-Flash
- **执行内容**：创建 zyf_account 账号表，新增 8 个用户档案（zyf_id 2001-2008）与 8 个账号，统一初始密码 `123456`；其中 `demo / 123456` 为演示账号，其余为测试账号。
- **密码方案**：Node.js `crypto.scryptSync` 加盐哈希，格式 `scrypt$盐$哈希`；登录令牌为 HS256 JWT，有效期 7 天。
```sql
-- 账号认证表（8 个测试账号，密码均为 123456）
USE zyf_smart_home;

CREATE TABLE zyf_account (
    zyf_id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '账号主键',
    zyf_user_id INT UNSIGNED NOT NULL COMMENT '关联用户档案ID',
    zyf_username VARCHAR(50) NOT NULL COMMENT '登录用户名',
    zyf_password_hash VARCHAR(200) NOT NULL COMMENT 'scrypt 密码哈希（scrypt$盐$哈希）',
    zyf_role VARCHAR(20) NOT NULL DEFAULT 'user' COMMENT '角色：user/admin',
    zyf_status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1正常 0停用',
    zyf_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    zyf_updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (zyf_id),
    UNIQUE KEY zyf_uk_account_username (zyf_username),
    UNIQUE KEY zyf_uk_account_user (zyf_user_id),
    CONSTRAINT zyf_fk_account_user FOREIGN KEY (zyf_user_id) REFERENCES zyf_home_user (zyf_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '项目登录账号表';

INSERT INTO zyf_home_user (zyf_id, zyf_nickname, zyf_city, zyf_house_type, zyf_register_date, zyf_status, zyf_created_at) VALUES
(2001, '演示账号', '杭州', '三居室', '2026-01-01', 1, '2026-01-01 09:00:00'),
(2002, '张耀夫', '南京', '两居室', '2026-01-05', 1, '2026-01-05 10:00:00'),
(2003, '刘一', '北京', '小户型', '2026-02-11', 1, '2026-02-11 11:20:00'),
(2004, '陈曦', '上海', '三居室', '2026-03-08', 1, '2026-03-08 14:30:00'),
(2005, '王楠', '广州', '复式', '2026-04-16', 1, '2026-04-16 16:10:00'),
(2006, '赵磊', '深圳', '两居室', '2026-05-21', 1, '2026-05-21 08:45:00'),
(2007, '孙琪', '成都', '三居室', '2026-06-09', 1, '2026-06-09 19:05:00'),
(2008, '周宇', '武汉', '小户型', '2026-07-18', 1, '2026-07-18 12:40:00');

INSERT INTO zyf_account (zyf_id, zyf_user_id, zyf_username, zyf_password_hash, zyf_role, zyf_status, zyf_created_at, zyf_updated_at) VALUES
(1, 2001, 'demo', 'scrypt$zyf_demo_salt_2026$4d45e5db0c565a3782ebc4103fc39861c53ab51f2629c9359cb68ce41cf7fe013972693222f6e375ebcd0d173cadee39abfea0086bcf06fcec7fc4ca34833823', 'user', 1, '2026-01-01 09:00:00', '2026-01-01 09:00:00'),
(2, 2002, 'zhangyaofu', 'scrypt$zyf_salt_zhangyaofu_2026$24c7504d42ba2eaa80914828142e810cb8556c5d8359f890d7c8dc31fca842b01b55a67289a67f4ef72d240cea07bab85be7c2b61c2d88df89cae53ac78d14f0', 'admin', 1, '2026-01-05 10:00:00', '2026-01-05 10:00:00'),
(3, 2003, 'liuyi', 'scrypt$zyf_salt_liuyi_2026$29fd6ce5af3cd77502861a2488b2f8198073839062b83f07445a3f34bdaa866c94804dc01077a29e7e7af0d01f12b0e1878efd1f292ea32bf41495667ea3a50f', 'user', 1, '2026-02-11 11:20:00', '2026-02-11 11:20:00'),
(4, 2004, 'chenxi', 'scrypt$zyf_salt_chenxi_2026$40cfd13c8e971b52911256946cb17594fd67d036418aa277da1b52078de542f743d81cff8e9039cb26df15df061d639303402a615376f8a0667f7c7d278a57de', 'user', 1, '2026-03-08 14:30:00', '2026-03-08 14:30:00'),
(5, 2005, 'wangnan', 'scrypt$zyf_salt_wangnan_2026$d511b69a1323472f88508e949482de5c85f1ef906a02f6f7560aa6d0c19863cf09f4067b76e018c0422409538429d66df6d45da171cd6686e1e070b4b098977f', 'user', 1, '2026-04-16 16:10:00', '2026-04-16 16:10:00'),
(6, 2006, 'zhaolei', 'scrypt$zyf_salt_zhaolei_2026$8fdf2ab45b3b88ddf01564a6540066139552aa951ca3aa5fbeca788973becf61be1e90c9cef87348387d6d3a6cd81f6657f3a9e5d3f45b8492d889c1213598ab', 'user', 1, '2026-05-21 08:45:00', '2026-05-21 08:45:00'),
(7, 2007, 'sunqi', 'scrypt$zyf_salt_sunqi_2026$75cf812938cdf99f9dd8efc1c88ba3837952683e1865fcc1fd66b09b7a30f69633c25b4ba90d1930767365502c4a23f5d56ce52bef94072793e79cf1f7c065d2', 'user', 1, '2026-06-09 19:05:00', '2026-06-09 19:05:00'),
(8, 2008, 'zhouyu', 'scrypt$zyf_salt_zhouyu_2026$72a9699cd24a97102df1ba2b149061ac40fc68f48525dbff201f1dd9380eb4d2b28d0a23742b104ac5a9cfe9e2f30bba5cb5a66ca56b6335629c9edfda86bd4a', 'user', 1, '2026-07-18 12:40:00', '2026-07-18 12:40:00');
```

---

## 2026-12-07 15:29:33 新增“张耀夫”课程评价

- **使用模型**：DeepSeek-V4.1-Flash
- **执行内容**：用户“张耀夫”已存在（zyf_id=2002），无需新增用户；新增 1 条评价（zyf_id=20003，品类 1 智能照明），评分 5，口碑分 9.9。
- **执行 SQL**：

```sql
INSERT INTO zyf_review (zyf_id, zyf_user_id, zyf_category_id, zyf_month, zyf_review_date, zyf_rating, zyf_reputation_score, zyf_content, zyf_created_at)
VALUES (20003, 2002, 1, 12, '2026-12-07', 5, 9.9, '高级网页设计夯爆了！！', NOW());

SELECT r.zyf_id, u.zyf_nickname, r.zyf_rating, r.zyf_reputation_score, r.zyf_content
FROM zyf_review r
JOIN zyf_home_user u ON u.zyf_id = r.zyf_user_id
WHERE r.zyf_id = 20003;
```
