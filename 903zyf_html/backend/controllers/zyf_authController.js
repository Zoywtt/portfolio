/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：账号认证与个人中心接口，支持注册、登录、获取与修改个人资料、查询我的评价
 */
const zyf_pool = require('../models/zyf_db');
const zyf_auth = require('../utils/zyf_auth');

const ZYF_USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
const ZYF_HOUSE_TYPES = ['小户型', '两居室', '三居室', '复式', '别墅'];

function zyf_buildUser(zyf_row) {
    return {
        accountId: zyf_row.zyf_account_id,
        userId: zyf_row.zyf_user_id,
        username: zyf_row.zyf_username,
        role: zyf_row.zyf_role,
        nickname: zyf_row.zyf_nickname,
        city: zyf_row.zyf_city,
        houseType: zyf_row.zyf_house_type,
        registerDate: zyf_row.zyf_register_date,
        createdAt: zyf_row.zyf_account_created
    };
}

async function zyf_findAccount(zyf_username) {
    const [zyf_rows] = await zyf_pool.query(
        'SELECT a.zyf_id AS zyf_account_id, a.zyf_user_id, a.zyf_username, a.zyf_password_hash, ' +
        'a.zyf_role, a.zyf_status, DATE_FORMAT(a.zyf_created_at, "%Y-%m-%d") AS zyf_account_created, ' +
        'h.zyf_nickname, h.zyf_city, h.zyf_house_type, ' +
        'DATE_FORMAT(h.zyf_register_date, "%Y-%m-%d") AS zyf_register_date ' +
        'FROM zyf_account a JOIN zyf_home_user h ON h.zyf_id = a.zyf_user_id ' +
        'WHERE a.zyf_username = ? LIMIT 1',
        [zyf_username]
    );
    return zyf_rows.length ? zyf_rows[0] : null;
}

async function zyf_findProfile(zyf_userId) {
    const [zyf_rows] = await zyf_pool.query(
        'SELECT a.zyf_id AS zyf_account_id, a.zyf_user_id, a.zyf_username, a.zyf_role, ' +
        'DATE_FORMAT(a.zyf_created_at, "%Y-%m-%d") AS zyf_account_created, ' +
        'h.zyf_nickname, h.zyf_city, h.zyf_house_type, ' +
        'DATE_FORMAT(h.zyf_register_date, "%Y-%m-%d") AS zyf_register_date ' +
        'FROM zyf_account a JOIN zyf_home_user h ON h.zyf_id = a.zyf_user_id ' +
        'WHERE a.zyf_user_id = ? LIMIT 1',
        [zyf_userId]
    );
    return zyf_rows.length ? zyf_rows[0] : null;
}

/**
 * POST /api/auth/register
 * 注册账号，同时创建对应的智能家居用户档案
 */
exports.zyf_register = async (zyf_req, zyf_res) => {
    const zyf_username = typeof zyf_req.body.username === 'string' ? zyf_req.body.username.trim() : '';
    const zyf_password = typeof zyf_req.body.password === 'string' ? zyf_req.body.password : '';
    const zyf_nickname = typeof zyf_req.body.nickname === 'string' ? zyf_req.body.nickname.trim() : '';
    const zyf_city = typeof zyf_req.body.city === 'string' && zyf_req.body.city.trim()
        ? zyf_req.body.city.trim().slice(0, 30)
        : '杭州';
    const zyf_houseType = ZYF_HOUSE_TYPES.indexOf(zyf_req.body.houseType) >= 0
        ? zyf_req.body.houseType
        : '两居室';

    if (!ZYF_USERNAME_PATTERN.test(zyf_username)) {
        zyf_res.json({ code: 1, msg: '用户名需为 3-20 位字母、数字或下划线', data: null });
        return;
    }
    if (zyf_password.length < 6 || zyf_password.length > 32) {
        zyf_res.json({ code: 1, msg: '密码长度需为 6-32 位', data: null });
        return;
    }
    if (zyf_nickname.length < 1 || zyf_nickname.length > 20) {
        zyf_res.json({ code: 1, msg: '昵称长度需为 1-20 个字符', data: null });
        return;
    }

    const zyf_conn = await zyf_pool.getConnection();
    try {
        await zyf_conn.beginTransaction();

        const [zyf_exist] = await zyf_conn.query(
            'SELECT zyf_id FROM zyf_account WHERE zyf_username = ? LIMIT 1',
            [zyf_username]
        );
        if (zyf_exist.length) {
            await zyf_conn.rollback();
            zyf_res.json({ code: 1, msg: '该用户名已被注册', data: null });
            return;
        }

        const [zyf_maxRows] = await zyf_conn.query(
            'SELECT COALESCE(MAX(zyf_id), 0) + 1 AS zyf_next FROM zyf_home_user'
        );
        const zyf_userId = Number(zyf_maxRows[0].zyf_next);

        await zyf_conn.query(
            'INSERT INTO zyf_home_user (zyf_id, zyf_nickname, zyf_city, zyf_house_type, ' +
            'zyf_register_date, zyf_status, zyf_created_at) VALUES (?, ?, ?, ?, CURDATE(), 1, NOW())',
            [zyf_userId, zyf_nickname, zyf_city, zyf_houseType]
        );

        const [zyf_result] = await zyf_conn.query(
            'INSERT INTO zyf_account (zyf_user_id, zyf_username, zyf_password_hash, zyf_role, ' +
            'zyf_status, zyf_created_at, zyf_updated_at) VALUES (?, ?, ?, ?, 1, NOW(), NOW())',
            [zyf_userId, zyf_username, zyf_auth.zyf_hashPassword(zyf_password), 'user']
        );

        await zyf_conn.commit();

        const zyf_token = zyf_auth.zyf_signToken({
            sub: zyf_result.insertId,
            uid: zyf_userId,
            username: zyf_username,
            role: 'user'
        });

        zyf_res.json({
            code: 0,
            msg: '注册成功',
            data: {
                token: zyf_token,
                user: {
                    accountId: zyf_result.insertId,
                    userId: zyf_userId,
                    username: zyf_username,
                    role: 'user',
                    nickname: zyf_nickname,
                    city: zyf_city,
                    houseType: zyf_houseType,
                    registerDate: new Date().toISOString().slice(0, 10)
                }
            }
        });
    } catch (zyf_error) {
        await zyf_conn.rollback();
        console.error('[zyf] 注册失败：', zyf_error.message);
        if (zyf_error.code === 'ER_DUP_ENTRY') {
            zyf_res.json({ code: 1, msg: '该用户名已被注册', data: null });
            return;
        }
        zyf_res.json({ code: 1, msg: '注册失败，请稍后重试', data: null });
    } finally {
        zyf_conn.release();
    }
};

