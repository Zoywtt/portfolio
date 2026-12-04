/**
 * 姓名：张耀夫  日期：2026-11-19  功能名称：登录/注册 + 后台管理 + 仪表盘后端服务（Node.js 内置模块，无第三方框架）
 *
 * 启动：node auth/server.js
 * 访问：http://localhost:8921/22-1.html（登录）  http://localhost:8921/23-1.html（后台管理）  http://localhost:8921/23-2.html（仪表盘）
 *
 * 数据存储：auth/data/users.json（密码只存 scrypt 盐 + 哈希）、auth/data/sessions.json（登录令牌）、
 *          auth/data/content.json（分类、评论两个实体）
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ZYF_PORT = Number(process.env.ZYF_PORT || 8921);
const ZYF_ROOT = path.resolve(__dirname, "..");
const ZYF_DATA_DIR = path.join(__dirname, "data");
const ZYF_USER_FILE = path.join(ZYF_DATA_DIR, "users.json");
const ZYF_SESSION_FILE = path.join(ZYF_DATA_DIR, "sessions.json");
const ZYF_CONTENT_FILE = path.join(ZYF_DATA_DIR, "content.json");
const ZYF_SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const ZYF_CAPTCHA_TTL = 5 * 60 * 1000;
const ZYF_DEBUG_CAPTCHA = process.env.ZYF_DEBUG_CAPTCHA === "1";

/** 图形验证码：id -> { code, expires }，只存内存，5 分钟过期、校验后立即失效 */
const zyf_captchas = new Map();

/* ---------------- 基础工具 ---------------- */

function zyf_log(...args) {
    const zyf_time = new Date().toLocaleTimeString("zh-CN", { hour12: false });
    console.log("[" + zyf_time + "]", ...args);
}

