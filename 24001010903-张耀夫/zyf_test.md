# 测试记录与问题修复记录

- 姓名：张耀夫
- 学号：24001010903
- 测试日期：2026-12-04
- 测试环境：Windows 11、Node.js、MySQL 8、Microsoft Edge（Chromium）、本地 `http://localhost:9903`
- 数据库：`zyf_smart_home`
- 测试账号：普通用户 `demo / 123456`；管理员 `zhangyaofu / 123456`

## 一、接口测试

| 编号 | 测试项 | 请求 | 预期 | 实际 | 结果 |
| --- | --- | --- | --- | --- | --- |
| T01 | 管理员登录 | `POST /api/auth/login`，`zhangyaofu / 123456` | 返回 token，role=admin | code=0，role=admin | 通过 |
| T02 | 演示账号登录 | `POST /api/auth/login`，`demo / 123456` | 返回 token，role=user | code=0，role=user | 通过 |
| T03 | 未登录访问后台 | `GET /api/admin/dashboard`，无 token | HTTP 401 | HTTP 401，msg=请先登录 | 通过 |
| T04 | 普通用户访问后台 | `GET /api/admin/dashboard`，demo token | HTTP 403 | HTTP 403，msg=需要管理员权限 | 通过 |
| T05 | 仪表盘统计 | `GET /api/admin/dashboard`，管理员 token | 返回总量、品类、月度、评分数据 | 8 / 2,008 / 20,002 / 80,000 / 8 / 3.47 | 通过 |
| T06 | 品类列表与搜索 | `GET /api/admin/categories?keyword=安防` | 仅返回智能安防 | total=1，name=智能安防 | 通过 |
| T07 | 品类新增 | `POST /api/admin/categories`，编码 `uitest_cat` | 返回新 id | code=0，id=9 | 通过 |
| T08 | 品类修改 | `PUT /api/admin/categories/9` | 编码、名称、月份更新 | code=0 | 通过 |
| T09 | 品类删除 | `DELETE /api/admin/categories/9` | 删除并清理关联数据 | code=0，total 恢复 8 | 通过 |
| T10 | 评价分页 | `GET /api/admin/reviews?page=2&pageSize=10` | 返回第 2 页 10 条 | 第 2 / 2001 页，共 20,002 条 | 通过 |
| T11 | 评价新增 | `POST /api/admin/reviews`，用户 2001、品类 1、5 星 | 返回新 id | code=0，id=20003 | 通过 |
| T12 | 评价修改 | `PUT /api/admin/reviews/20003`，改为 4 星 | 评分与内容更新 | code=0 | 通过 |
| T13 | 评价删除 | `DELETE /api/admin/reviews/20003` | 删除成功 | code=0，total 恢复 20,002 | 通过 |
| T14 | 用户列表与搜索 | `GET /api/admin/users?keyword=演示` | 仅返回演示账号 | total=1，nickname=演示账号 | 通过 |
| T15 | 用户新增 | `POST /api/admin/users`，昵称“界面用户联调” | 返回新 id | code=0，id=2009 | 通过 |
| T16 | 用户修改 | `PUT /api/admin/users/2009`，城市改上海、户型改复式 | 资料更新 | code=0 | 通过 |
| T17 | 用户删除 | `DELETE /api/admin/users/2009` | 删除并清理关联数据 | code=0，total 恢复 2,008 | 通过 |
| T18 | 演示账号保护 | `DELETE /api/admin/users/2001` | 拒绝删除 | code=1，msg=演示账号档案受保护 | 通过 |
| T19 | 当前管理员保护 | `DELETE /api/admin/users/2002` | 拒绝删除 | code=1，msg=不能删除当前登录账号 | 通过 |

## 二、页面与交互测试

