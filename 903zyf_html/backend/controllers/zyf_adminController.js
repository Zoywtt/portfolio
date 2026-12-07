/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：后台管理接口，提供仪表盘统计与品类、评价、用户三个实体的增删改查、搜索和分页
 */
const zyf_pool = require('../models/zyf_db');

const ZYF_HOUSE_TYPES = ['小户型', '两居室', '三居室', '复式', '别墅'];

function zyf_send(zyf_res, zyf_msg, zyf_data) {
    zyf_res.json({ code: 0, msg: zyf_msg, data: zyf_data === undefined ? null : zyf_data });
}

function zyf_fail(zyf_res, zyf_msg) {
    zyf_res.json({ code: 1, msg: zyf_msg, data: null });
}

function zyf_getPager(zyf_req) {
    const zyf_page = Math.max(1, parseInt(zyf_req.query.page, 10) || 1);
    const zyf_pageSize = Math.min(50, Math.max(1, parseInt(zyf_req.query.pageSize, 10) || 10));
    return { page: zyf_page, pageSize: zyf_pageSize, offset: (zyf_page - 1) * zyf_pageSize };
}

function zyf_getKeyword(zyf_req) {
    return typeof zyf_req.query.keyword === 'string' ? zyf_req.query.keyword.trim() : '';
}

function zyf_like(zyf_keyword) {
    return '%' + zyf_keyword + '%';
}

function zyf_normalizeDate(zyf_value) {
    const zyf_text = typeof zyf_value === 'string' ? zyf_value.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(zyf_text)) {
        return '';
    }
    const zyf_date = new Date(zyf_text + 'T00:00:00');
    if (Number.isNaN(zyf_date.getTime())) {
        return '';
    }
    return zyf_text;
}

/**
 * GET /api/admin/dashboard
 * 后台仪表盘统计：总量、品类使用、月度评价与评分分布
 */