function zyf_ensureData() {
    if (!fs.existsSync(ZYF_DATA_DIR)) {
        fs.mkdirSync(ZYF_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(ZYF_USER_FILE)) {
        fs.writeFileSync(ZYF_USER_FILE, JSON.stringify({ users: [] }, null, 2), "utf8");
    }
    if (!fs.existsSync(ZYF_SESSION_FILE)) {
        fs.writeFileSync(ZYF_SESSION_FILE, JSON.stringify({ sessions: {} }, null, 2), "utf8");
    }
}

function zyf_readJson(zyf_file, zyf_fallback) {
    try {
        zyf_ensureData();
        return JSON.parse(fs.readFileSync(zyf_file, "utf8"));
    } catch (zyf_err) {
        return zyf_fallback;
    }
}

function zyf_writeJson(zyf_file, zyf_obj) {
    zyf_ensureData();
    fs.writeFileSync(zyf_file, JSON.stringify(zyf_obj, null, 2), "utf8");
}

function zyf_readUsers() {
    const zyf_data = zyf_readJson(ZYF_USER_FILE, { users: [] });
    return Array.isArray(zyf_data.users) ? zyf_data.users : [];
}

function zyf_readSessions() {
    const zyf_data = zyf_readJson(ZYF_SESSION_FILE, { sessions: {} });
    return zyf_data.sessions && typeof zyf_data.sessions === "object" ? zyf_data.sessions : {};
}

/* ---------------- 内容数据：分类 + 评论（首次运行自动生成演示数据） ---------------- */

function zyf_seedContent() {
    const zyf_now = Date.now();
    const zyf_day = 24 * 60 * 60 * 1000;
    const zyf_categories = [
        { id: "zyf_c1", name: "数码家电", desc: "手机、电脑与家用电器", createdAt: new Date(zyf_now - 40 * zyf_day).toISOString() },
        { id: "zyf_c2", name: "服饰鞋包", desc: "服装、鞋子与箱包", createdAt: new Date(zyf_now - 38 * zyf_day).toISOString() },
        { id: "zyf_c3", name: "食品生鲜", desc: "零食、水果与生鲜", createdAt: new Date(zyf_now - 35 * zyf_day).toISOString() },
        { id: "zyf_c4", name: "图书文具", desc: "图书、教材与办公文具", createdAt: new Date(zyf_now - 30 * zyf_day).toISOString() },
        { id: "zyf_c5", name: "美妆个护", desc: "护肤、彩妆与洗护", createdAt: new Date(zyf_now - 26 * zyf_day).toISOString() },
        { id: "zyf_c6", name: "运动户外", desc: "运动器材与户外装备", createdAt: new Date(zyf_now - 20 * zyf_day).toISOString() }
    ];
    /* 每条：[分类, 评分, 状态, 评论内容, 作者, 距今天数] */
    const zyf_rows = [
        ["zyf_c1", 5, "published", "手机续航很稳，充电速度也快，整体满意。", "张耀夫", 0],
        ["zyf_c1", 4, "published", "笔记本散热一般，性能释放还可以。", "zyf_demo903", 0],
        ["zyf_c1", 3, "pending", "耳机音质中规中矩，降噪没有宣传的强。", "李同学", 1],
        ["zyf_c1", 2, "published", "电视开机广告太多，体验打了折扣。", "王同学", 2],
        ["zyf_c1", 5, "published", "扫地机器人路径规划清晰，值得买。", "张耀夫", 3],
        ["zyf_c1", 4, "hidden", "平板手写延迟低，做笔记很顺手。", "陈同学", 5],
        ["zyf_c2", 5, "published", "卫衣版型好，面料厚实不掉色。", "刘同学", 0],
        ["zyf_c2", 4, "published", "运动鞋尺码偏小，建议买大半码。", "zyf_demo903", 1],
        ["zyf_c2", 3, "published", "风衣做工不错，但线头稍多。", "赵同学", 2],
        ["zyf_c2", 2, "pending", "背包拉链卡顿，用了一周就卡住。", "孙同学", 3],
        ["zyf_c2", 5, "published", "连衣裙颜色和图片一致，很显气质。", "周同学", 4],
        ["zyf_c2", 4, "published", "皮鞋皮质柔软，尺码标准。", "吴同学", 6],
        ["zyf_c3", 5, "published", "车厘子新鲜，冷链包装很用心。", "张耀夫", 0],
        ["zyf_c3", 4, "published", "坚果礼盒分量足，适合送人。", "郑同学", 1],
        ["zyf_c3", 3, "published", "酸奶口味偏甜，保质期比较短。", "冯同学", 2],
        ["zyf_c3", 5, "published", "海鲜到货还是冰鲜状态，很满意。", "zyf_demo903", 4],
        ["zyf_c3", 1, "published", "水果有磕碰，申请售后处理较慢。", "何同学", 5],
        ["zyf_c3", 4, "hidden", "咖啡豆香气足，研磨后风味更好。", "许同学", 6],
        ["zyf_c4", 5, "published", "教材印刷清晰，配套习题很有帮助。", "张耀夫", 1],
        ["zyf_c4", 4, "published", "中性笔出墨顺滑，就是有点贵。", "曹同学", 2],
        ["zyf_c4", 3, "pending", "笔记本纸张偏薄，钢笔写字会透。", "彭同学", 3],
        ["zyf_c4", 5, "published", "编程书案例完整，适合入门。", "zyf_demo903", 5],
        ["zyf_c4", 4, "published", "桌面收纳架结实，安装也简单。", "梁同学", 6],
        ["zyf_c4", 2, "published", "台灯光线偏黄，看久了眼睛累。", "宋同学", 6],
        ["zyf_c5", 5, "published", "洗面奶温和，用后不紧绷。", "唐同学", 0],
        ["zyf_c5", 4, "published", "精华吸收快，性价比不错。", "张耀夫", 2],
        ["zyf_c5", 3, "published", "口红颜色好看，但持妆时间一般。", "黄同学", 3],
        ["zyf_c5", 5, "pending", "洗发水控油效果好，回购第三次。", "杨同学", 4],
        ["zyf_c5", 4, "published", "防晒不搓泥，上脸清爽。", "zyf_demo903", 5],
        ["zyf_c5", 2, "hidden", "面膜精华偏少，敷完有点干。", "朱同学", 6],
        ["zyf_c6", 5, "published", "跑鞋回弹好，十公里下来脚不酸。", "林同学", 0],
        ["zyf_c6", 4, "published", "帐篷搭建方便，抗风能力尚可。", "张耀夫", 1],
        ["zyf_c6", 3, "published", "哑铃包胶有味道，晾几天才散。", "郭同学", 3],
        ["zyf_c6", 5, "published", "登山杖轻便，锁扣很稳。", "zyf_demo903", 4],
        ["zyf_c6", 4, "pending", "瑜伽垫防滑不错，就是稍薄。", "马同学", 5],
        ["zyf_c6", 1, "published", "骑行头盔卡扣坏了，质量一般。", "罗同学", 6]
    ];
    const zyf_comments = zyf_rows.map((zyf_row, zyf_i) => ({
        id: "zyf_m" + (zyf_i + 1),
        categoryId: zyf_row[0],
        rating: zyf_row[1],
        status: zyf_row[2],
        content: zyf_row[3],
        username: zyf_row[4],
        createdAt: new Date(zyf_now - zyf_row[5] * zyf_day - (zyf_i % 7) * 36e5).toISOString()
    }));
    return { categories: zyf_categories, comments: zyf_comments };
}

function zyf_readContent() {
    zyf_ensureData();
    const zyf_data = zyf_readJson(ZYF_CONTENT_FILE, null);
    if (!zyf_data || !Array.isArray(zyf_data.categories) || !Array.isArray(zyf_data.comments)) {
        const zyf_seed = zyf_seedContent();
        zyf_writeJson(ZYF_CONTENT_FILE, zyf_seed);
        return zyf_seed;
    }
    return zyf_data;
}

function zyf_writeContent(zyf_content) {
    zyf_writeJson(ZYF_CONTENT_FILE, {
        categories: zyf_content.categories,
        comments: zyf_content.comments
    });
}

function zyf_findCategory(zyf_content, zyf_id) {
    return zyf_content.categories.find((zyf_c) => zyf_c.id === zyf_id) || null;
}

/* ---------------- 后台：登录校验、搜索、分页、统计 ---------------- */

function zyf_requireLogin(zyf_req, zyf_res) {
    const zyf_sess = zyf_getSession(zyf_req);
    if (!zyf_sess) {
        zyf_log("[鉴权拦截]", zyf_req.method, zyf_req.url.split("?")[0], "未携带有效令牌");
        zyf_fail(zyf_res, 401, 4301, "未登录或登录已过期，请先登录");
        return null;
    }
    return zyf_sess;
}

/** 分页：?page=1&size=10&keyword=xxx */
function zyf_paginate(zyf_list, zyf_query) {
    const zyf_page = Math.max(1, parseInt(zyf_query.get("page"), 10) || 1);
    const zyf_size = Math.min(50, Math.max(1, parseInt(zyf_query.get("size"), 10) || 10));
    const zyf_total = zyf_list.length;
    const zyf_pages = Math.max(1, Math.ceil(zyf_total / zyf_size));
    const zyf_start = (zyf_page - 1) * zyf_size;
    return {
        list: zyf_list.slice(zyf_start, zyf_start + zyf_size),
        total: zyf_total,
        page: zyf_page,
        size: zyf_size,
        pages: zyf_pages
    };
}

function zyf_userView(zyf_user, zyf_commentCount) {
    return {
        id: zyf_user.username,
        username: zyf_user.username,
        nickname: zyf_user.nickname || "",
        createdAt: zyf_user.createdAt || "",
        commentCount: zyf_commentCount || 0
    };
}

function zyf_dayKey(zyf_date) {
    const zyf_d = new Date(zyf_date);
    if (isNaN(zyf_d.getTime())) {
        return "";
    }
    const zyf_m = String(zyf_d.getMonth() + 1).padStart(2, "0");
    const zyf_dd = String(zyf_d.getDate()).padStart(2, "0");
    return zyf_m + "-" + zyf_dd;
}

function zyf_buildStats() {
    const zyf_users = zyf_readUsers();
    const zyf_content = zyf_readContent();
    const zyf_comments = zyf_content.comments;

    /* 1) 各分类评论数（柱状图） */
    const zyf_categoryBar = zyf_content.categories.map((zyf_c) => ({
        name: zyf_c.name,
        count: zyf_comments.filter((zyf_m) => zyf_m.categoryId === zyf_c.id).length
    }));

    /* 2) 评分分布（环形图） */
    const zyf_ratingPie = [5, 4, 3, 2, 1].map((zyf_r) => ({
        label: zyf_r + " 星",
        value: zyf_comments.filter((zyf_m) => Number(zyf_m.rating) === zyf_r).length
    }));

    /* 3) 评论状态分布（横向条） */
    const zyf_statusNames = { published: "已发布", pending: "待审核", hidden: "已隐藏" };
    const zyf_statusBar = Object.keys(zyf_statusNames).map((zyf_k) => ({
        label: zyf_statusNames[zyf_k],
        value: zyf_comments.filter((zyf_m) => zyf_m.status === zyf_k).length
    }));

    /* 4) 近 7 天新增用户 / 评论（折线图） */
    const zyf_days = [];
    for (let zyf_i = 6; zyf_i >= 0; zyf_i--) {
        const zyf_d = new Date();
        zyf_d.setDate(zyf_d.getDate() - zyf_i);
        zyf_days.push(zyf_dayKey(zyf_d));
    }
    const zyf_trend = zyf_days.map((zyf_key) => ({
        date: zyf_key,
        users: zyf_users.filter((zyf_u) => zyf_dayKey(zyf_u.createdAt) === zyf_key).length,
        comments: zyf_comments.filter((zyf_m) => zyf_dayKey(zyf_m.createdAt) === zyf_key).length
    }));

    const zyf_ratingSum = zyf_comments.reduce((zyf_s, zyf_m) => zyf_s + Number(zyf_m.rating || 0), 0);

    return {
        summary: {
            users: zyf_users.length,
            comments: zyf_comments.length,
            categories: zyf_content.categories.length,
            published: zyf_comments.filter((zyf_m) => zyf_m.status === "published").length,
            avgRating: zyf_comments.length ? Number((zyf_ratingSum / zyf_comments.length).toFixed(2)) : 0
        },
        categoryBar: zyf_categoryBar,
        ratingPie: zyf_ratingPie,
        statusBar: zyf_statusBar,
        trend: zyf_trend,
        updatedAt: new Date().toLocaleString("zh-CN", { hour12: false })
    };
}

function zyf_sendJson(zyf_res, zyf_status, zyf_body) {
    const zyf_text = JSON.stringify(zyf_body);
    zyf_res.writeHead(zyf_status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS"
    });
    zyf_res.end(zyf_text);
    zyf_log("[响应]", zyf_body.code, zyf_body.msg);
}

