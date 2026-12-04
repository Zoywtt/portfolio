/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：数据库测试路由，前缀 /api/zyf_db
 */
const express = require('express');
const { zyf_testDbConnection } = require('../controllers/zyf_db_controller');

const zyf_db_router = express.Router();

zyf_db_router.post('/test', zyf_testDbConnection);

module.exports = zyf_db_router;
