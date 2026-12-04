// 姓名：张耀夫 日期：2026-11-12 功能名称：大模型对话与文本向量化调用封装
const zyf_config = require("./config");

/**
 * 调用 chat/completions
 * @param {Array} zyf_messages [{role, content}]
 * @param {Object} zyf_opts {temperature, maxTokens}
 */
async function zyf_callChat(zyf_messages, zyf_opts) {
    const zyf_o = zyf_opts || {};
    const zyf_body = {
        model: zyf_o.model || zyf_config.zyf_llmModel,
        messages: zyf_messages,
        stream: false,
        temperature: typeof zyf_o.temperature === "number" ? zyf_o.temperature : 0.5
    };
    if (zyf_o.maxTokens) { zyf_body.max_tokens = zyf_o.maxTokens; }

    const zyf_resp = await fetch(zyf_config.zyf_llmBaseUrl + "/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + zyf_config.zyf_llmApiKey
        },
        body: JSON.stringify(zyf_body)
    });
    const zyf_text = await zyf_resp.text();
    if (!zyf_resp.ok) {
        throw new Error("LLM HTTP " + zyf_resp.status + " " + zyf_text.slice(0, 200));
    }
    const zyf_data = JSON.parse(zyf_text);
    return {
        zyf_content: zyf_data.choices[0].message.content,
        zyf_usage: zyf_data.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
        zyf_request: zyf_body,
        zyf_response: zyf_data
    };
}

/**
 * 文本向量化
 * @param {Array<string>} zyf_inputs 文本数组
 * @returns {Promise<Array<Array<number>>>}
 */
async function zyf_embed(zyf_inputs) {
    const zyf_resp = await fetch(zyf_config.zyf_llmBaseUrl + "/embeddings", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + zyf_config.zyf_llmApiKey
        },
        body: JSON.stringify({
            model: zyf_config.zyf_embedModel,
            input: zyf_inputs
        })
    });
    const zyf_text = await zyf_resp.text();
    if (!zyf_resp.ok) {
        throw new Error("Embedding HTTP " + zyf_resp.status + " " + zyf_text.slice(0, 200));
    }
    const zyf_data = JSON.parse(zyf_text);
    return zyf_data.data
        .sort(function (zyf_a, zyf_b) { return zyf_a.index - zyf_b.index; })
        .map(function (zyf_item) { return zyf_item.embedding; });
}

module.exports = { zyf_callChat, zyf_embed };
