// 姓名：张耀夫 日期：2026-11-12 功能名称：RAG 文本切分、向量检索与提示词拼装
const zyf_db = require("./db");
const zyf_llm = require("./llm");

/* 分块参数：每块约 360 字，相邻块重叠 60 字，保证语义连贯 */
const ZYF_CHUNK_SIZE = 360;
const ZYF_CHUNK_OVERLAP = 60;

/**
 * 文本切分：优先按段落聚合，段落过长再按句子/长度硬切
 * @param {string} zyf_text 原文
 * @returns {Array<string>}
 */
function zyf_chunkText(zyf_text) {
    const zyf_clean = String(zyf_text).replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!zyf_clean) { return []; }

    const zyf_paras = zyf_clean.split("\n").map(function (zyf_p) { return zyf_p.trim(); })
        .filter(function (zyf_p) { return zyf_p.length > 0; });

    const zyf_chunks = [];
    let zyf_buf = "";

    function zyf_flush() {
        if (zyf_buf.trim().length > 0) { zyf_chunks.push(zyf_buf.trim()); }
        zyf_buf = "";
    }

    zyf_paras.forEach(function (zyf_p) {
        if (zyf_p.length > ZYF_CHUNK_SIZE) {
            zyf_flush();
            for (let zyf_i = 0; zyf_i < zyf_p.length; zyf_i += (ZYF_CHUNK_SIZE - ZYF_CHUNK_OVERLAP)) {
                zyf_chunks.push(zyf_p.slice(zyf_i, zyf_i + ZYF_CHUNK_SIZE));
            }
            return;
        }
        if ((zyf_buf + "\n" + zyf_p).length > ZYF_CHUNK_SIZE) {
            const zyf_prev = zyf_buf;
            zyf_flush();
            // 用上一块尾部做重叠，保留上下文
            zyf_buf = zyf_prev.slice(-ZYF_CHUNK_OVERLAP) + "\n" + zyf_p;
        } else {
            zyf_buf = zyf_buf ? (zyf_buf + "\n" + zyf_p) : zyf_p;
        }
    });
    zyf_flush();

    return zyf_chunks.filter(function (zyf_c) { return zyf_c.length >= 20; });
}

/* 余弦相似度 */
function zyf_cosine(zyf_a, zyf_b) {
    let zyf_dot = 0, zyf_na = 0, zyf_nb = 0;
    const zyf_len = Math.min(zyf_a.length, zyf_b.length);
    for (let zyf_i = 0; zyf_i < zyf_len; zyf_i++) {
        zyf_dot += zyf_a[zyf_i] * zyf_b[zyf_i];
        zyf_na += zyf_a[zyf_i] * zyf_a[zyf_i];
        zyf_nb += zyf_b[zyf_i] * zyf_b[zyf_i];
    }
    if (zyf_na === 0 || zyf_nb === 0) { return 0; }
    return zyf_dot / (Math.sqrt(zyf_na) * Math.sqrt(zyf_nb));
}

/* 知识块缓存，上传/删除后置空 */
let zyf_chunkCache = null;

function zyf_clearCache() {
    zyf_chunkCache = null;
}

async function zyf_loadChunks() {
    if (zyf_chunkCache) { return zyf_chunkCache; }
    const zyf_rows = await zyf_db.zyf_query(
        "SELECT c.chunk_id, c.doc_id, c.chunk_index, c.content, c.embedding, d.file_name " +
        "FROM zyf_kb_chunk c JOIN zyf_kb_doc d ON c.doc_id = d.doc_id " +
        "WHERE d.status = 'ready'"
    );
    zyf_chunkCache = zyf_rows.map(function (zyf_r) {
        return {
            zyf_id: zyf_r.chunk_id,
            zyf_docId: zyf_r.doc_id,
            zyf_fileName: zyf_r.file_name,
            zyf_index: zyf_r.chunk_index,
            zyf_content: zyf_r.content,
            zyf_vector: typeof zyf_r.embedding === "string" ? JSON.parse(zyf_r.embedding) : zyf_r.embedding
        };
    });
    return zyf_chunkCache;
}

/**
 * 检索 Top-K 知识块
 * @param {string} zyf_queryText 用户问题
 * @param {number} zyf_topK 返回条数
 */
async function zyf_retrieve(zyf_queryText, zyf_topK) {
    const zyf_top = zyf_topK || 4;
    const zyf_chunks = await zyf_loadChunks();
    if (zyf_chunks.length === 0) { return []; }

    const zyf_vecs = await zyf_llm.zyf_embed([zyf_queryText]);
    const zyf_qv = zyf_vecs[0];

    const zyf_scored = zyf_chunks.map(function (zyf_c) {
        return {
            zyf_id: zyf_c.zyf_id,
            zyf_docId: zyf_c.zyf_docId,
            zyf_fileName: zyf_c.zyf_fileName,
            zyf_index: zyf_c.zyf_index,
            zyf_content: zyf_c.zyf_content,
            zyf_score: Number(zyf_cosine(zyf_qv, zyf_c.zyf_vector).toFixed(4))
        };
    });

    zyf_scored.sort(function (zyf_a, zyf_b) { return zyf_b.zyf_score - zyf_a.zyf_score; });
    // 相似度过低的片段不参与拼接，避免噪声干扰
    return zyf_scored.slice(0, zyf_top).filter(function (zyf_c) { return zyf_c.zyf_score >= 0.32; });
}

/**
 * 拼装 system 提示词：角色 + 约束 + 知识片段 + 引用格式
 */
function zyf_buildSystemPrompt(zyf_chunks, zyf_summary) {
    let zyf_ctx = "";
    if (zyf_chunks.length > 0) {
        zyf_ctx = zyf_chunks.map(function (zyf_c, zyf_i) {
            return "[" + (zyf_i + 1) + "] 来源《" + zyf_c.zyf_fileName + "》第 " + (zyf_c.zyf_index + 1) + " 块：\n" + zyf_c.zyf_content;
        }).join("\n\n");
    }

    let zyf_prompt =
        "你是《高级网页设计》课程的智能助教，负责基于课程知识库回答学生问题。\n\n" +
        "【回答要求】\n" +
        "1. 只依据下方知识片段作答，不要编造知识库中没有的事实、版本号或代码细节。\n" +
        "2. 若知识片段不足以回答，先明确说明“知识库中没有找到直接依据”，再用通用知识谨慎补充，并标注这部分属于通用建议。\n" +
        "3. 引用知识片段时，在句末用 [1]、[2] 这样的编号标注来源。\n" +
        "4. 回答使用简体中文，结构清晰；涉及代码时用 Markdown 围栏代码块并标注语言。\n" +
        "5. 不要输出与本问题无关的客套话。\n";

    if (zyf_summary) {
        zyf_prompt += "\n【更早对话摘要】\n" + zyf_summary + "\n";
    }

    zyf_prompt += "\n【知识片段】\n" + (zyf_ctx || "（知识库为空）");
    return zyf_prompt;
}

module.exports = {
    ZYF_CHUNK_SIZE,
    ZYF_CHUNK_OVERLAP,
    zyf_chunkText,
    zyf_cosine,
    zyf_clearCache,
    zyf_retrieve,
    zyf_buildSystemPrompt
};
