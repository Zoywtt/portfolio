/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-26 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：AI 聊天页逻辑。浏览器只与 Supabase 通信，大模型调用与密钥全部在 Edge Function 内完成。
 */
(function () {
  'use strict';

  const zyf_cfg = {
    zyf_supabase_url: 'https://iohewpciwjokgiscicvq.supabase.co',
    zyf_anon_key:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvaGV3cGNpd2pva2dpc2NpY3ZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MTQ4NTQsImV4cCI6MjExMDk5MDg1NH0.HTwGnnKZZMZI8dJf365StFe3oLiMfsj2CPDw-6j5jsM',
    zyf_store_key: 'zyf_chat_auth_v1'
  };

  zyf_cfg.zyf_function_url = `${zyf_cfg.zyf_supabase_url}/functions/v1/zyf_ai_chat`;
  zyf_cfg.zyf_rest_url = `${zyf_cfg.zyf_supabase_url}/rest/v1`;
  zyf_cfg.zyf_auth_url = `${zyf_cfg.zyf_supabase_url}/auth/v1`;

  const zyf_dom = {
    zyf_session_list: document.getElementById('zyf_session_list'),
    zyf_user_badge: document.getElementById('zyf_user_badge'),
    zyf_new_chat: document.getElementById('zyf_new_chat'),
    zyf_chat_title: document.getElementById('zyf_chat_title'),
    zyf_chat_meta: document.getElementById('zyf_chat_meta'),
    zyf_chat_messages: document.getElementById('zyf_chat_messages'),
    zyf_chat_tip: document.getElementById('zyf_chat_tip'),
    zyf_chat_form: document.getElementById('zyf_chat_form'),
    zyf_chat_input: document.getElementById('zyf_chat_input'),
    zyf_chat_send: document.getElementById('zyf_chat_send')
  };

  const zyf_state = {
    zyf_session_id: '',
    zyf_sessions: [],
    zyf_busy: false,
    zyf_auth: null
  };

  /* ============ 通用工具 ============ */

  function zyf_formatTime(zyf_value) {
    if (!zyf_value) return '';
    const zyf_date = new Date(zyf_value);
    if (Number.isNaN(zyf_date.getTime())) return '';
    const zyf_pad = (zyf_num) => String(zyf_num).padStart(2, '0');
    return `${zyf_date.getMonth() + 1}-${zyf_pad(zyf_date.getDate())} ${zyf_pad(zyf_date.getHours())}:${zyf_pad(zyf_date.getMinutes())}`;
  }

  function zyf_showTip(zyf_msg, zyf_is_error) {
    zyf_dom.zyf_chat_tip.hidden = false;
    zyf_dom.zyf_chat_tip.textContent = zyf_msg;
    zyf_dom.zyf_chat_tip.classList.toggle('zyf_tip_error', Boolean(zyf_is_error));
  }

  function zyf_hideTip() {
    zyf_dom.zyf_chat_tip.hidden = true;
    zyf_dom.zyf_chat_tip.textContent = '';
  }

  function zyf_setBusy(zyf_busy) {
    zyf_state.zyf_busy = zyf_busy;
    zyf_dom.zyf_chat_send.disabled = zyf_busy;
    zyf_dom.zyf_chat_send.textContent = zyf_busy ? '发送中…' : '发送';
  }

  /**
   * 把接口错误翻译成可读中文
   */
  function zyf_errorText(zyf_status, zyf_json) {
    const zyf_code = zyf_json && zyf_json.code;
    const zyf_msg = zyf_json && zyf_json.msg;
    if (zyf_code === 42901 || zyf_status === 429) return '请求过于频繁或模型额度不足，请稍后再试。';
    if (zyf_code === 40101) return '模型密钥无效或已失效，请联系管理员更新服务端 LLM_API_KEY。';
    if (zyf_code === 50401 || zyf_status === 504) return '模型响应超时，请稍后重试。';
    if (zyf_status === 401) return '登录状态已失效，请刷新页面重新初始化访客身份。';
    if (zyf_code === 50003) return '服务端尚未配置模型密钥，请联系管理员。';
    if (zyf_msg) return zyf_msg;
    if (zyf_status >= 500) return `服务端异常（HTTP ${zyf_status}），请稍后重试。`;
    return `请求失败（HTTP ${zyf_status}）`;
  }

  /**
   * 统一请求：网络抖动时自动重试一次，并返回 { zyf_res, zyf_json }
   */
  async function zyf_requestJson(zyf_url, zyf_options, zyf_retry_times) {
    const zyf_tries = zyf_retry_times === undefined ? 1 : zyf_retry_times;
    for (let zyf_i = 0; zyf_i <= zyf_tries; zyf_i += 1) {
      try {
        const zyf_res = await fetch(zyf_url, zyf_options);
        const zyf_json = await zyf_res.json().catch(() => null);
        return { zyf_res: zyf_res, zyf_json: zyf_json };
      } catch (zyf_err) {
        console.error('[zyf903] 请求异常：', zyf_url, zyf_err.message);
        if (zyf_i < zyf_tries) {
          await new Promise(function (zyf_done) {
            setTimeout(zyf_done, 800);
          });
        }
      }
    }
    throw new Error('网络连接失败，暂时无法访问 Supabase，请检查网络后重试。');
  }

  /* ============ 访客身份 ============ */

  function zyf_readAuth() {
    try {
      const zyf_raw = localStorage.getItem(zyf_cfg.zyf_store_key);
      return zyf_raw ? JSON.parse(zyf_raw) : null;
    } catch (zyf_err) {
      console.error('[zyf903] 读取本地登录信息失败：', zyf_err);
      return null;
    }
  }

  function zyf_saveAuth(zyf_auth) {
    zyf_state.zyf_auth = zyf_auth;
    try {
      localStorage.setItem(zyf_cfg.zyf_store_key, JSON.stringify(zyf_auth));
    } catch (zyf_err) {
      console.error('[zyf903] 保存本地登录信息失败：', zyf_err);
    }
  }

  function zyf_clearAuth() {
    zyf_state.zyf_auth = null;
    try {
      localStorage.removeItem(zyf_cfg.zyf_store_key);
    } catch (zyf_err) {
      console.error('[zyf903] 清除本地登录信息失败：', zyf_err);
    }
  }

  async function zyf_guestLogin() {
    console.log('[zyf903] 正在申请访客身份：', zyf_cfg.zyf_function_url);
    const zyf_call = await zyf_requestJson(zyf_cfg.zyf_function_url, {
      method: 'POST',
      headers: {
        apikey: zyf_cfg.zyf_anon_key,
        Authorization: `Bearer ${zyf_cfg.zyf_anon_key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ zyf_action: 'guest_login' })
    });
    const zyf_res = zyf_call.zyf_res;
    const zyf_json = zyf_call.zyf_json;
    console.log('[zyf903] 访客身份接口返回：', zyf_json);

    if (!zyf_res.ok || zyf_json.code !== 0) {
      throw new Error(zyf_errorText(zyf_res.status, zyf_json));
    }

    const zyf_auth = {
      zyf_access_token: zyf_json.data.zyf_access_token,
      zyf_refresh_token: zyf_json.data.zyf_refresh_token,
      zyf_user_id: zyf_json.data.zyf_user_id,
      zyf_expires_at: Date.now() + Number(zyf_json.data.zyf_expires_in || 3600) * 1000
    };
    zyf_saveAuth(zyf_auth);
    return zyf_auth;
  }

  async function zyf_refreshAuth(zyf_auth) {
    const zyf_call = await zyf_requestJson(`${zyf_cfg.zyf_auth_url}/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: zyf_cfg.zyf_anon_key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: zyf_auth.zyf_refresh_token })
    });
    const zyf_res = zyf_call.zyf_res;
    const zyf_json = zyf_call.zyf_json;
    if (!zyf_res.ok || !zyf_json.access_token) {
      throw new Error('刷新登录状态失败');
    }
    const zyf_next = {
      zyf_access_token: zyf_json.access_token,
      zyf_refresh_token: zyf_json.refresh_token,
      zyf_user_id: zyf_json.user ? zyf_json.user.id : zyf_auth.zyf_user_id,
      zyf_expires_at: Date.now() + Number(zyf_json.expires_in || 3600) * 1000
    };
    zyf_saveAuth(zyf_next);
    return zyf_next;
  }

  async function zyf_ensureAuth() {
    let zyf_auth = zyf_state.zyf_auth || zyf_readAuth();

    if (!zyf_auth || !zyf_auth.zyf_access_token) {
      return await zyf_guestLogin();
    }

    if (zyf_auth.zyf_expires_at && Date.now() > zyf_auth.zyf_expires_at - 60000) {
      try {
        return await zyf_refreshAuth(zyf_auth);
      } catch (zyf_err) {
        console.error('[zyf903] 刷新登录状态失败，重新申请访客身份：', zyf_err.message);
        zyf_clearAuth();
        return await zyf_guestLogin();
      }
    }

    zyf_state.zyf_auth = zyf_auth;
    return zyf_auth;
  }

  function zyf_userHeaders(zyf_auth) {
    return {
      apikey: zyf_cfg.zyf_anon_key,
      Authorization: `Bearer ${zyf_auth.zyf_access_token}`,
      Accept: 'application/json'
    };
  }

  /* ============ 渲染 ============ */

  function zyf_showWelcome() {
    zyf_dom.zyf_chat_messages.textContent = '';
    const zyf_box = document.createElement('div');
    zyf_box.className = 'zyf_chat_welcome';

    const zyf_title = document.createElement('strong');
    zyf_title.textContent = '你好，我是 zyf903 AI 助手';

    const zyf_line = document.createElement('span');
    zyf_line.textContent = '可以问我 AI 行业动态、技术概念或新闻背景。对话会保存到 Supabase，刷新页面后仍然可见。';

    zyf_box.appendChild(zyf_title);
    zyf_box.appendChild(zyf_line);
    zyf_dom.zyf_chat_messages.appendChild(zyf_box);
  }

  function zyf_createMessage(zyf_role, zyf_content, zyf_is_error) {
    const zyf_wrap = document.createElement('div');
    zyf_wrap.className = `zyf_msg ${zyf_role === 'user' ? 'zyf_msg_user' : 'zyf_msg_ai'}`;
    if (zyf_is_error) zyf_wrap.classList.add('zyf_msg_error');

    const zyf_label = document.createElement('span');
    zyf_label.className = 'zyf_msg_role';
    zyf_label.textContent = zyf_role === 'user' ? 'YOU' : zyf_is_error ? 'ERROR' : 'AI';

    const zyf_text = document.createElement('div');
    zyf_text.className = 'zyf_msg_text';
    zyf_text.textContent = zyf_content;

    zyf_wrap.appendChild(zyf_label);
    zyf_wrap.appendChild(zyf_text);
    return zyf_wrap;
  }

  function zyf_appendMessage(zyf_role, zyf_content, zyf_is_error) {
    const zyf_welcome = zyf_dom.zyf_chat_messages.querySelector('.zyf_chat_welcome');
    if (zyf_welcome) zyf_welcome.remove();
    const zyf_node = zyf_createMessage(zyf_role, zyf_content, zyf_is_error);
    zyf_dom.zyf_chat_messages.appendChild(zyf_node);
    zyf_dom.zyf_chat_messages.scrollTop = zyf_dom.zyf_chat_messages.scrollHeight;
    return zyf_node;
  }

  function zyf_appendTyping() {
    const zyf_wrap = document.createElement('div');
    zyf_wrap.className = 'zyf_msg zyf_msg_ai';
    const zyf_label = document.createElement('span');
    zyf_label.className = 'zyf_msg_role';
    zyf_label.textContent = 'AI';
    const zyf_text = document.createElement('div');
    zyf_text.className = 'zyf_msg_text zyf_typing';
    for (let zyf_i = 0; zyf_i < 3; zyf_i += 1) {
      zyf_text.appendChild(document.createElement('span'));
    }
    zyf_wrap.appendChild(zyf_label);
    zyf_wrap.appendChild(zyf_text);
    zyf_dom.zyf_chat_messages.appendChild(zyf_wrap);
    zyf_dom.zyf_chat_messages.scrollTop = zyf_dom.zyf_chat_messages.scrollHeight;
    return zyf_wrap;
  }

  function zyf_renderSessions() {
    zyf_dom.zyf_session_list.textContent = '';

    if (!zyf_state.zyf_sessions.length) {
      const zyf_empty = document.createElement('div');
      zyf_empty.className = 'zyf_chat_empty';
      zyf_empty.textContent = '还没有历史会话，发送第一条消息即可创建。';
      zyf_dom.zyf_session_list.appendChild(zyf_empty);
      return;
    }

    zyf_state.zyf_sessions.forEach(function (zyf_item) {
      const zyf_btn = document.createElement('button');
      zyf_btn.type = 'button';
      zyf_btn.className = 'zyf_chat_session';
      if (zyf_item.zyf_id === zyf_state.zyf_session_id) {
        zyf_btn.classList.add('zyf_active');
      }
      zyf_btn.textContent = zyf_item.zyf_title || '未命名会话';

      const zyf_time = document.createElement('span');
      zyf_time.className = 'zyf_chat_session_time';
      zyf_time.textContent = zyf_formatTime(zyf_item.zyf_updated_at);
      zyf_btn.appendChild(zyf_time);

      zyf_btn.addEventListener('click', function () {
        zyf_openSession(zyf_item.zyf_id);
      });

      zyf_dom.zyf_session_list.appendChild(zyf_btn);
    });
  }

  /* ============ 数据操作 ============ */

  async function zyf_loadSessions() {
    const zyf_auth = await zyf_ensureAuth();
    const zyf_call = await zyf_requestJson(
      `${zyf_cfg.zyf_rest_url}/zyf_chat_sessions?select=zyf_id,zyf_title,zyf_updated_at,zyf_model&order=zyf_updated_at.desc&limit=50`,
      { headers: zyf_userHeaders(zyf_auth) }
    );
    const zyf_res = zyf_call.zyf_res;
    const zyf_json = zyf_call.zyf_json;
    console.log('[zyf903] 会话列表接口返回：', zyf_json);

    if (!zyf_res.ok) {
      throw new Error(zyf_errorText(zyf_res.status, zyf_json));
    }

    zyf_state.zyf_sessions = Array.isArray(zyf_json) ? zyf_json : [];
    zyf_renderSessions();
    return zyf_state.zyf_sessions;
  }

  async function zyf_openSession(zyf_session_id) {
    const zyf_auth = await zyf_ensureAuth();
    const zyf_call = await zyf_requestJson(
      `${zyf_cfg.zyf_rest_url}/zyf_chat_messages?select=zyf_role,zyf_content,zyf_created_at,zyf_model&zyf_session_id=eq.${encodeURIComponent(zyf_session_id)}&order=zyf_created_at.asc&limit=200`,
      { headers: zyf_userHeaders(zyf_auth) }
    );
    const zyf_res = zyf_call.zyf_res;
    const zyf_json = zyf_call.zyf_json;
    console.log('[zyf903] 会话消息接口返回：', zyf_json);

    if (!zyf_res.ok) {
      throw new Error(zyf_errorText(zyf_res.status, zyf_json));
    }

    zyf_state.zyf_session_id = zyf_session_id;
    zyf_dom.zyf_chat_messages.textContent = '';

    const zyf_rows = Array.isArray(zyf_json) ? zyf_json : [];
    if (!zyf_rows.length) {
      zyf_showWelcome();
    } else {
      zyf_rows.forEach(function (zyf_item) {
        zyf_appendMessage(zyf_item.zyf_role, zyf_item.zyf_content, false);
      });
      const zyf_last_model = zyf_rows[zyf_rows.length - 1].zyf_model;
      if (zyf_last_model) {
        zyf_dom.zyf_chat_meta.textContent = `模型 · ${zyf_last_model}`;
      }
    }

    const zyf_current = zyf_state.zyf_sessions.find(function (zyf_item) {
      return zyf_item.zyf_id === zyf_session_id;
    });
    zyf_dom.zyf_chat_title.textContent = zyf_current ? zyf_current.zyf_title || '历史对话' : '历史对话';

    zyf_renderSessions();
    zyf_dom.zyf_chat_messages.scrollTop = zyf_dom.zyf_chat_messages.scrollHeight;
  }

  function zyf_newChat() {
    zyf_state.zyf_session_id = '';
    zyf_dom.zyf_chat_title.textContent = '新的对话';
    zyf_dom.zyf_chat_meta.textContent = '模型 · deepseek-ai/DeepSeek-V4-Flash';
    zyf_hideTip();
    zyf_showWelcome();
    zyf_renderSessions();
    zyf_dom.zyf_chat_input.focus();
  }

  async function zyf_sendMessage() {
    const zyf_content = zyf_dom.zyf_chat_input.value.trim();
    if (!zyf_content || zyf_state.zyf_busy) return;

    zyf_hideTip();
    zyf_setBusy(true);
    zyf_dom.zyf_chat_input.value = '';
    zyf_appendMessage('user', zyf_content, false);
    const zyf_typing = zyf_appendTyping();

    try {
      const zyf_auth = await zyf_ensureAuth();
      const zyf_call = await zyf_requestJson(zyf_cfg.zyf_function_url, {
        method: 'POST',
        headers: {
          apikey: zyf_cfg.zyf_anon_key,
          Authorization: `Bearer ${zyf_auth.zyf_access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          zyf_content: zyf_content,
          zyf_session_id: zyf_state.zyf_session_id
        })
      });
      const zyf_res = zyf_call.zyf_res;
      const zyf_json = zyf_call.zyf_json;
      console.log('[zyf903] 聊天接口返回：', zyf_json);

      zyf_typing.remove();

      if (!zyf_res.ok || zyf_json.code !== 0) {
        throw new Error(zyf_errorText(zyf_res.status, zyf_json));
      }

      const zyf_reply = zyf_json.data.zyf_reply_message;
      zyf_state.zyf_session_id = zyf_json.data.zyf_session_id;
      zyf_appendMessage('assistant', zyf_reply.zyf_content, false);

      if (zyf_json.data.zyf_model) {
        zyf_dom.zyf_chat_meta.textContent = `模型 · ${zyf_json.data.zyf_model}`;
      }

      const zyf_sessions = await zyf_loadSessions();
      const zyf_current = zyf_sessions.find(function (zyf_item) {
        return zyf_item.zyf_id === zyf_state.zyf_session_id;
      });
      if (zyf_current) {
        zyf_dom.zyf_chat_title.textContent = zyf_current.zyf_title || '当前对话';
      }
    } catch (zyf_err) {
      zyf_typing.remove();
      console.error('[zyf903] 发送消息失败：', zyf_err.message);
      zyf_showTip(zyf_err.message, true);
      zyf_appendMessage('assistant', `发送失败：${zyf_err.message}`, true);
      if (zyf_err.message.indexOf('登录状态已失效') !== -1) {
        zyf_clearAuth();
      }
    } finally {
      zyf_setBusy(false);
      zyf_dom.zyf_chat_input.focus();
    }
  }

  /* ============ 事件绑定与启动 ============ */

  zyf_dom.zyf_chat_form.addEventListener('submit', function (zyf_event) {
    zyf_event.preventDefault();
    zyf_sendMessage();
  });

  zyf_dom.zyf_new_chat.addEventListener('click', zyf_newChat);

  zyf_dom.zyf_chat_input.addEventListener('keydown', function (zyf_event) {
    if (zyf_event.key === 'Enter' && !zyf_event.shiftKey) {
      zyf_event.preventDefault();
      zyf_sendMessage();
    }
  });

  async function zyf_boot() {
    try {
      const zyf_auth = await zyf_ensureAuth();
      const zyf_short_id = String(zyf_auth.zyf_user_id || '').slice(0, 8);
      zyf_dom.zyf_user_badge.textContent = `访客身份 · ${zyf_short_id}…（仅本机可见）`;

      const zyf_sessions = await zyf_loadSessions();
      if (zyf_sessions.length) {
        await zyf_openSession(zyf_sessions[0].zyf_id);
      } else {
        zyf_showWelcome();
      }
    } catch (zyf_err) {
      console.error('[zyf903] 聊天页初始化失败：', zyf_err.message);
      zyf_dom.zyf_user_badge.textContent = '访客身份：初始化失败';
      zyf_showTip(`聊天页初始化失败：${zyf_err.message}`, true);
      zyf_showWelcome();
    }
  }

  zyf_boot();
})();
