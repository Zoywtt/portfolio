// 姓名：张耀夫 日期：2026-11-12 功能名称：会话与消息的数据访问、上下文压缩
const zyf_db = require("./db");
const zyf_llm = require("./llm");

/* 超过该消息条数触发压缩，保留最近 8 条原文 */
const ZYF_COMPRESS_TRIGGER = 14;
const ZYF_KEEP_RECENT = 8;

async function zyf_createSession(zyf_title) {
    const zyf_rows = await zyf_db.zyf_query(
        "INSERT INTO zyf_session (title) VALUES (?)",
        [String(zyf_title || "新会话").slice(0, 120)]
    );
    return zyf_rows.insertId;
}

async function zyf_getSession(zyf_id) {
    const zyf_rows = await zyf_db.zyf_query(
        "SELECT session_id, title, summary, created_at, updated_at FROM zyf_session WHERE session_id = ?",
        [zyf_id]
    );
    return zyf_rows[0] || null;
}

async function zyf_listSessions() {
    return zyf_db.zyf_query(
        "SELECT s.session_id, s.title, s.created_at, s.updated_at, " +
        "(SELECT COUNT(*) FROM zyf_message m WHERE m.session_id = s.session_id) AS message_count " +
        "FROM zyf_session s ORDER BY s.updated_at DESC"
    );
}

async function zyf_renameSession(zyf_id, zyf_title) {
    await zyf_db.zyf_query("UPDATE zyf_session SET title = ? WHERE session_id = ?", [zyf_title, zyf_id]);
}

async function zyf_deleteSession(zyf_id) {
    await zyf_db.zyf_query("DELETE FROM zyf_session WHERE session_id = ?", [zyf_id]);
}

async function zyf_saveMessage(zyf_sessionId, zyf_role, zyf_content, zyf_promptTokens, zyf_completionTokens) {
    await zyf_db.zyf_query(
        "INSERT INTO zyf_message (session_id, role, content, prompt_tokens, completion_tokens) VALUES (?, ?, ?, ?, ?)",
        [zyf_sessionId, zyf_role, zyf_content, zyf_promptTokens || 0, zyf_completionTokens || 0]
    );
    await zyf_db.zyf_query("UPDATE zyf_session SET updated_at = NOW() WHERE session_id = ?", [zyf_sessionId]);
}

async function zyf_getHistory(zyf_sessionId, zyf_limit) {
    const zyf_rows = await zyf_db.zyf_query(
        "SELECT message_id, role, content, created_at FROM zyf_message WHERE session_id = ? ORDER BY message_id ASC",
        [zyf_sessionId]
    );
    return zyf_limit ? zyf_rows.slice(-zyf_limit) : zyf_rows;
}

/**
 * 上下文压缩：消息条数超阈值时，把较早的消息交给模型摘要，
 * 摘要写入会话表并删除这些原始消息，只保留最近若干条
 */
async function zyf_maybeCompress(zyf_sessionId) {
    const zyf_rows = await zyf_getHistory(zyf_sessionId);
    if (zyf_rows.length <= ZYF_COMPRESS_TRIGGER) { return null; }

    const zyf_old = zyf_rows.slice(0, zyf_rows.length - ZYF_KEEP_RECENT);
    const zyf_session = await zyf_getSession(zyf_sessionId);
    const zyf_oldText = zyf_old.map(function (zyf_r) {
        return zyf_r.role + "：" + zyf_r.content;
    }).join("\n");

    const zyf_result = await zyf_llm.zyf_callChat([
        { role: "system", content: "你是会话摘要助手，请把对话压缩成不超过 200 字的中文摘要，保留用户的关键诉求、已给结论和未解决问题。" },
        { role: "user", content: (zyf_session && zyf_session.summary ? "已有摘要：" + zyf_session.summary + "\n\n" : "") + "待压缩对话：\n" + zyf_oldText }
    ], { temperature: 0.2, maxTokens: 300 });

    await zyf_db.zyf_query(
        "UPDATE zyf_session SET summary = ? WHERE session_id = ?",
        [zyf_result.zyf_content.slice(0, 2000), zyf_sessionId]
    );
    const zyf_ids = zyf_old.map(function (zyf_r) { return zyf_r.message_id; });
    await zyf_db.zyf_query("DELETE FROM zyf_message WHERE message_id IN (?)", [zyf_ids]);

    console.log("[上下文压缩] 会话 " + zyf_sessionId + " 压缩 " + zyf_ids.length + " 条消息");
    return { zyf_compressed: zyf_ids.length, zyf_summary: zyf_result.zyf_content };
}

module.exports = {
    zyf_createSession,
    zyf_getSession,
    zyf_listSessions,
    zyf_renameSession,
    zyf_deleteSession,
    zyf_saveMessage,
    zyf_getHistory,
    zyf_maybeCompress
};
