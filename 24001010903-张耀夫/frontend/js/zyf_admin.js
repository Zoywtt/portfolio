/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 * 功能：后台管理脚本，负责管理员鉴权、仪表盘图表、三实体 CRUD、搜索分页与自定义确认弹窗
 */
(function () {
    'use strict';

    var zyf_admin_state = {
        tab: 'categories',
        page: 1,
        pageSize: 10,
        keyword: '',
        total: 0,
        list: [],
        editing: null,
        categories: [],
        charts: {}
    };

    var zyf_admin_confirm_state = {
        resolve: null,
        lastFocus: null
    };

    var zyf_admin_labels = {
        categories: '品类',
        reviews: '评价',
        users: '用户'
    };

    var zyf_admin_placeholders = {
        categories: '搜索品类名称、编码或说明',
        reviews: '搜索评价内容、用户昵称或品类名称',
        users: '搜索用户昵称、城市或用户 ID'
    };

    function zyf_admin_el(zyf_id) {
        return document.getElementById(zyf_id);
    }

    function zyf_admin_toast(zyf_text, zyf_error) {
        var zyf_box = zyf_admin_el('zyf_admin_toast');
        zyf_box.textContent = zyf_text;
        zyf_box.className = 'zyf_admin_toast zyf_show' + (zyf_error ? ' zyf_error' : '');
        window.clearTimeout(zyf_admin_state.toastTimer);
        zyf_admin_state.toastTimer = window.setTimeout(function () {
            zyf_box.className = 'zyf_admin_toast';
        }, 2600);
    }

    function zyf_admin_handleError(zyf_error) {
        console.error('[zyf] 后台操作失败：', zyf_error);
        zyf_admin_toast(zyf_error.message || '操作失败', true);
        if (!zyfApi.getToken()) {
            window.location.href = 'login.html?returnUrl=admin.html';
        }
    }

    function zyf_admin_number(zyf_value) {
        return zyfApi.formatNumber(zyf_value);
    }

    /* ============ 仪表盘 ============ */
    async function zyf_admin_loadDashboard() {
        try {
            var zyf_data = await zyfApi.request('/admin/dashboard');
            zyf_admin_el('zyf_admin_stat_categories').textContent = zyf_admin_number(zyf_data.stats.categories);
            zyf_admin_el('zyf_admin_stat_users').textContent = zyf_admin_number(zyf_data.stats.users);
            zyf_admin_el('zyf_admin_stat_reviews').textContent = zyf_admin_number(zyf_data.stats.reviews);
            zyf_admin_el('zyf_admin_stat_usage').textContent = zyf_admin_number(zyf_data.stats.usageRecords);
            zyf_admin_el('zyf_admin_stat_accounts').textContent = zyf_admin_number(zyf_data.stats.accounts);
            zyf_admin_el('zyf_admin_stat_rating').textContent = Number(zyf_data.stats.avgRating).toFixed(2);
            zyf_admin_renderCharts(zyf_data);
        } catch (zyf_error) {
            zyf_admin_handleError(zyf_error);
        }
    }

    function zyf_admin_renderCharts(zyf_data) {
        if (typeof window.echarts === 'undefined') {
            console.warn('[zyf] ECharts 未加载，跳过后台图表');
            return;
        }

        var zyf_categoryBox = zyf_admin_el('zyf_admin_category_chart');
        var zyf_trendBox = zyf_admin_el('zyf_admin_trend_chart');

        if (!zyf_admin_state.charts.category) {
            zyf_admin_state.charts.category = window.echarts.init(zyf_categoryBox);
        }
        if (!zyf_admin_state.charts.trend) {
            zyf_admin_state.charts.trend = window.echarts.init(zyf_trendBox);
        }

        zyf_admin_state.charts.category.setOption({
            tooltip: { trigger: 'axis', backgroundColor: '#161616', borderColor: '#3a3a3a', textStyle: { color: '#ececec' } },
            grid: { left: 8, right: 18, top: 24, bottom: 8, containLabel: true },
            xAxis: {
                type: 'category',
                data: zyf_data.categories.map(function (zyf_item) { return zyf_item.name; }),
                axisLine: { lineStyle: { color: '#3a3a3a' } },
                axisLabel: { color: '#8a8a8a', fontSize: 10, rotate: 28 }
            },
            yAxis: {
                type: 'value',
                axisLine: { show: false },
                axisLabel: { color: '#606060', fontSize: 10 },
                splitLine: { lineStyle: { color: '#242424' } }
            },
            series: [{
                type: 'bar',
                name: '使用次数',
                data: zyf_data.categories.map(function (zyf_item) { return zyf_item.times; }),
                barWidth: 14,
                itemStyle: { color: '#ff5722', borderRadius: [2, 2, 0, 0] }
            }]
        });

        zyf_admin_state.charts.trend.setOption({
            tooltip: { trigger: 'axis', backgroundColor: '#161616', borderColor: '#3a3a3a', textStyle: { color: '#ececec' } },
            legend: { data: ['评价数', '平均评分'], textStyle: { color: '#8a8a8a', fontSize: 11 }, top: 0 },
            grid: { left: 8, right: 18, top: 36, bottom: 8, containLabel: true },
            xAxis: {
                type: 'category',
                data: zyf_data.monthly.map(function (zyf_item) { return zyf_item.month + '月'; }),
                axisLine: { lineStyle: { color: '#3a3a3a' } },
                axisLabel: { color: '#8a8a8a', fontSize: 10 }
            },
            yAxis: [{
                type: 'value',
                name: '评价数',
                nameTextStyle: { color: '#606060', fontSize: 10 },
                axisLabel: { color: '#606060', fontSize: 10 },
                splitLine: { lineStyle: { color: '#242424' } }
            }, {
                type: 'value',
                name: '评分',
                min: 0,
                max: 5,
                nameTextStyle: { color: '#606060', fontSize: 10 },
                axisLabel: { color: '#606060', fontSize: 10 },
                splitLine: { show: false }
            }],
            series: [{
                type: 'bar',
                name: '评价数',
                data: zyf_data.monthly.map(function (zyf_item) { return zyf_item.reviews; }),
                barWidth: 10,
                itemStyle: { color: 'rgba(255, 87, 34, 0.55)', borderRadius: [2, 2, 0, 0] }
            }, {
                type: 'line',
                name: '平均评分',
                yAxisIndex: 1,
                smooth: true,
                symbolSize: 5,
                data: zyf_data.monthly.map(function (zyf_item) { return zyf_item.avgRating; }),
                lineStyle: { color: '#4caf50', width: 2 },
                itemStyle: { color: '#4caf50' }
            }]
        });
    }

    /* ============ 列表 ============ */
    async function zyf_admin_loadTab() {
        var zyf_body = zyf_admin_el('zyf_admin_tbody');
        zyf_body.innerHTML = '<tr><td class="zyf_admin_empty">正在加载数据…</td></tr>';
        try {
            var zyf_query = '?page=' + zyf_admin_state.page + '&pageSize=' + zyf_admin_state.pageSize;
            if (zyf_admin_state.keyword) {
                zyf_query += '&keyword=' + encodeURIComponent(zyf_admin_state.keyword);
            }
            var zyf_data = await zyfApi.request('/admin/' + zyf_admin_state.tab + zyf_query);
            zyf_admin_state.list = zyf_data.list;
            zyf_admin_state.total = zyf_data.total;
            zyf_admin_renderTable();
        } catch (zyf_error) {
            zyf_body.innerHTML = '<tr><td class="zyf_admin_empty">数据加载失败，请点击刷新重试</td></tr>';
            zyf_admin_handleError(zyf_error);
        }
    }

    function zyf_admin_renderTable() {
        var zyf_thead = zyf_admin_el('zyf_admin_thead');
        var zyf_tbody = zyf_admin_el('zyf_admin_tbody');
        var zyf_list = zyf_admin_state.list;

        if (zyf_admin_state.tab === 'categories') {
            zyf_thead.innerHTML = '<tr><th>ID</th><th>编码</th><th>名称</th><th>上线月</th><th>使用次数</th><th>评价数</th><th>平均评分</th><th>操作</th></tr>';
            zyf_tbody.innerHTML = zyf_list.length ? zyf_list.map(function (zyf_row) {
                return '<tr>' +
                    '<td class="zyf_admin_id">#' + zyf_row.id + '</td>' +
                    '<td>' + zyfApi.escape(zyf_row.code) + '</td>' +
                    '<td class="zyf_admin_name">' + zyfApi.escape(zyf_row.name) + '</td>' +
                    '<td>' + zyf_row.launchMonth + ' 月</td>' +
                    '<td>' + zyf_admin_number(zyf_row.times) + '</td>' +
                    '<td>' + zyf_admin_number(zyf_row.reviews) + '</td>' +
                    '<td>' + Number(zyf_row.avgRating).toFixed(2) + '</td>' +
                    '<td>' + zyf_admin_actions(zyf_row.id) + '</td>' +
                    '</tr>';
            }).join('') : '<tr><td class="zyf_admin_empty" colspan="8">没有匹配的品类</td></tr>';
        } else if (zyf_admin_state.tab === 'reviews') {
            zyf_thead.innerHTML = '<tr><th>ID</th><th>用户</th><th>品类</th><th>评分</th><th>口碑</th><th>日期</th><th>内容</th><th>操作</th></tr>';
            zyf_tbody.innerHTML = zyf_list.length ? zyf_list.map(function (zyf_row) {
                return '<tr>' +
                    '<td class="zyf_admin_id">#' + zyf_row.id + '</td>' +
                    '<td class="zyf_admin_name">' + zyfApi.escape(zyf_row.user) + ' <span class="zyf_admin_id">#' + zyf_row.userId + '</span></td>' +
                    '<td>' + zyfApi.escape(zyf_row.category) + '</td>' +
                    '<td><span class="zyf_admin_stars">' + zyfApi.stars(zyf_row.rating) + '</span></td>' +
                    '<td>' + Number(zyf_row.reputation).toFixed(1) + '</td>' +
                    '<td class="zyf_admin_id">' + zyfApi.escape(zyf_row.date) + '</td>' +
                    '<td><span class="zyf_admin_content" title="' + zyfApi.escape(zyf_row.content) + '">' + zyfApi.escape(zyf_row.content) + '</span></td>' +
                    '<td>' + zyf_admin_actions(zyf_row.id) + '</td>' +
                    '</tr>';
            }).join('') : '<tr><td class="zyf_admin_empty" colspan="8">没有匹配的评价</td></tr>';
        } else {
            zyf_thead.innerHTML = '<tr><th>ID</th><th>昵称</th><th>城市</th><th>户型</th><th>注册日期</th><th>状态</th><th>评价数</th><th>账号</th><th>操作</th></tr>';
            zyf_tbody.innerHTML = zyf_list.length ? zyf_list.map(function (zyf_row) {
                var zyf_account = zyf_row.username
                    ? zyfApi.escape(zyf_row.username) + ' <span class="zyf_admin_badge ' + (zyf_row.role === 'admin' ? 'zyf_admin_badge_admin' : 'zyf_admin_badge_off') + '">' + zyfApi.escape(zyf_row.role) + '</span>'
                    : '<span class="zyf_admin_id">未绑定账号</span>';
                return '<tr>' +
                    '<td class="zyf_admin_id">#' + zyf_row.id + '</td>' +
                    '<td class="zyf_admin_name">' + zyfApi.escape(zyf_row.nickname) + '</td>' +
                    '<td>' + zyfApi.escape(zyf_row.city) + '</td>' +
                    '<td>' + zyfApi.escape(zyf_row.houseType) + '</td>' +
                    '<td class="zyf_admin_id">' + zyfApi.escape(zyf_row.registerDate) + '</td>' +
                    '<td><span class="zyf_admin_badge ' + (zyf_row.status === 1 ? 'zyf_admin_badge_ok' : 'zyf_admin_badge_off') + '">' + (zyf_row.status === 1 ? '正常' : '停用') + '</span></td>' +
                    '<td>' + zyf_admin_number(zyf_row.reviews) + '</td>' +
                    '<td>' + zyf_account + '</td>' +
                    '<td>' + zyf_admin_actions(zyf_row.id) + '</td>' +
                    '</tr>';
            }).join('') : '<tr><td class="zyf_admin_empty" colspan="9">没有匹配的用户</td></tr>';
        }

        var zyf_pages = Math.max(1, Math.ceil(zyf_admin_state.total / zyf_admin_state.pageSize));
        zyf_admin_el('zyf_admin_pager_info').textContent = '第 ' + zyf_admin_state.page + ' / ' + zyf_pages + ' 页 · 共 ' + zyf_admin_number(zyf_admin_state.total) + ' 条';
        zyf_admin_el('zyf_admin_prev').disabled = zyf_admin_state.page <= 1;
        zyf_admin_el('zyf_admin_next').disabled = zyf_admin_state.page >= zyf_pages;
    }

    function zyf_admin_actions(zyf_id) {
        return '<span class="zyf_admin_actions">' +
            '<button class="zyf_admin_action" type="button" data-zyf-action="edit" data-zyf-id="' + zyf_id + '">编辑</button>' +
            '<button class="zyf_admin_action zyf_admin_action_danger" type="button" data-zyf-action="delete" data-zyf-id="' + zyf_id + '">删除</button>' +
            '</span>';
    }

    /* ============ 搜索 / 分页 / Tab ============ */
    function zyf_admin_updateToolbar() {
        zyf_admin_el('zyf_admin_search').placeholder = zyf_admin_placeholders[zyf_admin_state.tab];
        zyf_admin_el('zyf_admin_add').textContent = '新增' + zyf_admin_labels[zyf_admin_state.tab];
    }

    function zyf_admin_switchTab(zyf_tab) {
        if (zyf_admin_state.tab === zyf_tab) {
            return;
        }
        zyf_admin_state.tab = zyf_tab;
        zyf_admin_state.page = 1;
        zyf_admin_state.keyword = '';
        zyf_admin_state.list = [];
        zyf_admin_el('zyf_admin_search').value = '';
        document.querySelectorAll('.zyf_admin_tab').forEach(function (zyf_btn) {
            var zyf_active = zyf_btn.dataset.zyfTab === zyf_tab;
            zyf_btn.classList.toggle('zyf_active', zyf_active);
            zyf_btn.setAttribute('aria-selected', zyf_active ? 'true' : 'false');
        });
        zyf_admin_updateToolbar();
        zyf_admin_loadTab();
    }

    /* ============ 弹窗表单 ============ */
    function zyf_admin_openModal(zyf_mode, zyf_row) {
        zyf_admin_state.editing = zyf_mode === 'edit' ? zyf_row : null;
        var zyf_title = (zyf_mode === 'edit' ? '编辑' : '新增') + zyf_admin_labels[zyf_admin_state.tab];
        zyf_admin_el('zyf_admin_modal_title').textContent = zyf_title;
        zyf_admin_el('zyf_admin_form_msg').className = 'zyf_msg';
        zyf_admin_el('zyf_admin_form_msg').textContent = '';
        zyf_admin_renderFields(zyf_row);
        zyf_admin_el('zyf_admin_modal').hidden = false;
        var zyf_first = document.querySelector('#zyf_admin_fields input, #zyf_admin_fields select, #zyf_admin_fields textarea');
        if (zyf_first) {
            zyf_first.focus();
        }
    }

    function zyf_admin_closeModal() {
        zyf_admin_el('zyf_admin_modal').hidden = true;
        zyf_admin_state.editing = null;
    }

    function zyf_admin_confirm(zyf_options) {
        var zyf_box = zyf_admin_el('zyf_admin_confirm');
        if (zyf_admin_confirm_state.resolve) {
            zyf_admin_confirm_state.resolve(false);
        }
        zyf_admin_confirm_state.lastFocus = document.activeElement;
        zyf_admin_el('zyf_admin_confirm_title').textContent = zyf_options.title || '确认操作';
        zyf_admin_el('zyf_admin_confirm_message').textContent = zyf_options.message || '';
        zyf_admin_el('zyf_admin_confirm_ok').textContent = zyf_options.confirmText || '确定';
        zyf_box.hidden = false;
        zyf_admin_el('zyf_admin_confirm_cancel').focus();
        return new Promise(function (zyf_resolve) {
            zyf_admin_confirm_state.resolve = zyf_resolve;
        });
    }

    function zyf_admin_closeConfirm(zyf_result) {
        var zyf_box = zyf_admin_el('zyf_admin_confirm');
        if (zyf_box.hidden) {
            return;
        }
        zyf_box.hidden = true;
        var zyf_resolve = zyf_admin_confirm_state.resolve;
        zyf_admin_confirm_state.resolve = null;
        var zyf_back = zyf_admin_confirm_state.lastFocus;
        zyf_admin_confirm_state.lastFocus = null;
        if (zyf_back && document.body.contains(zyf_back) && typeof zyf_back.focus === 'function') {
            zyf_back.focus();
        }
        if (zyf_resolve) {
            zyf_resolve(zyf_result);
        }
    }

    function zyf_admin_field(zyf_label, zyf_html) {
        return '<div class="zyf_field"><label>' + zyf_label + '</label>' + zyf_html + '</div>';
    }

    function zyf_admin_value(zyf_row, zyf_key) {
        return zyf_row ? zyfApi.escape(zyf_row[zyf_key]) : '';
    }

    function zyf_admin_renderFields(zyf_row) {
        var zyf_box = zyf_admin_el('zyf_admin_fields');
        var zyf_html = '';

        if (zyf_admin_state.tab === 'categories') {
            zyf_html += zyf_admin_field('品类编码',
                '<input name="code" type="text" maxlength="30" placeholder="例如 lighting" value="' + zyf_admin_value(zyf_row, 'code') + '" required>');
            zyf_html += zyf_admin_field('品类名称',
                '<input name="name" type="text" maxlength="50" placeholder="例如 智能照明" value="' + zyf_admin_value(zyf_row, 'name') + '" required>');
            zyf_html += zyf_admin_field('上线月份',
                '<input name="launchMonth" type="number" min="1" max="12" value="' + (zyf_row ? zyf_row.launchMonth : 1) + '" required>');
            zyf_html += zyf_admin_field('品类说明',
                '<textarea name="description" maxlength="200" placeholder="一句话说明该品类">' + (zyf_row ? zyfApi.escape(zyf_row.description) : '') + '</textarea>');
        } else if (zyf_admin_state.tab === 'reviews') {
            zyf_html += zyf_admin_field('用户 ID',
                '<input name="userId" type="number" min="1" placeholder="例如 2001" value="' + (zyf_row ? zyf_row.userId : 2001) + '" required>');
            zyf_html += '<p class="zyf_admin_hint">用户 ID 可在“用户管理”中查询；演示账号为 2001。</p>';
            zyf_html += zyf_admin_field('所属品类', zyf_admin_categorySelect(zyf_row ? zyf_row.categoryId : 1));
            zyf_html += zyf_admin_field('评分',
                '<select name="rating">' + [5, 4, 3, 2, 1].map(function (zyf_star) {
                    return '<option value="' + zyf_star + '"' + (zyf_row && Number(zyf_row.rating) === zyf_star ? ' selected' : '') + '>' + zyf_star + ' 星</option>';
                }).join('') + '</select>');
            zyf_html += zyf_admin_field('评价日期',
                '<input name="date" type="date" value="' + (zyf_row ? zyf_row.date : new Date().toISOString().slice(0, 10)) + '" required>');
            zyf_html += zyf_admin_field('评价内容',
                '<textarea name="content" maxlength="200" placeholder="5-200 个字符" required>' + (zyf_row ? zyfApi.escape(zyf_row.content) : '') + '</textarea>');
        } else {
            zyf_html += zyf_admin_field('用户昵称',
                '<input name="nickname" type="text" maxlength="20" placeholder="例如 张耀夫" value="' + zyf_admin_value(zyf_row, 'nickname') + '" required>');
            zyf_html += zyf_admin_field('所在城市',
                '<input name="city" type="text" maxlength="30" placeholder="例如 杭州" value="' + zyf_admin_value(zyf_row, 'city') + '" required>');
            zyf_html += zyf_admin_field('户型',
                '<select name="houseType">' + ['小户型', '两居室', '三居室', '复式', '别墅'].map(function (zyf_type) {
                    return '<option value="' + zyf_type + '"' + (zyf_row && zyf_row.houseType === zyf_type ? ' selected' : '') + '>' + zyf_type + '</option>';
                }).join('') + '</select>');
            zyf_html += zyf_admin_field('注册日期',
                '<input name="registerDate" type="date" value="' + (zyf_row ? zyf_row.registerDate : new Date().toISOString().slice(0, 10)) + '" required>');
            zyf_html += zyf_admin_field('状态',
                '<select name="status"><option value="1"' + (!zyf_row || zyf_row.status === 1 ? ' selected' : '') + '>正常</option><option value="0"' + (zyf_row && zyf_row.status === 0 ? ' selected' : '') + '>停用</option></select>');
        }

        zyf_box.innerHTML = zyf_html;
    }

    function zyf_admin_categorySelect(zyf_selected) {
        var zyf_options = zyf_admin_state.categories.map(function (zyf_item) {
            return '<option value="' + zyf_item.id + '"' + (Number(zyf_selected) === Number(zyf_item.id) ? ' selected' : '') + '>' +
                zyfApi.escape(zyf_item.name) + '（#' + zyf_item.id + '）</option>';
        }).join('');
        return '<select name="categoryId">' + zyf_options + '</select>';
    }

    async function zyf_admin_submit(zyf_event) {
        zyf_event.preventDefault();
        var zyf_form = zyf_admin_el('zyf_admin_form');
        var zyf_msg = zyf_admin_el('zyf_admin_form_msg');
        var zyf_submit = zyf_admin_el('zyf_admin_form_submit');
        var zyf_data = {};
        var zyf_elements = zyf_form.querySelectorAll('[name]');

        var zyf_required = zyf_form.querySelectorAll('[required]');
        for (var zyf_i = 0; zyf_i < zyf_required.length; zyf_i++) {
            if (!String(zyf_required[zyf_i].value).trim()) {
                var zyf_field = zyf_required[zyf_i].closest('.zyf_field');
                var zyf_label_el = zyf_field ? zyf_field.querySelector('label') : null;
                zyf_msg.textContent = '请填写' + (zyf_label_el ? zyf_label_el.textContent : '必填项');
                zyf_msg.className = 'zyf_msg zyf_msg_show zyf_msg_error';
                zyf_required[zyf_i].focus();
                return;
            }
        }

        zyf_elements.forEach(function (zyf_input) {
            if (zyf_admin_state.tab === 'categories' && zyf_input.name === 'launchMonth') {
                zyf_data[zyf_input.name] = Number(zyf_input.value);
            } else if (zyf_admin_state.tab === 'reviews' && ['userId', 'categoryId', 'rating'].indexOf(zyf_input.name) >= 0) {
                zyf_data[zyf_input.name] = Number(zyf_input.value);
            } else if (zyf_admin_state.tab === 'users' && zyf_input.name === 'status') {
                zyf_data[zyf_input.name] = Number(zyf_input.value);
            } else {
                zyf_data[zyf_input.name] = zyf_input.value.trim();
            }
        });

        zyf_submit.disabled = true;
        zyf_submit.textContent = '保存中…';
        try {
            var zyf_edit = zyf_admin_state.editing;
            var zyf_path = '/admin/' + zyf_admin_state.tab + (zyf_edit ? '/' + zyf_edit.id : '');
            await zyfApi.request(zyf_path, {
                method: zyf_edit ? 'PUT' : 'POST',
                body: zyf_data
            });
            zyf_admin_closeModal();
            zyf_admin_toast((zyf_edit ? '修改' : '新增') + zyf_admin_labels[zyf_admin_state.tab] + '成功');
            zyf_admin_loadTab();
            zyf_admin_loadDashboard();
        } catch (zyf_error) {
            console.error('[zyf] 保存后台数据失败：', zyf_error);
            zyf_msg.textContent = zyf_error.message;
            zyf_msg.className = 'zyf_msg zyf_msg_show zyf_msg_error';
        } finally {
            zyf_submit.disabled = false;
            zyf_submit.textContent = '保存';
        }
    }

    async function zyf_admin_delete(zyf_row) {
        var zyf_name = zyf_admin_state.tab === 'reviews'
            ? '评价 #' + zyf_row.id
            : (zyf_row.name || zyf_row.nickname || ('#' + zyf_row.id));
        var zyf_tip = '确定删除' + zyf_admin_labels[zyf_admin_state.tab] + '“' + zyf_name + '”吗？';
        if (zyf_admin_state.tab === 'categories') {
            zyf_tip += '\n该品类下的使用记录和评价会一并删除，且不可恢复。';
        }
        if (zyf_admin_state.tab === 'users') {
            zyf_tip += '\n该用户的评价、使用记录与登录账号会一并删除，且不可恢复。';
        }
        var zyf_confirmed = await zyf_admin_confirm({
            title: '删除' + zyf_admin_labels[zyf_admin_state.tab],
            message: zyf_tip,
            confirmText: '删除'
        });
        if (!zyf_confirmed) {
            return;
        }
        try {
            await zyfApi.request('/admin/' + zyf_admin_state.tab + '/' + zyf_row.id, { method: 'DELETE' });
            zyf_admin_toast('删除成功');
            if (zyf_admin_state.list.length === 1 && zyf_admin_state.page > 1) {
                zyf_admin_state.page -= 1;
            }
            zyf_admin_loadTab();
            zyf_admin_loadDashboard();
        } catch (zyf_error) {
            zyf_admin_handleError(zyf_error);
        }
    }

    /* ============ 初始化 ============ */
    document.addEventListener('DOMContentLoaded', function () {
        if (!zyfApi.requireLogin('admin.html')) {
            return;
        }

        var zyf_user = zyfApi.getUser();
        if (!zyf_user || zyf_user.role !== 'admin') {
            zyf_admin_el('zyf_admin_guard').hidden = false;
            zyf_admin_el('zyf_admin_main').hidden = true;
            return;
        }

        zyf_admin_el('zyf_admin_name').textContent = zyf_user.nickname || zyf_user.username;
        zyf_admin_el('zyf_admin_username').textContent = '@' + zyf_user.username + ' · ADMIN';

        document.querySelectorAll('.zyf_admin_tab').forEach(function (zyf_btn) {
            zyf_btn.addEventListener('click', function () {
                zyf_admin_switchTab(zyf_btn.dataset.zyfTab);
            });
        });

        zyf_admin_el('zyf_admin_add').addEventListener('click', function () {
            zyf_admin_openModal('create');
        });
        zyf_admin_el('zyf_admin_refresh').addEventListener('click', function () {
            zyf_admin_loadTab();
            zyf_admin_loadDashboard();
        });
        zyf_admin_el('zyf_admin_search').addEventListener('input', function (zyf_event) {
            window.clearTimeout(zyf_admin_state.searchTimer);
            zyf_admin_state.searchTimer = window.setTimeout(function () {
                zyf_admin_state.keyword = zyf_event.target.value.trim();
                zyf_admin_state.page = 1;
                zyf_admin_loadTab();
            }, 320);
        });
        zyf_admin_el('zyf_admin_prev').addEventListener('click', function () {
            if (zyf_admin_state.page > 1) {
                zyf_admin_state.page -= 1;
                zyf_admin_loadTab();
            }
        });
        zyf_admin_el('zyf_admin_next').addEventListener('click', function () {
            var zyf_pages = Math.max(1, Math.ceil(zyf_admin_state.total / zyf_admin_state.pageSize));
            if (zyf_admin_state.page < zyf_pages) {
                zyf_admin_state.page += 1;
                zyf_admin_loadTab();
            }
        });

        zyf_admin_el('zyf_admin_tbody').addEventListener('click', function (zyf_event) {
            var zyf_button = zyf_event.target.closest('[data-zyf-action]');
            if (!zyf_button) {
                return;
            }
            var zyf_id = parseInt(zyf_button.dataset.zyfId, 10);
            var zyf_row = zyf_admin_state.list.find(function (zyf_item) {
                return Number(zyf_item.id) === zyf_id;
            });
            if (!zyf_row) {
                return;
            }
            if (zyf_button.dataset.zyfAction === 'edit') {
                zyf_admin_openModal('edit', zyf_row);
            } else {
                zyf_admin_delete(zyf_row);
            }
        });

        document.querySelectorAll('[data-zyf-close]').forEach(function (zyf_btn) {
            zyf_btn.addEventListener('click', zyf_admin_closeModal);
        });

        zyf_admin_el('zyf_admin_confirm_cancel').addEventListener('click', function () {
            zyf_admin_closeConfirm(false);
        });
        zyf_admin_el('zyf_admin_confirm_ok').addEventListener('click', function () {
            zyf_admin_closeConfirm(true);
        });
        document.querySelectorAll('[data-zyf-confirm-close]').forEach(function (zyf_btn) {
            zyf_btn.addEventListener('click', function () {
                zyf_admin_closeConfirm(false);
            });
        });

        document.addEventListener('keydown', function (zyf_event) {
            var zyf_confirm = zyf_admin_el('zyf_admin_confirm');
            if (!zyf_confirm.hidden) {
                if (zyf_event.key === 'Escape') {
                    zyf_admin_closeConfirm(false);
                    return;
                }
                if (zyf_event.key === 'Tab') {
                    var zyf_cancel = zyf_admin_el('zyf_admin_confirm_cancel');
                    var zyf_ok = zyf_admin_el('zyf_admin_confirm_ok');
                    if (zyf_event.shiftKey && document.activeElement === zyf_cancel) {
                        zyf_event.preventDefault();
                        zyf_ok.focus();
                    } else if (!zyf_event.shiftKey && document.activeElement === zyf_ok) {
                        zyf_event.preventDefault();
                        zyf_cancel.focus();
                    }
                }
                return;
            }
            if (zyf_event.key === 'Escape' && !zyf_admin_el('zyf_admin_modal').hidden) {
                zyf_admin_closeModal();
            }
        });
        zyf_admin_el('zyf_admin_form').addEventListener('submit', zyf_admin_submit);

        window.addEventListener('resize', function () {
            if (zyf_admin_state.charts.category) {
                zyf_admin_state.charts.category.resize();
            }
            if (zyf_admin_state.charts.trend) {
                zyf_admin_state.charts.trend.resize();
            }
        });

        zyf_admin_updateToolbar();
        zyf_admin_loadDashboard();
        zyf_admin_loadTab();

        zyfApi.request('/admin/categories?page=1&pageSize=50').then(function (zyf_data) {
            zyf_admin_state.categories = zyf_data.list;
        }).catch(function (zyf_error) {
            console.error('[zyf] 加载品类下拉数据失败：', zyf_error);
        });
    });
})();
