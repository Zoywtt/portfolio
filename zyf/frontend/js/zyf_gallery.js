/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：科技图文列表页逻辑，请求 /api/zyf_gallery 并渲染图文卡片
 */
(function () {
  'use strict';

  const zyf_config = {
    zyf_api_url: '/api/zyf_gallery',
    zyf_category_url: '/api/zyf_gallery/categories'
  };

  const zyf_is_file = window.location.protocol === 'file:';

  const zyf_dom = {
    zyf_list: document.getElementById('zyf_gallery_list'),
    zyf_total: document.getElementById('zyf_gallery_total'),
    zyf_category: document.getElementById('zyf_gallery_category'),
    zyf_tip: document.getElementById('zyf_gallery_tip')
  };

  /**
   * 转义 HTML，避免数据中的特殊字符破坏结构
   */
  function zyf_escapeHtml(zyf_text) {
    return String(zyf_text == null ? '' : zyf_text).replace(/[&<>"']/g, function (zyf_char) {
      const zyf_map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return zyf_map[zyf_char];
    });
  }

  /**
   * 统一日期显示为 yyyy-mm-dd
   */
  function zyf_formatDate(zyf_value) {
    if (!zyf_value) {
      return '-';
    }
    return String(zyf_value).slice(0, 10);
  }

  function zyf_showTip(zyf_msg, zyf_is_error) {
    zyf_dom.zyf_tip.hidden = false;
    zyf_dom.zyf_tip.textContent = zyf_msg;
    zyf_dom.zyf_tip.classList.toggle('zyf_tip_error', Boolean(zyf_is_error));
  }

  function zyf_hideTip() {
    zyf_dom.zyf_tip.hidden = true;
    zyf_dom.zyf_tip.textContent = '';
  }

  /**
   * 渲染图文列表
   */
  function zyf_renderList(zyf_list) {
    if (zyf_list.length === 0) {
      zyf_dom.zyf_list.innerHTML = '';
      zyf_showTip('当前筛选条件下没有图文数据。');
      return;
    }
    zyf_hideTip();

    zyf_dom.zyf_list.innerHTML = zyf_list
      .map(function (zyf_item, zyf_index) {
        const zyf_no = String(zyf_index + 1).padStart(2, '0');
        return (
          '<article class="zyf_gallery_item">' +
          '<figure class="zyf_gallery_figure">' +
          '<img src="' + zyf_escapeHtml(zyf_item.zyf_image) + '" alt="' + zyf_escapeHtml(zyf_item.zyf_title) + '" loading="lazy">' +
          '<span class="zyf_gallery_no">NO.' + zyf_no + '</span>' +
          '</figure>' +
          '<div class="zyf_gallery_body">' +
          '<div class="zyf_gallery_meta">' +
          '<span class="zyf_gallery_category">' + zyf_escapeHtml(zyf_item.zyf_category) + '</span>' +
          '<span>' + zyf_formatDate(zyf_item.zyf_shoot_time) + '</span>' +
          '</div>' +
          '<h2 class="zyf_gallery_title">' + zyf_escapeHtml(zyf_item.zyf_title) + '</h2>' +
          '<p class="zyf_gallery_desc">' + zyf_escapeHtml(zyf_item.zyf_summary) + '</p>' +
          '<div class="zyf_gallery_foot">' +
          '<span>LOC ' + zyf_escapeHtml(zyf_item.zyf_location) + '</span>' +
          '<span>DATE ' + zyf_formatDate(zyf_item.zyf_shoot_time) + '</span>' +
          '<span class="zyf_views">VIEWS ' + zyf_escapeHtml(zyf_item.zyf_views) + '</span>' +
          '</div>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  /**
   * 读取图文数据
   */
  async function zyf_loadGallery() {
    const zyf_category = zyf_dom.zyf_category.value;
    let zyf_url = zyf_config.zyf_api_url;
    if (zyf_category) {
      zyf_url += '?zyf_category=' + encodeURIComponent(zyf_category);
    }

    zyf_dom.zyf_total.textContent = '0';
    try {
      const zyf_res = await fetch(zyf_url);
      const zyf_json = await zyf_res.json();
      console.log('[zyf903] 图文列表接口返回：', zyf_json);

      if (zyf_json.code !== 0) {
        throw new Error(zyf_json.msg || '接口返回失败');
      }
      zyf_dom.zyf_total.textContent = zyf_json.data.zyf_total;
      zyf_renderList(zyf_json.data.zyf_list);
    } catch (zyf_err) {
      console.error('[zyf903] 获取图文列表失败：', zyf_err.message);
      zyf_dom.zyf_list.innerHTML = '';
      zyf_showTip('获取图文列表失败：' + zyf_err.message, true);
    }
  }

  /**
   * 读取分类下拉选项
   */
  async function zyf_loadCategories() {
    try {
      const zyf_res = await fetch(zyf_config.zyf_category_url);
      const zyf_json = await zyf_res.json();
      console.log('[zyf903] 图文分类接口返回：', zyf_json);
      if (zyf_json.code !== 0) {
        return;
      }
      zyf_json.data.zyf_categories.forEach(function (zyf_name) {
        const zyf_option = document.createElement('option');
        zyf_option.value = zyf_name;
        zyf_option.textContent = zyf_name;
        zyf_dom.zyf_category.appendChild(zyf_option);
      });
    } catch (zyf_err) {
      console.error('[zyf903] 获取图文分类失败：', zyf_err.message);
    }
  }

  if (zyf_is_file) {
    console.error('[zyf903] 当前页面通过 file:// 直接打开，浏览器禁止跨协议请求后端接口');
    zyf_showTip('检测到使用 file:// 直接打开页面，无法请求后端接口。请先启动后端服务，再访问 http://localhost:8903/gallery.html', true);
    return;
  }

  zyf_dom.zyf_category.addEventListener('change', zyf_loadGallery);
  zyf_loadCategories();
  zyf_loadGallery();
})();
