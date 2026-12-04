/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-23 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：AI 新闻详情页，按 URL 中的 zyf_id 直连 Supabase REST 接口查询并渲染完整内容
 */
(function () {
  'use strict';

  const zyf_api = window.zyf_supabase_api;
  const zyf_query = new URLSearchParams(window.location.search);
  const zyf_raw_id = zyf_query.get('zyf_id');
  const zyf_news_id = Number(zyf_raw_id);

  const zyf_dom = {
    zyf_state: document.getElementById('zyf_detail_state'),
    zyf_article: document.getElementById('zyf_detail_article'),
    zyf_category: document.getElementById('zyf_detail_category'),
    zyf_time: document.getElementById('zyf_detail_time'),
    zyf_source: document.getElementById('zyf_detail_source'),
    zyf_id: document.getElementById('zyf_detail_id'),
    zyf_featured: document.getElementById('zyf_detail_featured'),
    zyf_title: document.getElementById('zyf_detail_title'),
    zyf_summary: document.getElementById('zyf_detail_summary'),
    zyf_cover: document.getElementById('zyf_detail_cover_img'),
    zyf_tags: document.getElementById('zyf_detail_tags'),
    zyf_content: document.getElementById('zyf_detail_content'),
    zyf_author: document.getElementById('zyf_detail_author'),
    zyf_origin: document.getElementById('zyf_detail_origin')
  };

  /**
   * 格式化时间：yyyy-mm-dd hh:mm
   * @param {string} zyf_value ISO 时间
   * @returns {string} 格式化结果
   */
  function zyf_formatTime(zyf_value) {
    const zyf_date = new Date(zyf_value);
    if (Number.isNaN(zyf_date.getTime())) {
      return '-';
    }
    const zyf_pad = (zyf_num) => String(zyf_num).padStart(2, '0');
    return (
      `${zyf_date.getFullYear()}-${zyf_pad(zyf_date.getMonth() + 1)}-${zyf_pad(zyf_date.getDate())}` +
      ` ${zyf_pad(zyf_date.getHours())}:${zyf_pad(zyf_date.getMinutes())}`
    );
  }

  /**
   * 展示状态提示
   * @param {string} zyf_msg 提示内容
   * @param {boolean} zyf_is_error 是否为错误
   */
  function zyf_showState(zyf_msg, zyf_is_error) {
    zyf_dom.zyf_state.hidden = false;
    zyf_dom.zyf_state.textContent = zyf_msg;
    zyf_dom.zyf_state.classList.toggle('zyf_error', Boolean(zyf_is_error));
  }

  /**
   * 渲染详情
   * @param {Object} zyf_news 新闻数据
   */
  function zyf_renderDetail(zyf_news) {
    console.log('[zyf903] 新闻详情数据：', zyf_news);

    zyf_dom.zyf_category.textContent = zyf_news.zyf_category;
    zyf_dom.zyf_time.textContent = zyf_formatTime(zyf_news.zyf_publish_time);
    zyf_dom.zyf_source.textContent = `来源：${zyf_news.zyf_source}`;
    zyf_dom.zyf_id.textContent = `编号：${zyf_news.zyf_id}`;
    zyf_dom.zyf_title.textContent = zyf_news.zyf_title;
    zyf_dom.zyf_summary.textContent = zyf_news.zyf_summary;
    zyf_dom.zyf_author.textContent = `作者：${zyf_news.zyf_author} ｜ 阅读量：${zyf_news.zyf_read_count}`;

    zyf_dom.zyf_featured.hidden = !zyf_news.zyf_featured;

    // 封面图：数据库存的是本地相对路径
    zyf_dom.zyf_cover.src = zyf_news.zyf_cover_url || 'images/zyf_news_ai.jpg';
    zyf_dom.zyf_cover.alt = zyf_news.zyf_title;

    // 原文链接
    if (zyf_news.zyf_origin_url) {
      zyf_dom.zyf_origin.href = zyf_news.zyf_origin_url;
      zyf_dom.zyf_origin.hidden = false;
    } else {
      zyf_dom.zyf_origin.hidden = true;
    }

    // 标签
    zyf_dom.zyf_tags.textContent = '';
    const zyf_tags = Array.isArray(zyf_news.zyf_tags) ? zyf_news.zyf_tags : [];
    zyf_tags.forEach(function (zyf_tag) {
      const zyf_tag_el = document.createElement('span');
      zyf_tag_el.className = 'zyf_tag';
      zyf_tag_el.textContent = `# ${zyf_tag}`;
      zyf_dom.zyf_tags.appendChild(zyf_tag_el);
    });

    // 正文按空行拆分为段落
    const zyf_content = String(zyf_news.zyf_content || zyf_news.zyf_summary || '').trim();
    zyf_dom.zyf_content.textContent = '';
    zyf_content.split(/\n+/).forEach(function (zyf_paragraph) {
      if (!zyf_paragraph.trim()) {
        return;
      }
      const zyf_p = document.createElement('p');
      zyf_p.textContent = zyf_paragraph.trim();
      zyf_dom.zyf_content.appendChild(zyf_p);
    });

    document.title = `${zyf_news.zyf_title} | zyf903`;
    zyf_dom.zyf_state.hidden = true;
    zyf_dom.zyf_article.hidden = false;
  }

  /**
   * 加载详情
   */
  async function zyf_loadDetail() {
    if (!Number.isInteger(zyf_news_id) || zyf_news_id <= 0) {
      zyf_showState('新闻编号不合法，请从新闻列表进入详情页。', true);
      console.error('[zyf903] 新闻详情参数不合法：', zyf_raw_id);
      return;
    }

    try {
      const zyf_news = await zyf_api.zyf_fetchNewsDetail(zyf_news_id);
      if (!zyf_news) {
        zyf_showState(`未找到编号为 ${zyf_news_id} 的新闻，可能已被删除。`, true);
        return;
      }
      zyf_renderDetail(zyf_news);
    } catch (zyf_err) {
      console.error('[zyf903] 获取新闻详情失败：', zyf_err.message, zyf_err.zyf_status || '');
      zyf_showState(`获取新闻详情失败：${zyf_err.message}`, true);
    }
  }

  zyf_loadDetail();
})();
