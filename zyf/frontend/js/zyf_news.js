/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-23 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：AI 新闻列表页交互，直连 Supabase REST 接口完成筛选、分页与分类分布展示
 */
(function () {
  'use strict';

  const zyf_api = window.zyf_supabase_api;
  const zyf_page_size = zyf_api.zyf_config.zyf_page_size;

  const zyf_dom = {
    zyf_api_link: document.getElementById('zyf_api_link'),
    zyf_raw_pre: document.getElementById('zyf_raw_pre'),
    zyf_raw_toggle: document.getElementById('zyf_raw_toggle'),
    zyf_keyword: document.getElementById('zyf_keyword'),
    zyf_category: document.getElementById('zyf_category'),
    zyf_search_btn: document.getElementById('zyf_search_btn'),
    zyf_reset_btn: document.getElementById('zyf_reset_btn'),
    zyf_total: document.getElementById('zyf_total'),
    zyf_state_text: document.getElementById('zyf_state_text'),
    zyf_news_list: document.getElementById('zyf_news_list'),
    zyf_more_btn: document.getElementById('zyf_more_btn'),
    zyf_more_text: document.getElementById('zyf_more_text'),
    zyf_tip: document.getElementById('zyf_tip'),
    zyf_chart: document.getElementById('zyf_chart'),
    zyf_chart_meta: document.getElementById('zyf_chart_meta')
  };

  // 页面状态
  const zyf_state = {
    zyf_keyword: '',
    zyf_category: '',
    zyf_page: 1,
    zyf_total: 0,
    zyf_loaded: 0,
    zyf_loading: false
  };

  let zyf_chart_instance = null;

  /**
   * 展示提示条
   * @param {string} zyf_msg 提示内容
   * @param {boolean} zyf_is_error 是否为错误
   */
  function zyf_showTip(zyf_msg, zyf_is_error) {
    zyf_dom.zyf_tip.hidden = false;
    zyf_dom.zyf_tip.textContent = zyf_msg;
    zyf_dom.zyf_tip.classList.toggle('zyf_tip_error', Boolean(zyf_is_error));
  }

  /**
   * 隐藏提示条
   */
  function zyf_hideTip() {
    zyf_dom.zyf_tip.hidden = true;
    zyf_dom.zyf_tip.textContent = '';
  }

  /**
   * 格式化发布时间
   * @param {string} zyf_time ISO 时间字符串
   * @returns {string} yyyy-mm-dd hh:mm
   */
  function zyf_formatTime(zyf_time) {
    if (!zyf_time) {
      return '未知时间';
    }
    const zyf_date = new Date(zyf_time);
    if (Number.isNaN(zyf_date.getTime())) {
      return String(zyf_time);
    }
    const zyf_pad = (zyf_num) => String(zyf_num).padStart(2, '0');
    return (
      `${zyf_date.getFullYear()}-${zyf_pad(zyf_date.getMonth() + 1)}-${zyf_pad(zyf_date.getDate())} ` +
      `${zyf_pad(zyf_date.getHours())}:${zyf_pad(zyf_date.getMinutes())}`
    );
  }

  /**
   * 创建一条新闻卡片
   * @param {Object} zyf_item 新闻数据
   * @returns {HTMLElement} 卡片元素
   */
  function zyf_createCard(zyf_item) {
    const zyf_card = document.createElement('a');
    zyf_card.className = 'zyf_news_item';
    zyf_card.href = `news_detail.html?zyf_id=${encodeURIComponent(zyf_item.zyf_id)}`;
    zyf_card.setAttribute('title', '查看新闻详情');

    // 封面图（本地资源，缺失时降级为占位底色）
    const zyf_cover = document.createElement('img');
    zyf_cover.className = 'zyf_news_cover';
    zyf_cover.loading = 'lazy';
    zyf_cover.alt = zyf_item.zyf_title;
    zyf_cover.src = zyf_item.zyf_cover_url || 'images/zyf_news_ai.jpg';

    const zyf_body = document.createElement('div');
    zyf_body.className = 'zyf_news_body';

    const zyf_top = document.createElement('div');
    zyf_top.className = 'zyf_news_top';

    const zyf_category = document.createElement('span');
    zyf_category.className = 'zyf_news_category';
    zyf_category.textContent = zyf_item.zyf_category;

    const zyf_time = document.createElement('span');
    zyf_time.textContent = zyf_formatTime(zyf_item.zyf_publish_time);

    const zyf_source = document.createElement('span');
    zyf_source.textContent = `来源：${zyf_item.zyf_source}`;

    zyf_top.appendChild(zyf_category);
    zyf_top.appendChild(zyf_time);
    zyf_top.appendChild(zyf_source);

    const zyf_title = document.createElement('h2');
    zyf_title.className = 'zyf_news_title';
    zyf_title.textContent = zyf_item.zyf_title;

    const zyf_summary = document.createElement('p');
    zyf_summary.className = 'zyf_news_summary';
    zyf_summary.textContent = zyf_item.zyf_summary;

    const zyf_foot = document.createElement('div');
    zyf_foot.className = 'zyf_news_foot';

    const zyf_tags = Array.isArray(zyf_item.zyf_tags) ? zyf_item.zyf_tags.slice(0, 3) : [];
    zyf_tags.forEach(function (zyf_tag) {
      const zyf_tag_el = document.createElement('span');
      zyf_tag_el.className = 'zyf_tag';
      zyf_tag_el.textContent = `# ${zyf_tag}`;
      zyf_foot.appendChild(zyf_tag_el);
    });

    const zyf_views = document.createElement('span');
    zyf_views.className = 'zyf_news_views';
    zyf_views.textContent = `阅读量：${zyf_item.zyf_read_count}`;

    const zyf_more = document.createElement('span');
    zyf_more.className = 'zyf_news_more';
    zyf_more.textContent = '查看详情 →';

    zyf_foot.appendChild(zyf_views);
    zyf_foot.appendChild(zyf_more);

    zyf_body.appendChild(zyf_top);
    zyf_body.appendChild(zyf_title);
    zyf_body.appendChild(zyf_summary);
    zyf_body.appendChild(zyf_foot);

    zyf_card.appendChild(zyf_cover);
    zyf_card.appendChild(zyf_body);

    return zyf_card;
  }

  /**
   * 追加渲染新闻卡片
   * @param {Array} zyf_rows 新闻数组
   */
  function zyf_appendRows(zyf_rows) {
    if (!Array.isArray(zyf_rows) || zyf_rows.length === 0) {
      return;
    }
    const zyf_fragment = document.createDocumentFragment();
    zyf_rows.forEach(function (zyf_item) {
      zyf_fragment.appendChild(zyf_createCard(zyf_item));
    });
    zyf_dom.zyf_news_list.appendChild(zyf_fragment);
  }

  /**
   * 同步分页按钮与状态文案
   */
  function zyf_syncPager() {
    const zyf_has_more = zyf_state.zyf_loaded < zyf_state.zyf_total;

    zyf_dom.zyf_total.textContent = zyf_state.zyf_total;
    zyf_dom.zyf_more_btn.hidden = !zyf_has_more;
    zyf_dom.zyf_more_btn.disabled = zyf_state.zyf_loading;
    zyf_dom.zyf_state_text.textContent = zyf_state.zyf_loading
      ? '正在请求 Supabase 数据...'
      : `已显示 ${zyf_state.zyf_loaded} / ${zyf_state.zyf_total} 条`;

    zyf_dom.zyf_more_text.textContent = zyf_has_more
      ? `每页 ${zyf_page_size} 条，点击继续加载`
      : zyf_state.zyf_total > 0
        ? '已加载全部数据'
        : '';
  }

  /**
   * 请求并渲染新闻
   * @param {boolean} zyf_is_reset 是否重置列表并回到第一页
   */
  async function zyf_loadNews(zyf_is_reset) {
    if (zyf_state.zyf_loading) {
      return;
    }

    if (zyf_is_reset) {
      zyf_state.zyf_page = 1;
      zyf_state.zyf_loaded = 0;
      zyf_state.zyf_total = 0;
      zyf_dom.zyf_news_list.textContent = '';
      zyf_hideTip();
    }

    zyf_state.zyf_loading = true;
    zyf_state.zyf_keyword = zyf_dom.zyf_keyword.value.trim();
    zyf_state.zyf_category = zyf_dom.zyf_category.value;
    zyf_syncPager();

    try {
      const zyf_result = await zyf_api.zyf_fetchNews({
        zyf_keyword: zyf_state.zyf_keyword,
        zyf_category: zyf_state.zyf_category,
        zyf_page: zyf_state.zyf_page,
        zyf_page_size: zyf_page_size
      });

      zyf_state.zyf_total = zyf_result.zyf_total === null
        ? zyf_state.zyf_loaded + zyf_result.zyf_rows.length
        : zyf_result.zyf_total;
      zyf_state.zyf_loaded += zyf_result.zyf_rows.length;

      zyf_appendRows(zyf_result.zyf_rows);

      zyf_dom.zyf_raw_pre.textContent = JSON.stringify(
        {
          zyf_source: 'supabase/rest/v1/zyf_ai_news',
          zyf_total: zyf_state.zyf_total,
          zyf_page: zyf_state.zyf_page,
          zyf_rows: zyf_result.zyf_rows
        },
        null,
        2
      );

      if (zyf_result.zyf_rows.length === 0) {
        zyf_showTip('没有匹配的新闻数据，请调整关键词或分类后重试。', false);
      }
    } catch (zyf_err) {
      console.error('[zyf903] 获取新闻列表失败：', zyf_err.message, zyf_err.zyf_status || '');
      zyf_dom.zyf_raw_pre.textContent = `请求失败：${zyf_err.message}`;
      zyf_showTip(`获取新闻列表失败：${zyf_err.message}`, true);
    } finally {
      zyf_state.zyf_loading = false;
      zyf_syncPager();
    }
  }

  /**
   * 加载更多（下一页）
   */
  function zyf_loadMore() {
    if (zyf_state.zyf_loaded >= zyf_state.zyf_total) {
      return;
    }
    zyf_state.zyf_page += 1;
    zyf_loadNews(false);
  }

  /**
   * 构建分类下拉选项
   * @param {Array} zyf_stats [{ zyf_category, zyf_count }]
   */
  function zyf_fillCategories(zyf_stats) {
    zyf_dom.zyf_category.textContent = '';
    const zyf_all = document.createElement('option');
    zyf_all.value = '';
    zyf_all.textContent = '全部分类';
    zyf_dom.zyf_category.appendChild(zyf_all);

    zyf_stats.forEach(function (zyf_item) {
      const zyf_option = document.createElement('option');
      zyf_option.value = zyf_item.zyf_category;
      zyf_option.textContent = `${zyf_item.zyf_category}（${zyf_item.zyf_count}）`;
      zyf_dom.zyf_category.appendChild(zyf_option);
    });
  }

  /**
   * 渲染分类分布图（Chart.js 已本地化到 vendor 目录）
   * @param {Array} zyf_stats [{ zyf_category, zyf_count }]
   */
  function zyf_renderChart(zyf_stats) {
    const zyf_total = zyf_stats.reduce(function (zyf_sum, zyf_item) {
      return zyf_sum + zyf_item.zyf_count;
    }, 0);

    zyf_dom.zyf_chart_meta.textContent = `${zyf_stats.length} 个分类 · ${zyf_total} 条`;

    if (typeof window.Chart === 'undefined') {
      console.error('[zyf903] Chart.js 未加载，跳过分类分布图渲染');
      return;
    }

    if (zyf_chart_instance) {
      zyf_chart_instance.destroy();
      zyf_chart_instance = null;
    }

    const zyf_labels = zyf_stats.map(function (zyf_item) {
      return zyf_item.zyf_category;
    });
    const zyf_values = zyf_stats.map(function (zyf_item) {
      return zyf_item.zyf_count;
    });

    zyf_chart_instance = new window.Chart(zyf_dom.zyf_chart.getContext('2d'), {
      type: 'bar',
      data: {
        labels: zyf_labels,
        datasets: [
          {
            label: '新闻条数',
            data: zyf_values,
            backgroundColor: 'rgba(255, 87, 34, 0.55)',
            borderColor: '#ff5722',
            borderWidth: 1,
            borderRadius: 3,
            maxBarThickness: 44
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 400 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#121212',
            borderColor: '#3a3a3a',
            borderWidth: 1,
            titleColor: '#ececec',
            bodyColor: '#b8b8b8'
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#8a8a8a', font: { size: 11 } },
            border: { color: '#2a2a2a' }
          },
          y: {
            beginAtZero: true,
            suggestedMax: Math.max.apply(null, zyf_values) + 1,
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#8a8a8a', precision: 0, font: { size: 11 } },
            border: { color: '#2a2a2a' }
          }
        }
      }
    });
  }

  /**
   * 初始化分类数据（下拉 + 分布图）
   */
  async function zyf_loadCategoryStats() {
    try {
      const zyf_stats = await zyf_api.zyf_fetchCategoryStats();
      zyf_fillCategories(zyf_stats);
      zyf_renderChart(zyf_stats);
    } catch (zyf_err) {
      console.error('[zyf903] 获取分类统计失败：', zyf_err.message);
      zyf_dom.zyf_chart_meta.textContent = '统计失败';
      zyf_showTip(`获取分类统计失败：${zyf_err.message}`, true);
    }
  }

  /**
   * 重置筛选条件
   */
  function zyf_resetFilter() {
    zyf_dom.zyf_keyword.value = '';
    zyf_dom.zyf_category.value = '';
    zyf_loadNews(true);
  }

  /**
   * 切换原始 JSON 展示
   */
  function zyf_toggleRaw() {
    const zyf_hidden = zyf_dom.zyf_raw_pre.hidden;
    zyf_dom.zyf_raw_pre.hidden = !zyf_hidden;
    zyf_dom.zyf_raw_toggle.textContent = zyf_hidden ? '收起' : '展开';
  }

  // 补全数据接口地址展示
  const zyf_table_url = `${zyf_api.zyf_config.zyf_url}/rest/v1/${zyf_api.zyf_config.zyf_table}?select=*`;
  zyf_dom.zyf_api_link.href = zyf_table_url;
  zyf_dom.zyf_api_link.textContent = zyf_table_url;

  if (window.location.protocol === 'file:') {
    console.log('[zyf903] 当前通过 file:// 打开，Supabase 允许跨域，可正常读取数据');
  }

  // 绑定事件
  zyf_dom.zyf_search_btn.addEventListener('click', function () {
    zyf_loadNews(true);
  });
  zyf_dom.zyf_reset_btn.addEventListener('click', zyf_resetFilter);
  zyf_dom.zyf_category.addEventListener('change', function () {
    zyf_loadNews(true);
  });
  zyf_dom.zyf_more_btn.addEventListener('click', zyf_loadMore);
  zyf_dom.zyf_raw_toggle.addEventListener('click', zyf_toggleRaw);
  zyf_dom.zyf_keyword.addEventListener('keydown', function (zyf_event) {
    if (zyf_event.key === 'Enter') {
      zyf_loadNews(true);
    }
  });

  // 启动：先出列表，再补齐分类统计
  zyf_loadNews(true);
  zyf_loadCategoryStats();
})();
