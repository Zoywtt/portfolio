# zyf903 数据库记录（追加记录）

> 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 大模型：{DeepSeek-4.1-Flash}
> 说明：按执行顺序记录全部 SQL，仅凭本文件即可在新机器上完整重建数据库。
> 数据库类型：MySQL 8.0；库名：`zyf_news_db`。
> 凭据不写入本文件，连接时使用 `backend/.env` 中的 DB_USER / DB_PASSWORD / DB_HOST / DB_NAME。

---

## 2026-11-09 10:00 | 建库

```sql
CREATE DATABASE IF NOT EXISTS zyf_news_db
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE zyf_news_db;
```

---

## 2026-11-09 10:00 | 建表 zyf_news

```sql
CREATE TABLE IF NOT EXISTS zyf_news (
  zyf_id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '新闻主键',
  zyf_title VARCHAR(200) NOT NULL COMMENT '新闻标题',
  zyf_category VARCHAR(50) NOT NULL COMMENT '新闻分类',
  zyf_source VARCHAR(100) NOT NULL COMMENT '来源媒体',
  zyf_summary VARCHAR(500) NOT NULL COMMENT '新闻摘要',
  zyf_content TEXT NOT NULL COMMENT '新闻正文',
  zyf_author VARCHAR(50) NOT NULL DEFAULT 'zyf' COMMENT '作者',
  zyf_publish_time DATETIME NOT NULL COMMENT '发布时间',
  zyf_views INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '阅读量',
  zyf_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (zyf_id),
  KEY zyf_idx_category (zyf_category),
  KEY zyf_idx_publish_time (zyf_publish_time)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '科技新闻表';
```

---

## 2026-11-09 10:00 | 插入测试数据 zyf_news（10 条）

```sql
INSERT INTO zyf_news
  (zyf_title, zyf_category, zyf_source, zyf_summary, zyf_content, zyf_author, zyf_publish_time, zyf_views)
VALUES
  ('国产开源大模型发布多模态新版本，推理成本下降三成',
   '人工智能', '科技日报',
   '新版本在图文理解与长文本推理上同步升级，官方称同等效果下推理成本较上一代下降约 30%。',
   '该开源模型团队发布了新一代多模态版本，支持图文混合输入与超长上下文推理。官方测试数据显示，在保持同等效果的前提下，推理成本较上一代下降约 30%，并开放了权重与部署工具链。',
   'zyf', '2026-11-08 09:30:00', 1286),
  ('国内首条 8 英寸碳化硅晶圆量产线通线',
   '芯片硬件', '中国电子报',
   '该产线主要面向新能源汽车与光伏逆变器市场，达产后年产能预计达到 30 万片。',
   '8 英寸碳化硅晶圆量产线完成设备联调并正式通线，产品将主要供应新能源汽车主驱逆变器与光伏逆变器厂商。相比 6 英寸产线，单片可切割芯片数量提升明显，有助于摊薄单位成本。',
   'zyf', '2026-11-07 14:10:00', 954),
  ('鸿蒙生态设备数量突破新节点，原生应用持续增长',
   '操作系统', 'IT 之家',
   '官方公布生态设备规模与原生应用数量同步增长，车机与IoT设备成为新增量。',
   '鸿蒙生态披露最新进展：搭载该系统的设备规模继续扩大，原生应用数量稳步增长，其中车机、智能家居与可穿戴设备贡献了主要新增量。开发者工具链同步更新，支持一次开发多端部署。',
   'zyf', '2026-10-31 10:05:00', 1732),
  ('可重复使用运载火箭完成第十次回收试验',
   '航天科技', '航天爱好者网',
   '本次任务验证了海上平台回收与快速复用流程，箭体回收后检测状态良好。',
   '商业航天公司完成可重复使用运载火箭第十次回收试验，一级箭体在海上平台平稳着陆。任务同时验证了快速检测与复用流程，为后续高频次发射积累数据。',
   'zyf', '2026-10-28 20:40:00', 2210),
  ('全固态电池中试线投产，能量密度提升至 400Wh/kg',
   '新能源', '第一财经',
   '中试线产品面向高端电动车与低空飞行器，循环寿命与快充性能同步优化。',
   '电池企业中试线正式投产，采用硫化物固态电解质路线，电芯能量密度达到 400Wh/kg，支持更大倍率快充。企业表示首批产品将优先供应高端电动车与低空飞行器客户。',
   'zyf', '2026-10-25 08:50:00', 1408),
  ('人形机器人进入汽车总装车间开展批量实训',
   '机器人', '机器人大讲堂',
   '多台人形机器人在总装线执行物料搬运与质检任务，单班次连续作业超过 6 小时。',
   '某汽车工厂引入多台人形机器人参与总装车间实训，承担物料搬运、线边配送与外观质检等工作，单班次连续作业时间超过 6 小时。项目方称将根据实训数据优化抓取策略与调度算法。',
   'zyf', '2026-10-22 16:20:00', 1125),
  ('国产 GPU 新品发布，面向大模型训练场景提供高带宽互联',
   '芯片硬件', '半导体行业观察',
   '新品采用新一代互联方案，单机柜可支持更大规模集群训练。',
   '国产 GPU 厂商发布面向大模型训练的新品，采用新一代高带宽互联方案，单机柜支持更大规模集群组网，并配套发布算子库与训练框架适配工具，降低迁移成本。',
   'zyf', '2026-10-19 11:15:00', 1670),
  ('AI 辅助编程工具接入代码仓库级上下文理解能力',
   '人工智能', 'InfoQ',
   '新版工具可读取整个仓库结构，生成跨文件的修改建议与测试用例。',
   '主流 AI 辅助编程工具更新版本，新增仓库级上下文理解能力，可读取项目目录结构、依赖配置与调用关系，给出跨文件修改建议，并自动补充对应测试用例。',
   'zyf', '2026-10-15 13:45:00', 1988),
  ('量子计算原型机实现 512 比特超导量子芯片相干操控',
   '前沿科学', '中国科学报',
   '研究团队称该芯片在退相干时间上取得进展，为后续纠错实验提供基础。',
   '研究团队发布 512 比特超导量子芯片，并完成相干操控实验。团队表示芯片在退相干时间与门操作保真度上均取得进展，下一步将开展表面码纠错实验。',
   'zyf', '2026-10-12 09:10:00', 863),
  ('卫星互联网完成手机直连宽带通话测试',
   '通信技术', '通信世界',
   '测试实现普通智能手机直连低轨卫星进行语音与数据通信，时延满足基本通话需求。',
   '卫星互联网运营方完成手机直连低轨卫星的宽带通信测试，普通智能手机无需外接设备即可完成语音通话与数据传输，测试时延满足基本通话需求，后续将扩大终端适配范围。',
   'zyf', '2026-10-09 18:30:00', 1543);
```

