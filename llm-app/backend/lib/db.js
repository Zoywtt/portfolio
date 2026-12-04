// 姓名：张耀夫 日期：2026-11-12 功能名称：MySQL 连接池与统一查询封装
const zyf_mysql = require("mysql2/promise");
const zyf_config = require("./config");

const zyf_pool = zyf_mysql.createPool({
    host: zyf_config.zyf_db.host,
    port: zyf_config.zyf_db.port,
    user: zyf_config.zyf_db.user,
    password: zyf_config.zyf_db.password,
    database: zyf_config.zyf_db.database,
    charset: zyf_config.zyf_db.charset,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: false
});

/**
 * 执行 SQL，返回结果集
 * @param {string} zyf_sql SQL 语句
 * @param {Array} zyf_params 占位参数
 */
async function zyf_query(zyf_sql, zyf_params) {
    const [zyf_rows] = await zyf_pool.query(zyf_sql, zyf_params || []);
    return zyf_rows;
}

module.exports = { zyf_pool, zyf_query };
