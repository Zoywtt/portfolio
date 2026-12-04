/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：科技新闻数据模型，负责 zyf_news 表的查询
 */
const { zyf_pool } = require('../config/zyf_db_config');

/**
 * 查询新闻列表，支持关键词与分类筛选
 * @param {{ zyf_keyword?: string, zyf_category?: string }} zyf_query
 * @returns {Promise<Array>} 新闻列表
 */
async function zyf_findNewsList(zyf_query = {}) {
  const zyf_keyword = (zyf_query.zyf_keyword || '').trim();
  const zyf_category = (zyf_query.zyf_category || '').trim();

  let zyf_sql =
    'SELECT zyf_id, zyf_title, zyf_category, zyf_source, zyf_summary, zyf_author, ' +
    'zyf_publish_time, zyf_views FROM zyf_news WHERE 1 = 1';
  const zyf_params = [];

  if (zyf_keyword) {
    zyf_sql += ' AND (zyf_title LIKE ? OR zyf_summary LIKE ?)';
    zyf_params.push(`%${zyf_keyword}%`, `%${zyf_keyword}%`);
  }
  if (zyf_category) {
    zyf_sql += ' AND zyf_category = ?';
    zyf_params.push(zyf_category);
  }
  zyf_sql += ' ORDER BY zyf_publish_time DESC, zyf_id DESC';

  const [zyf_rows] = await zyf_pool.query(zyf_sql, zyf_params);
  return zyf_rows;
}

/**
 * 按主键查询单条新闻
 * @param {number} zyf_id 新闻主键
 * @returns {Promise<Object|null>} 新闻详情
 */
async function zyf_findNewsById(zyf_id) {
  const [zyf_rows] = await zyf_pool.query(
    'SELECT zyf_id, zyf_title, zyf_category, zyf_source, zyf_summary, zyf_content, ' +
      'zyf_author, zyf_publish_time, zyf_views FROM zyf_news WHERE zyf_id = ?',
    [zyf_id]
  );
  return zyf_rows.length > 0 ? zyf_rows[0] : null;
}

/**
 * 查询全部分类（供前端筛选使用）
 * @returns {Promise<Array>} 分类名数组
 */
async function zyf_findCategories() {
  const [zyf_rows] = await zyf_pool.query(
    'SELECT DISTINCT zyf_category FROM zyf_news ORDER BY zyf_category ASC'
  );
  return zyf_rows.map((zyf_item) => zyf_item.zyf_category);
}

module.exports = { zyf_findNewsList, zyf_findNewsById, zyf_findCategories };