| 编号 | 页面 | 测试内容 | 结果 |
| --- | --- | --- | --- |
| U01 | `index.html` | 9 个前台页面卡片、后台入口、主题切换、导航锚点 | 通过 |
| U02 | `list.html` | 8 个品类卡片、4 项汇总、关键词“安防”筛选为 1 条 | 通过 |
| U03 | `detail.html?id=1` | 智能照明标题、月度图表、5 档评分、评价分页 1/662、未登录提示 | 通过 |
| U04 | `detail.html?id=3` | demo 登录后提交 4 星评价，成功提示并置顶显示 | 通过 |
| U05 | `login.html` | 演示账号一键填充、管理员一键填充、登录跳转 | 通过 |
| U06 | `register.html` | 注册 `uitest01` 后自动登录，用户 ID 2009 | 通过 |
| U07 | `profile.html` | demo 显示用户 ID 2001、杭州、三居室、2 条评价、资料与密码表单 | 通过 |
| U08 | `admin.html` | 管理员登录后进入后台，显示统计卡、2 个 ECharts 图表、品类表格 | 通过 |
| U09 | `admin.html` | 品类管理：新增、编辑、搜索、删除均成功 | 通过 |
| U10 | `admin.html` | 评价管理：分页、关键词搜索、新增、编辑、删除均成功 | 通过 |
| U11 | `admin.html` | 用户管理：分页、搜索、新增、编辑、删除均成功 | 通过 |
| U12 | `admin.html` | 非管理员访问时显示“需要管理员权限”并隐藏管理面板 | 通过 |

## 三、兼容性测试

| 环境 | 分辨率 | 测试内容 | 结果 |
| --- | --- | --- | --- |
| Microsoft Edge（Chromium） | 1440 × 1800 | 后台仪表盘、图表、表格、导航单行显示 | 通过 |
| Microsoft Edge（Chromium） | 960 × 632 | 后台、列表、详情、登录、个人中心主要功能 | 通过 |
| 本地 Node.js 服务 | `http://localhost:9903` | 静态页面与 `/api` 同源访问、CORS | 通过 |

说明：本项目按指导书要求以 PC 端为主要验收环境；移动端使用响应式断点处理，未做真机测试。

## 四、问题与修复记录

| 编号 | 问题 | 原因 | 修复方式 |
| --- | --- | --- | --- |
| P01 | 数据库凭据不应写在代码中 | 课程规范要求 | 使用 `backend/.env` 保存 `DB_USER`、`DB_PASSWORD`、`DB_HOST`、`DB_NAME`，并加入 `.gitignore` |
| P02 | 图表在无网络环境无法加载 | 原方案依赖 CDN | 将 `echarts.min.js` 放到 `frontend/js/` 本地加载 |
| P03 | 新提交评价没有出现在第 1 页顶部 | 数据库按日期倒序，新评价日期可能早于种子数据未来日期 | 前端提交成功后把新评价插到当前列表顶部，再重新统计总数 |
| P04 | 后台顶部导航在 1440px 下换行 | 导航链接与账号区总宽度较大，且允许 `flex-wrap` | 后台页设置 `.zyf_admin_page .zyf_topnav { flex-wrap: nowrap; }`，移动端断点再允许换行 |
| P05 | 后台表格数据量大时页面过长 | 20,002 条评价、2,008 个用户一次性渲染 | 后台接口统一分页，默认每页 10 条，前端提供上一页/下一页 |
| P06 | GitHub Pages 缺少新页面 | 只同步了旧版 3 个页面 | 将 `frontend/` 下新增页面、CSS、JS、字体和图片同步到 `Zoywtt/portfolio` 仓库 |
| P07 | 使用 PowerShell 直接拼 JSON 测试中文接口时出现乱码或解析失败 | PowerShell 5 对双引号与中文编码处理不一致 | 改用 Node.js `fetch` 或 UTF-8 请求体测试；浏览器端 `fetch` 本身使用 UTF-8，不受影响 |
| P08 | 测试新增的品类、评价、用户会污染统计数据 | 后台 CRUD 联调需要真实写入 | 每条测试数据测试完成后立即删除，并复核基线：品类 8、用户 2,008、评价 20,002、使用记录 80,000、账号 8 |

## 五、测试结论

- 前台 9 个页面、后台 1 个管理页均可正常访问。
- 登录、注册、JWT 鉴权、管理员权限校验、三实体 CRUD、搜索、分页、仪表盘图表全部通过。
- 数据库测试数据已清理，统计基线恢复。
- 未完成项：课程演示视频需本人录制；移动端未做真机测试。
