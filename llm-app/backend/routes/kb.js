// 姓名：张耀夫 日期：2026-11-12 功能名称：知识库接口（上传解析、向量化入库、文档列表、删除、检索测试）
const zyf_express = require("express");
const zyf_multer = require("multer");
const zyf_path = require("path");
const zyf_db = require("../lib/db");
const zyf_llm = require("../lib/llm");
const zyf_rag = require("../lib/rag");

const zyf_router = zyf_express.Router();

/* 文件仅保存在内存中，解析后直接入库，不落磁盘 */
const zyf_upload = zyf_multer({
    storage: zyf_multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (zyf_req, zyf_file, zyf_cb) {
        const zyf_ext = zyf_path.extname(zyf_file.originalname).toLowerCase();
        if ([".txt", ".md", ".pdf"].indexOf(zyf_ext) >= 0) {
            zyf_cb(null, true);
        } else {
            zyf_cb(new Error("仅支持 .txt / .md / .pdf 文件"));
        }
    }
});

function zyf_ok(zyf_res, zyf_data) {
    zyf_res.json({ code: 0, msg: "ok", data: zyf_data });
}

/* 解析文件文本 */
async function zyf_parseFile(zyf_file) {
    const zyf_ext = zyf_path.extname(zyf_file.originalname).toLowerCase();
    if (zyf_ext === ".pdf") {
        const zyf_pdfParse = require("pdf-parse");
        const zyf_pdf = await zyf_pdfParse(zyf_file.buffer);
        return { zyf_text: zyf_pdf.text || "", zyf_type: "pdf" };
    }
    return { zyf_text: zyf_file.buffer.toString("utf8"), zyf_type: zyf_ext.replace(".", "") || "txt" };
}

/* 分批向量化，避免单次请求过大 */
async function zyf_embedBatched(zyf_texts) {
    const zyf_all = [];
    for (let zyf_i = 0; zyf_i < zyf_texts.length; zyf_i += 12) {
        const zyf_batch = zyf_texts.slice(zyf_i, zyf_i + 12);
        const zyf_vecs = await zyf_llm.zyf_embed(zyf_batch);
        zyf_vecs.forEach(function (zyf_v) { zyf_all.push(zyf_v); });
        console.log("[向量化] 已完成 " + Math.min(zyf_i + 12, zyf_texts.length) + "/" + zyf_texts.length + " 块");
    }
    return zyf_all;
}

/* POST /api/kb/upload 上传并解析入库 */
zyf_router.post("/upload", zyf_upload.single("file"), async function (zyf_req, zyf_res) {
    let zyf_docId = 0;
    try {
        if (!zyf_req.file) {
            return zyf_res.json({ code: 4006, msg: "未接收到文件", data: null });
        }
        const zyf_parsed = await zyf_parseFile(zyf_req.file);
        const zyf_chunks = zyf_rag.zyf_chunkText(zyf_parsed.zyf_text);
        if (zyf_chunks.length === 0) {
            return zyf_res.json({ code: 4007, msg: "文件内容为空或无法解析", data: null });
        }

        const zyf_ins = await zyf_db.zyf_query(
            "INSERT INTO zyf_kb_doc (file_name, file_type, file_size, chunk_count, status) VALUES (?, ?, ?, ?, 'parsing')",
            [zyf_req.file.originalname, zyf_parsed.zyf_type, zyf_req.file.size, zyf_chunks.length]
        );
        zyf_docId = zyf_ins.insertId;

        const zyf_vectors = await zyf_embedBatched(zyf_chunks);
        for (let zyf_i = 0; zyf_i < zyf_chunks.length; zyf_i++) {
            await zyf_db.zyf_query(
                "INSERT INTO zyf_kb_chunk (doc_id, chunk_index, content, embedding) VALUES (?, ?, ?, ?)",
                [zyf_docId, zyf_i, zyf_chunks[zyf_i].slice(0, 1200), JSON.stringify(zyf_vectors[zyf_i])]
            );
        }

        await zyf_db.zyf_query("UPDATE zyf_kb_doc SET status = 'ready' WHERE doc_id = ?", [zyf_docId]);
        zyf_rag.zyf_clearCache();

        console.log("[知识库上传] " + zyf_req.file.originalname + "，切分 " + zyf_chunks.length + " 块，已向量化入库");
        zyf_ok(zyf_res, {
            docId: zyf_docId,
            fileName: zyf_req.file.originalname,
            chunkCount: zyf_chunks.length,
            fileSize: zyf_req.file.size
        });
    } catch (zyf_err) {
        console.error("[知识库上传失败]", zyf_err);
        if (zyf_docId) {
            await zyf_db.zyf_query("UPDATE zyf_kb_doc SET status = 'failed' WHERE doc_id = ?", [zyf_docId]);
        }
        zyf_res.json({ code: 5007, msg: "上传解析失败：" + zyf_err.message, data: null });
    }
});

/* GET /api/kb/docs 文档列表 */
zyf_router.get("/docs", async function (zyf_req, zyf_res) {
    try {
        const zyf_rows = await zyf_db.zyf_query(
            "SELECT doc_id, file_name, file_type, file_size, chunk_count, status, created_at " +
            "FROM zyf_kb_doc ORDER BY doc_id DESC"
        );
        const zyf_stat = await zyf_db.zyf_query(
            "SELECT COUNT(*) AS doc_count, IFNULL(SUM(chunk_count), 0) AS chunk_count, " +
            "IFNULL(SUM(file_size), 0) AS total_size FROM zyf_kb_doc WHERE status = 'ready'"
        );
        zyf_ok(zyf_res, { docs: zyf_rows, stats: zyf_stat[0] });
    } catch (zyf_e) {
        zyf_res.json({ code: 5008, msg: "文档列表查询失败：" + zyf_e.message, data: null });
    }
});

/* DELETE /api/kb/docs/:id 删除文档（分块级联删除） */
zyf_router.delete("/docs/:id", async function (zyf_req, zyf_res) {
    try {
        const zyf_id = Number(zyf_req.params.id);
        if (!zyf_id) {
            return zyf_res.json({ code: 4008, msg: "文档ID不合法", data: null });
        }
        await zyf_db.zyf_query("DELETE FROM zyf_kb_doc WHERE doc_id = ?", [zyf_id]);
        zyf_rag.zyf_clearCache();
        console.log("[知识库删除] doc_id=" + zyf_id);
        zyf_ok(zyf_res, { docId: zyf_id });
    } catch (zyf_e) {
        zyf_res.json({ code: 5009, msg: "删除文档失败：" + zyf_e.message, data: null });
    }
});

/* POST /api/kb/search 检索测试 */
zyf_router.post("/search", async function (zyf_req, zyf_res) {
    try {
        const zyf_queryText = zyf_req.body && String(zyf_req.body.query || "").trim();
        if (!zyf_queryText) {
            return zyf_res.json({ code: 4009, msg: "检索内容不能为空", data: null });
        }
        const zyf_rows = await zyf_rag.zyf_retrieve(zyf_queryText, 5);
        console.log("[检索测试] " + zyf_queryText + "，命中 " + zyf_rows.length + " 块");
        zyf_ok(zyf_res, zyf_rows.map(function (zyf_c) {
            return {
                docId: zyf_c.zyf_docId,
                fileName: zyf_c.zyf_fileName,
                chunkIndex: zyf_c.zyf_index,
                score: zyf_c.zyf_score,
                content: zyf_c.zyf_content
            };
        }));
    } catch (zyf_e) {
        zyf_res.json({ code: 5010, msg: "检索失败：" + zyf_e.message, data: null });
    }
});

module.exports = zyf_router;