exports.zyf_getDashboard = async (zyf_req, zyf_res) => {
    try {
        const [zyf_statsRows] = await zyf_pool.query(
            'SELECT ' +
            '(SELECT COUNT(*) FROM zyf_category) AS zyf_categories, ' +
            '(SELECT COUNT(*) FROM zyf_home_user) AS zyf_users, ' +
            '(SELECT COUNT(*) FROM zyf_review) AS zyf_reviews, ' +
            '(SELECT COUNT(*) FROM zyf_usage_log) AS zyf_usage_records, ' +
            '(SELECT COUNT(*) FROM zyf_account) AS zyf_accounts, ' +
            '(SELECT COALESCE(ROUND(AVG(zyf_rating), 2), 0) FROM zyf_review) AS zyf_avg_rating'
        );
        const zyf_stats = zyf_statsRows[0];

        const [zyf_categoryRows] = await zyf_pool.query(
            'SELECT c.zyf_id, c.zyf_name, COALESCE(u.zyf_times, 0) AS zyf_times, ' +
            'COALESCE(r.zyf_reviews, 0) AS zyf_reviews, COALESCE(r.zyf_avg_rating, 0) AS zyf_avg_rating ' +
            'FROM zyf_category c ' +
            'LEFT JOIN (SELECT zyf_category_id, SUM(zyf_usage_count) AS zyf_times ' +
            'FROM zyf_usage_log GROUP BY zyf_category_id) u ON u.zyf_category_id = c.zyf_id ' +
            'LEFT JOIN (SELECT zyf_category_id, COUNT(*) AS zyf_reviews, ' +
            'ROUND(AVG(zyf_rating), 2) AS zyf_avg_rating FROM zyf_review GROUP BY zyf_category_id) r ' +
            'ON r.zyf_category_id = c.zyf_id ORDER BY c.zyf_id'
        );

        const [zyf_monthlyRows] = await zyf_pool.query(
            'SELECT zyf_month, COUNT(*) AS zyf_reviews, ROUND(AVG(zyf_rating), 2) AS zyf_avg_rating ' +
            'FROM zyf_review GROUP BY zyf_month ORDER BY zyf_month'
        );
        const zyf_monthly = [];
        for (let zyf_month = 1; zyf_month <= 12; zyf_month++) {
            const zyf_hit = zyf_monthlyRows.find(function (zyf_row) {
                return Number(zyf_row.zyf_month) === zyf_month;
            });
            zyf_monthly.push({
                month: zyf_month,
                reviews: zyf_hit ? Number(zyf_hit.zyf_reviews) : 0,
                avgRating: zyf_hit ? Number(zyf_hit.zyf_avg_rating) : 0
            });
        }

        const [zyf_ratingRows] = await zyf_pool.query(
            'SELECT zyf_rating, COUNT(*) AS zyf_count FROM zyf_review GROUP BY zyf_rating'
        );
        const zyf_ratingMap = {};
        zyf_ratingRows.forEach(function (zyf_row) {
            zyf_ratingMap[Number(zyf_row.zyf_rating)] = Number(zyf_row.zyf_count);
        });
        const zyf_ratings = [5, 4, 3, 2, 1].map(function (zyf_star) {
            return { rating: zyf_star, count: zyf_ratingMap[zyf_star] || 0 };
        });

        zyf_res.set('Cache-Control', 'no-store');
        zyf_send(zyf_res, '获取仪表盘数据成功', {
            stats: {
                categories: Number(zyf_stats.zyf_categories),
                users: Number(zyf_stats.zyf_users),
                reviews: Number(zyf_stats.zyf_reviews),
                usageRecords: Number(zyf_stats.zyf_usage_records),
                accounts: Number(zyf_stats.zyf_accounts),
                avgRating: Number(zyf_stats.zyf_avg_rating)
            },
            categories: zyf_categoryRows.map(function (zyf_row) {
                return {
                    id: zyf_row.zyf_id,
                    name: zyf_row.zyf_name,
                    times: Number(zyf_row.zyf_times),
                    reviews: Number(zyf_row.zyf_reviews),
                    avgRating: Number(zyf_row.zyf_avg_rating)
                };
            }),
            monthly: zyf_monthly,
            ratings: zyf_ratings
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取仪表盘失败：', zyf_error.message);
        zyf_fail(zyf_res, '获取仪表盘数据失败');
    }
};

/**
 * GET /api/admin/categories?keyword=&page=1&pageSize=10
 */
exports.zyf_getCategories = async (zyf_req, zyf_res) => {
    const zyf_keyword = zyf_getKeyword(zyf_req);
    const zyf_pager = zyf_getPager(zyf_req);
    const zyf_where = [];
    const zyf_params = [];

    if (zyf_keyword) {
        zyf_where.push('(c.zyf_name LIKE ? OR c.zyf_code LIKE ? OR c.zyf_description LIKE ?)');
        zyf_params.push(zyf_like(zyf_keyword), zyf_like(zyf_keyword), zyf_like(zyf_keyword));
    }
    const zyf_whereSql = zyf_where.length ? ' WHERE ' + zyf_where.join(' AND ') : '';

    try {
        const [zyf_countRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_total FROM zyf_category c' + zyf_whereSql,
            zyf_params
        );
        const [zyf_rows] = await zyf_pool.query(
            'SELECT c.zyf_id, c.zyf_code, c.zyf_name, c.zyf_launch_month, c.zyf_description, ' +
            'COALESCE(u.zyf_times, 0) AS zyf_times, COALESCE(r.zyf_reviews, 0) AS zyf_reviews, ' +
            'COALESCE(r.zyf_avg_rating, 0) AS zyf_avg_rating ' +
            'FROM zyf_category c ' +
            'LEFT JOIN (SELECT zyf_category_id, SUM(zyf_usage_count) AS zyf_times ' +
            'FROM zyf_usage_log GROUP BY zyf_category_id) u ON u.zyf_category_id = c.zyf_id ' +
            'LEFT JOIN (SELECT zyf_category_id, COUNT(*) AS zyf_reviews, ' +
            'ROUND(AVG(zyf_rating), 2) AS zyf_avg_rating FROM zyf_review GROUP BY zyf_category_id) r ' +
            'ON r.zyf_category_id = c.zyf_id' + zyf_whereSql +
            ' ORDER BY c.zyf_id LIMIT ? OFFSET ?',
            zyf_params.concat([zyf_pager.pageSize, zyf_pager.offset])
        );

        zyf_res.set('Cache-Control', 'no-store');
        zyf_send(zyf_res, '获取品类管理列表成功', {
            total: Number(zyf_countRows[0].zyf_total),
            page: zyf_pager.page,
            pageSize: zyf_pager.pageSize,
            list: zyf_rows.map(function (zyf_row) {
                return {
                    id: zyf_row.zyf_id,
                    code: zyf_row.zyf_code,
                    name: zyf_row.zyf_name,
                    launchMonth: zyf_row.zyf_launch_month,
                    description: zyf_row.zyf_description,
                    times: Number(zyf_row.zyf_times),
                    reviews: Number(zyf_row.zyf_reviews),
                    avgRating: Number(zyf_row.zyf_avg_rating)
                };
            })
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取品类管理列表失败：', zyf_error.message);
        zyf_fail(zyf_res, '获取品类列表失败');
    }
};

/**
 * POST /api/admin/categories
 */
exports.zyf_createCategory = async (zyf_req, zyf_res) => {
    const zyf_body = zyf_req.body || {};
    const zyf_code = typeof zyf_body.code === 'string' ? zyf_body.code.trim() : '';
    const zyf_name = typeof zyf_body.name === 'string' ? zyf_body.name.trim() : '';
    const zyf_launchMonth = parseInt(zyf_body.launchMonth, 10);
    const zyf_description = typeof zyf_body.description === 'string' ? zyf_body.description.trim() : '';

    if (!/^[A-Za-z0-9_]{2,30}$/.test(zyf_code)) {
        zyf_fail(zyf_res, '品类编码需为 2-30 位字母、数字或下划线');
        return;
    }
    if (zyf_name.length < 1 || zyf_name.length > 50) {
        zyf_fail(zyf_res, '品类名称需为 1-50 个字符');
        return;
    }
    if (!(zyf_launchMonth >= 1 && zyf_launchMonth <= 12)) {
        zyf_fail(zyf_res, '上线月份需为 1-12');
        return;
    }
    if (zyf_description.length > 200) {
        zyf_fail(zyf_res, '品类说明不能超过 200 个字符');
        return;
    }

    try {
        const [zyf_dup] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_category WHERE zyf_code = ? LIMIT 1',
            [zyf_code]
        );
        if (zyf_dup.length) {
            zyf_fail(zyf_res, '品类编码已存在');
            return;
        }

        const [zyf_maxRows] = await zyf_pool.query(
            'SELECT COALESCE(MAX(zyf_id), 0) + 1 AS zyf_next FROM zyf_category'
        );
        const zyf_id = Number(zyf_maxRows[0].zyf_next);

        await zyf_pool.query(
            'INSERT INTO zyf_category (zyf_id, zyf_code, zyf_name, zyf_launch_month, zyf_description) ' +
            'VALUES (?, ?, ?, ?, ?)',
            [zyf_id, zyf_code, zyf_name, zyf_launchMonth, zyf_description]
        );
        zyf_send(zyf_res, '品类新增成功', { id: zyf_id });
    } catch (zyf_error) {
        console.error('[zyf] 新增品类失败：', zyf_error.message);
        zyf_fail(zyf_res, '新增品类失败');
    }
};

/**
 * PUT /api/admin/categories/:id
 */
exports.zyf_updateCategory = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    const zyf_body = zyf_req.body || {};
    const zyf_code = typeof zyf_body.code === 'string' ? zyf_body.code.trim() : '';
    const zyf_name = typeof zyf_body.name === 'string' ? zyf_body.name.trim() : '';
    const zyf_launchMonth = parseInt(zyf_body.launchMonth, 10);
    const zyf_description = typeof zyf_body.description === 'string' ? zyf_body.description.trim() : '';

    if (!zyf_id || zyf_id < 1) {
        zyf_fail(zyf_res, '品类编号不合法');
        return;
    }
    if (!/^[A-Za-z0-9_]{2,30}$/.test(zyf_code)) {
        zyf_fail(zyf_res, '品类编码需为 2-30 位字母、数字或下划线');
        return;
    }
    if (zyf_name.length < 1 || zyf_name.length > 50) {
        zyf_fail(zyf_res, '品类名称需为 1-50 个字符');
        return;
    }
    if (!(zyf_launchMonth >= 1 && zyf_launchMonth <= 12)) {
        zyf_fail(zyf_res, '上线月份需为 1-12');
        return;
    }
    if (zyf_description.length > 200) {
        zyf_fail(zyf_res, '品类说明不能超过 200 个字符');
        return;
    }

    try {
        const [zyf_exists] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_category WHERE zyf_id = ? LIMIT 1',
            [zyf_id]
        );
        if (!zyf_exists.length) {
            zyf_fail(zyf_res, '品类不存在');
            return;
        }
        const [zyf_dup] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_category WHERE zyf_code = ? AND zyf_id <> ? LIMIT 1',
            [zyf_code, zyf_id]
        );
        if (zyf_dup.length) {
            zyf_fail(zyf_res, '品类编码已被其他品类使用');
            return;
        }

        await zyf_pool.query(
            'UPDATE zyf_category SET zyf_code = ?, zyf_name = ?, zyf_launch_month = ?, ' +
            'zyf_description = ? WHERE zyf_id = ?',
            [zyf_code, zyf_name, zyf_launchMonth, zyf_description, zyf_id]
        );
        zyf_send(zyf_res, '品类修改成功', { id: zyf_id });
    } catch (zyf_error) {
        console.error('[zyf] 修改品类失败：', zyf_error.message);
        zyf_fail(zyf_res, '修改品类失败');
    }
};

