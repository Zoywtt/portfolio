/**
 * 姓名：【需修改：zyf】 | 学号：【需修改：903】 | 时间：2026-11-09 | 大模型：{DeepSeek-4.1-Flash}
 * 文件说明：首页 Canvas 背景动画（粒子网络，鼠标联动），纯原生实现
 */
(function () {
  'use strict';

  const zyf_canvas = document.getElementById('zyf_canvas_bg');
  if (!zyf_canvas) {
    return;
  }
  const zyf_ctx = zyf_canvas.getContext('2d');

  const zyf_state = {
    zyf_width: 0,
    zyf_height: 0,
    zyf_dpr: window.devicePixelRatio || 1,
    zyf_particles: [],
    zyf_mouse: { zyf_x: -9999, zyf_y: -9999 }
  };

  const zyf_config = {
    zyf_max_particles: 90,
    zyf_link_distance: 140,
    zyf_mouse_distance: 170,
    zyf_speed: 0.32
  };

  /**
   * 生成粒子集合
   */
  function zyf_createParticles() {
    const zyf_count = Math.min(
      zyf_config.zyf_max_particles,
      Math.round((zyf_state.zyf_width * zyf_state.zyf_height) / 16000)
    );

    zyf_state.zyf_particles = [];
    for (let zyf_i = 0; zyf_i < zyf_count; zyf_i += 1) {
      zyf_state.zyf_particles.push({
        zyf_x: Math.random() * zyf_state.zyf_width,
        zyf_y: Math.random() * zyf_state.zyf_height,
        zyf_vx: (Math.random() - 0.5) * zyf_config.zyf_speed * 2,
        zyf_vy: (Math.random() - 0.5) * zyf_config.zyf_speed * 2,
        zyf_r: Math.random() * 1.6 + 0.7
      });
    }
  }

  /**
   * 适配画布尺寸（含高清屏）
   */
  function zyf_resizeCanvas() {
    zyf_state.zyf_dpr = window.devicePixelRatio || 1;
    zyf_state.zyf_width = window.innerWidth;
    zyf_state.zyf_height = window.innerHeight;

    zyf_canvas.width = Math.round(zyf_state.zyf_width * zyf_state.zyf_dpr);
    zyf_canvas.height = Math.round(zyf_state.zyf_height * zyf_state.zyf_dpr);
    zyf_ctx.setTransform(zyf_state.zyf_dpr, 0, 0, zyf_state.zyf_dpr, 0, 0);

    zyf_createParticles();
  }

  /**
   * 绘制一帧：粒子移动、连线、鼠标吸附
   */
  function zyf_drawFrame() {
    zyf_ctx.clearRect(0, 0, zyf_state.zyf_width, zyf_state.zyf_height);

    const zyf_particles = zyf_state.zyf_particles;
    const zyf_len = zyf_particles.length;

    for (let zyf_i = 0; zyf_i < zyf_len; zyf_i += 1) {
      const zyf_p = zyf_particles[zyf_i];
      zyf_p.zyf_x += zyf_p.zyf_vx;
      zyf_p.zyf_y += zyf_p.zyf_vy;

      // 边界反弹
      if (zyf_p.zyf_x < 0 || zyf_p.zyf_x > zyf_state.zyf_width) {
        zyf_p.zyf_vx *= -1;
      }
      if (zyf_p.zyf_y < 0 || zyf_p.zyf_y > zyf_state.zyf_height) {
        zyf_p.zyf_vy *= -1;
      }

      // 绘制粒子
      const zyf_mouse_dx = zyf_p.zyf_x - zyf_state.zyf_mouse.zyf_x;
      const zyf_mouse_dy = zyf_p.zyf_y - zyf_state.zyf_mouse.zyf_y;
      const zyf_mouse_gap = Math.hypot(zyf_mouse_dx, zyf_mouse_dy);
      const zyf_near_mouse = zyf_mouse_gap < zyf_config.zyf_mouse_distance;

      zyf_ctx.beginPath();
      zyf_ctx.arc(zyf_p.zyf_x, zyf_p.zyf_y, zyf_p.zyf_r, 0, Math.PI * 2);
      zyf_ctx.fillStyle = zyf_near_mouse
        ? 'rgba(0, 212, 255, 0.9)'
        : 'rgba(255, 87, 34, 0.75)';
      zyf_ctx.fill();

      // 粒子之间连线
      for (let zyf_j = zyf_i + 1; zyf_j < zyf_len; zyf_j += 1) {
        const zyf_q = zyf_particles[zyf_j];
        const zyf_gap = Math.hypot(zyf_p.zyf_x - zyf_q.zyf_x, zyf_p.zyf_y - zyf_q.zyf_y);

        if (zyf_gap < zyf_config.zyf_link_distance) {
          zyf_ctx.beginPath();
          zyf_ctx.moveTo(zyf_p.zyf_x, zyf_p.zyf_y);
          zyf_ctx.lineTo(zyf_q.zyf_x, zyf_q.zyf_y);
          zyf_ctx.strokeStyle = `rgba(255, 87, 34, ${(1 - zyf_gap / zyf_config.zyf_link_distance) * 0.22})`;
          zyf_ctx.lineWidth = 1;
          zyf_ctx.stroke();
        }
      }

      // 鼠标与粒子连线
      if (zyf_near_mouse) {
        zyf_ctx.beginPath();
        zyf_ctx.moveTo(zyf_p.zyf_x, zyf_p.zyf_y);
        zyf_ctx.lineTo(zyf_state.zyf_mouse.zyf_x, zyf_state.zyf_mouse.zyf_y);
        zyf_ctx.strokeStyle = `rgba(0, 212, 255, ${(1 - zyf_mouse_gap / zyf_config.zyf_mouse_distance) * 0.5})`;
        zyf_ctx.lineWidth = 1;
        zyf_ctx.stroke();
      }
    }

    window.requestAnimationFrame(zyf_drawFrame);
  }

  window.addEventListener('resize', zyf_resizeCanvas);
  window.addEventListener('mousemove', function (zyf_event) {
    zyf_state.zyf_mouse.zyf_x = zyf_event.clientX;
    zyf_state.zyf_mouse.zyf_y = zyf_event.clientY;
  });
  window.addEventListener('mouseleave', function () {
    zyf_state.zyf_mouse.zyf_x = -9999;
    zyf_state.zyf_mouse.zyf_y = -9999;
  });

  zyf_resizeCanvas();
  window.requestAnimationFrame(zyf_drawFrame);
})();
