/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 功能：服务健康检查控制器
 */
exports.zyf_getHealth = (zyf_req, zyf_res) => {
  zyf_res.json({
    code: 0,
    msg: '服务运行正常',
    data: {
      status: 'running',
      time: new Date().toISOString()
    }
  });
};
