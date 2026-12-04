// 姓名：张耀夫 日期：2026-11-12 功能名称：把 knowledge 目录下的文档批量导入知识库（切分 + 向量化 + 入库）
const zyf_fs = require("fs");
const zyf_path = require("path");
const zyf_db = require("./lib/db");
const zyf_llm = require("./lib/llm");
const zyf_rag = require("./lib/rag");

const ZYF_KB_DIR = zyf_path.join(__dirname, "..", "knowledge");

(async function () {
    const zyf_files = zyf_fs.readdirSync(ZYF_KB_DIR).filter(function (zyf_f) {
        return /\.(txt|md)$/i.test(zyf_f);
    });

    for (const zyf_file of zyf_files) {
        const zyf_existed = await zyf_db.zyf_query(
            "SELECT doc_id FROM zyf_kb_doc WHERE file_name = ?", [zyf_file]
        );
        if (zyf_existed.length > 0) {
            console.log("[跳过] " + zyf_file + " 已存在（doc_id=" + zyf_existed[0].doc_id + "）");
            continue;
        }

        const zyf_full = zyf_path.join(ZYF_KB_DIR, zyf_file);
        const zyf_text = zyf_fs.readFileSync(zyf_full, "utf8");
        const zyf_chunks = zyf_rag.zyf_chunkText(zyf_text);
        if (zyf_chunks.length === 0) {
            console.log("[跳过] " + zyf_file + " 无有效内容");
            continue;
        }

        const zyf_size = zyf_fs.statSync(zyf_full).size;
        const zyf_ins = await zyf_db.zyf_query(
            "INSERT INTO zyf_kb_doc (file_name, file_type, file_size, chunk_count, status) VALUES (?, ?, ?, ?, 'parsing')",
            [zyf_file, zyf_path.extname(zyf_file).replace(".", ""), zyf_size, zyf_chunks.length]
        );
        const zyf_docId = zyf_ins.insertId;

        const zyf_vectors = [];
        for (let zyf_i = 0; zyf_i < zyf_chunks.length; zyf_i += 12) {
            const zyf_batch = zyf_chunks.slice(zyf_i, zyf_i + 12);
            const zyf_vecs = await zyf_llm.zyf_embed(zyf_batch);
            zyf_vecs.forEach(function (zyf_v) { zyf_vectors.push(zyf_v); });
        }

        for (let zyf_i = 0; zyf_i < zyf_chunks.length; zyf_i++) {
            await zyf_db.zyf_query(
                "INSERT INTO zyf_kb_chunk (doc_id, chunk_index, content, embedding) VALUES (?, ?, ?, ?)",
                [zyf_docId, zyf_i, zyf_chunks[zyf_i].slice(0, 1200), JSON.stringify(zyf_vectors[zyf_i])]
            );
        }

        await zyf_db.zyf_query("UPDATE zyf_kb_doc SET status = 'ready' WHERE doc_id = ?", [zyf_docId]);
        zyf_rag.zyf_clearCache();
        console.log("[导入完成] " + zyf_file + " -> " + zyf_chunks.length + " 块，doc_id=" + zyf_docId);
    }

    const zyf_stat = await zyf_db.zyf_query(
        "SELECT COUNT(*) AS doc_count, IFNULL(SUM(chunk_count),0) AS chunk_count FROM zyf_kb_doc WHERE status='ready'"
    );
    console.log("[知识库总量] 文档 " + zyf_stat[0].doc_count + " 篇，分块 " + zyf_stat[0].chunk_count + " 块");
    process.exit(0);
})().catch(function (zyf_e) {
    console.error("[导入失败]", zyf_e);
    process.exit(1);
});
