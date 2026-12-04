/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：数据查询页交互，加载玫瑰图与安斯库姆四重奏，支持评价关键词与好评/差评筛选
 */
(function () {
    'use strict';

    var zyf_state = {
        keyword: '',
        sentiment: 'all',
        page: 1,
        pageSize: 9,
        total: 0,
        loading: false
    };

    var zyf_roseChart = null;
    var zyf_anscombeChart = null;
    var zyf_resizeTimer = null;

    var zyf_doc = document.documentElement;
    var zyf_themeToggle = document.getElementById('zyf_themeToggle');
    var zyf_themeKey = 'zyf_theme';

    function zyf_applyTheme(zyf_theme) {
        var zyf_isLight = zyf_theme === 'light';

        if (zyf_isLight) {
            zyf_doc.setAttribute('data-theme', 'light');
        } else {
            zyf_doc.removeAttribute('data-theme');
        }

        if (zyf_themeToggle) {
            zyf_themeToggle.setAttribute('aria-pressed', zyf_isLight ? 'true' : 'false');
            zyf_themeToggle.setAttribute('aria-label', zyf_isLight ? '切换到深色主题' : '切换到浅色主题');
        }
    }

    var zyf_savedTheme = 'dark';

    try {
        zyf_savedTheme = window.localStorage.getItem(zyf_themeKey) || 'dark';
    } catch (zyf_error) {
        zyf_savedTheme = 'dark';
    }

    zyf_applyTheme(zyf_savedTheme);

    if (zyf_themeToggle) {
        zyf_themeToggle.addEventListener('click', function () {
            var zyf_nextTheme = zyf_doc.getAttribute('data-theme') === 'light' ? 'dark' : 'light';

            zyf_applyTheme(zyf_nextTheme);

            try {
                window.localStorage.setItem(zyf_themeKey, zyf_nextTheme);
            } catch (zyf_error) {
                zyf_savedTheme = zyf_nextTheme;
            }
        });
    }

    var zyf_roseColors = ['#1d4ed8', '#2563eb', '#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6', '#10b981', '#84cc16'];
    var zyf_anscombeColors = ['#1d4ed8', '#0d9488', '#e11d48', '#f59e0b'];

    function zyf_make(zyf_tag, zyf_class, zyf_text) {
        var zyf_node = document.createElement(zyf_tag);
        if (zyf_class) {
            zyf_node.className = zyf_class;
        }
        if (zyf_text !== undefined) {
            zyf_node.textContent = zyf_text;
        }
        return zyf_node;
    }

    function zyf_fetchJson(zyf_url) {
        return fetch(zyf_url).then(function (zyf_response) {
            return zyf_response.json();
        });
    }

    /* ============ 品类玫瑰图 ============ */
    function zyf_loadRose() {
        var zyf_box = document.getElementById('zyf_rose_chart');

        if (typeof echarts === 'undefined') {
            zyf_box.textContent = 'ECharts 加载失败，请检查 js/echarts.min.js';
            return;
        }

        zyf_fetchJson('/api/analytics/rose')
            .then(function (zyf_payload) {
                if (zyf_payload.code !== 0 || !zyf_payload.data) {
                    throw new Error(zyf_payload.msg || '接口返回异常');
                }

                var zyf_categories = zyf_payload.data.categories || [];
                zyf_renderCategories(zyf_categories);

                zyf_roseChart = echarts.init(zyf_box);
                zyf_roseChart.setOption({
                    color: zyf_roseColors,
                    tooltip: {
                        trigger: 'item',
                        backgroundColor: 'rgba(15, 23, 42, 0.88)',
                        borderWidth: 0,
                        textStyle: { color: '#f8fafc', fontSize: 12 },
                        formatter: function (zyf_params) {
                            return zyf_params.name + '<br/>使用次数：' +
                                Number(zyf_params.value).toLocaleString('zh-CN') +
                                '（' + zyf_params.percent + '%）';
                        }
                    },
                    legend: {
                        bottom: 0,
                        type: 'scroll',
                        itemWidth: 10,
                        itemHeight: 10,
                        itemGap: 12,
                        textStyle: { color: '#8a8a8a', fontSize: 11 }
                    },
                    series: [{
                        name: '品类使用次数',
                        type: 'pie',
                        roseType: 'radius',
                        radius: ['18%', '70%'],
                        center: ['50%', '44%'],
                        itemStyle: {
                            borderRadius: 6,
                            borderColor: '#ffffff',
                            borderWidth: 2,
                            shadowBlur: 14,
                            shadowColor: 'rgba(29, 78, 216, 0.16)'
                        },
                        label: {
                            color: '#8a8a8a',
                            fontSize: 11,
                            lineHeight: 16,
                            formatter: '{b}\n{d}%'
                        },
                        labelLine: {
                            length: 10,
                            length2: 12,
                            lineStyle: { color: 'rgba(148, 163, 184, 0.55)' }
                        },
                        emphasis: {
                            itemStyle: {
                                shadowBlur: 26,
                                shadowColor: 'rgba(29, 78, 216, 0.35)'
                            }
                        },
                        data: zyf_categories.map(function (zyf_category) {
                            return {
                                name: zyf_category.name,
                                value: zyf_category.value,
                                zyf_categoryId: zyf_category.id
                            };
                        })
                    }]
                });

                zyf_roseChart.on('click', function (zyf_params) {
                    var zyf_categoryId = zyf_params.data && zyf_params.data.zyf_categoryId;
                    if (zyf_categoryId) {
                        zyf_focusCategory(zyf_categoryId);
                    }
                });
            })
            .catch(function (zyf_error) {
                console.error('[zyf] 加载品类使用分布失败：', zyf_error);
                zyf_box.textContent = '品类使用分布加载失败，请确认后端服务已启动（端口 9903）。';
            });
    }

    function zyf_focusCategory(zyf_categoryId) {
        var zyf_card = document.getElementById('zyf_category_' + zyf_categoryId);
        if (!zyf_card) {
            return;
        }
        zyf_card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        zyf_card.classList.add('zyf_cat_card_on');
        setTimeout(function () {
            zyf_card.classList.remove('zyf_cat_card_on');
        }, 2400);
    }

    function zyf_renderCategories(zyf_categories) {
        var zyf_grid = document.getElementById('zyf_category_grid');
        zyf_grid.innerHTML = '';

        zyf_categories.forEach(function (zyf_category) {
            var zyf_card = zyf_make('article', 'zyf_cat_card');
            zyf_card.id = 'zyf_category_' + zyf_category.id;

            var zyf_top = zyf_make('div', 'zyf_cat_top');
            zyf_top.appendChild(zyf_make('h3', 'zyf_cat_name', zyf_category.name));
            zyf_top.appendChild(zyf_make('span', 'zyf_cat_month', zyf_category.launchMonth + ' 月上线'));
            zyf_card.appendChild(zyf_top);

            var zyf_stats = zyf_make('dl', 'zyf_cat_stats');
            var zyf_items = [
                ['使用次数', Number(zyf_category.value).toLocaleString('zh-CN')],
                ['使用记录', Number(zyf_category.records).toLocaleString('zh-CN')],
                ['覆盖用户', Number(zyf_category.users).toLocaleString('zh-CN')],
                ['评价数量', Number(zyf_category.reviewCount).toLocaleString('zh-CN')],
                ['平均评分', zyf_category.avgRating + ' / 5'],
                ['口碑分', zyf_category.avgReputation + ' / 10']
            ];

            zyf_items.forEach(function (zyf_item) {
                var zyf_stat = zyf_make('div', 'zyf_cat_stat');
                zyf_stat.appendChild(zyf_make('dt', '', zyf_item[0]));
                zyf_stat.appendChild(zyf_make('dd', '', zyf_item[1]));
                zyf_stats.appendChild(zyf_stat);
            });
            zyf_card.appendChild(zyf_stats);

            var zyf_button = zyf_make('button', 'zyf_cat_search', '查看该品类评价');
            zyf_button.type = 'button';
            zyf_button.setAttribute('data-zyf-category-name', zyf_category.name);
            zyf_card.appendChild(zyf_button);

            zyf_grid.appendChild(zyf_card);
        });

        zyf_grid.addEventListener('click', function (zyf_event) {
            var zyf_button = zyf_event.target.closest('.zyf_cat_search');
            if (!zyf_button) {
                return;
            }
            var zyf_name = zyf_button.getAttribute('data-zyf-category-name') || '';
            var zyf_input = document.getElementById('zyf_search_keyword');
            zyf_input.value = zyf_name;
            zyf_state.keyword = zyf_name;
            zyf_state.sentiment = 'all';
            zyf_state.page = 1;
            zyf_updateFilterUI();
            zyf_search(true);
        });
    }

    /* ============ 安斯库姆四重奏 ============ */
    function zyf_loadAnscombe() {
        var zyf_box = document.getElementById('zyf_anscombe_chart');

        if (typeof echarts === 'undefined') {
            zyf_box.textContent = 'ECharts 加载失败，请检查 js/echarts.min.js';
            return;
        }

        zyf_fetchJson('/api/analytics/anscombe')
            .then(function (zyf_payload) {
                if (zyf_payload.code !== 0 || !zyf_payload.data) {
                    throw new Error(zyf_payload.msg || '接口返回异常');
                }

                var zyf_datasets = zyf_payload.data.datasets || [];
                var zyf_boxes = [
                    { left: '8%', top: '17%', width: '36%', height: '28%', tLeft: '10%', tTop: '9%' },
                    { left: '56%', top: '17%', width: '36%', height: '28%', tLeft: '58%', tTop: '9%' },
                    { left: '8%', top: '63%', width: '36%', height: '28%', tLeft: '10%', tTop: '55%' },
                    { left: '56%', top: '63%', width: '36%', height: '28%', tLeft: '58%', tTop: '55%' }
                ];

                var zyf_titles = [];
                var zyf_grids = [];
                var zyf_xAxes = [];
                var zyf_yAxes = [];
                var zyf_series = [];

                zyf_datasets.forEach(function (zyf_dataset, zyf_index) {
                    var zyf_boxPos = zyf_boxes[zyf_index];

                    zyf_titles.push({
                        text: 'Quartet ' + zyf_dataset.name,
                        left: zyf_boxPos.tLeft,
                        top: zyf_boxPos.tTop,
                        textStyle: {
                            fontSize: 12,
                            fontWeight: 700,
                            color: zyf_anscombeColors[zyf_index]
                        }
                    });

                    zyf_grids.push({
                        left: zyf_boxPos.left,
                        top: zyf_boxPos.top,
                        width: zyf_boxPos.width,
                        height: zyf_boxPos.height,
                        borderColor: 'rgba(148, 163, 184, 0.22)'
                    });

                    zyf_xAxes.push({
                        gridIndex: zyf_index,
                        min: 0,
                        max: 20,
                        interval: 5,
                        axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.45)' } },
                        axisTick: { show: false },
                        splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.18)' } },
                        axisLabel: { fontSize: 9.5, color: '#8a8a8a' }
                    });

                    zyf_yAxes.push({
                        gridIndex: zyf_index,
                        min: 0,
                        max: 14,
                        interval: 4,
                        axisLine: { show: true, lineStyle: { color: 'rgba(148, 163, 184, 0.45)' } },
                        axisTick: { show: false },
                        splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.18)' } },
                        axisLabel: { fontSize: 9.5, color: '#8a8a8a' }
                    });

                    zyf_series.push({
                        name: 'Quartet ' + zyf_dataset.name,
                        type: 'scatter',
                        xAxisIndex: zyf_index,
                        yAxisIndex: zyf_index,
                        symbolSize: 8,
                        itemStyle: {
                            color: zyf_anscombeColors[zyf_index],
                            opacity: 0.9,
                            borderColor: '#ffffff',
                            borderWidth: 1
                        },
                        emphasis: { scale: 1.5 },
                        data: zyf_dataset.points
                    });

                    zyf_series.push({
                        name: 'Regression',
                        type: 'line',
                        xAxisIndex: zyf_index,
                        yAxisIndex: zyf_index,
                        showSymbol: false,
                        silent: true,
                        lineStyle: { color: '#94a3b8', width: 1.3, type: 'dashed' },
                        data: [[0, 3.0], [20, 13.0]]
                    });
                });

                zyf_anscombeChart = echarts.init(zyf_box);
                zyf_anscombeChart.setOption({
                    color: zyf_anscombeColors,
                    title: zyf_titles,
                    grid: zyf_grids,
                    xAxis: zyf_xAxes,
                    yAxis: zyf_yAxes,
                    tooltip: {
                        trigger: 'item',
                        backgroundColor: 'rgba(15, 23, 42, 0.88)',
                        borderWidth: 0,
                        textStyle: { color: '#f8fafc', fontSize: 12 },
                        formatter: function (zyf_params) {
                            if (zyf_params.seriesType !== 'scatter') {
                                return '';
                            }
                            return zyf_params.seriesName + '<br/>x：' +
                                zyf_params.value[0] + ' ，y：' + zyf_params.value[1];
                        }
                    },
                    series: zyf_series
                });
            })
            .catch(function (zyf_error) {
                console.error('[zyf] 加载安斯库姆四重奏失败：', zyf_error);
                zyf_box.textContent = '安斯库姆四重奏加载失败，请确认后端服务已启动（端口 9903）。';
            });
    }

    /* ============ 评价搜索 ============ */
    function zyf_updateFilterUI() {
        var zyf_buttons = document.querySelectorAll('.zyf_filter');
        Array.prototype.forEach.call(zyf_buttons, function (zyf_button) {
            var zyf_on = zyf_button.getAttribute('data-zyf-sentiment') === zyf_state.sentiment;
            zyf_button.classList.toggle('zyf_filter_on', zyf_on);
            zyf_button.setAttribute('aria-pressed', zyf_on ? 'true' : 'false');
        });
    }

    function zyf_updatePager() {
        var zyf_totalPages = Math.max(1, Math.ceil(zyf_state.total / zyf_state.pageSize));
        var zyf_pager = document.getElementById('zyf_pager');
        var zyf_prev = document.getElementById('zyf_prev_page');
        var zyf_next = document.getElementById('zyf_next_page');
        var zyf_info = document.getElementById('zyf_page_info');

        zyf_pager.hidden = zyf_state.total === 0;
        zyf_prev.disabled = zyf_state.page <= 1;
        zyf_next.disabled = zyf_state.page >= zyf_totalPages;
        zyf_info.textContent = '第 ' + zyf_state.page + ' / ' + zyf_totalPages + ' 页';
    }

    function zyf_renderReviews(zyf_list) {
        var zyf_box = document.getElementById('zyf_review_list');
        zyf_box.innerHTML = '';

        if (!zyf_list.length) {
            zyf_box.appendChild(zyf_make('p', 'zyf_empty', '没有找到匹配的评价，试试更换关键词或筛选条件。'));
            return;
        }

        zyf_list.forEach(function (zyf_review) {
            var zyf_item = zyf_make('article', 'zyf_review_item');

            var zyf_top = zyf_make('div', 'zyf_review_top');
            zyf_top.appendChild(zyf_make('span', 'zyf_review_cat', zyf_review.category));
            zyf_top.appendChild(zyf_make('span', 'zyf_review_date', zyf_review.date));
            zyf_item.appendChild(zyf_top);

            var zyf_rate = zyf_make('div', 'zyf_review_rate');
            var zyf_stars = '';
            for (var zyf_i = 0; zyf_i < 5; zyf_i++) {
                zyf_stars += zyf_i < zyf_review.rating ? '★' : '☆';
            }
            zyf_rate.appendChild(zyf_make('span', 'zyf_review_stars', zyf_stars));
            zyf_rate.appendChild(zyf_make('span', 'zyf_review_score', zyf_review.rating + '.0 分'));
            zyf_rate.appendChild(zyf_make(
                'span',
                'zyf_review_rep ' + (zyf_review.rating >= 4 ? 'zyf_review_rep_good' : (zyf_review.rating <= 2 ? 'zyf_review_rep_bad' : '')),
                '口碑 ' + zyf_review.reputation
            ));
            zyf_item.appendChild(zyf_rate);

            zyf_item.appendChild(zyf_make('p', 'zyf_review_content', zyf_review.content));
            zyf_item.appendChild(zyf_make('p', 'zyf_review_user', zyf_review.user + ' · 用户 ID ' + zyf_review.userId));
            zyf_box.appendChild(zyf_item);
        });
    }

    function zyf_search(zyf_scrollToSearch) {
        if (zyf_state.loading) {
            return;
        }

        var zyf_meta = document.getElementById('zyf_search_meta');
        var zyf_url = '/api/analytics/reviews?keyword=' + encodeURIComponent(zyf_state.keyword) +
            '&sentiment=' + encodeURIComponent(zyf_state.sentiment) +
            '&page=' + zyf_state.page +
            '&pageSize=' + zyf_state.pageSize;

        zyf_state.loading = true;
        zyf_meta.textContent = '正在查询评价…';

        if (zyf_scrollToSearch) {
            document.getElementById('zyf_search').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        zyf_fetchJson(zyf_url)
            .then(function (zyf_payload) {
                if (zyf_payload.code !== 0 || !zyf_payload.data) {
                    throw new Error(zyf_payload.msg || '接口返回异常');
                }

                var zyf_data = zyf_payload.data;
                zyf_state.total = zyf_data.total;
                zyf_state.page = zyf_data.page;
                zyf_state.totalPages = Math.max(1, Math.ceil(zyf_data.total / zyf_data.pageSize));

                zyf_renderReviews(zyf_data.list);
                zyf_updatePager();

                var zyf_sentimentText = zyf_data.sentiment === 'good' ? '好评' : (zyf_data.sentiment === 'bad' ? '差评' : '全部评价');
                var zyf_keywordText = zyf_data.keyword ? '，关键词「' + zyf_data.keyword + '」' : '';
                zyf_meta.textContent = '共 ' + zyf_data.total + ' 条评价 · ' + zyf_sentimentText + zyf_keywordText;

                if (zyf_data.total === 0) {
                    zyf_meta.textContent = '没有找到匹配的评价' + zyf_keywordText + '。';
                }
            })
            .catch(function (zyf_error) {
                console.error('[zyf] 查询评价失败：', zyf_error);
                zyf_meta.textContent = '评价查询失败，请确认后端服务已启动（端口 9903）。';
                document.getElementById('zyf_review_list').innerHTML = '';
                document.getElementById('zyf_pager').hidden = true;
            })
            .then(function () {
                zyf_state.loading = false;
            });
    }

    /* ============ AI 助手 ============ */
    var zyf_chatBox = document.getElementById('zyf_chat');
    var zyf_chatForm = document.getElementById('zyf_chat_form');
    var zyf_chatInput = document.getElementById('zyf_chat_input');
    var zyf_chatSendBtn = document.getElementById('zyf_chat_send');
    var zyf_chatClearBtn = document.getElementById('zyf_chat_clear');
    var zyf_chatHistory = [];
    var zyf_chatBusy = false;

    function zyf_chatScroll() {
        zyf_chatBox.scrollTop = zyf_chatBox.scrollHeight;
    }

    function zyf_chatFormat(zyf_text) {
        return String(zyf_text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/`([^`]+)`/g, '<code>$1</code>');
    }

    function zyf_chatAppend(zyf_role, zyf_text, zyf_isError) {
        var zyf_row = zyf_make('div', 'zyf_chat_row' + (zyf_role === 'user' ? ' zyf_chat_row_user' : ''));
        var zyf_avatar = zyf_make('div', 'zyf_chat_avatar ' +
            (zyf_role === 'user' ? 'zyf_chat_avatar_user' : 'zyf_chat_avatar_ai'),
            zyf_role === 'user' ? '我' : 'AI');
        var zyf_wrap = zyf_make('div', 'zyf_chat_bubble_wrap');
        var zyf_bubble = zyf_make('div', 'zyf_chat_bubble ' +
            (zyf_isError ? 'zyf_chat_bubble_err' : (zyf_role === 'user' ? 'zyf_chat_bubble_user' : 'zyf_chat_bubble_ai')));

        if (zyf_role === 'assistant' && !zyf_isError) {
            zyf_bubble.innerHTML = zyf_chatFormat(zyf_text);
        } else {
            zyf_bubble.textContent = zyf_text;
        }

        zyf_wrap.appendChild(zyf_bubble);
        zyf_row.appendChild(zyf_avatar);
        zyf_row.appendChild(zyf_wrap);
        zyf_chatBox.appendChild(zyf_row);
        zyf_chatScroll();
    }

    function zyf_chatTyping() {
        var zyf_row = zyf_make('div', 'zyf_chat_row');
        var zyf_avatar = zyf_make('div', 'zyf_chat_avatar zyf_chat_avatar_ai', 'AI');
        var zyf_wrap = zyf_make('div', 'zyf_chat_bubble_wrap');
        var zyf_bubble = zyf_make('div', 'zyf_chat_bubble zyf_chat_bubble_ai');
        var zyf_dots = zyf_make('span', 'zyf_chat_typing');

        zyf_dots.innerHTML = '<i></i><i></i><i></i>';
        zyf_bubble.appendChild(zyf_dots);
        zyf_wrap.appendChild(zyf_bubble);
        zyf_row.appendChild(zyf_avatar);
        zyf_row.appendChild(zyf_wrap);
        zyf_chatBox.appendChild(zyf_row);
        zyf_chatScroll();

        return function () {
            if (zyf_row.parentNode) {
                zyf_row.parentNode.removeChild(zyf_row);
            }
        };
    }

    function zyf_setChatBusy(zyf_busy) {
        zyf_chatBusy = zyf_busy;
        zyf_chatSendBtn.disabled = zyf_busy;
        zyf_chatInput.disabled = zyf_busy;
        zyf_chatSendBtn.textContent = zyf_busy ? '思考中…' : '发送';
    }

    function zyf_chatAsk(zyf_text) {
        var zyf_content = zyf_text.trim();
        if (!zyf_content || zyf_chatBusy) {
            return;
        }

        var zyf_requestHistory = zyf_chatHistory.slice(-8);

        zyf_chatAppend('user', zyf_content, false);
        zyf_chatInput.value = '';
        zyf_setChatBusy(true);
        var zyf_removeTyping = zyf_chatTyping();

        console.log('[zyf] 发送给 AI 助手：', { message: zyf_content, history: zyf_requestHistory });

        fetch('/api/assistant/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: zyf_content, history: zyf_requestHistory })
        })
            .then(function (zyf_response) {
                return zyf_response.json();
            })
            .then(function (zyf_payload) {
                zyf_removeTyping();
                if (zyf_payload.code !== 0 || !zyf_payload.data) {
                    throw new Error(zyf_payload.msg || '接口返回异常');
                }
                console.log('[zyf] 收到 AI 助手回复：', zyf_payload.data);
                zyf_chatAppend('assistant', zyf_payload.data.reply, false);
                zyf_chatHistory.push({ role: 'user', content: zyf_content });
                zyf_chatHistory.push({ role: 'assistant', content: zyf_payload.data.reply });
                zyf_chatHistory = zyf_chatHistory.slice(-16);
            })
            .catch(function (zyf_error) {
                zyf_removeTyping();
                console.error('[zyf] AI 助手请求失败：', zyf_error);
                zyf_chatAppend('assistant', '抱歉，AI 助手暂时没有响应。请确认后端服务已启动（端口 9903）后重试。', true);
            })
            .then(function () {
                zyf_setChatBusy(false);
                zyf_chatInput.focus();
            });
    }

    function zyf_bindChat() {
        zyf_chatForm.addEventListener('submit', function (zyf_event) {
            zyf_event.preventDefault();
            zyf_chatAsk(zyf_chatInput.value);
        });

        zyf_chatInput.addEventListener('keydown', function (zyf_event) {
            if (zyf_event.key === 'Enter' && !zyf_event.shiftKey) {
                zyf_event.preventDefault();
                zyf_chatAsk(zyf_chatInput.value);
            }
        });

        document.getElementById('zyf_chat_chips').addEventListener('click', function (zyf_event) {
            var zyf_button = zyf_event.target.closest('.zyf_chat_chip');
            if (zyf_button) {
                zyf_chatAsk(zyf_button.getAttribute('data-zyf-question') || '');
            }
        });

        zyf_chatClearBtn.addEventListener('click', function () {
            if (zyf_chatBusy) {
                return;
            }
            zyf_chatHistory = [];
            zyf_chatBox.innerHTML = '';
            zyf_chatAppend('assistant', '对话已清空。你可以继续询问项目或 zyf_smart_home 数据库的问题。', false);
            zyf_chatInput.focus();
        });
    }

    function zyf_scheduleHashJump() {
        if (window.location.hash !== '#zyf_assistant') {
            return;
        }

        var zyf_attempts = 0;
        var zyf_hashTimer = setInterval(function () {
            var zyf_target = document.getElementById('zyf_assistant');
            if (zyf_target) {
                zyf_target.scrollIntoView({ block: 'start', behavior: 'auto' });
            }
            zyf_attempts += 1;
            if (zyf_attempts >= 3) {
                clearInterval(zyf_hashTimer);
            }
        }, 600);
    }

    /* ============ 事件绑定 ============ */
    function zyf_bindEvents() {
        document.getElementById('zyf_search_form').addEventListener('submit', function (zyf_event) {
            zyf_event.preventDefault();
            zyf_state.keyword = document.getElementById('zyf_search_keyword').value.trim();
            zyf_state.page = 1;
            zyf_search(false);
        });

        document.getElementById('zyf_filters').addEventListener('click', function (zyf_event) {
            var zyf_button = zyf_event.target.closest('.zyf_filter');
            if (!zyf_button) {
                return;
            }
            zyf_state.keyword = document.getElementById('zyf_search_keyword').value.trim();
            zyf_state.sentiment = zyf_button.getAttribute('data-zyf-sentiment');
            zyf_state.page = 1;
            zyf_updateFilterUI();
            zyf_search(false);
        });

        document.getElementById('zyf_prev_page').addEventListener('click', function () {
            if (zyf_state.page > 1) {
                zyf_state.page -= 1;
                zyf_search(false);
            }
        });

        document.getElementById('zyf_next_page').addEventListener('click', function () {
            if (zyf_state.page < (zyf_state.totalPages || 1)) {
                zyf_state.page += 1;
                zyf_search(false);
            }
        });

        window.addEventListener('resize', function () {
            clearTimeout(zyf_resizeTimer);
            zyf_resizeTimer = setTimeout(function () {
                if (zyf_roseChart) {
                    zyf_roseChart.resize();
                }
                if (zyf_anscombeChart) {
                    zyf_anscombeChart.resize();
                }
            }, 150);
        });
    }

    zyf_loadRose();
    zyf_loadAnscombe();
    zyf_bindEvents();
    zyf_bindChat();
    zyf_search(false);
    zyf_scheduleHashJump();
})();
