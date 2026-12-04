/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：图文列表控制器，处理图集列表与分类请求
 */
const {
  zyf_findGalleryList,
  zyf_findGalleryCategories
} = require('../models/zyf_gallery_model');

/**
 * GET /api/zyf_gallery 图文列表
 */
async function zyf_getGalleryList(req, res) {
  try {
    const zyf_rows = await zyf_findGalleryList({
      zyf_category: req.query.zyf_category
    });
    res.zyf_success({ zyf_total: zyf_rows.length, zyf_list: zyf_rows }, '图文列表获取成功');
  } catch (zyf_err) {
    console.error('[zyf903] 查询图文列表失败：', zyf_err.message);
    res.zyf_fail(`查询图文列表失败：${zyf_err.message}`, 500);
  }
}

/**
 * GET /api/zyf_gallery/categories 图集分类
 */
async function zyf_getGalleryCategories(req, res) {
  try {
    const zyf_categories = await zyf_findGalleryCategories();
    res.zyf_success({ zyf_categories }, '分类获取成功');
  } catch (zyf_err) {
    console.error('[zyf903] 查询图集分类失败：', zyf_err.message);
    res.zyf_fail(`查询图集分类失败：${zyf_err.message}`, 500);
  }
}

module.exports = { zyf_getGalleryList, zyf_getGalleryCategories };