function zyf_ok(zyf_res, zyf_msg, zyf_data) {
    zyf_sendJson(zyf_res, 200, { code: 0, msg: zyf_msg, data: zyf_data || null });
}

function zyf_fail(zyf_res, zyf_status, zyf_code, zyf_msg) {
    zyf_sendJson(zyf_res, zyf_status, { code: zyf_code, msg: zyf_msg, data: null });
}

function zyf_readBody(zyf_req) {
    return new Promise((zyf_resolve, zyf_reject) => {
        let zyf_raw = "";
        zyf_req.on("data", (zyf_chunk) => {
            zyf_raw += zyf_chunk;
            if (zyf_raw.length > 64 * 1024) {
                zyf_reject(new Error("请求体过大"));
                zyf_req.destroy();
            }
        });
        zyf_req.on("end", () => {
            if (!zyf_raw) {
                zyf_resolve({});
                return;
            }
            try {
                zyf_resolve(JSON.parse(zyf_raw));
            } catch (zyf_err) {
                zyf_reject(new Error("JSON 格式错误"));
            }
        });
        zyf_req.on("error", zyf_reject);
    });
}

/* ---------------- 密码加密：scrypt + 随机盐 ---------------- */

function zyf_hashPassword(zyf_password) {
    const zyf_salt = crypto.randomBytes(16).toString("hex");
    const zyf_hash = crypto.scryptSync(zyf_password, zyf_salt, 64).toString("hex");
    return { zyf_salt, zyf_hash };
}

function zyf_verifyPassword(zyf_password, zyf_salt, zyf_hash) {
    const zyf_calc = crypto.scryptSync(zyf_password, zyf_salt, 64);
    const zyf_saved = Buffer.from(zyf_hash, "hex");
    if (zyf_calc.length !== zyf_saved.length) {
        return false;
    }
    return crypto.timingSafeEqual(zyf_calc, zyf_saved);
}

/* ---------------- 图形验证码：SVG + 噪点干扰线 ---------------- */

function zyf_createCaptcha() {
    const zyf_chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let zyf_code = "";
    for (let zyf_i = 0; zyf_i < 4; zyf_i++) {
        zyf_code += zyf_chars[crypto.randomInt(zyf_chars.length)];
    }
    const zyf_id = crypto.randomBytes(12).toString("hex");
    zyf_captchas.set(zyf_id, { code: zyf_code, expires: Date.now() + ZYF_CAPTCHA_TTL });

    const zyf_lines = [];
    for (let zyf_i = 0; zyf_i < 4; zyf_i++) {
        const zyf_color = "hsl(" + crypto.randomInt(360) + ",65%,70%)";
        zyf_lines.push(
            '<path d="M' + crypto.randomInt(10) + " " + crypto.randomInt(44) +
            " Q " + (40 + crypto.randomInt(40)) + " " + crypto.randomInt(44) +
            " " + (100 + crypto.randomInt(20)) + " " + crypto.randomInt(44) +
            '" stroke="' + zyf_color + '" stroke-width="1.2" fill="none" opacity="0.55"/>'
        );
    }
    const zyf_dots = [];
    for (let zyf_i = 0; zyf_i < 18; zyf_i++) {
        zyf_dots.push(
            '<circle cx="' + crypto.randomInt(120) + '" cy="' + crypto.randomInt(44) +
            '" r="1" fill="hsl(' + crypto.randomInt(360) + ',70%,70%)" opacity="0.6"/>'
        );
    }
    const zyf_texts = [];
    for (let zyf_i = 0; zyf_i < 4; zyf_i++) {
        const zyf_x = 16 + zyf_i * 25;
        const zyf_y = 31 + (crypto.randomInt(9) - 4);
        const zyf_rot = crypto.randomInt(31) - 15;
        const zyf_color = "hsl(" + crypto.randomInt(360) + ",80%,78%)";
        zyf_texts.push(
            '<text x="' + zyf_x + '" y="' + zyf_y + '" fill="' + zyf_color +
            '" font-size="27" font-weight="700" font-family="Consolas,monospace" transform="rotate(' +
            zyf_rot + " " + zyf_x + " " + zyf_y + ')">' + zyf_code[zyf_i] + "</text>"
        );
    }
    const zyf_svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="44" viewBox="0 0 120 44" role="img" aria-label="图形验证码">' +
        '<rect width="120" height="44" rx="8" fill="#111a2e"/>' +
        zyf_lines.join("") + zyf_dots.join("") + zyf_texts.join("") +
        "</svg>";

    zyf_log("[图形验证码] id=" + zyf_id.slice(0, 8) + "… 验证码=" + zyf_code);
    return { zyf_id, zyf_svg, zyf_code };
}