/**
 * DELETE /api/admin/categories/:id
 */
exports.zyf_deleteCategory = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    if (!zyf_id || zyf_id < 1) {
        zyf_fail(zyf_res, '品类编号不合法');
        return;
    }

    const zyf_conn = await zyf_pool.getConnection();
    try {
        await zyf_conn.beginTransaction();
        const [zyf_exists] = await zyf_conn.query(
            'SELECT zyf_id FROM zyf_category WHERE zyf_id = ? LIMIT 1',
            [zyf_id]
        );
        if (!zyf_exists.length) {
            await zyf_conn.rollback();
            zyf_fail(zyf_res, '品类不存在');
            return;
        }

        const [zyf_reviewResult] = await zyf_conn.query(
            'DELETE FROM zyf_review WHERE zyf_category_id = ?',
            [zyf_id]
        );
        const [zyf_usageResult] = await zyf_conn.query(
            'DELETE FROM zyf_usage_log WHERE zyf_category_id = ?',
            [zyf_id]
        );
        await zyf_conn.query('DELETE FROM zyf_category WHERE zyf_id = ?', [zyf_id]);
        await zyf_conn.commit();

        zyf_send(zyf_res, '品类及关联数据已删除', {
            id: zyf_id,
            reviews: zyf_reviewResult.affectedRows,
            usageRecords: zyf_usageResult.affectedRows
        });
    } catch (zyf_error) {
        await zyf_conn.rollback();
        console.error('[zyf] 删除品类失败：', zyf_error.message);
        zyf_fail(zyf_res, '删除品类失败');
    } finally {
        zyf_conn.release();
    }
};

