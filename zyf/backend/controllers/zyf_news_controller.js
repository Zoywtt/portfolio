/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：科技新闻控制器，处理新闻列表、详情与分类请求
 */
const {
  zyf_findNewsList,
  zyf_findNewsById,
  zyf_findCategories
} = require('../models/zyf_news_model');

/**
 * GET /api/zyf_news 新闻列表
 */
async function zyf_getNewsList(req, res) {
  try {
    const zyf_rows = await zyf_findNewsList({
      zyf_keyword: req.query.zyf_keyword,
      zyf_category: req.query.zyf_category
    });
    res.zyf_success({ zyf_total: zyf_rows.length, zyf_list: zyf_rows }, '新闻列表获取成功');
  } catch (zyf_err) {
    console.error('[zyf903] 查询新闻列表失败：', zyf_err.message);
    res.zyf_fail(`查询新闻列表失败：${zyf_err.message}`, 500);
  }
}

/**
 * GET /api/zyf_news/:zyf_id 新闻详情
 */
async function zyf_getNewsDetail(req, res) {
  try {
    const zyf_id = Number(req.params.zyf_id);
    if (!Number.isInteger(zyf_id) || zyf_id <= 0) {
      return res.zyf_fail('新闻编号不合法', 400);
    }
    const zyf_news = await zyf_findNewsById(zyf_id);
    if (!zyf_news) {
      return res.zyf_fail('新闻不存在', 404);
    }
    res.zyf_success({ zyf_news }, '新闻详情获取成功');
  } catch (zyf_err) {
    console.error('[zyf903] 查询新闻详情失败：', zyf_err.message);
    res.zyf_fail(`查询新闻详情失败：${zyf_err.message}`, 500);
  }
}

/**
 * GET /api/zyf_news/categories 分类列表
 */
async function zyf_getCategories(req, res) {
  try {
    const zyf_categories = await zyf_findCategories();
    res.zyf_success({ zyf_categories }, '分类获取成功');
  } catch (zyf_err) {
    console.error('[zyf903] 查询新闻分类失败：', zyf_err.message);
    res.zyf_fail(`查询新闻分类失败：${zyf_err.message}`, 500);
  }
}

module.exports = { zyf_getNewsList, zyf_getNewsDetail, zyf_getCategories };