function zyf_checkCaptcha(zyf_id, zyf_input) {
    const zyf_item = zyf_captchas.get(String(zyf_id || ""));
    if (!zyf_item) {
        return false;
    }
    zyf_captchas.delete(String(zyf_id));
    if (Date.now() > zyf_item.expires) {
        return false;
    }
    return String(zyf_input || "").trim().toUpperCase() === zyf_item.code;
}

/* ---------------- 登录令牌 ---------------- */

function zyf_createSession(zyf_username) {
    const zyf_sessions = zyf_readSessions();
    const zyf_now = Date.now();
    Object.keys(zyf_sessions).forEach((zyf_key) => {
        if (!zyf_sessions[zyf_key] || zyf_sessions[zyf_key].expiresAt < zyf_now) {
            delete zyf_sessions[zyf_key];
        }
    });
    const zyf_token = crypto.randomBytes(24).toString("hex");
    zyf_sessions[zyf_token] = {
        username: zyf_username,
        createdAt: zyf_now,
        expiresAt: zyf_now + ZYF_SESSION_TTL
    };
    zyf_writeJson(ZYF_SESSION_FILE, { sessions: zyf_sessions });
    return { zyf_token, zyf_expiresAt: zyf_now + ZYF_SESSION_TTL };
}

function zyf_getSession(zyf_req) {
    const zyf_head = zyf_req.headers.authorization || "";
    const zyf_token = zyf_head.indexOf("Bearer ") === 0 ? zyf_head.slice(7).trim() : "";
    if (!zyf_token) {
        return null;
    }
    const zyf_sessions = zyf_readSessions();
    const zyf_item = zyf_sessions[zyf_token];
    if (!zyf_item || zyf_item.expiresAt < Date.now()) {
        return null;
    }
    return { zyf_token, zyf_item };
}

/* ---------------- 校验规则 ---------------- */

function zyf_checkUsername(zyf_name) {
    if (!zyf_name) {
        return "请输入用户名";
    }
    if (!/^[A-Za-z0-9_]{3,16}$/.test(zyf_name)) {
        return "用户名需为 3~16 位字母、数字或下划线";
    }
    return "";
}

function zyf_checkPassword(zyf_password) {
    if (!zyf_password) {
        return "请输入密码";
    }
    if (zyf_password.length < 6 || zyf_password.length > 32) {
        return "密码长度需为 6~32 位";
    }
    if (!/[A-Za-z]/.test(zyf_password) || !/[0-9]/.test(zyf_password)) {
        return "密码需同时包含字母和数字";
    }
    return "";
}

/* ---------------- 后台管理：三实体增删改查 ---------------- */

