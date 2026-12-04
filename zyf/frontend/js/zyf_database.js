/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：数据库连接测试页交互，提交账号密码并展示连接结果
 */
(function () {
  'use strict';

  const zyf_dom = {
    zyf_form: document.getElementById('zyf_db_form'),
    zyf_username: document.getElementById('zyf_username'),
    zyf_password: document.getElementById('zyf_password'),
    zyf_submit: document.getElementById('zyf_db_submit'),
    zyf_reset: document.getElementById('zyf_db_reset'),
    zyf_result: document.getElementById('zyf_result'),
    zyf_result_icon: document.getElementById('zyf_result_icon'),
    zyf_result_title: document.getElementById('zyf_result_title'),
    zyf_result_desc: document.getElementById('zyf_result_desc'),
    zyf_result_detail: document.getElementById('zyf_result_detail')
  };

  const zyf_config = {
    zyf_api_url: '/api/zyf_db/test'
  };

  const zyf_is_file = window.location.protocol === 'file:';

  /**
   * 切换结果面板状态
   * @param {'idle'|'loading'|'success'|'error'} zyf_state 状态
   * @param {{ zyf_title?: string, zyf_desc?: string, zyf_detail?: string, zyf_icon?: string }} zyf_text 文案
   */
  function zyf_setState(zyf_state, zyf_text = {}) {
    zyf_dom.zyf_result.classList.remove(
      'zyf_state_loading',
      'zyf_state_success',
      'zyf_state_error'
    );

    if (zyf_state !== 'idle') {
      zyf_dom.zyf_result.classList.add(`zyf_state_${zyf_state}`);
    }

    zyf_dom.zyf_result_icon.textContent = zyf_text.zyf_icon || '?';
    zyf_dom.zyf_result_title.textContent = zyf_text.zyf_title || '等待测试';
    zyf_dom.zyf_result_desc.textContent = zyf_text.zyf_desc || '';

    if (zyf_text.zyf_detail) {
      zyf_dom.zyf_result_detail.hidden = false;
      zyf_dom.zyf_result_detail.textContent = zyf_text.zyf_detail;
    } else {
      zyf_dom.zyf_result_detail.hidden = true;
      zyf_dom.zyf_result_detail.textContent = '';
    }
  }

  /**
   * 提交连接测试请求
   * @param {SubmitEvent} zyf_event 表单事件
   */
  async function zyf_testConnection(zyf_event) {
    zyf_event.preventDefault();

    const zyf_username = zyf_dom.zyf_username.value.trim();
    const zyf_password = zyf_dom.zyf_password.value;

    if (!zyf_username || !zyf_password) {
      zyf_setState('error', {
        zyf_icon: '!',
        zyf_title: '输入不完整',
        zyf_desc: '数据库用户名和密码都不能为空。'
      });
      console.error('[zyf903] 数据库连接测试：用户名或密码为空');
      return;
    }

    if (zyf_is_file) {
      zyf_setState('error', {
        zyf_icon: '!',
        zyf_title: '访问方式不正确',
        zyf_desc: '当前页面通过 file:// 直接打开，无法请求后端接口。请先启动后端服务，再访问 http://localhost:8903/database.html',
        zyf_detail: '提示：双击项目根目录的 启动后端.bat，或访问 http://localhost:8903/database.html'
      });
      console.error('[zyf903] 当前页面通过 file:// 直接打开，浏览器禁止跨协议请求后端接口');
      return;
    }

    zyf_setState('loading', {
      zyf_icon: '…',
      zyf_title: '正在连接',
      zyf_desc: '后端正在尝试与 MySQL 建立连接，请稍候...'
    });
    zyf_dom.zyf_submit.disabled = true;

    try {
      const zyf_response = await fetch(zyf_config.zyf_api_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zyf_username,
          zyf_password
        })
      });
      const zyf_json = await zyf_response.json();

      console.log('[zyf903] 数据库连接测试接口返回：', zyf_json);

      if (zyf_json.code === 0) {
        const zyf_data = zyf_json.data;
        zyf_setState('success', {
          zyf_icon: '✓',
          zyf_title: '连接成功',
          zyf_desc: zyf_json.msg,
          zyf_detail:
            `当前用户：${zyf_data.zyf_user}\n` +
            `目标数据库：${zyf_data.zyf_database}\n` +
            `MySQL 版本：${zyf_data.zyf_version}`
        });
      } else {
        zyf_setState('error', {
          zyf_icon: '×',
          zyf_title: '连接失败',
          zyf_desc: zyf_json.msg,
          zyf_detail: `错误信息：${zyf_json.msg}`
        });
        console.error('[zyf903] 数据库连接失败：', zyf_json.msg);
      }
    } catch (zyf_err) {
      zyf_setState('error', {
        zyf_icon: '×',
        zyf_title: '请求异常',
        zyf_desc: '无法访问后端接口，请确认后端服务已在 8903 端口启动。',
        zyf_detail: `异常信息：${zyf_err.message}`
      });
      console.error('[zyf903] 数据库连接测试请求异常：', zyf_err.message);
    } finally {
      zyf_dom.zyf_submit.disabled = false;
    }
  }

  /**
   * 恢复默认账号密码
   */
  function zyf_resetForm() {
    zyf_dom.zyf_username.value = 'root';
    zyf_dom.zyf_password.value = '20051126Zyf*';
    zyf_setState('idle', {
      zyf_icon: '?',
      zyf_title: '等待测试',
      zyf_desc: '填写用户名与密码后点击“测试连接”。'
    });
  }

  zyf_dom.zyf_form.addEventListener('submit', zyf_testConnection);
  zyf_dom.zyf_reset.addEventListener('click', zyf_resetForm);
})();
