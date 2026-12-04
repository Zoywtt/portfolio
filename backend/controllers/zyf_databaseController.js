/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 功能：数据库连接控制器，提供默认连接配置读取与 MySQL 连通性测试
 */
const zyf_mysql = require('mysql2/promise');

const ZYF_ERROR_MESSAGES = {
  ER_ACCESS_DENIED_ERROR: '用户名或密码错误，请检查后重试',
  ECONNREFUSED: '无法连接到 MySQL 服务，请确认 MySQL 已启动',
  ENOTFOUND: '找不到数据库主机地址，请检查主机配置',
  ETIMEDOUT: '连接数据库超时，请检查网络或主机配置',
  ER_NOT_SUPPORTED_AUTH_MODE: 'MySQL 认证方式不受支持，请检查账号配置'
};

function zyf_getPort() {
  return Number(process.env.DB_PORT) || 3306;
}

/**
 * 读取 .env 中的默认数据库配置，供页面预填表单
 */
exports.zyf_getDefaults = (zyf_req, zyf_res) => {
  zyf_res.set('Cache-Control', 'no-store');
  zyf_res.json({
    code: 0,
    msg: '获取默认数据库配置成功',
    data: {
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      host: process.env.DB_HOST || 'localhost',
      port: zyf_getPort()
    }
  });
};

/**
 * 使用页面提交的用户名与密码测试 MySQL 连接
 */
exports.zyf_connect = async (zyf_req, zyf_res) => {
  const zyf_user = typeof zyf_req.body.user === 'string' ? zyf_req.body.user.trim() : '';
  const zyf_password = typeof zyf_req.body.password === 'string' ? zyf_req.body.password : '';

  if (!zyf_user || !zyf_password) {
    zyf_res.json({ code: 1, msg: '用户名和密码不能为空', data: null });
    return;
  }

  const zyf_startedAt = Date.now();
  let zyf_connection = null;

  try {
    zyf_connection = await zyf_mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: zyf_getPort(),
      user: zyf_user,
      password: zyf_password,
      connectTimeout: 5000,
      // 本机 MySQL 8 使用 caching_sha2_password 时允许获取公钥
      allowPublicKeyRetrieval: true
    });

    const [zyf_rows] = await zyf_connection.query(
      'SELECT VERSION() AS version, CONNECTION_ID() AS connection_id'
    );

    zyf_res.json({
      code: 0,
      msg: '数据库连接成功',
      data: {
        version: zyf_rows[0].version,
        connectionId: zyf_rows[0].connection_id,
        cost: Date.now() - zyf_startedAt
      }
    });
  } catch (zyf_error) {
    const zyf_errorCode = zyf_error.code || 'UNKNOWN';
    const zyf_reason = ZYF_ERROR_MESSAGES[zyf_errorCode] || zyf_error.message || '未知错误';

    console.error('[zyf] 数据库连接失败：', zyf_errorCode, zyf_error.message);

    zyf_res.json({
      code: 1,
      msg: '数据库连接失败：' + zyf_reason,
      data: { errorCode: zyf_errorCode }
    });
  } finally {
    if (zyf_connection) {
      try {
        await zyf_connection.end();
      } catch (zyf_endError) {
        console.error('[zyf] 关闭数据库连接失败：', zyf_endError.message);
      }
    }
  }
};
