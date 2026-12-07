/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 功能：数据库连接页交互，读取默认凭据、提交连接请求并展示成功/失败提示
 */
(function () {
    'use strict';

    var zyf_form = document.getElementById('zyf_db_form');
    var zyf_userInput = document.getElementById('zyf_db_user');
    var zyf_passwordInput = document.getElementById('zyf_db_password');
    var zyf_hostText = document.getElementById('zyf_db_host');
    var zyf_submit = document.getElementById('zyf_db_submit');
    var zyf_result = document.getElementById('zyf_db_result');
    var zyf_resultText = document.getElementById('zyf_db_result_text');
    var zyf_resultIcon = document.getElementById('zyf_db_result_icon');
    var zyf_resultMsg = document.getElementById('zyf_db_result_msg');
    var zyf_resultMeta = document.getElementById('zyf_db_result_meta');
    var zyf_passwordToggle = document.getElementById('zyf_db_toggle');
    var zyf_loading = false;

    if (zyf_passwordToggle && zyf_passwordInput) {
        zyf_passwordToggle.addEventListener('click', function () {
            var zyf_showPassword = zyf_passwordInput.type === 'password';

            zyf_passwordInput.type = zyf_showPassword ? 'text' : 'password';
            zyf_passwordToggle.classList.toggle('zyf_db_toggle_on', zyf_showPassword);
            zyf_passwordToggle.setAttribute('aria-pressed', zyf_showPassword ? 'true' : 'false');
            zyf_passwordToggle.setAttribute('aria-label', zyf_showPassword ? '隐藏密码' : '显示密码');
        });
    }

    function zyf_fillDefaults() {
        fetch('/api/database/defaults')
            .then(function (zyf_response) {
                return zyf_response.json();
            })
            .then(function (zyf_payload) {
                console.log('[zyf] 数据库默认配置：', {
                    code: zyf_payload.code,
                    msg: zyf_payload.msg,
                    data: zyf_payload.data ? {
                        user: zyf_payload.data.user,
                        host: zyf_payload.data.host,
                        port: zyf_payload.data.port
                    } : null
                });

                if (zyf_payload.code !== 0 || !zyf_payload.data) {
                    zyf_passwordInput.placeholder = '请输入数据库密码';
                    return;
                }

                if (zyf_payload.data.user) {
                    zyf_userInput.value = zyf_payload.data.user;
                }

                if (zyf_payload.data.password) {
                    zyf_passwordInput.value = zyf_payload.data.password;
                    zyf_passwordInput.placeholder = '请输入数据库密码';
                } else {
                    zyf_passwordInput.placeholder = '请输入数据库密码';
                }

                if (zyf_payload.data.host) {
                    zyf_hostText.textContent = zyf_payload.data.host + ':' + zyf_payload.data.port;
                }
            })
            .catch(function (zyf_error) {
                console.error('[zyf] 获取默认数据库配置失败：', zyf_error);
                zyf_passwordInput.placeholder = '请输入数据库密码';
            });
    }

    function zyf_setLoading(zyf_state) {
        zyf_loading = zyf_state;
        zyf_submit.disabled = zyf_state;
        zyf_submit.querySelector('.zyf_db_submit_text').textContent = zyf_state ? '连接中…' : '连接数据库';
    }

    function zyf_showResult(zyf_type, zyf_title, zyf_message, zyf_metaList) {
        zyf_result.hidden = false;
        zyf_result.className = 'zyf_db_result zyf_db_result_' + zyf_type;
        if (zyf_resultText) {
            zyf_resultText.textContent = zyf_title;
        }
        if (zyf_resultIcon) {
            zyf_resultIcon.className = 'zyf_db_result_icon zyf_icon_extra ' +
                (zyf_type === 'success' ? 'zyf_icon_check' : 'zyf_icon_error');
        }
        zyf_resultMsg.textContent = zyf_message;
        zyf_resultMeta.innerHTML = '';

        (zyf_metaList || []).forEach(function (zyf_item) {
            var zyf_dt = document.createElement('dt');
            var zyf_dd = document.createElement('dd');
            zyf_dt.textContent = zyf_item.label;
            zyf_dd.textContent = String(zyf_item.value);
            zyf_resultMeta.appendChild(zyf_dt);
            zyf_resultMeta.appendChild(zyf_dd);
        });
    }

    function zyf_handleSubmit(zyf_event) {
        zyf_event.preventDefault();

        if (zyf_loading) {
            return;
        }

        var zyf_user = zyf_userInput.value.trim();
        var zyf_password = zyf_passwordInput.value;

        if (!zyf_user || !zyf_password) {
            console.error('[zyf] 数据库连接失败：用户名或密码为空');
            zyf_showResult('error', '连接失败', '用户名和密码不能为空，请补全后重试。');
            return;
        }

        zyf_setLoading(true);
        zyf_result.hidden = true;

        fetch('/api/database/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user: zyf_user, password: zyf_password })
        })
            .then(function (zyf_response) {
                return zyf_response.json();
            })
            .then(function (zyf_payload) {
                if (zyf_payload.code === 0) {
                    console.log('[zyf] 数据库连接成功：', zyf_payload);
                    zyf_showResult('success', '连接成功', zyf_payload.msg, [
                        { label: 'MySQL 版本', value: zyf_payload.data.version },
                        { label: '连接 ID', value: zyf_payload.data.connectionId },
                        { label: '耗时', value: zyf_payload.data.cost + ' ms' }
                    ]);
                } else {
                    console.error('[zyf] 数据库连接失败：', zyf_payload);
                    zyf_showResult(
                        'error',
                        '连接失败',
                        zyf_payload.msg,
                        zyf_payload.data && zyf_payload.data.errorCode
                            ? [{ label: '错误码', value: zyf_payload.data.errorCode }]
                            : []
                    );
                }
            })
            .catch(function (zyf_error) {
                console.error('[zyf] 数据库连接请求异常：', zyf_error);
                zyf_showResult('error', '连接失败', '无法访问后端服务，请确认服务已启动（端口 9903）。');
            })
            .then(function () {
                zyf_setLoading(false);
            });
    }

    if (zyf_form) {
        zyf_form.addEventListener('submit', zyf_handleSubmit);
        zyf_fillDefaults();
    }
})();
