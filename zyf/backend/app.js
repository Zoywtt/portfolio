/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：后端入口，Express 应用启动、跨域、静态托管与路由挂载
 */
const path = require('path');
const express = require('express');
const cors = require('cors');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const zyf_news_route = require('./routes/zyf_news_route');
const zyf_db_route = require('./routes/zyf_db_route');
const zyf_gallery_route = require('./routes/zyf_gallery_route');

const zyf_app = express();
const zyf_port = Number(process.env.PORT) || 8903;

// 支持所有跨域访问
zyf_app.use(cors());
zyf_app.use(express.json());
zyf_app.use(express.urlencoded({ extended: true }));

// 统一 JSON 响应格式：{ code, msg, data }
zyf_app.use((req, res, next) => {
  res.zyf_success = (data = {}, msg = '操作成功') => {
    res.json({ code: 0, msg, data });
  };
  res.zyf_fail = (msg = '操作失败', code = 1, data = {}) => {
    res.json({ code, msg, data });
  };
  next();
});

// 托管 frontend 静态资源
zyf_app.use(express.static(path.join(__dirname, '../frontend')));

// 业务路由（统一 /api 前缀）
zyf_app.use('/api/zyf_news', zyf_news_route);
zyf_app.use('/api/zyf_db', zyf_db_route);
zyf_app.use('/api/zyf_gallery', zyf_gallery_route);

zyf_app.use('/api', (req, res) => {
  res.zyf_fail('接口不存在', 404);
});

zyf_app.use((req, res) => {
  res.status(404).send('404 Not Found');
});

zyf_app.listen(zyf_port, () => {
  const zyf_line = '='.repeat(66);
  console.log(zyf_line);
  console.log('  zyf903 科技新闻速览系统 · 后端服务已启动');
  console.log('-'.repeat(66));
  console.log(`  服务地址　　：http://localhost:${zyf_port}`);
  console.log(`  首页地址　　：http://localhost:${zyf_port}/index.html`);
  console.log(`  新闻列表　　：http://localhost:${zyf_port}/news.html`);
  console.log(`  图文列表　　：http://localhost:${zyf_port}/gallery.html`);
  console.log(`  数据库测试　：http://localhost:${zyf_port}/database.html`);
  console.log('-'.repeat(66));
  console.log(`  新闻接口　　：http://localhost:${zyf_port}/api/zyf_news`);
  console.log(`  图文接口　　：http://localhost:${zyf_port}/api/zyf_gallery`);
  console.log(`  数据库接口　：http://localhost:${zyf_port}/api/zyf_db/test`);
  console.log('-'.repeat(66));
  console.log('  打开方式　　：浏览器访问上面的地址，请勿直接双击 html 文件');
  console.log('  关闭服务　　：在本窗口按 Ctrl+C，或直接关闭本窗口');
  console.log(zyf_line);
});

// 关闭服务时给出提示
process.on('SIGINT', () => {
  console.log('\n[zyf903] 服务已关闭，端口 8903 已释放，感谢使用。');
  process.exit(0);
});