/**
 * POST /api/auth/login
 * 账号密码登录，返回 JWT 与用户信息
 */
exports.zyf_login = async (zyf_req, zyf_res) => {
    const zyf_username = typeof zyf_req.body.username === 'string' ? zyf_req.body.username.trim() : '';
    const zyf_password = typeof zyf_req.body.password === 'string' ? zyf_req.body.password : '';

    if (!zyf_username || !zyf_password) {
        zyf_res.json({ code: 1, msg: '请输入用户名和密码', data: null });
        return;
    }

    try {
        const zyf_row = await zyf_findAccount(zyf_username);
        if (!zyf_row || !zyf_auth.zyf_verifyPassword(zyf_password, zyf_row.zyf_password_hash)) {
            zyf_res.json({ code: 1, msg: '用户名或密码错误', data: null });
            return;
        }
        if (Number(zyf_row.zyf_status) !== 1) {
            zyf_res.json({ code: 1, msg: '该账号已被停用', data: null });
            return;
        }

        const zyf_token = zyf_auth.zyf_signToken({
            sub: zyf_row.zyf_account_id,
            uid: zyf_row.zyf_user_id,
            username: zyf_row.zyf_username,
            role: zyf_row.zyf_role
        });

        zyf_res.json({
            code: 0,
            msg: '登录成功',
            data: { token: zyf_token, user: zyf_buildUser(zyf_row) }
        });
    } catch (zyf_error) {
        console.error('[zyf] 登录失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '登录失败，请稍后重试', data: null });
    }
};

/**
 * GET /api/auth/me
 * 获取当前登录账号与个人资料
 */
exports.zyf_me = async (zyf_req, zyf_res) => {
    try {
        const zyf_row = await zyf_findProfile(zyf_req.zyf_user.userId);
        if (!zyf_row) {
            zyf_res.json({ code: 1, msg: '账号不存在', data: null });
            return;
        }
        zyf_res.json({ code: 0, msg: '获取当前用户成功', data: { user: zyf_buildUser(zyf_row) } });
    } catch (zyf_error) {
        console.error('[zyf] 获取当前用户失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取用户信息失败', data: null });
    }
};

/**
 * GET /api/user/profile
 * 获取个人资料与评价统计
 */
