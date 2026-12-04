/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 功能：Express 服务入口，统一 /api 前缀、支持全部跨域访问，并托管 frontend 静态资源
 */
const zyf_path = require('path');
const zyf_express = require('express');
const zyf_cors = require('cors');

require('dotenv').config({ path: zyf_path.join(__dirname, '.env') });

const zyf_apiRouter = require('./routes/zyf_api');

const zyf_app = zyf_express();
const ZYF_PORT = 9903;

// 支持所有跨域访问
zyf_app.use(zyf_cors());
zyf_app.use(zyf_express.json());
zyf_app.use(zyf_express.urlencoded({ extended: true }));

// RESTful 接口统一挂载在 /api 下
zyf_app.use('/api', zyf_apiRouter);

// 托管 frontend 目录
zyf_app.use(zyf_express.static(zyf_path.join(__dirname, '..', 'frontend')));

// 未匹配到的接口统一返回 JSON
zyf_app.use((zyf_req, zyf_res) => {
  zyf_res.status(404).json({ code: 404, msg: '接口不存在', data: null });
});

// 统一异常处理
zyf_app.use((zyf_err, zyf_req, zyf_res, zyf_next) => {
  console.error('[zyf] 服务异常：', zyf_err);
  zyf_res.status(500).json({ code: 500, msg: '服务器内部错误', data: null });
});

zyf_app.listen(ZYF_PORT, () => {
  console.log(`[zyf] 服务已启动：http://localhost:${ZYF_PORT}`);
});
