// 姓名：张耀夫 日期：2026-11-12 功能名称：Express 中间层入口，托管前端、挂载接口、统一日志与错误处理
const zyf_path = require("path");
const zyf_express = require("express");
const zyf_cors = require("cors");
const zyf_config = require("./lib/config");

const zyf_app = zyf_express();

/* 跨域：允许所有来源 */
zyf_app.use(zyf_cors({ origin: "*" }));
zyf_app.use(zyf_express.json({ limit: "12mb" }));

/* 请求日志 */
zyf_app.use(function (zyf_req, zyf_res, zyf_next) {
    console.log("[" + new Date().toLocaleString("zh-CN") + "] " + zyf_req.method + " " + zyf_req.originalUrl);
    zyf_next();
});

/* 接口路由，统一 /api 前缀 */
zyf_app.use("/api/ai", require("./routes/ai"));
zyf_app.use("/api/sessions", require("./routes/sessions"));
zyf_app.use("/api/kb", require("./routes/kb"));
zyf_app.use("/api/review", require("./routes/review"));
zyf_app.use("/api/vision", require("./routes/vision"));

/* 健康检查 */
zyf_app.get("/api/health", async function (zyf_req, zyf_res) {
    try {
        const zyf_db = require("./lib/db");
        const zyf_rows = await zyf_db.zyf_query("SELECT 1 AS ok");
        zyf_res.json({ code: 0, msg: "ok", data: { db: zyf_rows[0].ok === 1, model: zyf_config.zyf_llmModel } });
    } catch (zyf_e) {
        zyf_res.json({ code: 5011, msg: "数据库连接失败：" + zyf_e.message, data: null });
    }
});

/* 静态托管前端页面 */
zyf_app.use(zyf_express.static(zyf_path.join(__dirname, "..", "frontend")));

/* 404 兜底 */
zyf_app.use(function (zyf_req, zyf_res) {
    zyf_res.status(404).json({ code: 4040, msg: "接口不存在：" + zyf_req.originalUrl, data: null });
});

/* 统一错误处理 */
zyf_app.use(function (zyf_err, zyf_req, zyf_res, zyf_next) {
    console.error("[服务异常]", zyf_err);
    zyf_res.status(500).json({ code: 5000, msg: "服务异常：" + zyf_err.message, data: null });
});

zyf_app.listen(zyf_config.zyf_port, function () {
    console.log("==============================================");
    console.log(" 903 张耀夫 · LLM 应用（RAG 课程知识库问答）");
    console.log(" 服务地址：http://localhost:" + zyf_config.zyf_port);
    console.log(" 模型：" + zyf_config.zyf_llmModel + " / 向量：" + zyf_config.zyf_embedModel);
    console.log("==============================================");
});
