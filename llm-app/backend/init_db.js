// 姓名：张耀夫 日期：2026-11-12 功能名称：初始化数据库与数据表
const zyf_fs = require("fs");
const zyf_path = require("path");
const zyf_mysql = require("mysql2/promise");
const zyf_config = require("./lib/config");

(async function () {
    const zyf_sql = zyf_fs.readFileSync(zyf_path.join(__dirname, "sql", "schema.sql"), "utf8");
    const zyf_conn = await zyf_mysql.createConnection({
        host: zyf_config.zyf_db.host,
        port: zyf_config.zyf_db.port,
        user: zyf_config.zyf_db.user,
        password: zyf_config.zyf_db.password,
        multipleStatements: true
    });
    try {
        await zyf_conn.query(zyf_sql);
        const [zyf_tables] = await zyf_conn.query("SHOW TABLES FROM zyf_llm_app");
        console.log("[初始化完成] 数据库 zyf_llm_app，数据表：");
        zyf_tables.forEach(function (zyf_t) {
            console.log("  - " + Object.values(zyf_t)[0]);
        });
    } finally {
        await zyf_conn.end();
    }
})().catch(function (zyf_e) {
    console.error("[初始化失败]", zyf_e.message);
    process.exit(1);
});