async function zyf_handleAdmin(zyf_req, zyf_res, zyf_entity, zyf_id, zyf_query, zyf_sess) {
    const zyf_method = zyf_req.method;
    const zyf_content = zyf_readContent();
    const zyf_statusNames = { published: "已发布", pending: "待审核", hidden: "已隐藏" };

    /* ========== 实体一：用户 ========== */
    if (zyf_entity === "users") {
        const zyf_users = zyf_readUsers();
        const zyf_countOf = (zyf_name) => zyf_content.comments.filter((zyf_m) => zyf_m.username === zyf_name).length;

        if (zyf_method === "GET" && !zyf_id) {
            const zyf_kw = String(zyf_query.get("keyword") || "").trim().toLowerCase();
            let zyf_list = zyf_users.map((zyf_u) => zyf_userView(zyf_u, zyf_countOf(zyf_u.username)));
            if (zyf_kw) {
                zyf_list = zyf_list.filter((zyf_u) =>
                    zyf_u.username.toLowerCase().indexOf(zyf_kw) >= 0 ||
                    String(zyf_u.nickname).toLowerCase().indexOf(zyf_kw) >= 0
                );
            }
            zyf_list.sort((zyf_a, zyf_b) => String(zyf_b.createdAt).localeCompare(String(zyf_a.createdAt)));
            zyf_ok(zyf_res, "查询成功", zyf_paginate(zyf_list, zyf_query));
            return;
        }

        if (zyf_method === "GET" && zyf_id) {
            const zyf_user = zyf_users.find((zyf_u) => zyf_u.username === zyf_id);
            if (!zyf_user) {
                zyf_fail(zyf_res, 404, 4401, "用户不存在");
                return;
            }
            const zyf_detail = zyf_userView(zyf_user, zyf_countOf(zyf_user.username));
            zyf_detail.recentComments = zyf_content.comments
                .filter((zyf_m) => zyf_m.username === zyf_user.username)
                .sort((zyf_a, zyf_b) => String(zyf_b.createdAt).localeCompare(String(zyf_a.createdAt)))
                .slice(0, 5)
                .map((zyf_m) => ({ id: zyf_m.id, content: zyf_m.content, rating: zyf_m.rating, createdAt: zyf_m.createdAt }));
            zyf_ok(zyf_res, "详情查询成功", zyf_detail);
            return;
        }

        if (zyf_method === "POST") {
            const zyf_body = await zyf_readBody(zyf_req);
            const zyf_name = String(zyf_body.username || "").trim();
            const zyf_pwd = String(zyf_body.password || "");
            const zyf_nameErr = zyf_checkUsername(zyf_name);
            if (zyf_nameErr) {
                zyf_fail(zyf_res, 400, 4501, zyf_nameErr);
                return;
            }
            const zyf_pwdErr = zyf_checkPassword(zyf_pwd);
            if (zyf_pwdErr) {
                zyf_fail(zyf_res, 400, 4502, zyf_pwdErr);
                return;
            }
            if (zyf_users.some((zyf_u) => zyf_u.username.toLowerCase() === zyf_name.toLowerCase())) {
                zyf_fail(zyf_res, 409, 4503, "该用户名已存在");
                return;
            }
            const zyf_secret = zyf_hashPassword(zyf_pwd);
            const zyf_user = {
                username: zyf_name,
                nickname: String(zyf_body.nickname || "").trim().slice(0, 20),
                salt: zyf_secret.zyf_salt,
                hash: zyf_secret.zyf_hash,
                createdAt: new Date().toISOString()
            };
            zyf_users.push(zyf_user);
            zyf_writeJson(ZYF_USER_FILE, { users: zyf_users });
            zyf_log("[后台新增用户]", zyf_name);
            zyf_ok(zyf_res, "新增用户成功", zyf_userView(zyf_user, 0));
            return;
        }

        if (zyf_method === "PUT" && zyf_id) {
            const zyf_body = await zyf_readBody(zyf_req);
            const zyf_user = zyf_users.find((zyf_u) => zyf_u.username === zyf_id);
            if (!zyf_user) {
                zyf_fail(zyf_res, 404, 4401, "用户不存在");
                return;
            }
            if (typeof zyf_body.nickname === "string") {
                zyf_user.nickname = zyf_body.nickname.trim().slice(0, 20);
            }
            if (zyf_body.password) {
                const zyf_pwdErr = zyf_checkPassword(String(zyf_body.password));
                if (zyf_pwdErr) {
                    zyf_fail(zyf_res, 400, 4502, zyf_pwdErr);
                    return;
                }
                const zyf_secret = zyf_hashPassword(String(zyf_body.password));
                zyf_user.salt = zyf_secret.zyf_salt;
                zyf_user.hash = zyf_secret.zyf_hash;
            }
            zyf_writeJson(ZYF_USER_FILE, { users: zyf_users });
            zyf_log("[后台修改用户]", zyf_id);
            zyf_ok(zyf_res, "修改成功", zyf_userView(zyf_user, zyf_countOf(zyf_user.username)));
            return;
        }

        if (zyf_method === "DELETE" && zyf_id) {
            if (zyf_id === zyf_sess.zyf_item.username) {
                zyf_fail(zyf_res, 400, 4504, "不能删除当前登录的账号");
                return;
            }
            const zyf_left = zyf_users.filter((zyf_u) => zyf_u.username !== zyf_id);
            if (zyf_left.length === zyf_users.length) {
                zyf_fail(zyf_res, 404, 4401, "用户不存在");
                return;
            }
            zyf_writeJson(ZYF_USER_FILE, { users: zyf_left });
            const zyf_sessions = zyf_readSessions();
            Object.keys(zyf_sessions).forEach((zyf_key) => {
                if (zyf_sessions[zyf_key].username === zyf_id) {
                    delete zyf_sessions[zyf_key];
                }
            });
            zyf_writeJson(ZYF_SESSION_FILE, { sessions: zyf_sessions });
            zyf_log("[后台删除用户]", zyf_id);
            zyf_ok(zyf_res, "删除成功", { id: zyf_id });
            return;
        }

        zyf_fail(zyf_res, 405, 4505, "用户管理不支持该请求方法：" + zyf_method);
        return;
    }

    /* ========== 实体二：评论 ========== */
    if (zyf_entity === "comments") {
        const zyf_view = (zyf_m) => {
            const zyf_cat = zyf_findCategory(zyf_content, zyf_m.categoryId);
            return {
                id: zyf_m.id,
                content: zyf_m.content,
                username: zyf_m.username,
                categoryId: zyf_m.categoryId,
                categoryName: zyf_cat ? zyf_cat.name : "未分类",
                rating: zyf_m.rating,
                status: zyf_m.status,
                statusName: zyf_statusNames[zyf_m.status] || zyf_m.status,
                createdAt: zyf_m.createdAt
            };
        };

        if (zyf_method === "GET" && !zyf_id) {
            const zyf_kw = String(zyf_query.get("keyword") || "").trim().toLowerCase();
            const zyf_catFilter = String(zyf_query.get("categoryId") || "").trim();
            let zyf_list = zyf_content.comments.map(zyf_view);
            if (zyf_catFilter) {
                zyf_list = zyf_list.filter((zyf_m) => zyf_m.categoryId === zyf_catFilter);
            }
            if (zyf_kw) {
                zyf_list = zyf_list.filter((zyf_m) =>
                    zyf_m.content.toLowerCase().indexOf(zyf_kw) >= 0 ||
                    zyf_m.username.toLowerCase().indexOf(zyf_kw) >= 0 ||
                    zyf_m.categoryName.toLowerCase().indexOf(zyf_kw) >= 0
                );
            }
            zyf_list.sort((zyf_a, zyf_b) => String(zyf_b.createdAt).localeCompare(String(zyf_a.createdAt)));
            zyf_ok(zyf_res, "查询成功", zyf_paginate(zyf_list, zyf_query));
            return;
        }

        if (zyf_method === "GET" && zyf_id) {
            const zyf_m = zyf_content.comments.find((zyf_item) => zyf_item.id === zyf_id);
            if (!zyf_m) {
                zyf_fail(zyf_res, 404, 4402, "评论不存在");
                return;
            }
            zyf_ok(zyf_res, "详情查询成功", zyf_view(zyf_m));
            return;
        }

        if (zyf_method === "POST") {
            const zyf_body = await zyf_readBody(zyf_req);
            const zyf_contentText = String(zyf_body.content || "").trim();
            const zyf_catId = String(zyf_body.categoryId || "");
            const zyf_rating = Number(zyf_body.rating);
            const zyf_status = String(zyf_body.status || "published");
            if (zyf_contentText.length < 2 || zyf_contentText.length > 200) {
                zyf_fail(zyf_res, 400, 4601, "评论内容需为 2~200 个字符");
                return;
            }
            if (!zyf_findCategory(zyf_content, zyf_catId)) {
                zyf_fail(zyf_res, 400, 4602, "请选择有效的分类");
                return;
            }
            if (!(zyf_rating >= 1 && zyf_rating <= 5 && Number.isInteger(zyf_rating))) {
                zyf_fail(zyf_res, 400, 4603, "评分需为 1~5 的整数");
                return;
            }
            if (!zyf_statusNames[zyf_status]) {
                zyf_fail(zyf_res, 400, 4604, "状态只能是 published / pending / hidden");
                return;
            }
            const zyf_m = {
                id: "zyf_m" + crypto.randomBytes(4).toString("hex"),
                content: zyf_contentText,
                username: String(zyf_body.username || "").trim() || zyf_sess.zyf_item.username,
                categoryId: zyf_catId,
                rating: zyf_rating,
                status: zyf_status,
                createdAt: new Date().toISOString()
            };
            zyf_content.comments.push(zyf_m);
            zyf_writeContent(zyf_content);
            zyf_log("[后台新增评论]", zyf_m.id);
            zyf_ok(zyf_res, "新增评论成功", zyf_view(zyf_m));
            return;
        }

        if (zyf_method === "PUT" && zyf_id) {
            const zyf_body = await zyf_readBody(zyf_req);
            const zyf_m = zyf_content.comments.find((zyf_item) => zyf_item.id === zyf_id);
            if (!zyf_m) {
                zyf_fail(zyf_res, 404, 4402, "评论不存在");
                return;
            }
            if (typeof zyf_body.content === "string") {
                const zyf_contentText = zyf_body.content.trim();
                if (zyf_contentText.length < 2 || zyf_contentText.length > 200) {
                    zyf_fail(zyf_res, 400, 4601, "评论内容需为 2~200 个字符");
                    return;
                }
                zyf_m.content = zyf_contentText;
            }
            if (zyf_body.categoryId !== undefined) {
                if (!zyf_findCategory(zyf_content, String(zyf_body.categoryId))) {
                    zyf_fail(zyf_res, 400, 4602, "请选择有效的分类");
                    return;
                }
                zyf_m.categoryId = String(zyf_body.categoryId);
            }
            if (zyf_body.rating !== undefined) {
                const zyf_rating = Number(zyf_body.rating);
                if (!(zyf_rating >= 1 && zyf_rating <= 5 && Number.isInteger(zyf_rating))) {
                    zyf_fail(zyf_res, 400, 4603, "评分需为 1~5 的整数");
                    return;
                }
                zyf_m.rating = zyf_rating;
            }
            if (zyf_body.status !== undefined) {
                if (!zyf_statusNames[String(zyf_body.status)]) {
                    zyf_fail(zyf_res, 400, 4604, "状态只能是 published / pending / hidden");
                    return;
                }
                zyf_m.status = String(zyf_body.status);
            }
            zyf_writeContent(zyf_content);
            zyf_log("[后台修改评论]", zyf_id);
            zyf_ok(zyf_res, "修改成功", zyf_view(zyf_m));
            return;
        }

        if (zyf_method === "DELETE" && zyf_id) {
            const zyf_left = zyf_content.comments.filter((zyf_item) => zyf_item.id !== zyf_id);
            if (zyf_left.length === zyf_content.comments.length) {
                zyf_fail(zyf_res, 404, 4402, "评论不存在");
                return;
            }
            zyf_content.comments = zyf_left;
            zyf_writeContent(zyf_content);
            zyf_log("[后台删除评论]", zyf_id);
            zyf_ok(zyf_res, "删除成功", { id: zyf_id });
            return;
        }

        zyf_fail(zyf_res, 405, 4505, "评论管理不支持该请求方法：" + zyf_method);
        return;
    }

    /* ========== 实体三：分类 ========== */
    if (zyf_entity === "categories") {
        const zyf_view = (zyf_c) => ({
            id: zyf_c.id,
            name: zyf_c.name,
            desc: zyf_c.desc || "",
            createdAt: zyf_c.createdAt,
            commentCount: zyf_content.comments.filter((zyf_m) => zyf_m.categoryId === zyf_c.id).length
        });

        if (zyf_method === "GET" && !zyf_id) {
            const zyf_kw = String(zyf_query.get("keyword") || "").trim().toLowerCase();
            let zyf_list = zyf_content.categories.map(zyf_view);
            if (zyf_kw) {
                zyf_list = zyf_list.filter((zyf_c) =>
                    zyf_c.name.toLowerCase().indexOf(zyf_kw) >= 0 ||
                    String(zyf_c.desc).toLowerCase().indexOf(zyf_kw) >= 0
                );
            }
            zyf_list.sort((zyf_a, zyf_b) => String(zyf_b.createdAt).localeCompare(String(zyf_a.createdAt)));
            zyf_ok(zyf_res, "查询成功", zyf_paginate(zyf_list, zyf_query));
            return;
        }

        if (zyf_method === "GET" && zyf_id) {
            const zyf_c = zyf_findCategory(zyf_content, zyf_id);
            if (!zyf_c) {
                zyf_fail(zyf_res, 404, 4403, "分类不存在");
                return;
            }
            const zyf_detail = zyf_view(zyf_c);
            zyf_detail.recentComments = zyf_content.comments
                .filter((zyf_m) => zyf_m.categoryId === zyf_c.id)
                .sort((zyf_a, zyf_b) => String(zyf_b.createdAt).localeCompare(String(zyf_a.createdAt)))
                .slice(0, 5)
                .map((zyf_m) => ({ id: zyf_m.id, content: zyf_m.content, rating: zyf_m.rating, createdAt: zyf_m.createdAt }));
            zyf_ok(zyf_res, "详情查询成功", zyf_detail);
            return;
        }

        if (zyf_method === "POST") {
            const zyf_body = await zyf_readBody(zyf_req);
            const zyf_name = String(zyf_body.name || "").trim();
            if (!zyf_name || zyf_name.length > 20) {
                zyf_fail(zyf_res, 400, 4701, "分类名称需为 1~20 个字符");
                return;
            }
            if (zyf_content.categories.some((zyf_c) => zyf_c.name === zyf_name)) {
                zyf_fail(zyf_res, 409, 4702, "该分类名称已存在");
                return;
            }
            const zyf_c = {
                id: "zyf_c" + crypto.randomBytes(4).toString("hex"),
                name: zyf_name,
                desc: String(zyf_body.desc || "").trim().slice(0, 100),
                createdAt: new Date().toISOString()
            };
            zyf_content.categories.push(zyf_c);
            zyf_writeContent(zyf_content);
            zyf_log("[后台新增分类]", zyf_name);
            zyf_ok(zyf_res, "新增分类成功", zyf_view(zyf_c));
            return;
        }

        if (zyf_method === "PUT" && zyf_id) {
            const zyf_body = await zyf_readBody(zyf_req);
            const zyf_c = zyf_findCategory(zyf_content, zyf_id);
            if (!zyf_c) {
                zyf_fail(zyf_res, 404, 4403, "分类不存在");
                return;
            }
            if (typeof zyf_body.name === "string") {
                const zyf_name = zyf_body.name.trim();
                if (!zyf_name || zyf_name.length > 20) {
                    zyf_fail(zyf_res, 400, 4701, "分类名称需为 1~20 个字符");
                    return;
                }
                if (zyf_content.categories.some((zyf_item) => zyf_item.id !== zyf_id && zyf_item.name === zyf_name)) {
                    zyf_fail(zyf_res, 409, 4702, "该分类名称已存在");
                    return;
                }
                zyf_c.name = zyf_name;
            }
            if (typeof zyf_body.desc === "string") {
                zyf_c.desc = zyf_body.desc.trim().slice(0, 100);
            }
            zyf_writeContent(zyf_content);
            zyf_log("[后台修改分类]", zyf_id);
            zyf_ok(zyf_res, "修改成功", zyf_view(zyf_c));
            return;
        }

        if (zyf_method === "DELETE" && zyf_id) {
            const zyf_count = zyf_content.comments.filter((zyf_m) => zyf_m.categoryId === zyf_id).length;
            if (zyf_count > 0) {
                zyf_fail(zyf_res, 409, 4703, "该分类下还有 " + zyf_count + " 条评论，请先处理评论再删除");
                return;
            }
            const zyf_left = zyf_content.categories.filter((zyf_c) => zyf_c.id !== zyf_id);
            if (zyf_left.length === zyf_content.categories.length) {
                zyf_fail(zyf_res, 404, 4403, "分类不存在");
                return;
            }
            zyf_content.categories = zyf_left;
            zyf_writeContent(zyf_content);
            zyf_log("[后台删除分类]", zyf_id);
            zyf_ok(zyf_res, "删除成功", { id: zyf_id });
            return;
        }

        zyf_fail(zyf_res, 405, 4505, "分类管理不支持该请求方法：" + zyf_method);
        return;
    }

    zyf_fail(zyf_res, 404, 4404, "管理接口不存在：" + zyf_entity);
}

