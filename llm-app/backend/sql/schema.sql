-- 姓名：张耀夫 日期：2026-11-12 功能名称：LLM 应用数据库建表脚本（MySQL 8.0）
CREATE DATABASE IF NOT EXISTS zyf_llm_app
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;

USE zyf_llm_app;

-- 会话表
CREATE TABLE IF NOT EXISTS zyf_session (
    session_id INT UNSIGNED AUTO_INCREMENT COMMENT '会话ID',
    title VARCHAR(120) NOT NULL DEFAULT '新会话' COMMENT '会话标题',
    summary TEXT NULL COMMENT '更早对话的压缩摘要',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (session_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '会话表';

-- 消息表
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

-- 知识库文档表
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

-- 知识库分块表（embedding 以 JSON 数组保存，检索时在服务端计算余弦相似度）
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
