// 姓名：张耀夫 日期：2026-11-16 功能名称：图像识别（DeepSeek-OCR）与语音识别（Qwen3-ASR）接口
const zyf_express = require("express");
const zyf_multer = require("multer");
const zyf_config = require("../lib/config");
const zyf_llm = require("../lib/llm");

const zyf_router = zyf_express.Router();

/* 音频走内存存储，限制 25MB */
const zyf_audioUpload = zyf_multer({
    storage: zyf_multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 }
});

/* DeepSeek-OCR 官方推荐提示词 */
const ZYF_OCR_PROMPTS = {
    text: "Free OCR.",
    layout: "<|grounding|>Convert the document to markdown."
};

const ZYF_AUDIO_EXT = [".wav", ".mp3", ".m4a", ".webm", ".ogg", ".flac", ".aac"];

/* 把超长的 base64 图片替换成占位说明，终端日志保持可读 */
function zyf_shortImage(zyf_image) {
    const zyf_head = zyf_image.slice(0, zyf_image.indexOf(";") + 1);
    return zyf_head + "base64,<图片数据已省略，共 " + zyf_image.length + " 字符>";
}

/**
 * POST /api/vision/ocr
 * 入参 {image: dataURL, mode: "text"|"layout"}
 */
zyf_router.post("/ocr", async function (zyf_req, zyf_res, zyf_next) {
    try {
        const zyf_body = zyf_req.body || {};
        const zyf_image = zyf_body.image;
        if (!zyf_image || typeof zyf_image !== "string" || !/^data:image\//.test(zyf_image)) {
            return zyf_res.json({ code: 4001, msg: "缺少图片数据（需 data:image 开头的 base64）", data: null });
        }
        if (zyf_image.length > 12 * 1024 * 1024) {
            return zyf_res.json({ code: 4002, msg: "图片过大，请压缩到 8MB 以内", data: null });
        }

        const zyf_prompt = ZYF_OCR_PROMPTS[zyf_body.mode] || ZYF_OCR_PROMPTS.text;
        const zyf_messages = [{
            role: "user",
            content: [
                { type: "image_url", image_url: { url: zyf_image } },
                { type: "text", text: zyf_prompt }
            ]
        }];

        console.log("[发送给大模型] 图像识别 · 请求体（图片 base64 已省略）：");
        console.log(JSON.stringify({
            model: zyf_config.zyf_ocrModel,
            messages: [{
                role: "user",
                content: [
                    { type: "image_url", image_url: { url: zyf_shortImage(zyf_image) } },
                    { type: "text", text: zyf_prompt }
                ]
            }],
            stream: false,
            temperature: 0.1,
            max_tokens: 4096
        }, null, 2));

        const zyf_start = Date.now();
        const zyf_r = await zyf_llm.zyf_callChat(zyf_messages, {
            model: zyf_config.zyf_ocrModel,
            temperature: 0.1,
            maxTokens: 4096
        });
        const zyf_elapsed = Date.now() - zyf_start;

        console.log("[接收自大模型] 图像识别 · 完整响应：");
        console.log(JSON.stringify(zyf_r.zyf_response, null, 2));
        console.log("[Token 用量] 图像识别：" + JSON.stringify(zyf_r.zyf_usage));
        console.log("[识别文本] 共 " + zyf_r.zyf_content.length + " 字，耗时 " + zyf_elapsed + " ms");

        zyf_res.json({
            code: 0,
            msg: "ok",
            data: {
                text: zyf_r.zyf_content,
                model: zyf_config.zyf_ocrModel,
                prompt: zyf_prompt,
                usage: zyf_r.zyf_usage,
                elapsed: zyf_elapsed
            }
        });
    } catch (zyf_e) {
        zyf_next(zyf_e);
    }
});

/**
 * POST /api/vision/asr
 * multipart/form-data，字段名 file
 */
zyf_router.post("/asr", zyf_audioUpload.single("file"), async function (zyf_req, zyf_res, zyf_next) {
    try {
        if (!zyf_req.file || !zyf_req.file.buffer || zyf_req.file.buffer.length === 0) {
            return zyf_res.json({ code: 4003, msg: "缺少音频文件（表单字段名 file）", data: null });
        }

        const zyf_name = zyf_req.file.originalname || "record.wav";
        const zyf_dot = zyf_name.lastIndexOf(".");
        const zyf_ext = zyf_dot >= 0 ? zyf_name.slice(zyf_dot).toLowerCase() : "";
        if (ZYF_AUDIO_EXT.indexOf(zyf_ext) < 0) {
            return zyf_res.json({ code: 4004, msg: "不支持的音频格式：" + (zyf_ext || "未知") + "，请使用 wav/mp3/m4a", data: null });
        }

        const zyf_form = new FormData();
        zyf_form.append("model", zyf_config.zyf_asrModel);
        zyf_form.append("file", new Blob([zyf_req.file.buffer], { type: zyf_req.file.mimetype || "audio/wav" }), zyf_name);

        console.log("[发送给语音识别] 请求表单：");
        console.log(JSON.stringify({
            url: zyf_config.zyf_llmBaseUrl + "/audio/transcriptions",
            model: zyf_config.zyf_asrModel,
            fileName: zyf_name,
            mimeType: zyf_req.file.mimetype || "audio/wav",
            fileSize: zyf_req.file.buffer.length
        }, null, 2));

        const zyf_start = Date.now();
        const zyf_resp = await fetch(zyf_config.zyf_llmBaseUrl + "/audio/transcriptions", {
            method: "POST",
            headers: { "Authorization": "Bearer " + zyf_config.zyf_llmApiKey },
            body: zyf_form
        });
        const zyf_text = await zyf_resp.text();
        const zyf_elapsed = Date.now() - zyf_start;

        if (!zyf_resp.ok) {
            console.error("[语音识别失败] HTTP " + zyf_resp.status + " " + zyf_text.slice(0, 300));
            return zyf_res.json({ code: 4010, msg: "语音识别接口返回 " + zyf_resp.status, data: { detail: zyf_text.slice(0, 300) } });
        }

        let zyf_data = {};
        try {
            zyf_data = JSON.parse(zyf_text);
        } catch (zyf_parseErr) {
            zyf_data = { text: zyf_text };
        }

        console.log("[接收自语音识别] 完整响应：");
        console.log(JSON.stringify(zyf_data, null, 2));
        console.log("[识别文本] " + (zyf_data.text || "").length + " 字，耗时 " + zyf_elapsed + " ms");

        zyf_res.json({
            code: 0,
            msg: "ok",
            data: {
                text: zyf_data.text || "",
                model: zyf_config.zyf_asrModel,
                fileName: zyf_name,
                fileSize: zyf_req.file.buffer.length,
                elapsed: zyf_elapsed
            }
        });
    } catch (zyf_e) {
        if (zyf_e && zyf_e.code === "LIMIT_FILE_SIZE") {
            return zyf_res.json({ code: 4005, msg: "音频文件超过 25MB 限制", data: null });
        }
        zyf_next(zyf_e);
    }
});

module.exports = zyf_router;
