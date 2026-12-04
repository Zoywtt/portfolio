/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：品类详情页脚本，渲染月度趋势图、评分分布、评价分页列表并处理登录用户评价提交
 */
(function () {
    'use strict';

    var zyf_categoryId = parseInt(zyfApi.queryParam('id'), 10);
    var zyf_reviewPage = 1;
    var zyf_reviewPageSize = 5;
    var zyf_reviewTotal = 0;
    var zyf_selectedRating = 0;
    var zyf_chart = null;

    function zyf_showMsg(zyf_text, zyf_type) {
        var zyf_msg = document.getElementById('zyf_review_msg');
        zyf_msg.textContent = zyf_text;
        zyf_msg.className = 'zyf_msg zyf_msg_show ' + (zyf_type === 'ok' ? 'zyf_msg_ok' : 'zyf_msg_error');
    }

    function zyf_updateStarPicker() {
        document.querySelectorAll('#zyf_star_picker button').forEach(function (zyf_btn) {
            var zyf_value = Number(zyf_btn.dataset.zyfStar);
            zyf_btn.classList.toggle('zyf_star_on', zyf_value <= zyf_selectedRating);
        });
        document.getElementById('zyf_star_text').textContent =
            zyf_selectedRating ? zyf_selectedRating + ' 星' : '请选择';
    }

    function zyf_renderMonthly(zyf_monthly) {
        var zyf_element = document.getElementById('zyf_monthly_chart');
        if (!window.echarts) {
            zyf_element.innerHTML = '<p class="zyf_empty">图表库加载失败</p>';
            return;
        }
        if (!zyf_chart) {
            zyf_chart = window.echarts.init(zyf_element);
        }
        zyf_chart.setOption({
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: '#1e1e1e',
                borderColor: '#3a3a3a',
                textStyle: { color: '#ececec', fontSize: 12 },
                formatter: function (zyf_items) {
                    var zyf_item = zyf_items[0];
                    return zyf_item.name + ' 月<br>使用次数：' + zyf_item.value.toLocaleString('zh-CN');
                }
            },
            grid: { left: 52, right: 18, top: 26, bottom: 34 },
            xAxis: {
                type: 'category',
                data: zyf_monthly.map(function (zyf_item) { return zyf_item.month + '月'; }),
                axisLine: { lineStyle: { color: '#2a2a2a' } },
                axisLabel: { color: '#8a8a8a', fontSize: 10 },
                axisTick: { show: false }
            },
            yAxis: {
                type: 'value',
                splitLine: { lineStyle: { color: '#1e1e1e' } },
                axisLabel: {
                    color: '#8a8a8a',
                    fontSize: 10,
                    formatter: function (zyf_value) {
                        return zyf_value >= 1000 ? (zyf_value / 1000) + 'k' : zyf_value;
                    }
                }
            },
            series: [{
                type: 'bar',
                data: zyf_monthly.map(function (zyf_item) { return zyf_item.times; }),
                barWidth: '46%',
                itemStyle: {
                    borderRadius: [3, 3, 0, 0],
                    color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#ff7043' },
                        { offset: 1, color: 'rgba(255, 87, 34, 0.18)' }
                    ])
                },
                emphasis: {
                    itemStyle: { color: '#ff8a65' }
                }
            }]
        });
    }

    function zyf_renderRating(zyf_rows, zyf_avg) {
        var zyf_total = zyf_rows.reduce(function (zyf_sum, zyf_item) {
            return zyf_sum + Number(zyf_item.count);
        }, 0);
        var zyf_box = document.getElementById('zyf_rating_rows');
        document.getElementById('zyf_rating_avg').textContent = '平均 ' + Number(zyf_avg).toFixed(2) + ' 分';

        zyf_box.innerHTML = zyf_rows.map(function (zyf_item) {
            var zyf_width = zyf_total ? (Number(zyf_item.count) / zyf_total * 100) : 0;
            return '' +
                '<div class="zyf_rating_row">' +
                '<span>' + zyf_item.rating + ' 星</span>' +
                '<span class="zyf_rating_track"><span class="zyf_rating_fill" style="width:' + zyf_width.toFixed(1) + '%"></span></span>' +
                '<em>' + zyfApi.formatNumber(zyf_item.count) + '</em>' +
                '</div>';
        }).join('');
    }

    function zyf_reviewMarkup(zyf_item) {
        return '' +
            '<article class="zyf_review_item" data-zyf-review-id="' + zyf_item.id + '">' +
            '<div class="zyf_review_top">' +
            '<span><span class="zyf_review_user">' + zyfApi.escape(zyf_item.user) + '</span>' +
            '<span class="zyf_review_score">口碑 ' + Number(zyf_item.reputation).toFixed(1) + ' / 10</span></span>' +
            '<span class="zyf_review_date">' + zyfApi.escape(zyf_item.date) +
            '<span class="zyf_stars" style="margin-left:8px">' + zyfApi.stars(zyf_item.rating) + '</span></span>' +
            '</div>' +
            '<p class="zyf_review_content">' + zyfApi.escape(zyf_item.content) + '</p>' +
            '</article>';
    }

    function zyf_renderReviews(zyf_list) {
        var zyf_box = document.getElementById('zyf_review_list');
        if (!zyf_list.length) {
            zyf_box.innerHTML = '<p class="zyf_empty">该品类暂无评价，登录后可以发表第一条评价</p>';
            return;
        }
        zyf_box.innerHTML = zyf_list.map(zyf_reviewMarkup).join('');
    }

    function zyf_updatePager() {
        var zyf_pages = Math.max(1, Math.ceil(zyf_reviewTotal / zyf_reviewPageSize));
        document.getElementById('zyf_review_page').textContent = zyf_reviewPage + ' / ' + zyf_pages;
        document.getElementById('zyf_review_prev').disabled = zyf_reviewPage <= 1;
        document.getElementById('zyf_review_next').disabled = zyf_reviewPage >= zyf_pages;
        document.getElementById('zyf_review_meta').textContent = '共 ' + zyfApi.formatNumber(zyf_reviewTotal) + ' 条评价，按时间倒序';
    }

    async function zyf_loadReviews() {
        try {
            var zyf_data = await zyfApi.request(
                '/categories/' + zyf_categoryId + '/reviews?page=' + zyf_reviewPage + '&pageSize=' + zyf_reviewPageSize
            );
            zyf_reviewTotal = zyf_data.total;
            zyf_renderReviews(zyf_data.list || []);
            zyf_updatePager();
        } catch (zyf_error) {
            console.error('[zyf] 加载品类评价失败：', zyf_error);
            document.getElementById('zyf_review_list').innerHTML =
                '<p class="zyf_empty">评价加载失败：' + zyfApi.escape(zyf_error.message) + '</p>';
        }
    }

    function zyf_setupReviewForm() {
        var zyf_logged = !!(zyfApi.getToken() && zyfApi.getUser());
        document.getElementById('zyf_review_guest').hidden = zyf_logged;
        document.getElementById('zyf_review_form').hidden = !zyf_logged;
        document.getElementById('zyf_login_link').href =
            'login.html?returnUrl=' + encodeURIComponent('detail.html?id=' + zyf_categoryId);
    }

    async function zyf_loadDetail() {
        try {
            var zyf_data = await zyfApi.request('/categories/' + zyf_categoryId);

            document.title = zyf_data.category.name + ' · 品类详情 · 鸿蒙智能家居嵌入式介绍';
            document.getElementById('zyf_crumb_name').textContent = zyf_data.category.name;
            document.getElementById('zyf_category_tag').textContent =
                'CATEGORY / ' + String(zyf_data.category.code).toUpperCase();
            document.getElementById('zyf_category_name').innerHTML =
                zyfApi.escape(zyf_data.category.name) + ' <span>品类详情</span>';
            document.getElementById('zyf_category_desc').textContent =
                zyf_data.category.description + '（2026 年 ' + zyf_data.category.launchMonth + ' 月上线）';

            document.getElementById('zyf_stat_times').textContent = zyfApi.formatNumber(zyf_data.stats.usageTimes);
            document.getElementById('zyf_stat_users').textContent = zyfApi.formatNumber(zyf_data.stats.users);
            document.getElementById('zyf_stat_reviews').textContent = zyfApi.formatNumber(zyf_data.stats.reviewCount);
            document.getElementById('zyf_stat_rating').textContent = Number(zyf_data.stats.avgRating).toFixed(2);

            zyf_renderMonthly(zyf_data.monthly);
            zyf_renderRating(zyf_data.ratingDistribution, zyf_data.stats.avgRating);
        } catch (zyf_error) {
            console.error('[zyf] 加载品类详情失败：', zyf_error);
            document.getElementById('zyf_category_name').innerHTML = '品类加载失败';
            document.getElementById('zyf_category_desc').textContent = zyf_error.message + '，请返回品类列表重试。';
            document.getElementById('zyf_review_list').innerHTML =
                '<p class="zyf_empty">无法读取品类详情</p>';
        }
    }

    function zyf_bindEvents() {
        document.getElementById('zyf_review_prev').addEventListener('click', function () {
            if (zyf_reviewPage > 1) {
                zyf_reviewPage -= 1;
                zyf_loadReviews();
            }
        });
        document.getElementById('zyf_review_next').addEventListener('click', function () {
            var zyf_pages = Math.max(1, Math.ceil(zyf_reviewTotal / zyf_reviewPageSize));
            if (zyf_reviewPage < zyf_pages) {
                zyf_reviewPage += 1;
                zyf_loadReviews();
            }
        });

        document.querySelectorAll('#zyf_star_picker button').forEach(function (zyf_btn) {
            zyf_btn.addEventListener('click', function () {
                zyf_selectedRating = Number(zyf_btn.dataset.zyfStar);
                zyf_updateStarPicker();
            });
        });

        document.getElementById('zyf_review_form').addEventListener('submit', async function (zyf_event) {
            zyf_event.preventDefault();
            var zyf_content = document.getElementById('zyf_review_content').value.trim();
            if (!zyf_selectedRating) {
                zyf_showMsg('请先选择 1-5 星评分', 'error');
                return;
            }
            if (zyf_content.length < 5 || zyf_content.length > 200) {
                zyf_showMsg('评价内容需为 5-200 个字符', 'error');
                return;
            }

            var zyf_submit = document.getElementById('zyf_review_submit');
            zyf_submit.disabled = true;
            zyf_submit.textContent = '提交中…';
            try {
                var zyf_result = await zyfApi.request('/reviews', {
                    method: 'POST',
                    body: {
                        categoryId: zyf_categoryId,
                        rating: zyf_selectedRating,
                        content: zyf_content
                    }
                });
                zyf_showMsg('评价提交成功，感谢你的反馈', 'ok');
                document.getElementById('zyf_review_content').value = '';
                zyf_selectedRating = 0;
                zyf_updateStarPicker();
                zyf_reviewPage = 1;
                await zyf_loadDetail();
                await zyf_loadReviews();

                var zyf_createdReview = zyf_result.review;
                zyf_createdReview.user = (zyfApi.getUser() || {}).nickname || '我';
                var zyf_box = document.getElementById('zyf_review_list');
                if (!zyf_box.querySelector('[data-zyf-review-id="' + zyf_createdReview.id + '"]')) {
                    zyf_box.querySelector('.zyf_empty') && (zyf_box.innerHTML = '');
                    zyf_box.insertAdjacentHTML('afterbegin', zyf_reviewMarkup(zyf_createdReview));
                    zyf_reviewTotal += 1;
                    zyf_updatePager();
                }
            } catch (zyf_error) {
                console.error('[zyf] 提交评价失败：', zyf_error);
                zyf_showMsg(zyf_error.message, 'error');
            } finally {
                zyf_submit.disabled = false;
                zyf_submit.textContent = '提交评价';
            }
        });

        window.addEventListener('resize', function () {
            if (zyf_chart) {
                zyf_chart.resize();
            }
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (!zyf_categoryId || zyf_categoryId < 1) {
            document.getElementById('zyf_category_name').innerHTML = '品类编号 <span>不合法</span>';
            document.getElementById('zyf_category_desc').textContent = '请从品类列表进入详情页。';
            document.getElementById('zyf_review_list').innerHTML =
                '<p class="zyf_empty"><a href="list.html">返回品类列表</a></p>';
            return;
        }
        zyf_setupReviewForm();
        zyf_updateStarPicker();
        zyf_bindEvents();
        zyf_loadDetail();
        zyf_loadReviews();
    });
})();