---

## 重建步骤（新机器）

1. 启动 MySQL 服务，使用具备建库建表权限的账号登录。
2. 依次执行上述「建库」「建表」「插入测试数据」三段 SQL。
3. 在 `backend/.env` 中填写对应的 DB_USER、DB_PASSWORD、DB_HOST、DB_NAME。
4. 执行 `SELECT COUNT(*) FROM zyf_news;` 校验，正常结果为 10。

---

## 2026-11-09 16:40 新建图文表 zyf_gallery 并插入测试数据

执行顺序：先建表，再插入 8 条图文测试数据。

### 建表

```sql
CREATE TABLE IF NOT EXISTS zyf_gallery (
  zyf_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '图文主键',
  zyf_title VARCHAR(120) NOT NULL COMMENT '标题',
  zyf_category VARCHAR(30) NOT NULL COMMENT '分类',
  zyf_image VARCHAR(255) NOT NULL COMMENT '图片路径',
  zyf_summary VARCHAR(500) NOT NULL COMMENT '图片说明',
  zyf_location VARCHAR(60) NOT NULL COMMENT '拍摄或来源地点',
  zyf_shoot_time DATE NOT NULL COMMENT '收录日期',
  zyf_views INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '浏览量'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '科技图文列表';
```

### 插入测试数据（8 条）

```sql
INSERT INTO zyf_gallery
  (zyf_title, zyf_category, zyf_image, zyf_summary, zyf_location, zyf_shoot_time, zyf_views)
VALUES
  ('多模态大模型「星火 3.0」开源发布', 'AI 大模型', '/images/zyf_news_ai.jpg',
   '模型参数规模 720 亿，可同时理解文本、图像、音频与视频，官方称推理成本较上一代下降 60%。', '北京', '2026-11-08', 1520),
  ('国内首条 8 英寸碳化硅晶圆产线量产', '芯片硬件', '/images/zyf_news_wafer.jpg',
   '产线月产能达 1.2 万片，主要面向新能源汽车主驱电控，良率稳定在 92% 以上。', '江苏无锡', '2026-11-07', 986),
  ('鸿蒙原生应用数量突破 2 万款', '操作系统', '/images/zyf_news_os.jpg',
   '覆盖智能家居、车载与穿戴设备，跨端流转时延降低至 40 毫秒以内。', '广东深圳', '2026-11-06', 1342),
  ('可重复使用火箭完成海上平台回收', '航天航空', '/images/zyf_news_rocket.jpg',
   '一子级在海上平台实现垂直回收，单枚火箭复用次数达到 20 次，发射成本进一步下探。', '海南文昌', '2026-11-05', 2311),
  ('全固态电池中试线投产', '新能源', '/images/zyf_news_battery.jpg',
   '单体能量密度达 400Wh/kg，通过针刺与热失控测试，计划 2028 年上车验证。', '安徽合肥', '2026-11-04', 1105),
  ('人形机器人进驻汽车总装线', '机器人', '/images/zyf_news_robot.jpg',
   '机器人承担内饰装配与质检工序，单班连续作业 8 小时，节拍误差控制在 2 秒内。', '上海', '2026-11-03', 1789),
  ('国产 GPU 新品发布：单卡算力提升 3 倍', '芯片硬件', '/images/zyf_news_gpu.jpg',
   '采用 5nm 工艺与自研互联总线，支持 FP8 训练，配套软件栈已完成主流框架适配。', '上海张江', '2026-11-02', 2043),
  ('手机直连卫星业务全国试商用', '卫星互联网', '/images/zyf_news_satellite.jpg',
   '低轨星座在轨卫星超过 300 颗，普通手机无需外设即可发送短信并拨打语音。', '四川成都', '2026-11-01', 1650);
```

### 校验

```sql
SELECT COUNT(*) FROM zyf_gallery;
-- 正常结果：8
```

说明：`zyf_image` 字段存放相对路径，对应 `frontend/images/` 下由本地生成的 8 张 jpg 图片，重建时需同时保留该目录下的图片文件。
