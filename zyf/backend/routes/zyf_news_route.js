/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：科技新闻路由，前缀 /api/zyf_news
 */
const express = require('express');
const {
  zyf_getNewsList,
  zyf_getNewsDetail,
  zyf_getCategories
} = require('../controllers/zyf_news_controller');

const zyf_news_router = express.Router();

// 注意：categories 必须写在 /:zyf_id 之前，避免被动态参数匹配
zyf_news_router.get('/categories', zyf_getCategories);
zyf_news_router.get('/', zyf_getNewsList);
zyf_news_router.get('/:zyf_id', zyf_getNewsDetail);

module.exports = zyf_news_router;
