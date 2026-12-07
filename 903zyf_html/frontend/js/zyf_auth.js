/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：前端公共脚本，封装 fetch 请求、JWT 登录态存储、导航栏登录状态与通用格式化工具
 */
(function () {
    'use strict';

    var zyf_tokenKey = 'zyf_token';
    var zyf_userKey = 'zyf_user';
    var zyf_apiKey = 'zyf_api_override';
    var zyf_queryApi = new URLSearchParams(window.location.search).get('api');
    if (zyf_queryApi && /^https?:\/\//i.test(zyf_queryApi)) {
        window.localStorage.setItem(zyf_apiKey, zyf_queryApi.replace(/\/+$/, ''));
    }
    var zyf_savedApi = window.localStorage.getItem(zyf_apiKey);
    var zyf_apiBase = window.ZYF_API_BASE || zyf_savedApi ||
        (window.location.protocol === 'file:' ? 'http://localhost:9903/api' : '/api');

    function zyf_getToken() {
        try {
            return window.localStorage.getItem(zyf_tokenKey) || '';
        } catch (zyf_error) {
            return '';
        }
    }

    function zyf_getUser() {
        try {
            var zyf_raw = window.localStorage.getItem(zyf_userKey);
            return zyf_raw ? JSON.parse(zyf_raw) : null;
        } catch (zyf_error) {
            return null;
        }
    }

    function zyf_setSession(zyf_token, zyf_user) {
        window.localStorage.setItem(zyf_tokenKey, zyf_token);
        window.localStorage.setItem(zyf_userKey, JSON.stringify(zyf_user || {}));
        zyf_updateAuthArea();
    }

    function zyf_clearSession() {
        window.localStorage.removeItem(zyf_tokenKey);
        window.localStorage.removeItem(zyf_userKey);
        zyf_updateAuthArea();
    }

    async function zyf_request(zyf_path, zyf_options) {
        var zyf_config = zyf_options || {};
        var zyf_headers = Object.assign({}, zyf_config.headers || {});
        var zyf_token = zyf_getToken();
        if (zyf_token) {
            zyf_headers.Authorization = 'Bearer ' + zyf_token;
        }
        if (zyf_config.body && typeof zyf_config.body !== 'string') {
            zyf_headers['Content-Type'] = 'application/json';
            zyf_config.body = JSON.stringify(zyf_config.body);
        }

        var zyf_response;
        try {
            zyf_response = await fetch(zyf_apiBase + zyf_path, {
                method: zyf_config.method || 'GET',
                headers: zyf_headers,
                body: zyf_config.body
            });
        } catch (zyf_error) {
            console.error('[zyf] 接口请求失败：', zyf_error);
            throw new Error('无法连接后端接口，请确认服务已在 9903 端口启动');
        }

        var zyf_text = await zyf_response.text();
        var zyf_json;
        try {
            zyf_json = JSON.parse(zyf_text);
        } catch (zyf_error) {
            console.error('[zyf] 接口返回非 JSON：', zyf_text.slice(0, 200));
            throw new Error('接口返回格式异常，请检查后端服务');
        }

        if (!zyf_response.ok || zyf_json.code !== 0) {
            console.error('[zyf] 接口业务错误：', zyf_json);
            if (zyf_json.code === 401) {
                zyf_clearSession();
            }
            throw new Error(zyf_json.msg || '请求失败');
        }
        return zyf_json.data;
    }

    function zyf_escape(zyf_value) {
        return String(zyf_value === undefined || zyf_value === null ? '' : zyf_value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function zyf_formatNumber(zyf_value) {
        var zyf_number = Number(zyf_value) || 0;
        return zyf_number.toLocaleString('zh-CN');
    }

    function zyf_stars(zyf_rating) {
        var zyf_value = Math.round(Number(zyf_rating) || 0);
        var zyf_text = '';
        for (var zyf_i = 1; zyf_i <= 5; zyf_i++) {
            zyf_text += zyf_i <= zyf_value ? '★' : '☆';
        }
        return zyf_text;
    }

    function zyf_queryParam(zyf_name) {
        return new URLSearchParams(window.location.search).get(zyf_name);
    }

    function zyf_updateAuthArea() {
        var zyf_user = zyf_getUser();
        var zyf_logged = !!(zyf_getToken() && zyf_user);

        document.querySelectorAll('[data-zyf-auth="guest"]').forEach(function (zyf_el) {
            zyf_el.hidden = zyf_logged;
        });
        document.querySelectorAll('[data-zyf-auth="user"]').forEach(function (zyf_el) {
            zyf_el.hidden = !zyf_logged;
        });
        document.querySelectorAll('[data-zyf-username]').forEach(function (zyf_el) {
            zyf_el.textContent = zyf_logged ? (zyf_user.nickname || zyf_user.username) : '';
        });
    }

    function zyf_bindLogout() {
        document.querySelectorAll('[data-zyf-logout]').forEach(function (zyf_btn) {
            if (zyf_btn.dataset.zyfBound === '1') {
                return;
            }
            zyf_btn.dataset.zyfBound = '1';
            zyf_btn.addEventListener('click', function () {
                zyf_clearSession();
                window.location.href = 'index.html';
            });
        });
    }

    function zyf_requireLogin(zyf_redirect) {
        if (zyf_getToken() && zyf_getUser()) {
            return true;
        }
        var zyf_target = zyf_redirect || (window.location.pathname.split('/').pop() + window.location.search);
        window.location.replace('login.html?returnUrl=' + encodeURIComponent(zyf_target));
        return false;
    }

    window.zyfApi = {
        base: zyf_apiBase,
        request: zyf_request,
        getToken: zyf_getToken,
        getUser: zyf_getUser,
        setSession: zyf_setSession,
        clearSession: zyf_clearSession,
        updateAuthArea: zyf_updateAuthArea,
        requireLogin: zyf_requireLogin,
        escape: zyf_escape,
        formatNumber: zyf_formatNumber,
        stars: zyf_stars,
        queryParam: zyf_queryParam
    };

    document.addEventListener('DOMContentLoaded', function () {
        zyf_updateAuthArea();
        zyf_bindLogout();
    });
})();
