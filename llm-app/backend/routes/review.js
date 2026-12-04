// 姓名：张耀夫 日期：2026-11-16 功能名称：商业评论情感分类接口，中间层调用大模型输出结构化 JSON
const zyf_express = require("express");
const zyf_config = require("../lib/config");
const { zyf_callChat } = require("../lib/llm");

const zyf_router = zyf_express.Router();

/* 分类提示词：固定三分类，要求只输出一行 JSON */
const ZYF_SYSTEM_PROMPT = "你是商业评论情感分类器。请判断用户给出的一条商业评论的情感倾向，只能从「好评、中评、差评」中选择一个。只输出一行 JSON，不要输出解释或其他文字，格式为：{\"label\":\"好评\",\"confidence\":0.95,\"reason\":\"二十字以内的判断依据\"}";

const ZYF_LABELS = ["好评", "中评", "差评"];

/**
 * 解析模型返回文本，做 JSON 抽取与非法值兜底
 * @param {string} zyf_text
 * @returns {{label:string, confidence:number, reason:string}}
 */
function zyf_parseAnswer(zyf_text) {
    const zyf_content = String(zyf_text || "").trim();
    let zyf_label = "";
    let zyf_confidence = 0.8;
    let zyf_reason = "";
    const zyf_match = zyf_content.match(/\{[\s\S]*\}/);
    if (zyf_match) {
        try {
            const zyf_obj = JSON.parse(zyf_match[0]);
            if (zyf_obj.label) { zyf_label = String(zyf_obj.label).replace(/["'\s]/g, ""); }
            if (typeof zyf_obj.confidence === "number") { zyf_confidence = zyf_obj.confidence; }
            if (zyf_obj.reason) { zyf_reason = String(zyf_obj.reason); }
        } catch (zyf_e) {
            console.warn("[JSON 解析失败，回退文本匹配]", zyf_content);
        }
    }
    if (ZYF_LABELS.indexOf(zyf_label) < 0) {
        let zyf_hit = null;
        ZYF_LABELS.forEach(function (zyf_l) {
            const zyf_pos = zyf_content.indexOf(zyf_l);
            if (zyf_pos >= 0 && (zyf_hit === null || zyf_pos < zyf_hit.pos)) {
                zyf_hit = { label: zyf_l, pos: zyf_pos };
            }
        });
        zyf_label = zyf_hit ? zyf_hit.label : "中评";
        if (!zyf_reason) { zyf_reason = "模型未返回结构化 JSON，按文本首个类别判定"; }
    }
    if (zyf_confidence > 1) { zyf_confidence = zyf_confidence / 100; }
    if (!isFinite(zyf_confidence) || zyf_confidence <= 0) { zyf_confidence = 0.8; }
    if (zyf_confidence > 0.99) { zyf_confidence = 0.99; }
    return {
        label: zyf_label,
        confidence: Number(zyf_confidence.toFixed(2)),
        reason: zyf_reason || "模型判定"
    };
}

/**
 * POST /api/review/classify
 * 入参：{ text: "评论内容" }
 * 出参：{ code, msg, data: { label, confidence, reason, usage } }
 */
zyf_router.post("/classify", async function (zyf_req, zyf_res) {
    const zyf_text = String((zyf_req.body && zyf_req.body.text) || "").trim();
    if (!zyf_text) {
        return zyf_res.json({ code: 4001, msg: "评论内容不能为空", data: null });
    }
    if (zyf_text.length > 500) {
        return zyf_res.json({ code: 4002, msg: "单条评论不能超过 500 字，当前 " + zyf_text.length + " 字", data: null });
    }

    const zyf_messages = [
        { role: "system", content: ZYF_SYSTEM_PROMPT },
        { role: "user", content: zyf_text }
    ];
    /* 发送前先把请求体完整打印到终端，便于截图留证 */
    console.log("[发送给大模型] 商业评论情感分类 · 请求体：");
    console.log(JSON.stringify({
        model: zyf_config.zyf_llmModel,
        messages: zyf_messages,
        stream: false,
        temperature: 0.1,
        max_tokens: 200
    }, null, 2));

    try {
        const zyf_out = await zyf_callChat(zyf_messages, { temperature: 0.1, maxTokens: 200 });
        console.log("[接收自大模型] 商业评论情感分类 · 完整响应：");
        console.log(JSON.stringify(zyf_out.zyf_response, null, 2));
        console.log("[模型返回文本] " + zyf_out.zyf_content);
        console.log("[Token 用量] " + JSON.stringify(zyf_out.zyf_usage));

        const zyf_parsed = zyf_parseAnswer(zyf_out.zyf_content);
        return zyf_res.json({
            code: 0,
            msg: "ok",
            data: {
                label: zyf_parsed.label,
                confidence: zyf_parsed.confidence,
                reason: zyf_parsed.reason,
                usage: zyf_out.zyf_usage
            }
        });
    } catch (zyf_err) {
        console.error("[分类失败] " + zyf_err.message);
        return zyf_res.json({ code: 5012, msg: "大模型调用失败：" + zyf_err.message, data: null });
    }
});

module.exports = zyf_router;