/**
 * GET /api/admin/reviews?keyword=&rating=&categoryId=&page=1&pageSize=10
 */
exports.zyf_getReviews = async (zyf_req, zyf_res) => {
    const zyf_keyword = zyf_getKeyword(zyf_req);
    const zyf_pager = zyf_getPager(zyf_req);
    const zyf_rating = parseInt(zyf_req.query.rating, 10);
    const zyf_categoryId = parseInt(zyf_req.query.categoryId, 10);
    const zyf_where = [];
    const zyf_params = [];

    if (zyf_keyword) {
        zyf_where.push('(r.zyf_content LIKE ? OR h.zyf_nickname LIKE ? OR c.zyf_name LIKE ?)');
        zyf_params.push(zyf_like(zyf_keyword), zyf_like(zyf_keyword), zyf_like(zyf_keyword));
    }
    if (zyf_rating >= 1 && zyf_rating <= 5) {
        zyf_where.push('r.zyf_rating = ?');
        zyf_params.push(zyf_rating);
    }
    if (zyf_categoryId >= 1) {
        zyf_where.push('r.zyf_category_id = ?');
        zyf_params.push(zyf_categoryId);
    }
    const zyf_whereSql = zyf_where.length ? ' WHERE ' + zyf_where.join(' AND ') : '';

    try {
        const [zyf_countRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_total FROM zyf_review r ' +
            'JOIN zyf_home_user h ON h.zyf_id = r.zyf_user_id ' +
            'JOIN zyf_category c ON c.zyf_id = r.zyf_category_id' + zyf_whereSql,
            zyf_params
        );
        const [zyf_rows] = await zyf_pool.query(
            'SELECT r.zyf_id, r.zyf_user_id, r.zyf_category_id, r.zyf_rating, ' +
            'r.zyf_reputation_score, DATE_FORMAT(r.zyf_review_date, "%Y-%m-%d") AS zyf_date, ' +
            'r.zyf_content, h.zyf_nickname, c.zyf_name ' +
            'FROM zyf_review r JOIN zyf_home_user h ON h.zyf_id = r.zyf_user_id ' +
            'JOIN zyf_category c ON c.zyf_id = r.zyf_category_id' + zyf_whereSql +
            ' ORDER BY r.zyf_review_date DESC, r.zyf_id DESC LIMIT ? OFFSET ?',
            zyf_params.concat([zyf_pager.pageSize, zyf_pager.offset])
        );

        zyf_res.set('Cache-Control', 'no-store');
        zyf_send(zyf_res, '获取评价管理列表成功', {
            total: Number(zyf_countRows[0].zyf_total),
            page: zyf_pager.page,
            pageSize: zyf_pager.pageSize,
            list: zyf_rows.map(function (zyf_row) {
                return {
                    id: zyf_row.zyf_id,
                    userId: zyf_row.zyf_user_id,
                    user: zyf_row.zyf_nickname,
                    categoryId: zyf_row.zyf_category_id,
                    category: zyf_row.zyf_name,
                    rating: zyf_row.zyf_rating,
                    reputation: Number(zyf_row.zyf_reputation_score),
                    date: zyf_row.zyf_date,
                    content: zyf_row.zyf_content
                };
            })
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取评价管理列表失败：', zyf_error.message);
        zyf_fail(zyf_res, '获取评价列表失败');
    }
};

/**
 * POST /api/admin/reviews
 */
exports.zyf_createReview = async (zyf_req, zyf_res) => {
    const zyf_body = zyf_req.body || {};
    const zyf_userId = parseInt(zyf_body.userId, 10);
    const zyf_categoryId = parseInt(zyf_body.categoryId, 10);
    const zyf_rating = parseInt(zyf_body.rating, 10);
    const zyf_content = typeof zyf_body.content === 'string' ? zyf_body.content.trim() : '';
    const zyf_date = zyf_normalizeDate(zyf_body.date) || new Date().toISOString().slice(0, 10);

    if (!zyf_userId || zyf_userId < 1) {
        zyf_fail(zyf_res, '请填写用户 ID');
        return;
    }
    if (!zyf_categoryId || zyf_categoryId < 1) {
        zyf_fail(zyf_res, '请选择品类');
        return;
    }
    if (!(zyf_rating >= 1 && zyf_rating <= 5)) {
        zyf_fail(zyf_res, '评分需为 1-5 星');
        return;
    }
    if (zyf_content.length < 5 || zyf_content.length > 200) {
        zyf_fail(zyf_res, '评价内容需为 5-200 个字符');
        return;
    }

    try {
        const [zyf_userRows] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_home_user WHERE zyf_id = ? LIMIT 1',
            [zyf_userId]
        );
        if (!zyf_userRows.length) {
            zyf_fail(zyf_res, '用户不存在');
            return;
        }
        const [zyf_categoryRows] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_category WHERE zyf_id = ? LIMIT 1',
            [zyf_categoryId]
        );
        if (!zyf_categoryRows.length) {
            zyf_fail(zyf_res, '品类不存在');
            return;
        }

        const [zyf_maxRows] = await zyf_pool.query(
            'SELECT COALESCE(MAX(zyf_id), 0) + 1 AS zyf_next FROM zyf_review'
        );
        const zyf_id = Number(zyf_maxRows[0].zyf_next);
        const zyf_month = parseInt(zyf_date.slice(5, 7), 10);
        const zyf_reputation = Math.min(10, Math.max(0, zyf_rating * 2));

        await zyf_pool.query(
            'INSERT INTO zyf_review (zyf_id, zyf_user_id, zyf_category_id, zyf_month, ' +
            'zyf_review_date, zyf_rating, zyf_reputation_score, zyf_content, zyf_created_at) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
            [zyf_id, zyf_userId, zyf_categoryId, zyf_month, zyf_date, zyf_rating, zyf_reputation, zyf_content]
        );
        zyf_send(zyf_res, '评价新增成功', { id: zyf_id });
    } catch (zyf_error) {
        console.error('[zyf] 新增评价失败：', zyf_error.message);
        zyf_fail(zyf_res, '新增评价失败');
    }
};

