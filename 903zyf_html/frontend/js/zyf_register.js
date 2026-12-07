/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：注册页脚本，校验表单并调用注册接口，成功后保存登录态并跳转个人中心
 */
(function () {
    'use strict';

    function zyf_showMsg(zyf_text, zyf_ok) {
        var zyf_msg = document.getElementById('zyf_register_msg');
        zyf_msg.textContent = zyf_text;
        zyf_msg.className = 'zyf_msg zyf_msg_show ' + (zyf_ok ? 'zyf_msg_ok' : 'zyf_msg_error');
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.getElementById('zyf_register_form').addEventListener('submit', async function (zyf_event) {
            zyf_event.preventDefault();

            var zyf_username = document.getElementById('zyf_reg_username').value.trim();
            var zyf_nickname = document.getElementById('zyf_reg_nickname').value.trim();
            var zyf_password = document.getElementById('zyf_reg_password').value;
            var zyf_confirm = document.getElementById('zyf_reg_confirm').value;
            var zyf_city = document.getElementById('zyf_reg_city').value.trim();
            var zyf_house = document.getElementById('zyf_reg_house').value;
            var zyf_submit = document.getElementById('zyf_register_submit');

            if (!/^[A-Za-z0-9_]{3,20}$/.test(zyf_username)) {
                zyf_showMsg('用户名需为 3-20 位字母、数字或下划线', false);
                return;
            }
            if (zyf_nickname.length < 1 || zyf_nickname.length > 20) {
                zyf_showMsg('昵称长度需为 1-20 个字符', false);
                return;
            }
            if (zyf_password.length < 6 || zyf_password.length > 32) {
                zyf_showMsg('密码长度需为 6-32 位', false);
                return;
            }
            if (zyf_password !== zyf_confirm) {
                zyf_showMsg('两次输入的密码不一致', false);
                return;
            }

            zyf_submit.disabled = true;
            zyf_submit.textContent = '注册中…';
            try {
                var zyf_data = await zyfApi.request('/auth/register', {
                    method: 'POST',
                    body: {
                        username: zyf_username,
                        nickname: zyf_nickname,
                        password: zyf_password,
                        city: zyf_city || '杭州',
                        houseType: zyf_house
                    }
                });
                zyfApi.setSession(zyf_data.token, zyf_data.user);
                zyf_showMsg('注册成功，正在进入个人中心…', true);
                window.setTimeout(function () {
                    window.location.href = 'profile.html';
                }, 600);
            } catch (zyf_error) {
                console.error('[zyf] 注册失败：', zyf_error);
                zyf_showMsg(zyf_error.message, false);
                zyf_submit.disabled = false;
                zyf_submit.textContent = '注册并登录';
            }
        });
    });
})();
