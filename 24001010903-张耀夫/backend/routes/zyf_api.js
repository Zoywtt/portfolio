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
const zyf_authController = require('../controllers/zyf_authController');
const zyf_categoryController = require('../controllers/zyf_categoryController');
const zyf_auth = require('../utils/zyf_auth');

zyf_router.get('/health', zyf_healthController.zyf_getHealth);
zyf_router.get('/database/defaults', zyf_databaseController.zyf_getDefaults);
zyf_router.post('/database/connect', zyf_databaseController.zyf_connect);
zyf_router.get('/analytics/rose', zyf_analyticsController.zyf_getRose);
zyf_router.get('/analytics/anscombe', zyf_analyticsController.zyf_getAnscombe);
zyf_router.get('/analytics/reviews', zyf_analyticsController.zyf_searchReviews);
zyf_router.post('/assistant/chat', zyf_assistantController.zyf_chat);

// 账号认证
zyf_router.post('/auth/register', zyf_authController.zyf_register);
zyf_router.post('/auth/login', zyf_authController.zyf_login);
zyf_router.get('/auth/me', zyf_auth.zyf_authenticate, zyf_authController.zyf_me);

// 品类列表与详情
zyf_router.get('/categories', zyf_categoryController.zyf_getCategories);
zyf_router.get('/categories/:id/reviews', zyf_categoryController.zyf_getCategoryReviews);
zyf_router.get('/categories/:id', zyf_categoryController.zyf_getCategoryDetail);

// 个人中心
zyf_router.get('/user/profile', zyf_auth.zyf_authenticate, zyf_authController.zyf_getProfile);
zyf_router.put('/user/profile', zyf_auth.zyf_authenticate, zyf_authController.zyf_updateProfile);
zyf_router.get('/user/reviews', zyf_auth.zyf_authenticate, zyf_authController.zyf_myReviews);

// 用户评价提交
zyf_router.post('/reviews', zyf_auth.zyf_authenticate, zyf_categoryController.zyf_createReview);

module.exports = zyf_router;