/**
 * PUT /api/admin/reviews/:id
 */
exports.zyf_updateReview = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    const zyf_body = zyf_req.body || {};
    const zyf_userId = parseInt(zyf_body.userId, 10);
    const zyf_categoryId = parseInt(zyf_body.categoryId, 10);
    const zyf_rating = parseInt(zyf_body.rating, 10);
    const zyf_content = typeof zyf_body.content === 'string' ? zyf_body.content.trim() : '';
    const zyf_date = zyf_normalizeDate(zyf_body.date);

    if (!zyf_id || zyf_id < 1) {
        zyf_fail(zyf_res, '评价编号不合法');
        return;
    }
    if (!zyf_userId || zyf_userId < 1) {
        zyf_fail(zyf_res, '请填写用户 ID');
        return;
    }
    if (!zyf_categoryId || zyf_categoryId < 1) {
        zyf_fail(zyf_res, '请选择品类');
        return;
    }
    if (!(zyf_rating >= 1 && zyf_rating <= 5)) {
        zyf_fail(zyf_res, '评分需为 1-5 星');
        return;
    }
    if (zyf_content.length < 5 || zyf_content.length > 200) {
        zyf_fail(zyf_res, '评价内容需为 5-200 个字符');
        return;
    }
    if (!zyf_date) {
        zyf_fail(zyf_res, '评价日期格式应为 YYYY-MM-DD');
        return;
    }

    try {
        const [zyf_exists] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_review WHERE zyf_id = ? LIMIT 1',
            [zyf_id]
        );
        if (!zyf_exists.length) {
            zyf_fail(zyf_res, '评价不存在');
            return;
        }
        const [zyf_userRows] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_home_user WHERE zyf_id = ? LIMIT 1',
            [zyf_userId]
        );
        if (!zyf_userRows.length) {
            zyf_fail(zyf_res, '用户不存在');
            return;
        }
        const [zyf_categoryRows] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_category WHERE zyf_id = ? LIMIT 1',
            [zyf_categoryId]
        );
        if (!zyf_categoryRows.length) {
            zyf_fail(zyf_res, '品类不存在');
            return;
        }

        const zyf_month = parseInt(zyf_date.slice(5, 7), 10);
        const zyf_reputation = Math.min(10, Math.max(0, zyf_rating * 2));

        await zyf_pool.query(
            'UPDATE zyf_review SET zyf_user_id = ?, zyf_category_id = ?, zyf_month = ?, ' +
            'zyf_review_date = ?, zyf_rating = ?, zyf_reputation_score = ?, zyf_content = ? ' +
            'WHERE zyf_id = ?',
            [zyf_userId, zyf_categoryId, zyf_month, zyf_date, zyf_rating, zyf_reputation, zyf_content, zyf_id]
        );
        zyf_send(zyf_res, '评价修改成功', { id: zyf_id });
    } catch (zyf_error) {
        console.error('[zyf] 修改评价失败：', zyf_error.message);
        zyf_fail(zyf_res, '修改评价失败');
    }
};