/* ---------------- 接口 ---------------- */

async function zyf_handleApi(zyf_req, zyf_res, zyf_pathname) {
    if (zyf_req.method === "OPTIONS") {
        zyf_res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS"
        });
        zyf_res.end();
        return;
    }

    if (zyf_pathname === "/api/health" && zyf_req.method === "GET") {
        zyf_ok(zyf_res, "ok", {
            service: "zyf-auth",
            port: ZYF_PORT,
            users: zyf_readUsers().length,
            uptime: Math.round(process.uptime())
        });
        return;
    }

    if (zyf_pathname === "/api/captcha" && zyf_req.method === "GET") {
        const zyf_cap = zyf_createCaptcha();
        const zyf_data = { captchaId: zyf_cap.zyf_id, svg: zyf_cap.zyf_svg };
        if (ZYF_DEBUG_CAPTCHA) {
            zyf_data.debugCode = zyf_cap.zyf_code;
        }
        zyf_ok(zyf_res, "验证码已生成", zyf_data);
        return;
    }

    if (zyf_pathname === "/api/register" && zyf_req.method === "POST") {
        const zyf_body = await zyf_readBody(zyf_req);
        zyf_log("[请求体] POST /api/register", JSON.stringify({
            username: zyf_body.username,
            password: zyf_body.password ? "******" : "",
            confirm: zyf_body.confirm ? "******" : "",
            captchaCode: zyf_body.captchaCode
        }));
        if (!zyf_checkCaptcha(zyf_body.captchaId, zyf_body.captchaCode)) {
            zyf_fail(zyf_res, 400, 4104, "图形验证码错误或已过期");
            return;
        }
        const zyf_name = String(zyf_body.username || "").trim();
        const zyf_pwd = String(zyf_body.password || "");
        const zyf_nameErr = zyf_checkUsername(zyf_name);
        if (zyf_nameErr) {
            zyf_fail(zyf_res, 400, 4101, zyf_nameErr);
            return;
        }
        const zyf_pwdErr = zyf_checkPassword(zyf_pwd);
        if (zyf_pwdErr) {
            zyf_fail(zyf_res, 400, 4102, zyf_pwdErr);
            return;
        }
        if (zyf_pwd !== String(zyf_body.confirm || "")) {
            zyf_fail(zyf_res, 400, 4103, "两次输入的密码不一致");
            return;
        }
        const zyf_users = zyf_readUsers();
        const zyf_exists = zyf_users.some((zyf_u) => zyf_u.username.toLowerCase() === zyf_name.toLowerCase());
        if (zyf_exists) {
            zyf_fail(zyf_res, 409, 4105, "该用户名已被注册");
            return;
        }
        const zyf_secret = zyf_hashPassword(zyf_pwd);
        zyf_users.push({
            username: zyf_name,
            salt: zyf_secret.zyf_salt,
            hash: zyf_secret.zyf_hash,
            createdAt: new Date().toISOString()
        });
        zyf_writeJson(ZYF_USER_FILE, { users: zyf_users });
        zyf_log("[注册成功] " + zyf_name + "（密码以 scrypt 加盐哈希存储，共 " + zyf_users.length + " 个用户）");
        zyf_ok(zyf_res, "注册成功，请登录", { username: zyf_name });
        return;
    }

    if (zyf_pathname === "/api/login" && zyf_req.method === "POST") {
        const zyf_body = await zyf_readBody(zyf_req);
        zyf_log("[请求体] POST /api/login", JSON.stringify({
            username: zyf_body.username,
            password: zyf_body.password ? "******" : "",
            captchaCode: zyf_body.captchaCode
        }));
        if (!zyf_checkCaptcha(zyf_body.captchaId, zyf_body.captchaCode)) {
            zyf_fail(zyf_res, 400, 4202, "图形验证码错误或已过期");
            return;
        }
        const zyf_name = String(zyf_body.username || "").trim();
        const zyf_pwd = String(zyf_body.password || "");
        if (!zyf_name || !zyf_pwd) {
            zyf_fail(zyf_res, 400, 4201, "请输入用户名和密码");
            return;
        }
        const zyf_user = zyf_readUsers().find((zyf_u) => zyf_u.username.toLowerCase() === zyf_name.toLowerCase());
        if (!zyf_user || !zyf_verifyPassword(zyf_pwd, zyf_user.salt, zyf_user.hash)) {
            zyf_fail(zyf_res, 401, 4203, "用户名或密码错误");
            return;
        }
        const zyf_sess = zyf_createSession(zyf_user.username);
        zyf_log("[登录成功] " + zyf_user.username + " · token=" + zyf_sess.zyf_token.slice(0, 8) + "…");
        zyf_ok(zyf_res, "登录成功", {
            token: zyf_sess.zyf_token,
            expiresAt: zyf_sess.zyf_expiresAt,
            user: { username: zyf_user.username, createdAt: zyf_user.createdAt }
        });
        return;
    }

    if (zyf_pathname === "/api/me" && zyf_req.method === "GET") {
        const zyf_sess = zyf_getSession(zyf_req);
        if (!zyf_sess) {
            zyf_fail(zyf_res, 401, 4301, "未登录或登录已过期");
            return;
        }
        const zyf_user = zyf_readUsers().find((zyf_u) => zyf_u.username === zyf_sess.zyf_item.username);
        zyf_ok(zyf_res, "已登录", {
            user: {
                username: zyf_sess.zyf_item.username,
                createdAt: zyf_user ? zyf_user.createdAt : "",
                loginAt: new Date(zyf_sess.zyf_item.createdAt).toLocaleString("zh-CN", { hour12: false }),
                expiresAt: zyf_sess.zyf_item.expiresAt
            }
        });
        return;
    }

    if (zyf_pathname === "/api/logout" && zyf_req.method === "POST") {
        const zyf_sess = zyf_getSession(zyf_req);
        if (zyf_sess) {
            const zyf_sessions = zyf_readSessions();
            delete zyf_sessions[zyf_sess.zyf_token];
            zyf_writeJson(ZYF_SESSION_FILE, { sessions: zyf_sessions });
        }
        zyf_ok(zyf_res, "已退出登录", null);
        return;
    }

    /* ---------------- 后台管理接口（全部需要登录令牌） ---------------- */
    const zyf_query = new URL(zyf_req.url, "http://localhost").searchParams;

    if (zyf_pathname === "/api/admin/stats" && zyf_req.method === "GET") {
        const zyf_sess = zyf_requireLogin(zyf_req, zyf_res);
        if (!zyf_sess) {
            return;
        }
        zyf_ok(zyf_res, "统计成功", zyf_buildStats());
        return;
    }

    const zyf_adminMatch = zyf_pathname.match(/^\/api\/admin\/(users|comments|categories)(?:\/([^/]+))?$/);
    if (zyf_adminMatch) {
        const zyf_sess = zyf_requireLogin(zyf_req, zyf_res);
        if (!zyf_sess) {
            return;
        }
        const zyf_entity = zyf_adminMatch[1];
        const zyf_id = zyf_adminMatch[2] ? decodeURIComponent(zyf_adminMatch[2]) : "";
        await zyf_handleAdmin(zyf_req, zyf_res, zyf_entity, zyf_id, zyf_query, zyf_sess);
        return;
    }

    zyf_fail(zyf_res, 404, 4404, "接口不存在：" + zyf_req.method + " " + zyf_pathname);
}

