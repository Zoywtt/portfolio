/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：账号认证工具，提供 scrypt 加盐密码哈希、HS256 JWT 签发校验与登录态中间件
 */
const zyf_crypto = require('crypto');

const ZYF_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
const ZYF_TOKEN_SECRET = process.env.JWT_SECRET || 'zyf_smart_home_local_secret';

function zyf_toBase64Url(zyf_value) {
    return Buffer.from(zyf_value).toString('base64url');
}

/**
 * 生成 scrypt 加盐哈希，格式：scrypt$盐$哈希
 */
function zyf_hashPassword(zyf_password) {
    const zyf_salt = zyf_crypto.randomBytes(16).toString('hex');
    const zyf_hash = zyf_crypto.scryptSync(String(zyf_password), zyf_salt, 64).toString('hex');
    return 'scrypt$' + zyf_salt + '$' + zyf_hash;
}

/**
 * 校验密码与数据库中的哈希是否匹配
 */
function zyf_verifyPassword(zyf_password, zyf_stored) {
    if (typeof zyf_stored !== 'string') {
        return false;
    }
    const zyf_parts = zyf_stored.split('$');
    if (zyf_parts.length !== 3 || zyf_parts[0] !== 'scrypt') {
        return false;
    }
    const zyf_hash = zyf_crypto.scryptSync(String(zyf_password), zyf_parts[1], 64);
    const zyf_saved = Buffer.from(zyf_parts[2], 'hex');
    if (zyf_saved.length !== zyf_hash.length) {
        return false;
    }
    return zyf_crypto.timingSafeEqual(zyf_saved, zyf_hash);
}

/**
 * 签发 HS256 JWT，默认 7 天有效
 */
function zyf_signToken(zyf_payload) {
    const zyf_now = Math.floor(Date.now() / 1000);
    const zyf_header = zyf_toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const zyf_body = zyf_toBase64Url(JSON.stringify(Object.assign({}, zyf_payload, {
        iat: zyf_now,
        exp: zyf_now + ZYF_TOKEN_TTL_SECONDS
    })));
    const zyf_signature = zyf_crypto
        .createHmac('sha256', ZYF_TOKEN_SECRET)
        .update(zyf_header + '.' + zyf_body)
        .digest('base64url');
    return zyf_header + '.' + zyf_body + '.' + zyf_signature;
}

/**
 * 校验 JWT，失败返回 null
 */
function zyf_verifyToken(zyf_token) {
    if (typeof zyf_token !== 'string') {
        return null;
    }
    const zyf_parts = zyf_token.split('.');
    if (zyf_parts.length !== 3) {
        return null;
    }
    const zyf_expected = zyf_crypto
        .createHmac('sha256', ZYF_TOKEN_SECRET)
        .update(zyf_parts[0] + '.' + zyf_parts[1])
        .digest('base64url');
    const zyf_left = Buffer.from(zyf_parts[2]);
    const zyf_right = Buffer.from(zyf_expected);
    if (zyf_left.length !== zyf_right.length || !zyf_crypto.timingSafeEqual(zyf_left, zyf_right)) {
        return null;
    }
    try {
        const zyf_payload = JSON.parse(Buffer.from(zyf_parts[1], 'base64url').toString('utf8'));
        if (!zyf_payload.exp || zyf_payload.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return zyf_payload;
    } catch (zyf_error) {
        return null;
    }
}

/**
 * 登录态中间件：解析 Authorization: Bearer <token>
 */
function zyf_authenticate(zyf_req, zyf_res, zyf_next) {
    const zyf_header = zyf_req.headers.authorization || '';
    const zyf_token = zyf_header.indexOf('Bearer ') === 0 ? zyf_header.slice(7).trim() : '';
    const zyf_payload = zyf_verifyToken(zyf_token);
    if (!zyf_payload) {
        zyf_res.status(401).json({ code: 401, msg: '登录状态已失效，请重新登录', data: null });
        return;
    }
    zyf_req.zyf_user = {
        accountId: zyf_payload.sub,
        userId: zyf_payload.uid,
        username: zyf_payload.username,
        role: zyf_payload.role || 'user'
    };
    zyf_next();
}

/**
 * 管理员权限中间件：必须在 zyf_authenticate 之后使用
 */
function zyf_requireAdmin(zyf_req, zyf_res, zyf_next) {
    if (!zyf_req.zyf_user || zyf_req.zyf_user.role !== 'admin') {
        zyf_res.status(403).json({ code: 403, msg: '需要管理员权限', data: null });
        return;
    }
    zyf_next();
}

module.exports = {
    zyf_hashPassword,
    zyf_verifyPassword,
    zyf_signToken,
    zyf_verifyToken,
    zyf_authenticate,
    zyf_requireAdmin
};
