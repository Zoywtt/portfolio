/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：品类列表页脚本，请求品类汇总数据并渲染卡片、统计与关键词筛选
 */
(function () {
    'use strict';

    var zyf_allCategories = [];
    var zyf_iconMap = {
        lighting: 'zyf_icon_sun',
        security: 'zyf_icon_camera',
        climate: 'zyf_icon_ac',
        av: 'zyf_icon_speaker',
        curtain: 'zyf_icon_curtain',
        cleaning: 'zyf_icon_automation',
        kitchen: 'zyf_icon_gas',
        lock: 'zyf_icon_lock'
    };

    function zyf_renderCards(zyf_list) {
        var zyf_grid = document.getElementById('zyf_category_grid');
        var zyf_meta = document.getElementById('zyf_list_meta');

        if (!zyf_list.length) {
            zyf_grid.innerHTML = '<p class="zyf_empty">没有匹配的品类，请更换关键词</p>';
            zyf_meta.textContent = '筛选结果 0 个品类';
            return;
        }

        zyf_meta.textContent = '筛选结果 ' + zyf_list.length + ' 个品类';
        zyf_grid.innerHTML = zyf_list.map(function (zyf_item) {
            var zyf_icon = zyf_iconMap[zyf_item.code] || 'zyf_icon_house';
            return '' +
                '<a class="zyf_cat_card" href="detail.html?id=' + encodeURIComponent(zyf_item.id) + '">' +
                '<span class="zyf_cat_top">' +
                '<span class="zyf_cat_icon"><span class="zyf_icon_extra ' + zyf_icon + '" aria-hidden="true"></span></span>' +
                '<span class="zyf_cat_index">NO.' + String(zyf_item.id).padStart(2, '0') + '</span>' +
                '</span>' +
                '<span class="zyf_cat_name">' + zyfApi.escape(zyf_item.name) + '</span>' +
                '<span class="zyf_cat_desc">' + zyfApi.escape(zyf_item.description) + '</span>' +
                '<div class="zyf_cat_meta">' +
                '<div><strong>' + zyfApi.formatNumber(zyf_item.usageTimes) + '</strong><span>使用次数</span></div>' +
                '<div><strong>' + zyfApi.formatNumber(zyf_item.users) + '</strong><span>使用用户</span></div>' +
                '<div><strong>' + zyfApi.formatNumber(zyf_item.reviewCount) + '</strong><span>评价条数</span></div>' +
                '</div>' +
                '<span class="zyf_cat_footer">' +
                '<span class="zyf_stars">' + zyfApi.stars(zyf_item.avgRating) + '</span>' +
                '<span>' + Number(zyf_item.avgRating).toFixed(2) + ' 分</span>' +
                '</span>' +
                '<span class="zyf_cat_footer">' +
                '<span>2026.' + String(zyf_item.launchMonth).padStart(2, '0') + ' 上线</span>' +
                '<span class="zyf_cat_arrow" aria-hidden="true">→</span>' +
                '</span>' +
                '</a>';
        }).join('');
    }

    function zyf_applyFilter() {
        var zyf_keyword = document.getElementById('zyf_list_search').value.trim().toLowerCase();
        if (!zyf_keyword) {
            zyf_renderCards(zyf_allCategories);
            return;
        }
        zyf_renderCards(zyf_allCategories.filter(function (zyf_item) {
            return (zyf_item.name + ' ' + zyf_item.description + ' ' + zyf_item.code)
                .toLowerCase()
                .indexOf(zyf_keyword) >= 0;
        }));
    }

    async function zyf_init() {
        try {
            var zyf_data = await zyfApi.request('/categories');
            zyf_allCategories = zyf_data.list || [];

            var zyf_weighted = 0;
            var zyf_weight = 0;
            zyf_allCategories.forEach(function (zyf_item) {
                zyf_weighted += Number(zyf_item.avgRating) * Number(zyf_item.reviewCount);
                zyf_weight += Number(zyf_item.reviewCount);
            });

            document.getElementById('zyf_total_categories').textContent = zyf_data.total;
            document.getElementById('zyf_total_times').textContent = zyfApi.formatNumber(zyf_data.totalTimes);
            document.getElementById('zyf_total_reviews').textContent = zyfApi.formatNumber(zyf_data.totalReviews);
            document.getElementById('zyf_avg_rating').textContent =
                zyf_weight ? (zyf_weighted / zyf_weight).toFixed(2) : '--';

            zyf_renderCards(zyf_allCategories);
        } catch (zyf_error) {
            console.error('[zyf] 加载品类列表失败：', zyf_error);
            document.getElementById('zyf_category_grid').innerHTML =
                '<p class="zyf_empty">品类数据加载失败：' + zyfApi.escape(zyf_error.message) + '</p>';
            document.getElementById('zyf_list_meta').textContent = '数据加载失败';
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.getElementById('zyf_list_search').addEventListener('input', zyf_applyFilter);
        zyf_init();
    });
})();