/* ---------------- 静态文件 ---------------- */

const ZYF_MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".md": "text/markdown; charset=utf-8",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf"
};

function zyf_serveStatic(zyf_req, zyf_res, zyf_pathname) {
    let zyf_rel = decodeURIComponent(zyf_pathname);
    if (zyf_rel === "/") {
        zyf_rel = "/index.html";
    }
    const zyf_lower = zyf_rel.toLowerCase();
    const zyf_blocked =
        zyf_lower.indexOf("node_modules") >= 0 ||
        zyf_lower.indexOf(".env") >= 0 ||
        zyf_lower.indexOf("/llm-app/") === 0 ||
        zyf_lower.indexOf("/auth/data") === 0 ||
        zyf_lower === "/auth/server.js";
    const zyf_abs = path.normalize(path.join(ZYF_ROOT, zyf_rel));
    if (zyf_blocked || !zyf_abs.startsWith(ZYF_ROOT)) {
        zyf_res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        zyf_res.end("403 禁止访问");
        return;
    }
    fs.stat(zyf_abs, (zyf_err, zyf_stat) => {
        if (zyf_err || !zyf_stat.isFile()) {
            zyf_res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            zyf_res.end("404 文件不存在：" + zyf_rel);
            return;
        }
        const zyf_type = ZYF_MIME[path.extname(zyf_abs).toLowerCase()] || "application/octet-stream";
        zyf_res.writeHead(200, {
            "Content-Type": zyf_type,
            "Content-Length": zyf_stat.size,
            "Cache-Control": "no-cache"
        });
        fs.createReadStream(zyf_abs).pipe(zyf_res);
    });
}

