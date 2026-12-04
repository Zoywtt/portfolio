/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：数据库连接测试控制器，按页面输入的账号密码尝试连接 MySQL
 */
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '../.env') });

/**
 * 将 MySQL 错误码转换为可读提示
 * @param {Error & { code?: string }} zyf_err 错误对象
 * @returns {string} 中文提示
 */
function zyf_formatError(zyf_err) {
  const zyf_code = zyf_err.code || '';
  if (zyf_code === 'ER_ACCESS_DENIED_ERROR') {
    return '连接失败：用户名或密码错误（ER_ACCESS_DENIED_ERROR）';
  }
  if (zyf_code === 'ER_BAD_DB_ERROR') {
    return '连接失败：数据库不存在，请先执行建库脚本（ER_BAD_DB_ERROR）';
  }
  if (zyf_code === 'ECONNREFUSED') {
    return '连接失败：MySQL 服务未启动或端口不可达（ECONNREFUSED）';
  }
  if (zyf_code === 'ETIMEDOUT') {
    return '连接失败：连接超时，请检查主机与端口（ETIMEDOUT）';
  }
  return `连接失败：${zyf_err.message}`;
}

/**
 * POST /api/zyf_db/test 测试数据库连接
 * 请求体：{ zyf_username, zyf_password }
 */
async function zyf_testDbConnection(req, res) {
  const zyf_username = (req.body.zyf_username || '').trim();
  const zyf_password = req.body.zyf_password || '';

  if (!zyf_username || !zyf_password) {
    return res.zyf_fail('用户名和密码不能为空', 400);
  }

  let zyf_conn = null;
  try {
    zyf_conn = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: zyf_username,
      password: zyf_password,
      database: process.env.DB_NAME,
      charset: 'utf8mb4',
      connectTimeout: 5000
    });

    const [zyf_rows] = await zyf_conn.query(
      'SELECT VERSION() AS zyf_version, DATABASE() AS zyf_database, USER() AS zyf_current_user'
    );
    const zyf_info = zyf_rows[0];

    console.log('[zyf903] 数据库连接成功：', zyf_info.zyf_current_user);
    res.zyf_success(
      {
        zyf_user: zyf_info.zyf_current_user,
        zyf_database: zyf_info.zyf_database,
        zyf_version: zyf_info.zyf_version
      },
      '数据库连接成功'
    );
  } catch (zyf_err) {
    console.error('[zyf903] 数据库连接失败：', zyf_err.message);
    res.zyf_fail(zyf_formatError(zyf_err), 1);
  } finally {
    if (zyf_conn) {
      await zyf_conn.end().catch(() => {});
    }
  }
}

module.exports = { zyf_testDbConnection };
