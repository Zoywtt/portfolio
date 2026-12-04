// 姓名：张耀夫 日期：2026-11-12 功能名称：会话管理接口（列表、创建、重命名、删除、历史消息）
const zyf_express = require("express");
const zyf_sessionLib = require("../lib/session");
const zyf_db = require("../lib/db");

const zyf_router = zyf_express.Router();

function zyf_ok(zyf_res, zyf_data) {
    zyf_res.json({ code: 0, msg: "ok", data: zyf_data });
}

/* GET /api/sessions 会话列表 */
zyf_router.get("/", async function (zyf_req, zyf_res) {
    try {
        const zyf_rows = await zyf_sessionLib.zyf_listSessions();
        zyf_ok(zyf_res, zyf_rows);
    } catch (zyf_e) {
        console.error("[会话列表失败]", zyf_e.message);
        zyf_res.json({ code: 5002, msg: "会话列表查询失败：" + zyf_e.message, data: null });
    }
});

/* POST /api/sessions 新建会话 */
zyf_router.post("/", async function (zyf_req, zyf_res) {
    try {
        const zyf_title = (zyf_req.body && zyf_req.body.title) || "新会话";
        const zyf_id = await zyf_sessionLib.zyf_createSession(zyf_title);
        zyf_ok(zyf_res, { sessionId: zyf_id, title: zyf_title });
    } catch (zyf_e) {
        zyf_res.json({ code: 5003, msg: "新建会话失败：" + zyf_e.message, data: null });
    }
});

/* PATCH /api/sessions/:id 重命名 */
zyf_router.patch("/:id", async function (zyf_req, zyf_res) {
    try {
        const zyf_id = Number(zyf_req.params.id);
        const zyf_title = zyf_req.body && String(zyf_req.body.title || "").trim();
        if (!zyf_id || !zyf_title) {
            return zyf_res.json({ code: 4003, msg: "会话ID或标题不合法", data: null });
        }
        await zyf_sessionLib.zyf_renameSession(zyf_id, zyf_title.slice(0, 120));
        zyf_ok(zyf_res, { sessionId: zyf_id, title: zyf_title });
    } catch (zyf_e) {
        zyf_res.json({ code: 5004, msg: "重命名失败：" + zyf_e.message, data: null });
    }
});

/* DELETE /api/sessions/:id 删除会话（消息级联删除） */
zyf_router.delete("/:id", async function (zyf_req, zyf_res) {
    try {
        const zyf_id = Number(zyf_req.params.id);
        if (!zyf_id) {
            return zyf_res.json({ code: 4004, msg: "会话ID不合法", data: null });
        }
        await zyf_sessionLib.zyf_deleteSession(zyf_id);
        zyf_ok(zyf_res, { sessionId: zyf_id });
    } catch (zyf_e) {
        zyf_res.json({ code: 5005, msg: "删除会话失败：" + zyf_e.message, data: null });
    }
});

/* GET /api/sessions/:id/messages 历史消息 */
zyf_router.get("/:id/messages", async function (zyf_req, zyf_res) {
    try {
        const zyf_id = Number(zyf_req.params.id);
        const zyf_session = await zyf_sessionLib.zyf_getSession(zyf_id);
        if (!zyf_session) {
            return zyf_res.json({ code: 4005, msg: "会话不存在", data: null });
        }
        const zyf_rows = await zyf_db.zyf_query(
            "SELECT message_id, role, content, prompt_tokens, completion_tokens, created_at " +
            "FROM zyf_message WHERE session_id = ? ORDER BY message_id ASC",
            [zyf_id]
        );
        zyf_ok(zyf_res, { session: zyf_session, messages: zyf_rows });
    } catch (zyf_e) {
        zyf_res.json({ code: 5006, msg: "历史消息查询失败：" + zyf_e.message, data: null });
    }
});

module.exports = zyf_router;
