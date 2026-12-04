/* 姓名：张耀夫  日期：2026-11-19  功能名称：登录/注册页共用脚本（fetch 请求封装、验证码加载、令牌存取、表单校验） */
window.zyf_auth = (function () {
    "use strict";

    var zyf_params = new URLSearchParams(location.search);
    var zyf_apiBase = zyf_params.get("zyf_api") || zyf_params.get("api") || "";
    if (!zyf_apiBase) {
        zyf_apiBase = location.port === "8921" ? "" : "http://localhost:8921";
    }
    zyf_apiBase = zyf_apiBase.replace(/\/+$/, "");

    function zyf_api(zyf_path) {
        return zyf_apiBase + zyf_path;
    }

    function zyf_getToken() {
        return localStorage.getItem("zyf_token") || "";
    }

    function zyf_saveToken(zyf_token) {
        localStorage.setItem("zyf_token", zyf_token);
    }

    function zyf_clearToken() {
        localStorage.removeItem("zyf_token");
    }

    function zyf_headers(zyf_json) {
        var zyf_head = {};
        if (zyf_json) {
            zyf_head["Content-Type"] = "application/json";
        }
        var zyf_token = zyf_getToken();
        if (zyf_token) {
            zyf_head["Authorization"] = "Bearer " + zyf_token;
        }
        return zyf_head;
    }

    /** 统一请求：网络异常抛 { offline: true }，业务错误抛 { code, msg } */
    function zyf_request(zyf_path, zyf_options) {
        var zyf_opts = zyf_options || {};
        var zyf_ctrl = new AbortController();
        var zyf_timer = setTimeout(function () {
            zyf_ctrl.abort();
        }, 8000);
        return fetch(zyf_api(zyf_path), {
            method: zyf_opts.method || "GET",
            headers: zyf_headers(Boolean(zyf_opts.body)),
            body: zyf_opts.body ? JSON.stringify(zyf_opts.body) : undefined,
            signal: zyf_ctrl.signal
        }).then(function (zyf_res) {
            clearTimeout(zyf_timer);
            return zyf_res.json().catch(function () {
                throw { code: -1, msg: "服务端返回的不是合法 JSON" };
            });
        }).then(function (zyf_data) {
            console.log("[后端返回] " + zyf_path, zyf_data);
            if (zyf_data && zyf_data.code === 0) {
                return zyf_data;
            }
            throw zyf_data || { code: -1, msg: "未知错误" };
        }).catch(function (zyf_err) {
            clearTimeout(zyf_timer);
            if (zyf_err && zyf_err.name === "AbortError") {
                throw { code: -2, msg: "请求超时，请检查本地服务是否在运行" };
            }
            if (zyf_err && typeof zyf_err.code === "number") {
                throw zyf_err;
            }
            throw { code: -3, offline: true, msg: "无法连接本地服务" };
        });
    }

    /** 加载图形验证码，写入容器，返回 captchaId */
    function zyf_loadCaptcha(zyf_box) {
        zyf_box.innerHTML = '<span style="font-size:12px;color:#64748b">加载中…</span>';
        return zyf_request("/api/captcha").then(function (zyf_data) {
            zyf_box.innerHTML = zyf_data.data.svg;
            zyf_box.dataset.zyf_captchaId = zyf_data.data.captchaId;
            return zyf_data.data.captchaId;
        }).catch(function (zyf_err) {
            zyf_box.innerHTML = '<span style="font-size:12px;color:#f87171">点击重试</span>';
            throw zyf_err;
        });
    }

    function zyf_fieldError(zyf_input, zyf_msg) {
        zyf_input.setAttribute("aria-invalid", zyf_msg ? "true" : "false");
        var zyf_box = document.getElementById(zyf_input.id + "_err");
        if (zyf_box) {
            zyf_box.textContent = zyf_msg || "";
        }
        return !zyf_msg;
    }

    function zyf_showAlert(zyf_box, zyf_type, zyf_msg) {
        zyf_box.hidden = false;
        zyf_box.className = "zyf_alert zyf_alert_" + zyf_type;
        zyf_box.textContent = zyf_msg;
    }

    function zyf_hideAlert(zyf_box) {
        zyf_box.hidden = true;
        zyf_box.textContent = "";
    }

    function zyf_setLoading(zyf_btn, zyf_loading, zyf_text) {
        if (zyf_loading) {
            zyf_btn.dataset.zyf_oldText = zyf_btn.textContent;
            zyf_btn.disabled = true;
            zyf_btn.textContent = zyf_text || "处理中…";
        } else {
            zyf_btn.disabled = false;
            zyf_btn.textContent = zyf_btn.dataset.zyf_oldText || "提交";
        }
    }

    function zyf_checkUsername(zyf_value) {
        if (!zyf_value) {
            return "请输入用户名";
        }
        if (!/^[A-Za-z0-9_]{3,16}$/.test(zyf_value)) {
            return "用户名需为 3~16 位字母、数字或下划线";
        }
        return "";
    }

    function zyf_checkPassword(zyf_value) {
        if (!zyf_value) {
            return "请输入密码";
        }
        if (zyf_value.length < 6 || zyf_value.length > 32) {
            return "密码长度需为 6~32 位";
        }
        if (!/[A-Za-z]/.test(zyf_value) || !/[0-9]/.test(zyf_value)) {
            return "密码需同时包含字母和数字";
        }
        return "";
    }

    /** 服务可用性探测，用于降级提示 */
    function zyf_probe(zyf_offlineBox) {
        return zyf_request("/api/health").then(function (zyf_data) {
            if (zyf_offlineBox) {
                zyf_offlineBox.hidden = true;
            }
            return zyf_data.data;
        }).catch(function () {
            if (zyf_offlineBox) {
                zyf_showAlert(
                    zyf_offlineBox,
                    "error",
                    "未检测到本地服务（" + zyf_apiBase.replace(/^https?:\/\//, "") + "）。" +
                    "请在项目根目录执行 node auth/server.js 后刷新本页；当前页面仍可浏览，但无法注册或登录。"
                );
            }
            return null;
        });
    }

    return {
        apiBase: zyf_apiBase,
        api: zyf_api,
        request: zyf_request,
        loadCaptcha: zyf_loadCaptcha,
        fieldError: zyf_fieldError,
        showAlert: zyf_showAlert,
        hideAlert: zyf_hideAlert,
        setLoading: zyf_setLoading,
        checkUsername: zyf_checkUsername,
        checkPassword: zyf_checkPassword,
        probe: zyf_probe,
        getToken: zyf_getToken,
        saveToken: zyf_saveToken,
        clearToken: zyf_clearToken
    };
})();