/**
 * DELETE /api/admin/reviews/:id
 */
exports.zyf_deleteReview = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    if (!zyf_id || zyf_id < 1) {
        zyf_fail(zyf_res, '评价编号不合法');
        return;
    }

    try {
        const [zyf_result] = await zyf_pool.query(
            'DELETE FROM zyf_review WHERE zyf_id = ?',
            [zyf_id]
        );
        if (!zyf_result.affectedRows) {
            zyf_fail(zyf_res, '评价不存在');
            return;
        }
        zyf_send(zyf_res, '评价删除成功', { id: zyf_id });
    } catch (zyf_error) {
        console.error('[zyf] 删除评价失败：', zyf_error.message);
        zyf_fail(zyf_res, '删除评价失败');
    }
};

/**
 * GET /api/admin/users?keyword=&page=1&pageSize=10
 */
exports.zyf_getUsers = async (zyf_req, zyf_res) => {
    const zyf_keyword = zyf_getKeyword(zyf_req);
    const zyf_pager = zyf_getPager(zyf_req);
    const zyf_where = [];
    const zyf_params = [];

    if (zyf_keyword) {
        zyf_where.push('(h.zyf_nickname LIKE ? OR h.zyf_city LIKE ? OR CAST(h.zyf_id AS CHAR) LIKE ?)');
        zyf_params.push(zyf_like(zyf_keyword), zyf_like(zyf_keyword), zyf_like(zyf_keyword));
    }
    const zyf_whereSql = zyf_where.length ? ' WHERE ' + zyf_where.join(' AND ') : '';

    try {
        const [zyf_countRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_total FROM zyf_home_user h' + zyf_whereSql,
            zyf_params
        );
        const [zyf_rows] = await zyf_pool.query(
            'SELECT h.zyf_id, h.zyf_nickname, h.zyf_city, h.zyf_house_type, ' +
            'DATE_FORMAT(h.zyf_register_date, "%Y-%m-%d") AS zyf_register_date, h.zyf_status, ' +
            'COALESCE(r.zyf_reviews, 0) AS zyf_reviews, a.zyf_username, a.zyf_role ' +
            'FROM zyf_home_user h ' +
            'LEFT JOIN (SELECT zyf_user_id, COUNT(*) AS zyf_reviews FROM zyf_review GROUP BY zyf_user_id) r ' +
            'ON r.zyf_user_id = h.zyf_id ' +
            'LEFT JOIN zyf_account a ON a.zyf_user_id = h.zyf_id' + zyf_whereSql +
            ' ORDER BY h.zyf_id LIMIT ? OFFSET ?',
            zyf_params.concat([zyf_pager.pageSize, zyf_pager.offset])
        );

        zyf_res.set('Cache-Control', 'no-store');
        zyf_send(zyf_res, '获取用户管理列表成功', {
            total: Number(zyf_countRows[0].zyf_total),
            page: zyf_pager.page,
            pageSize: zyf_pager.pageSize,
            list: zyf_rows.map(function (zyf_row) {
                return {
                    id: zyf_row.zyf_id,
                    nickname: zyf_row.zyf_nickname,
                    city: zyf_row.zyf_city,
                    houseType: zyf_row.zyf_house_type,
                    registerDate: zyf_row.zyf_register_date,
                    status: Number(zyf_row.zyf_status),
                    reviews: Number(zyf_row.zyf_reviews),
                    username: zyf_row.zyf_username || '',
                    role: zyf_row.zyf_role || ''
                };
            })
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取用户管理列表失败：', zyf_error.message);
        zyf_fail(zyf_res, '获取用户列表失败');
    }
};

/**
 * POST /api/admin/users
 */
exports.zyf_createUser = async (zyf_req, zyf_res) => {
    const zyf_body = zyf_req.body || {};
    const zyf_nickname = typeof zyf_body.nickname === 'string' ? zyf_body.nickname.trim() : '';
    const zyf_city = typeof zyf_body.city === 'string' ? zyf_body.city.trim() : '';
    const zyf_houseType = ZYF_HOUSE_TYPES.indexOf(zyf_body.houseType) >= 0 ? zyf_body.houseType : '';
    const zyf_registerDate = zyf_normalizeDate(zyf_body.registerDate) || new Date().toISOString().slice(0, 10);
    const zyf_status = parseInt(zyf_body.status, 10) === 0 ? 0 : 1;

    if (zyf_nickname.length < 1 || zyf_nickname.length > 20) {
        zyf_fail(zyf_res, '昵称需为 1-20 个字符');
        return;
    }
    if (zyf_city.length < 1 || zyf_city.length > 30) {
        zyf_fail(zyf_res, '城市需为 1-30 个字符');
        return;
    }
    if (!zyf_houseType) {
        zyf_fail(zyf_res, '户型取值不合法');
        return;
    }

    try {
        const [zyf_maxRows] = await zyf_pool.query(
            'SELECT COALESCE(MAX(zyf_id), 0) + 1 AS zyf_next FROM zyf_home_user'
        );
        const zyf_id = Number(zyf_maxRows[0].zyf_next);
        await zyf_pool.query(
            'INSERT INTO zyf_home_user (zyf_id, zyf_nickname, zyf_city, zyf_house_type, ' +
            'zyf_register_date, zyf_status, zyf_created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
            [zyf_id, zyf_nickname, zyf_city, zyf_houseType, zyf_registerDate, zyf_status]
        );
        zyf_send(zyf_res, '用户新增成功', { id: zyf_id });
    } catch (zyf_error) {
        console.error('[zyf] 新增用户失败：', zyf_error.message);
        zyf_fail(zyf_res, '新增用户失败');
    }
};

/**
 * PUT /api/admin/users/:id
 */
exports.zyf_updateUser = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    const zyf_body = zyf_req.body || {};
    const zyf_nickname = typeof zyf_body.nickname === 'string' ? zyf_body.nickname.trim() : '';
    const zyf_city = typeof zyf_body.city === 'string' ? zyf_body.city.trim() : '';
    const zyf_houseType = ZYF_HOUSE_TYPES.indexOf(zyf_body.houseType) >= 0 ? zyf_body.houseType : '';
    const zyf_registerDate = zyf_normalizeDate(zyf_body.registerDate);
    const zyf_status = parseInt(zyf_body.status, 10) === 0 ? 0 : 1;

    if (!zyf_id || zyf_id < 1) {
        zyf_fail(zyf_res, '用户编号不合法');
        return;
    }
    if (zyf_nickname.length < 1 || zyf_nickname.length > 20) {
        zyf_fail(zyf_res, '昵称需为 1-20 个字符');
        return;
    }
    if (zyf_city.length < 1 || zyf_city.length > 30) {
        zyf_fail(zyf_res, '城市需为 1-30 个字符');
        return;
    }
    if (!zyf_houseType) {
        zyf_fail(zyf_res, '户型取值不合法');
        return;
    }
    if (!zyf_registerDate) {
        zyf_fail(zyf_res, '注册日期格式应为 YYYY-MM-DD');
        return;
    }

    try {
        const [zyf_exists] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_home_user WHERE zyf_id = ? LIMIT 1',
            [zyf_id]
        );
        if (!zyf_exists.length) {
            zyf_fail(zyf_res, '用户不存在');
            return;
        }
        await zyf_pool.query(
            'UPDATE zyf_home_user SET zyf_nickname = ?, zyf_city = ?, zyf_house_type = ?, ' +
            'zyf_register_date = ?, zyf_status = ? WHERE zyf_id = ?',
            [zyf_nickname, zyf_city, zyf_houseType, zyf_registerDate, zyf_status, zyf_id]
        );
        zyf_send(zyf_res, '用户修改成功', { id: zyf_id });
    } catch (zyf_error) {
        console.error('[zyf] 修改用户失败：', zyf_error.message);
        zyf_fail(zyf_res, '修改用户失败');
    }
};

