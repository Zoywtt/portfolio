/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-23 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：Supabase 数据访问层，使用项目公开的 anon key 直连 REST 接口（仅只读）
 */
(function (zyf_global) {
  'use strict';

  // 公开配置（anon key 本身即为可公开的只读密钥，写操作由 RLS 拦截）
  const zyf_config = {
    zyf_ref: 'iohewpciwjokgiscicvq',
    zyf_url: 'https://iohewpciwjokgiscicvq.supabase.co',
    zyf_anon_key:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvaGV3cGNpd2pva2dpc2NpY3ZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MTQ4NTQsImV4cCI6MjExMDk5MDg1NH0.HTwGnnKZZMZI8dJf365StFe3oLiMfsj2CPDw-6j5jsM',
    zyf_table: 'zyf_ai_news',
    zyf_page_size: 6
  };

  /**
   * 生成请求头
   * @param {Object} zyf_extra 额外请求头
   * @returns {Object} 请求头对象
   */
  function zyf_buildHeaders(zyf_extra) {
    const zyf_headers = {
      apikey: zyf_config.zyf_anon_key,
      Authorization: `Bearer ${zyf_config.zyf_anon_key}`,
      Accept: 'application/json'
    };
    return Object.assign(zyf_headers, zyf_extra || {});
  }

  /**
   * 生成完整接口地址
   * @param {Object} zyf_query 查询参数对象
   * @returns {string} 完整地址
   */
  function zyf_buildUrl(zyf_query) {
    const zyf_search = new URLSearchParams();
    Object.keys(zyf_query || {}).forEach(function (zyf_key) {
      const zyf_value = zyf_query[zyf_key];
      if (zyf_value !== undefined && zyf_value !== null && zyf_value !== '') {
        zyf_search.append(zyf_key, String(zyf_value));
      }
    });
    const zyf_suffix = zyf_search.toString();
    const zyf_base = `${zyf_config.zyf_url}/rest/v1/${zyf_config.zyf_table}`;
    return zyf_suffix ? `${zyf_base}?${zyf_suffix}` : zyf_base;
  }

  /**
   * 统一请求封装
   * @param {string} zyf_url 请求地址
   * @param {Object} zyf_headers 额外请求头
   * @returns {Promise<Object>} { zyf_rows, zyf_total, zyf_content_range }
   */
  async function zyf_request(zyf_url, zyf_headers) {
    console.log('[zyf903] Supabase 请求地址：', zyf_url);

    const zyf_response = await fetch(zyf_url, {
      method: 'GET',
      headers: zyf_buildHeaders(zyf_headers),
      cache: 'no-store'
    });

    const zyf_text = await zyf_response.text();
    let zyf_data = null;
    try {
      zyf_data = zyf_text ? JSON.parse(zyf_text) : null;
    } catch (zyf_parse_err) {
      zyf_data = zyf_text;
    }

    console.log('[zyf903] Supabase 响应状态：', zyf_response.status);
    console.log('[zyf903] Supabase 响应数据：', zyf_data);

    if (!zyf_response.ok) {
      const zyf_msg =
        (zyf_data && (zyf_data.message || zyf_data.hint || zyf_data.details)) ||
        `HTTP ${zyf_response.status}`;
      const zyf_error = new Error(zyf_msg);
      zyf_error.zyf_status = zyf_response.status;
      throw zyf_error;
    }

    const zyf_content_range = zyf_response.headers.get('Content-Range') || '';
    let zyf_total = null;
    if (zyf_content_range && zyf_content_range.indexOf('/') !== -1) {
      const zyf_tail = zyf_content_range.split('/')[1];
      if (zyf_tail && zyf_tail !== '*') {
        zyf_total = Number(zyf_tail);
      }
    }

    return {
      zyf_rows: Array.isArray(zyf_data) ? zyf_data : [],
      zyf_total: zyf_total,
      zyf_content_range: zyf_content_range
    };
  }

  /**
   * 清理关键词中的 PostgREST 保留字符
   * @param {string} zyf_keyword 原始关键词
   * @returns {string} 清理后的关键词
   */
  function zyf_cleanKeyword(zyf_keyword) {
    return String(zyf_keyword || '')
      .replace(/[,()*%\\"]/g, ' ')
      .trim();
  }

  /**
   * 分页查询新闻列表
   * @param {Object} zyf_options { zyf_keyword, zyf_category, zyf_page, zyf_page_size }
   * @returns {Promise<Object>} { zyf_rows, zyf_total, zyf_page }
   */
  async function zyf_fetchNews(zyf_options) {
    const zyf_opt = zyf_options || {};
    const zyf_page = Math.max(Number(zyf_opt.zyf_page) || 1, 1);
    const zyf_page_size = Math.max(Number(zyf_opt.zyf_page_size) || zyf_config.zyf_page_size, 1);
    const zyf_keyword = zyf_cleanKeyword(zyf_opt.zyf_keyword);
    const zyf_category = zyf_opt.zyf_category || '';

    const zyf_query = {
      select: '*',
      order: 'zyf_publish_time.desc,zyf_id.desc',
      limit: zyf_page_size,
      offset: (zyf_page - 1) * zyf_page_size
    };

    if (zyf_category) {
      zyf_query.zyf_category = `eq.${zyf_category}`;
    }

    if (zyf_keyword) {
      zyf_query.or = `(zyf_title.ilike.*${zyf_keyword}*,zyf_summary.ilike.*${zyf_keyword}*,zyf_content.ilike.*${zyf_keyword}*)`;
    }

    const zyf_result = await zyf_request(zyf_buildUrl(zyf_query), {
      Prefer: 'count=exact'
    });

    return {
      zyf_rows: zyf_result.zyf_rows,
      zyf_total: zyf_result.zyf_total,
      zyf_page: zyf_page,
      zyf_page_size: zyf_page_size
    };
  }

  /**
   * 查询单条新闻详情
   * @param {number} zyf_id 新闻编号
   * @returns {Promise<Object|null>} 新闻对象
   */
  async function zyf_fetchNewsDetail(zyf_id) {
    const zyf_url = zyf_buildUrl({
      select: '*',
      zyf_id: `eq.${zyf_id}`,
      limit: 1
    });
    const zyf_result = await zyf_request(zyf_url);
    return zyf_result.zyf_rows.length ? zyf_result.zyf_rows[0] : null;
  }

  /**
   * 查询全部分类及数量（用于分类分布图与筛选下拉）
   * @returns {Promise<Array>} [{ zyf_category, zyf_count }]
   */
  async function zyf_fetchCategoryStats() {
    const zyf_url = zyf_buildUrl({
      select: 'zyf_category',
      limit: 1000
    });
    const zyf_result = await zyf_request(zyf_url);
    const zyf_map = new Map();

    zyf_result.zyf_rows.forEach(function (zyf_row) {
      const zyf_name = zyf_row.zyf_category || '未分类';
      zyf_map.set(zyf_name, (zyf_map.get(zyf_name) || 0) + 1);
    });

    return Array.from(zyf_map.entries())
      .map(function (zyf_entry) {
        return { zyf_category: zyf_entry[0], zyf_count: zyf_entry[1] };
      })
      .sort(function (zyf_a, zyf_b) {
        return zyf_b.zyf_count - zyf_a.zyf_count;
      });
  }

  // 暴露到全局，供列表页与详情页共用
  zyf_global.zyf_supabase_api = {
    zyf_config: zyf_config,
    zyf_fetchNews: zyf_fetchNews,
    zyf_fetchNewsDetail: zyf_fetchNewsDetail,
    zyf_fetchCategoryStats: zyf_fetchCategoryStats
  };
})(window);
