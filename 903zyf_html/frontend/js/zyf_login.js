/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：登录页脚本，调用登录接口保存 JWT 登录态，并支持演示账号填充与安全跳转
 */
(function () {
    'use strict';

    function zyf_showMsg(zyf_text, zyf_ok) {
        var zyf_msg = document.getElementById('zyf_login_msg');
        zyf_msg.textContent = zyf_text;
        zyf_msg.className = 'zyf_msg zyf_msg_show ' + (zyf_ok ? 'zyf_msg_ok' : 'zyf_msg_error');
    }

    function zyf_safeRedirect() {
        var zyf_target = zyfApi.queryParam('returnUrl');
        if (zyf_target) {
            if (/^[a-z][a-z0-9+.-]*:/i.test(zyf_target) || zyf_target.indexOf('//') === 0) {
                return 'profile.html';
            }
            return zyf_target;
        }
        var zyf_user = zyfApi.getUser();
        return zyf_user && zyf_user.role === 'admin' ? 'admin.html' : 'profile.html';
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.getElementById('zyf_fill_demo').addEventListener('click', function () {
            document.getElementById('zyf_login_username').value = 'demo';
            document.getElementById('zyf_login_password').value = '123456';
            zyf_showMsg('已填入演示账号，点击登录即可', true);
        });

        document.getElementById('zyf_fill_admin').addEventListener('click', function () {
            document.getElementById('zyf_login_username').value = 'zhangyaofu';
            document.getElementById('zyf_login_password').value = '123456';
            zyf_showMsg('已填入管理员账号，登录后进入后台', true);
        });

        document.getElementById('zyf_login_form').addEventListener('submit', async function (zyf_event) {
            zyf_event.preventDefault();
            var zyf_username = document.getElementById('zyf_login_username').value.trim();
            var zyf_password = document.getElementById('zyf_login_password').value;
            var zyf_submit = document.getElementById('zyf_login_submit');

            if (!zyf_username || !zyf_password) {
                zyf_showMsg('请输入用户名和密码', false);
                return;
            }

            zyf_submit.disabled = true;
            zyf_submit.textContent = '登录中…';
            try {
                var zyf_data = await zyfApi.request('/auth/login', {
                    method: 'POST',
                    body: { username: zyf_username, password: zyf_password }
                });
                zyfApi.setSession(zyf_data.token, zyf_data.user);
                zyf_showMsg('登录成功，正在跳转…', true);
                window.setTimeout(function () {
                    window.location.href = zyf_safeRedirect();
                }, 500);
            } catch (zyf_error) {
                console.error('[zyf] 登录失败：', zyf_error);
                zyf_showMsg(zyf_error.message, false);
                zyf_submit.disabled = false;
                zyf_submit.textContent = '登录';
            }
        });
    });
})();