/**
 * DELETE /api/admin/users/:id
 */
exports.zyf_deleteUser = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    if (!zyf_id || zyf_id < 1) {
        zyf_fail(zyf_res, '用户编号不合法');
        return;
    }
    if (zyf_id === Number(zyf_req.zyf_user.userId)) {
        zyf_fail(zyf_res, '不能删除当前登录账号');
        return;
    }
    if (zyf_id === 2001) {
        zyf_fail(zyf_res, '演示账号档案受保护，不能删除');
        return;
    }

    const zyf_conn = await zyf_pool.getConnection();
    try {
        await zyf_conn.beginTransaction();
        const [zyf_accountRows] = await zyf_conn.query(
            'SELECT zyf_role FROM zyf_account WHERE zyf_user_id = ? LIMIT 1',
            [zyf_id]
        );
        if (zyf_accountRows.length && zyf_accountRows[0].zyf_role === 'admin') {
            await zyf_conn.rollback();
            zyf_fail(zyf_res, '管理员账号不能删除');
            return;
        }

        const [zyf_exists] = await zyf_conn.query(
            'SELECT zyf_id FROM zyf_home_user WHERE zyf_id = ? LIMIT 1',
            [zyf_id]
        );
        if (!zyf_exists.length) {
            await zyf_conn.rollback();
            zyf_fail(zyf_res, '用户不存在');
            return;
        }

        const [zyf_reviewResult] = await zyf_conn.query(
            'DELETE FROM zyf_review WHERE zyf_user_id = ?',
            [zyf_id]
        );
        const [zyf_usageResult] = await zyf_conn.query(
            'DELETE FROM zyf_usage_log WHERE zyf_user_id = ?',
            [zyf_id]
        );
        await zyf_conn.query('DELETE FROM zyf_account WHERE zyf_user_id = ?', [zyf_id]);
        await zyf_conn.query('DELETE FROM zyf_home_user WHERE zyf_id = ?', [zyf_id]);
        await zyf_conn.commit();

        zyf_send(zyf_res, '用户及关联数据已删除', {
            id: zyf_id,
            reviews: zyf_reviewResult.affectedRows,
            usageRecords: zyf_usageResult.affectedRows
        });
    } catch (zyf_error) {
        await zyf_conn.rollback();
        console.error('[zyf] 删除用户失败：', zyf_error.message);
        zyf_fail(zyf_res, '删除用户失败');
    } finally {
        zyf_conn.release();
    }
};
