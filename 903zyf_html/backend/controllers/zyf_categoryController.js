/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：品类列表、品类详情、品类评价查询与用户评价提交接口
 */
const zyf_pool = require('../models/zyf_db');

/**
 * GET /api/categories
 * 返回全部品类及使用、评价汇总
 */
exports.zyf_getCategories = async (zyf_req, zyf_res) => {
    try {
        const [zyf_rows] = await zyf_pool.query(
            'SELECT c.zyf_id, c.zyf_code, c.zyf_name, c.zyf_launch_month, c.zyf_description, ' +
            'COALESCE(u.zyf_records, 0) AS zyf_records, COALESCE(u.zyf_times, 0) AS zyf_times, ' +
            'COALESCE(u.zyf_users, 0) AS zyf_users, ' +
            'COALESCE(r.zyf_reviews, 0) AS zyf_reviews, ' +
            'COALESCE(r.zyf_avg_rating, 0) AS zyf_avg_rating, ' +
            'COALESCE(r.zyf_avg_reputation, 0) AS zyf_avg_reputation ' +
            'FROM zyf_category c ' +
            'LEFT JOIN (SELECT zyf_category_id, COUNT(*) AS zyf_records, SUM(zyf_usage_count) AS zyf_times, ' +
            'COUNT(DISTINCT zyf_user_id) AS zyf_users FROM zyf_usage_log GROUP BY zyf_category_id) u ' +
            'ON u.zyf_category_id = c.zyf_id ' +
            'LEFT JOIN (SELECT zyf_category_id, COUNT(*) AS zyf_reviews, ' +
            'ROUND(AVG(zyf_rating), 2) AS zyf_avg_rating, ' +
            'ROUND(AVG(zyf_reputation_score), 2) AS zyf_avg_reputation ' +
            'FROM zyf_review GROUP BY zyf_category_id) r ON r.zyf_category_id = c.zyf_id ' +
            'ORDER BY c.zyf_id'
        );

        let zyf_totalTimes = 0;
        let zyf_totalReviews = 0;
        const zyf_list = zyf_rows.map(function (zyf_row) {
            const zyf_times = Number(zyf_row.zyf_times);
            const zyf_reviews = Number(zyf_row.zyf_reviews);
            zyf_totalTimes += zyf_times;
            zyf_totalReviews += zyf_reviews;
            return {
                id: zyf_row.zyf_id,
                code: zyf_row.zyf_code,
                name: zyf_row.zyf_name,
                launchMonth: zyf_row.zyf_launch_month,
                description: zyf_row.zyf_description,
                records: Number(zyf_row.zyf_records),
                usageTimes: zyf_times,
                users: Number(zyf_row.zyf_users),
                reviewCount: zyf_reviews,
                avgRating: Number(zyf_row.zyf_avg_rating),
                avgReputation: Number(zyf_row.zyf_avg_reputation)
            };
        });

        zyf_res.set('Cache-Control', 'no-store');
        zyf_res.json({
            code: 0,
            msg: '获取品类列表成功',
            data: {
                total: zyf_list.length,
                totalTimes: zyf_totalTimes,
                totalReviews: zyf_totalReviews,
                list: zyf_list
            }
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取品类列表失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取品类列表失败，请稍后重试', data: null });
    }
};

/**
 * GET /api/categories/:id
 * 返回品类详情：基础信息、月度使用趋势、评分分布与最新评价
 */
exports.zyf_getCategoryDetail = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    if (!zyf_id || zyf_id < 1) {
        zyf_res.json({ code: 1, msg: '品类编号不合法', data: null });
        return;
    }

    try {
        const [zyf_categoryRows] = await zyf_pool.query(
            'SELECT zyf_id, zyf_code, zyf_name, zyf_launch_month, zyf_description FROM zyf_category WHERE zyf_id = ?',
            [zyf_id]
        );
        if (!zyf_categoryRows.length) {
            zyf_res.json({ code: 1, msg: '品类不存在', data: null });
            return;
        }
        const zyf_category = zyf_categoryRows[0];

        const [zyf_usageRows] = await zyf_pool.query(
            'SELECT zyf_month, SUM(zyf_usage_count) AS zyf_times, COUNT(*) AS zyf_records, ' +
            'COUNT(DISTINCT zyf_user_id) AS zyf_users, SUM(zyf_duration_minutes) AS zyf_minutes ' +
            'FROM zyf_usage_log WHERE zyf_category_id = ? GROUP BY zyf_month ORDER BY zyf_month',
            [zyf_id]
        );

        const zyf_monthly = [];
        for (let zyf_month = 1; zyf_month <= 12; zyf_month++) {
            const zyf_hit = zyf_usageRows.find(function (zyf_row) {
                return Number(zyf_row.zyf_month) === zyf_month;
            });
            zyf_monthly.push({
                month: zyf_month,
                times: zyf_hit ? Number(zyf_hit.zyf_times) : 0,
                records: zyf_hit ? Number(zyf_hit.zyf_records) : 0,
                users: zyf_hit ? Number(zyf_hit.zyf_users) : 0,
                minutes: zyf_hit ? Number(zyf_hit.zyf_minutes) : 0
            });
        }

        const [zyf_statsRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_reviews, COALESCE(ROUND(AVG(zyf_rating), 2), 0) AS zyf_avg_rating, ' +
            'COALESCE(ROUND(AVG(zyf_reputation_score), 2), 0) AS zyf_avg_reputation ' +
            'FROM zyf_review WHERE zyf_category_id = ?',
            [zyf_id]
        );
        const zyf_stats = zyf_statsRows[0];

        const [zyf_usageStatsRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_records, COALESCE(SUM(zyf_usage_count), 0) AS zyf_times, ' +
            'COUNT(DISTINCT zyf_user_id) AS zyf_users, COALESCE(SUM(zyf_duration_minutes), 0) AS zyf_minutes ' +
            'FROM zyf_usage_log WHERE zyf_category_id = ?',
            [zyf_id]
        );
        const zyf_usageStats = zyf_usageStatsRows[0];

        const [zyf_ratingRows] = await zyf_pool.query(
            'SELECT zyf_rating, COUNT(*) AS zyf_count FROM zyf_review ' +
            'WHERE zyf_category_id = ? GROUP BY zyf_rating ORDER BY zyf_rating',
            [zyf_id]
        );
        const zyf_ratingMap = {};
        zyf_ratingRows.forEach(function (zyf_row) {
            zyf_ratingMap[Number(zyf_row.zyf_rating)] = Number(zyf_row.zyf_count);
        });
        const zyf_ratingDistribution = [5, 4, 3, 2, 1].map(function (zyf_star) {
            return { rating: zyf_star, count: zyf_ratingMap[zyf_star] || 0 };
        });

        const [zyf_reviewRows] = await zyf_pool.query(
            'SELECT r.zyf_id, r.zyf_user_id, h.zyf_nickname, r.zyf_rating, r.zyf_reputation_score, ' +
            'DATE_FORMAT(r.zyf_review_date, "%Y-%m-%d") AS zyf_date, r.zyf_content ' +
            'FROM zyf_review r JOIN zyf_home_user h ON h.zyf_id = r.zyf_user_id ' +
            'WHERE r.zyf_category_id = ? ORDER BY r.zyf_review_date DESC, r.zyf_id DESC LIMIT 6',
            [zyf_id]
        );

        zyf_res.set('Cache-Control', 'no-store');
        zyf_res.json({
            code: 0,
            msg: '获取品类详情成功',
            data: {
                category: {
                    id: zyf_category.zyf_id,
                    code: zyf_category.zyf_code,
                    name: zyf_category.zyf_name,
                    launchMonth: zyf_category.zyf_launch_month,
                    description: zyf_category.zyf_description
                },
                stats: {
                    usageRecords: Number(zyf_usageStats.zyf_records),
                    usageTimes: Number(zyf_usageStats.zyf_times),
                    users: Number(zyf_usageStats.zyf_users),
                    minutes: Number(zyf_usageStats.zyf_minutes),
                    reviewCount: Number(zyf_stats.zyf_reviews),
                    avgRating: Number(zyf_stats.zyf_avg_rating),
                    avgReputation: Number(zyf_stats.zyf_avg_reputation)
                },
                monthly: zyf_monthly,
                ratingDistribution: zyf_ratingDistribution,
                latestReviews: zyf_reviewRows.map(function (zyf_row) {
                    return {
                        id: zyf_row.zyf_id,
                        userId: zyf_row.zyf_user_id,
                        user: zyf_row.zyf_nickname,
                        rating: zyf_row.zyf_rating,
                        reputation: Number(zyf_row.zyf_reputation_score),
                        date: zyf_row.zyf_date,
                        content: zyf_row.zyf_content
                    };
                })
            }
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取品类详情失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取品类详情失败，请稍后重试', data: null });
    }
};

/**
 * GET /api/categories/:id/reviews?page=1&pageSize=5
 * 分页查询指定品类的评价
 */
exports.zyf_getCategoryReviews = async (zyf_req, zyf_res) => {
    const zyf_id = parseInt(zyf_req.params.id, 10);
    const zyf_page = Math.max(1, parseInt(zyf_req.query.page, 10) || 1);
    const zyf_pageSize = Math.min(20, Math.max(1, parseInt(zyf_req.query.pageSize, 10) || 5));

    if (!zyf_id || zyf_id < 1) {
        zyf_res.json({ code: 1, msg: '品类编号不合法', data: null });
        return;
    }

    try {
        const [zyf_countRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_total FROM zyf_review WHERE zyf_category_id = ?',
            [zyf_id]
        );

        const [zyf_rows] = await zyf_pool.query(
            'SELECT r.zyf_id, r.zyf_user_id, h.zyf_nickname, r.zyf_rating, r.zyf_reputation_score, ' +
            'DATE_FORMAT(r.zyf_review_date, "%Y-%m-%d") AS zyf_date, r.zyf_content ' +
            'FROM zyf_review r JOIN zyf_home_user h ON h.zyf_id = r.zyf_user_id ' +
            'WHERE r.zyf_category_id = ? ORDER BY r.zyf_review_date DESC, r.zyf_id DESC LIMIT ? OFFSET ?',
            [zyf_id, zyf_pageSize, (zyf_page - 1) * zyf_pageSize]
        );

        zyf_res.set('Cache-Control', 'no-store');
        zyf_res.json({
            code: 0,
            msg: '获取品类评价成功',
            data: {
                total: Number(zyf_countRows[0].zyf_total),
                page: zyf_page,
                pageSize: zyf_pageSize,
                list: zyf_rows.map(function (zyf_row) {
                    return {
                        id: zyf_row.zyf_id,
                        userId: zyf_row.zyf_user_id,
                        user: zyf_row.zyf_nickname,
                        rating: zyf_row.zyf_rating,
                        reputation: Number(zyf_row.zyf_reputation_score),
                        date: zyf_row.zyf_date,
                        content: zyf_row.zyf_content
                    };
                })
            }
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取品类评价失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取品类评价失败', data: null });
    }
};

/**
 * POST /api/reviews
 * 登录用户提交评价，同一用户对同一品类每天限一条
 */
exports.zyf_createReview = async (zyf_req, zyf_res) => {
    const zyf_body = zyf_req.body || {};
    const zyf_categoryId = parseInt(zyf_body.categoryId, 10);
    const zyf_rating = parseInt(zyf_body.rating, 10);
    const zyf_content = typeof zyf_body.content === 'string' ? zyf_body.content.trim() : '';

    if (!zyf_categoryId || zyf_categoryId < 1) {
        zyf_res.json({ code: 1, msg: '请选择要评价的品类', data: null });
        return;
    }
    if (!(zyf_rating >= 1 && zyf_rating <= 5)) {
        zyf_res.json({ code: 1, msg: '评分需为 1-5 星', data: null });
        return;
    }
    if (zyf_content.length < 5 || zyf_content.length > 200) {
        zyf_res.json({ code: 1, msg: '评价内容需为 5-200 个字符', data: null });
        return;
    }

    try {
        const [zyf_categoryRows] = await zyf_pool.query(
            'SELECT zyf_id, zyf_name FROM zyf_category WHERE zyf_id = ? LIMIT 1',
            [zyf_categoryId]
        );
        if (!zyf_categoryRows.length) {
            zyf_res.json({ code: 1, msg: '品类不存在', data: null });
            return;
        }

        const [zyf_exists] = await zyf_pool.query(
            'SELECT zyf_id FROM zyf_review WHERE zyf_user_id = ? AND zyf_category_id = ? ' +
            'AND zyf_review_date = CURDATE() LIMIT 1',
            [zyf_req.zyf_user.userId, zyf_categoryId]
        );
        if (zyf_exists.length) {
            zyf_res.json({ code: 1, msg: '今天已评价过该品类，请明天再来', data: null });
            return;
        }

        const [zyf_maxRows] = await zyf_pool.query(
            'SELECT COALESCE(MAX(zyf_id), 0) + 1 AS zyf_next FROM zyf_review'
        );
        const zyf_reviewId = Number(zyf_maxRows[0].zyf_next);
        const zyf_reputation = Math.min(10, Math.max(0, Number((zyf_rating * 2).toFixed(1))));

        await zyf_pool.query(
            'INSERT INTO zyf_review (zyf_id, zyf_user_id, zyf_category_id, zyf_month, zyf_review_date, ' +
            'zyf_rating, zyf_reputation_score, zyf_content, zyf_created_at) ' +
            'VALUES (?, ?, ?, MONTH(CURDATE()), CURDATE(), ?, ?, ?, NOW())',
            [zyf_reviewId, zyf_req.zyf_user.userId, zyf_categoryId, zyf_rating, zyf_reputation, zyf_content]
        );

        zyf_res.json({
            code: 0,
            msg: '评价提交成功',
            data: {
                review: {
                    id: zyf_reviewId,
                    categoryId: zyf_categoryId,
                    category: zyf_categoryRows[0].zyf_name,
                    userId: zyf_req.zyf_user.userId,
                    rating: zyf_rating,
                    reputation: zyf_reputation,
                    date: new Date().toISOString().slice(0, 10),
                    content: zyf_content
                }
            }
        });
    } catch (zyf_error) {
        console.error('[zyf] 提交评价失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '提交评价失败，请稍后重试', data: null });
    }
};