/* ---------------- 服务启动 ---------------- */

const zyf_server = http.createServer((zyf_req, zyf_res) => {
    const zyf_pathname = zyf_req.url.split("?")[0];
    zyf_log(zyf_req.method, zyf_pathname);
    if (zyf_pathname.indexOf("/api/") === 0) {
        zyf_handleApi(zyf_req, zyf_res, zyf_pathname).catch((zyf_err) => {
            zyf_log("[错误]", zyf_err.message);
            zyf_fail(zyf_res, 500, 5000, "服务器内部错误：" + zyf_err.message);
        });
        return;
    }
    zyf_serveStatic(zyf_req, zyf_res, zyf_pathname);
});

zyf_server.on("error", (zyf_err) => {
    if (zyf_err.code === "EADDRINUSE") {
        console.error("端口 " + ZYF_PORT + " 已被占用，请先关闭占用进程或换端口启动：");
        console.error('  $env:ZYF_PORT="8922"; node auth/server.js');
        return;
    }
    console.error("服务启动失败：", zyf_err.message);
});

zyf_ensureData();
zyf_server.listen(ZYF_PORT, () => {
    console.log("==============================================");
    console.log(" 903 张耀夫 · 登录 / 注册服务（原生 Node.js）");
    console.log(" 登录页：http://localhost:" + ZYF_PORT + "/22-1.html");
    console.log(" 注册页：http://localhost:" + ZYF_PORT + "/22-2.html");
    console.log(" 后台管理：http://localhost:" + ZYF_PORT + "/23-1.html");
    console.log(" 数据仪表盘：http://localhost:" + ZYF_PORT + "/23-2.html");
    console.log(" 数据文件：auth/data/users.json、sessions.json、content.json");
    console.log("==============================================");
});
