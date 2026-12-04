// 姓名：张耀夫 日期：2026-11-12 功能名称：AI 对话接口，RAG 检索 + 上下文管理 + 统一响应
const zyf_express = require("express");
const zyf_sessionLib = require("../lib/session");
const zyf_rag = require("../lib/rag");
const zyf_llm = require("../lib/llm");

const zyf_router = zyf_express.Router();

/* 统一响应格式 */
function zyf_ok(zyf_res, zyf_data) {
    zyf_res.json({ code: 0, msg: "ok", data: zyf_data });
}
function zyf_fail(zyf_res, zyf_code, zyf_msg, zyf_data) {
    zyf_res.json({ code: zyf_code, msg: zyf_msg, data: zyf_data || null });
}

/**
 * POST /api/ai/chat
 * 请求：{ sessionId?: number, message: string }
 * 响应：{ code, msg, data: { sessionId, answer, sources, usage, elapsed } }
 */
zyf_router.post("/chat", async function (zyf_req, zyf_res) {
    const zyf_start = Date.now();
    try {
        const zyf_body = zyf_req.body || {};
        const zyf_message = typeof zyf_body.message === "string" ? zyf_body.message.trim() : "";

        if (!zyf_message) {
            return zyf_fail(zyf_res, 4001, "消息不能为空");
        }
        if (zyf_message.length > 1000) {
            return zyf_fail(zyf_res, 4002, "消息过长，最多 1000 字");
        }

        /* 1. 定位或创建会话 */
        let zyf_sessionId = Number(zyf_body.sessionId) || 0;
        let zyf_session = zyf_sessionId ? await zyf_sessionLib.zyf_getSession(zyf_sessionId) : null;
        if (!zyf_session) {
            zyf_sessionId = await zyf_sessionLib.zyf_createSession(zyf_message.slice(0, 24));
            zyf_session = await zyf_sessionLib.zyf_getSession(zyf_sessionId);
        }

        /* 2. 用户消息落库 */
        await zyf_sessionLib.zyf_saveMessage(zyf_sessionId, "user", zyf_message);

        /* 3. 上下文压缩（超阈值时摘要早期消息） */
        let zyf_compress = null;
        try {
            zyf_compress = await zyf_sessionLib.zyf_maybeCompress(zyf_sessionId);
            if (zyf_compress) {
                zyf_session = await zyf_sessionLib.zyf_getSession(zyf_sessionId);
            }
        } catch (zyf_e) {
            console.error("[上下文压缩失败]", zyf_e.message);
        }

        /* 4. RAG 检索 */
        let zyf_chunks = [];
        try {
            zyf_chunks = await zyf_rag.zyf_retrieve(zyf_message, 4);
        } catch (zyf_e) {
            console.error("[RAG 检索失败]", zyf_e.message);
        }

        /* 5. 组装 messages：system（含知识片段） + 历史 */
        const zyf_history = await zyf_sessionLib.zyf_getHistory(zyf_sessionId, 20);
        const zyf_messages = [{
            role: "system",
            content: zyf_rag.zyf_buildSystemPrompt(zyf_chunks, zyf_session ? zyf_session.summary : "")
        }].concat(zyf_history.map(function (zyf_m) {
            return { role: zyf_m.role, content: zyf_m.content };
        }));

        /* 6. 打印请求体（服务端留证） */
        console.log("\n[发送给大模型] POST " + "/chat/completions");
        console.log(JSON.stringify({
            model: require("../lib/config").zyf_llmModel,
            messages: zyf_messages
        }, null, 2));

        /* 7. 调用大模型 */
        const zyf_result = await zyf_llm.zyf_callChat(zyf_messages);

        console.log("[接收自大模型] " + zyf_result.zyf_content);
        console.log("[Token 用量] " + JSON.stringify(zyf_result.zyf_usage));

        /* 8. 助手回复落库 */
        await zyf_sessionLib.zyf_saveMessage(
            zyf_sessionId, "assistant", zyf_result.zyf_content,
            zyf_result.zyf_usage.prompt_tokens, zyf_result.zyf_usage.completion_tokens
        );

        zyf_ok(zyf_res, {
            sessionId: zyf_sessionId,
            answer: zyf_result.zyf_content,
            sources: zyf_chunks.map(function (zyf_c, zyf_i) {
                return {
                    no: zyf_i + 1,
                    fileName: zyf_c.zyf_fileName,
                    chunkIndex: zyf_c.zyf_index,
                    score: zyf_c.zyf_score,
                    preview: zyf_c.zyf_content.slice(0, 90)
                };
            }),
            usage: zyf_result.zyf_usage,
            compressed: zyf_compress ? zyf_compress.zyf_compressed : 0,
            elapsed: Date.now() - zyf_start
        });
    } catch (zyf_err) {
        console.error("[对话接口失败]", zyf_err);
        zyf_fail(zyf_res, 5001, "大模型调用失败：" + zyf_err.message);
    }
});

module.exports = zyf_router;
