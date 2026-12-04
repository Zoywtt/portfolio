/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：数据查询页接口，提供品类使用分布、安斯库姆四重奏与评价关键词查询
 */
const zyf_pool = require('../models/zyf_db');

const ZYF_DATASET_NAMES = ['I', 'II', 'III', 'IV'];

/**
 * GET /api/analytics/rose
 * 返回各品类的全年使用分布，同时附带下方品类明细所需的统计数据
 */
exports.zyf_getRose = async (zyf_req, zyf_res) => {
    try {
        const [zyf_rows] = await zyf_pool.query(
            'SELECT c.zyf_id, c.zyf_name, c.zyf_launch_month, ' +
            'COALESCE(u.zyf_records, 0) AS zyf_records, ' +
            'COALESCE(u.zyf_times, 0) AS zyf_times, ' +
            'COALESCE(u.zyf_users, 0) AS zyf_users, ' +
            'COALESCE(r.zyf_reviews, 0) AS zyf_reviews, ' +
            'COALESCE(r.zyf_avg_rating, 0) AS zyf_avg_rating, ' +
            'COALESCE(r.zyf_avg_reputation, 0) AS zyf_avg_reputation ' +
            'FROM zyf_category c ' +
            'LEFT JOIN (' +
            '  SELECT zyf_category_id, COUNT(*) AS zyf_records, SUM(zyf_usage_count) AS zyf_times, ' +
            '         COUNT(DISTINCT zyf_user_id) AS zyf_users ' +
            '  FROM zyf_usage_log GROUP BY zyf_category_id' +
            ') u ON u.zyf_category_id = c.zyf_id ' +
            'LEFT JOIN (' +
            '  SELECT zyf_category_id, COUNT(*) AS zyf_reviews, ' +
            '         ROUND(AVG(zyf_rating), 2) AS zyf_avg_rating, ' +
            '         ROUND(AVG(zyf_reputation_score), 2) AS zyf_avg_reputation ' +
            '  FROM zyf_review GROUP BY zyf_category_id' +
            ') r ON r.zyf_category_id = c.zyf_id ' +
            'ORDER BY c.zyf_id'
        );

        let zyf_totalTimes = 0;
        const zyf_categories = zyf_rows.map(function (zyf_row) {
            const zyf_times = Number(zyf_row.zyf_times);
            zyf_totalTimes += zyf_times;
            return {
                id: zyf_row.zyf_id,
                name: zyf_row.zyf_name,
                value: zyf_times,
                records: Number(zyf_row.zyf_records),
                users: Number(zyf_row.zyf_users),
                launchMonth: zyf_row.zyf_launch_month,
                reviewCount: Number(zyf_row.zyf_reviews),
                avgRating: Number(zyf_row.zyf_avg_rating),
                avgReputation: Number(zyf_row.zyf_avg_reputation)
            };
        });

        zyf_res.json({
            code: 0,
            msg: '获取品类使用分布成功',
            data: { totalTimes: zyf_totalTimes, categories: zyf_categories }
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取品类使用分布失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取品类使用分布失败', data: null });
    }
};

/**
 * GET /api/analytics/anscombe
 * 返回安斯库姆四重奏四组标准数据点
 */
exports.zyf_getAnscombe = async (zyf_req, zyf_res) => {
    try {
        const [zyf_rows] = await zyf_pool.query(
            'SELECT zyf_dataset, zyf_x, zyf_y FROM zyf_anscombe_point ' +
            'ORDER BY zyf_dataset, zyf_id'
        );

        const zyf_datasets = ZYF_DATASET_NAMES.map(function (zyf_name, zyf_index) {
            return {
                name: zyf_name,
                points: zyf_rows
                    .filter(function (zyf_row) { return Number(zyf_row.zyf_dataset) === zyf_index + 1; })
                    .map(function (zyf_row) { return [Number(zyf_row.zyf_x), Number(zyf_row.zyf_y)]; })
            };
        });

        zyf_res.json({
            code: 0,
            msg: '获取安斯库姆四重奏成功',
            data: { datasets: zyf_datasets }
        });
    } catch (zyf_error) {
        console.error('[zyf] 获取安斯库姆四重奏失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '获取安斯库姆四重奏失败', data: null });
    }
};

/**
 * GET /api/analytics/reviews?keyword=&sentiment=all|good|bad&page=1&pageSize=8
 * 按关键词与好评/差评筛选评价内容
 */
exports.zyf_searchReviews = async (zyf_req, zyf_res) => {
    const zyf_keyword = typeof zyf_req.query.keyword === 'string'
        ? zyf_req.query.keyword.trim().slice(0, 60)
        : '';
    const zyf_sentiment = ['all', 'good', 'bad'].indexOf(zyf_req.query.sentiment) >= 0
        ? zyf_req.query.sentiment
        : 'all';
    const zyf_page = Math.max(1, parseInt(zyf_req.query.page, 10) || 1);
    const zyf_pageSize = Math.min(20, Math.max(1, parseInt(zyf_req.query.pageSize, 10) || 8));

    const zyf_where = [];
    const zyf_params = [];

    if (zyf_keyword) {
        zyf_where.push('(r.zyf_content LIKE ? OR c.zyf_name LIKE ?)');
        zyf_params.push('%' + zyf_keyword + '%', '%' + zyf_keyword + '%');
    }
    if (zyf_sentiment === 'good') {
        zyf_where.push('r.zyf_rating >= 4');
    } else if (zyf_sentiment === 'bad') {
        zyf_where.push('r.zyf_rating <= 2');
    }

    const zyf_whereSql = zyf_where.length ? ' WHERE ' + zyf_where.join(' AND ') : '';
    const zyf_offset = (zyf_page - 1) * zyf_pageSize;

    try {
        const [zyf_countRows] = await zyf_pool.query(
            'SELECT COUNT(*) AS zyf_total FROM zyf_review r ' +
            'JOIN zyf_category c ON c.zyf_id = r.zyf_category_id' + zyf_whereSql,
            zyf_params
        );

        const [zyf_rows] = await zyf_pool.query(
            'SELECT r.zyf_id, r.zyf_user_id, h.zyf_nickname, c.zyf_name, r.zyf_rating, ' +
            'r.zyf_reputation_score, DATE_FORMAT(r.zyf_review_date, "%Y-%m-%d") AS zyf_date, ' +
            'r.zyf_content ' +
            'FROM zyf_review r ' +
            'JOIN zyf_category c ON c.zyf_id = r.zyf_category_id ' +
            'JOIN zyf_home_user h ON h.zyf_id = r.zyf_user_id' + zyf_whereSql +
            ' ORDER BY r.zyf_review_date DESC, r.zyf_id DESC LIMIT ? OFFSET ?',
            zyf_params.concat([zyf_pageSize, zyf_offset])
        );

        const zyf_list = zyf_rows.map(function (zyf_row) {
            return {
                id: zyf_row.zyf_id,
                userId: zyf_row.zyf_user_id,
                user: zyf_row.zyf_nickname,
                category: zyf_row.zyf_name,
                rating: zyf_row.zyf_rating,
                reputation: Number(zyf_row.zyf_reputation_score),
                date: zyf_row.zyf_date,
                content: zyf_row.zyf_content
            };
        });

        zyf_res.set('Cache-Control', 'no-store');
        zyf_res.json({
            code: 0,
            msg: '查询评价成功',
            data: {
                total: Number(zyf_countRows[0].zyf_total),
                page: zyf_page,
                pageSize: zyf_pageSize,
                keyword: zyf_keyword,
                sentiment: zyf_sentiment,
                list: zyf_list
            }
        });
    } catch (zyf_error) {
        console.error('[zyf] 查询评价失败：', zyf_error.message);
        zyf_res.json({ code: 1, msg: '查询评价失败，请稍后重试', data: null });
    }
};
