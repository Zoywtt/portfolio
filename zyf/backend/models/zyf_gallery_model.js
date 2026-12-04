/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：图文列表数据模型，负责 zyf_gallery 表的查询
 */
const { zyf_pool } = require('../config/zyf_db_config');

/**
 * 查询图文列表，支持分类筛选
 * @param {{ zyf_category?: string }} zyf_query
 * @returns {Promise<Array>} 图文列表
 */
async function zyf_findGalleryList(zyf_query = {}) {
  const zyf_category = (zyf_query.zyf_category || '').trim();

  let zyf_sql =
    'SELECT zyf_id, zyf_title, zyf_category, zyf_image, zyf_summary, ' +
    'zyf_location, zyf_shoot_time, zyf_views FROM zyf_gallery WHERE 1 = 1';
  const zyf_params = [];

  if (zyf_category) {
    zyf_sql += ' AND zyf_category = ?';
    zyf_params.push(zyf_category);
  }
  zyf_sql += ' ORDER BY zyf_shoot_time DESC, zyf_id DESC';

  const [zyf_rows] = await zyf_pool.query(zyf_sql, zyf_params);
  return zyf_rows;
}

/**
 * 查询全部图集分类（供前端筛选使用）
 * @returns {Promise<Array>} 分类名数组
 */
async function zyf_findGalleryCategories() {
  const [zyf_rows] = await zyf_pool.query(
    'SELECT DISTINCT zyf_category FROM zyf_gallery ORDER BY zyf_category ASC'
  );
  return zyf_rows.map((zyf_item) => zyf_item.zyf_category);
}

module.exports = { zyf_findGalleryList, zyf_findGalleryCategories };
