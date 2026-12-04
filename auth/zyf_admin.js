/* 姓名：张耀夫  日期：2026-11-19  功能名称：后台管理与数据仪表盘共用脚本（令牌校验、401 跳登录、fetch 封装、格式化与轻提示） */
window.zyf_admin = (function () {
    "use strict";

    var zyf_lib = window.zyf_auth;

    function zyf_loginUrl() {
        var zyf_back = location.pathname.split("/").pop() || "23-1.html";
        return "22-1.html?redirect=" + encodeURIComponent(zyf_back);
    }

    function zyf_goLogin() {
        zyf_lib.clearToken();
        location.href = zyf_loginUrl();
    }

    /** 统一请求：401 令牌失效 → 跳登录页；网络不可达 → 抛 offline 错误由页面展示降级提示 */
    function zyf_call(zyf_path, zyf_options) {
        return zyf_lib.request(zyf_path, zyf_options).catch(function (zyf_err) {
            if (zyf_err && zyf_err.code === 4301) {
                zyf_toast("登录已失效，正在跳转登录页…", "err");
                setTimeout(zyf_goLogin, 600);
            }
            throw zyf_err;
        });
    }

    /** 页面进入前校验登录态：返回 /api/me 的 user，失败则跳登录 */
    function zyf_guard() {
        if (!zyf_lib.getToken()) {
            zyf_goLogin();
            return Promise.reject({ code: 4301, msg: "未登录" });
        }
        return zyf_call("/api/me").then(function (zyf_data) {
            return zyf_data.data.user;
        });
    }

    function zyf_escape(zyf_text) {
        return String(zyf_text === null || zyf_text === undefined ? "" : zyf_text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function zyf_fmtTime(zyf_iso) {
        if (!zyf_iso) {
            return "—";
        }
        var zyf_d = new Date(zyf_iso);
        if (isNaN(zyf_d.getTime())) {
            return String(zyf_iso);
        }
        var zyf_p = function (zyf_n) {
            return String(zyf_n).padStart(2, "0");
        };
        return zyf_d.getFullYear() + "-" + zyf_p(zyf_d.getMonth() + 1) + "-" + zyf_p(zyf_d.getDate()) +
            " " + zyf_p(zyf_d.getHours()) + ":" + zyf_p(zyf_d.getMinutes());
    }

    /** 轻提示统一委托给自研提示框组件 zyf_ui，保持全站视觉一致 */
    function zyf_toast(zyf_msg, zyf_type) {
        var zyf_kind = zyf_type === "ok" ? "success" : (zyf_type === "err" ? "error" : "info");
        window.zyf_ui.toast(zyf_msg, zyf_kind);
    }

    function zyf_showOffline(zyf_box, zyf_show) {
        if (!zyf_box) {
            return;
        }
        if (zyf_show) {
            zyf_box.hidden = false;
            zyf_box.className = "zyf_alert zyf_alert_error";
            zyf_box.textContent = "未检测到本地服务（" + (zyf_lib.apiBase.replace(/^https?:\/\//, "") || location.host) +
                "）。请在项目根目录执行 node auth/server.js 后刷新本页；页面结构仍可浏览，但无法加载数据。";
        } else {
            zyf_box.hidden = true;
        }
    }

    function zyf_dealError(zyf_err, zyf_offlineBox) {
        if (zyf_err && zyf_err.offline) {
            zyf_showOffline(zyf_offlineBox, true);
            return "无法连接本地服务";
        }
        zyf_showOffline(zyf_offlineBox, false);
        return (zyf_err && zyf_err.msg) || "请求失败";
    }

    return {
        lib: zyf_lib,
        call: zyf_call,
        guard: zyf_guard,
        goLogin: zyf_goLogin,
        escape: zyf_escape,
        fmtTime: zyf_fmtTime,
        toast: zyf_toast,
        showOffline: zyf_showOffline,
        dealError: zyf_dealError
    };
})();