exports.zyf_getProfile = async (zyf_req, zyf_res) => {
    try {
        const zyf_row = await zyf_findProfile(zyf_req.zyf_user.userId);
        if (!zyf_row) {
            zyf_res.json({ code: 1, msg: '账号不存在', data: null });
            return;
        }

        const [zyf_statsRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_review_count, ' +
            'COALESCE(ROUND(AVG(zyf_rating), 1), 0) AS zyf_avg_rating, ' +
            'COUNT(DISTINCT zyf_category_id) AS zyf_category_count ' +
            'FROM zyf_review WHERE zyf_user_id = ?',
            [zyf_req.zyf_user.userId]
        );
        const zyf_stats = zyf_statsRows[0];

        zyf_res.json({
            code: 0,
            msg: '获取个人资料成功',
            data: {
                user: zyf_buildUser(zyf_row),
                stats: {
                    reviewCount: Number(zyf_stats.zyf_review_count),
                    avgRating: Number(zyf_stats.zyf_avg_rating),
                    categoryCount: Number(zyf_stats.zyf_category_count)
                }
            }
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取个人资料失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取个人资料失败', data: null });
    }
};

/**
 * PUT /api/user/profile
 * 修改昵称、城市、户型，可选修改密码
 */
exports.zyf_updateProfile = async (zyf_req, zyf_res) => {
    const zyf_body = zyf_req.body || {};
    const zyf_userId = zyf_req.zyf_user.userId;
    const zyf_updates = [];
    const zyf_params = [];

    if (zyf_body.nickname !== undefined) {
        const zyf_nickname = typeof zyf_body.nickname === 'string' ? zyf_body.nickname.trim() : '';
        if (zyf_nickname.length < 1 || zyf_nickname.length > 20) {
            zyf_res.json({ code: 1, msg: '昵称长度需为 1-20 个字符', data: null });
            return;
        }
        zyf_updates.push('zyf_nickname = ?');
        zyf_params.push(zyf_nickname);
    }

    if (zyf_body.city !== undefined) {
        const zyf_city = typeof zyf_body.city === 'string' ? zyf_body.city.trim() : '';
        if (zyf_city.length < 1 || zyf_city.length > 30) {
            zyf_res.json({ code: 1, msg: '城市长度需为 1-30 个字符', data: null });
            return;
        }
        zyf_updates.push('zyf_city = ?');
        zyf_params.push(zyf_city);
    }

    if (zyf_body.houseType !== undefined) {
        if (ZYF_HOUSE_TYPES.indexOf(zyf_body.houseType) < 0) {
            zyf_res.json({ code: 1, msg: '户型取值不合法', data: null });
            return;
        }
        zyf_updates.push('zyf_house_type = ?');
        zyf_params.push(zyf_body.houseType);
    }

    const zyf_newPassword = typeof zyf_body.newPassword === 'string' ? zyf_body.newPassword : '';
    if (zyf_newPassword) {
        if (zyf_newPassword.length < 6 || zyf_newPassword.length > 32) {
            zyf_res.json({ code: 1, msg: '新密码长度需为 6-32 位', data: null });
            return;
        }
        try {
            const [zyf_accountRows] = await zyf_pool.query(
                'SELECT zyf_password_hash FROM zyf_account WHERE zyf_user_id = ? LIMIT 1',
                [zyf_userId]
            );
            if (!zyf_accountRows.length ||
                !zyf_auth.zyf_verifyPassword(String(zyf_body.currentPassword || ''), zyf_accountRows[0].zyf_password_hash)) {
                zyf_res.json({ code: 1, msg: '当前密码错误', data: null });
                return;
            }
            await zyf_pool.query(
                'UPDATE zyf_account SET zyf_password_hash = ?, zyf_updated_at = NOW() WHERE zyf_user_id = ?',
                [zyf_auth.zyf_hashPassword(zyf_newPassword), zyf_userId]
            );
        } catch (zyf_error) {
            console.error('[zyf] 修改密码失败：', zyf_error.message);
            zyf_res.json({ code: 1, msg: '修改密码失败，请稍后重试', data: null });
            return;
        }
    }

    if (!zyf_updates.length && !zyf_newPassword) {
        zyf_res.json({ code: 1, msg: '没有需要修改的内容', data: null });
        return;
    }

    try {
        if (zyf_updates.length) {
            zyf_params.push(zyf_userId);
            await zyf_pool.query(
                'UPDATE zyf_home_user SET ' + zyf_updates.join(', ') + ' WHERE zyf_id = ?',
                zyf_params
            );
        }
        const zyf_row = await zyf_findProfile(zyf_userId);
        zyf_res.json({ code: 0, msg: '个人资料已更新', data: { user: zyf_buildUser(zyf_row) } });
    } catch (zyf_error) {
        console.error('[zyf] 修改个人资料失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '修改个人资料失败，请稍后重试', data: null });
    }
};

/**
 * GET /api/user/reviews
 * 查询当前用户发表的评价
 */
exports.zyf_myReviews = async (zyf_req, zyf_res) => {
    try {
        const [zyf_rows] = await zyf_pool.query(
            'SELECT r.zyf_id, r.zyf_category_id, c.zyf_name, r.zyf_rating, ' +
            'r.zyf_reputation_score, DATE_FORMAT(r.zyf_review_date, "%Y-%m-%d") AS zyf_date, ' +
            'r.zyf_content FROM zyf_review r JOIN zyf_category c ON c.zyf_id = r.zyf_category_id ' +
            'WHERE r.zyf_user_id = ? ORDER BY r.zyf_review_date DESC, r.zyf_id DESC LIMIT 50',
            [zyf_req.zyf_user.userId]
        );

        zyf_res.json({
            code: 0,
            msg: '获取我的评价成功',
            data: {
                total: zyf_rows.length,
                list: zyf_rows.map(function (zyf_row) {
                    return {
                        id: zyf_row.zyf_id,
                        categoryId: zyf_row.zyf_category_id,
                        category: zyf_row.zyf_name,
                        rating: zyf_row.zyf_rating,
                        reputation: Number(zyf_row.zyf_reputation_score),
                        date: zyf_row.zyf_date,
                        content: zyf_row.zyf_content
                    };
                })
            }
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取我的评价失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取我的评价失败', data: null });
    }
};
