/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 功能：MySQL 连接池（凭据统一从 backend/.env 读取，不写死在代码中）
 */
const zyf_mysql = require('mysql2/promise');

const zyf_pool = zyf_mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true
});

module.exports = zyf_pool;
