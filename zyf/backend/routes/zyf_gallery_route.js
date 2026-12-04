/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：图文列表路由，前缀 /api/zyf_gallery
 */
const express = require('express');
const {
  zyf_getGalleryList,
  zyf_getGalleryCategories
} = require('../controllers/zyf_gallery_controller');

const zyf_gallery_router = express.Router();

zyf_gallery_router.get('/categories', zyf_getGalleryCategories);
zyf_gallery_router.get('/', zyf_getGalleryList);

module.exports = zyf_gallery_router;
