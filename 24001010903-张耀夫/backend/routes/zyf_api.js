/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 功能：RESTful 路由表，统一以 /api 为前缀
 */
const zyf_express = require('express');
const zyf_router = zyf_express.Router();

const zyf_healthController = require('../controllers/zyf_healthController');
const zyf_databaseController = require('../controllers/zyf_databaseController');
const zyf_analyticsController = require('../controllers/zyf_analyticsController');
const zyf_assistantController = require('../controllers/zyf_assistantController');

zyf_router.get('/health', zyf_healthController.zyf_getHealth);
zyf_router.get('/database/defaults', zyf_databaseController.zyf_getDefaults);
zyf_router.post('/database/connect', zyf_databaseController.zyf_connect);
zyf_router.get('/analytics/rose', zyf_analyticsController.zyf_getRose);
zyf_router.get('/analytics/anscombe', zyf_analyticsController.zyf_getAnscombe);
zyf_router.get('/analytics/reviews', zyf_analyticsController.zyf_searchReviews);
zyf_router.post('/assistant/chat', zyf_assistantController.zyf_chat);

module.exports = zyf_router;
