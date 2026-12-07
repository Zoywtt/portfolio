/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 功能：Canvas 粒子网络背景、导航收缩、移动菜单、滚动显现、返回顶部与页脚年份
 */
(function () {
    'use strict';

    var zyf_doc = document.documentElement;
    var zyf_canvas = document.getElementById('zyf_canvas');
    var zyf_year = document.getElementById('zyf_year');
    var zyf_nav = document.getElementById('zyf_nav');
    var zyf_backTop = document.getElementById('zyf_backTop');
    var zyf_navToggle = document.getElementById('zyf_navToggle');
    var zyf_mobileMenu = document.getElementById('zyf_mobileMenu');
    var zyf_reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    zyf_doc.classList.add('zyf_js');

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

    if (zyf_year) {
        zyf_year.textContent = String(new Date().getFullYear());
    }

    function zyf_onScroll() {
        var zyf_scrolled = window.scrollY > 20;

        if (zyf_nav) {
            zyf_nav.classList.toggle('zyf_scrolled', zyf_scrolled);
        }

        if (zyf_backTop) {
            zyf_backTop.classList.toggle('zyf_show', window.scrollY > 600);
        }
    }

    window.addEventListener('scroll', zyf_onScroll, { passive: true });
    zyf_onScroll();

    if (zyf_backTop) {
        zyf_backTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: zyf_reduced ? 'auto' : 'smooth' });
        });
    }

    function zyf_closeMenu() {
        if (!zyf_mobileMenu || !zyf_navToggle) {
            return;
        }

        zyf_mobileMenu.classList.remove('zyf_menu_open');
        zyf_navToggle.classList.remove('zyf_open');
        zyf_navToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    }

    if (zyf_navToggle && zyf_mobileMenu) {
        zyf_navToggle.addEventListener('click', function () {
            var zyf_opened = zyf_mobileMenu.classList.toggle('zyf_menu_open');

            zyf_navToggle.classList.toggle('zyf_open', zyf_opened);
            zyf_navToggle.setAttribute('aria-expanded', zyf_opened ? 'true' : 'false');
            document.body.style.overflow = zyf_opened ? 'hidden' : '';
        });

        zyf_mobileMenu.querySelectorAll('a').forEach(function (zyf_link) {
            zyf_link.addEventListener('click', zyf_closeMenu);
        });
    }

    document.addEventListener('keydown', function (zyf_event) {
        if (zyf_event.key === 'Escape') {
            zyf_closeMenu();
        }
    });

    window.addEventListener('resize', function () {
        if (window.innerWidth > 980) {
            zyf_closeMenu();
        }
    });

    var zyf_reveals = document.querySelectorAll('.zyf_reveal');

    if (zyf_reveals.length) {
        if ('IntersectionObserver' in window && !zyf_reduced) {
            var zyf_revealObserver = new IntersectionObserver(function (zyf_entries) {
                zyf_entries.forEach(function (zyf_entry) {
                    if (zyf_entry.isIntersecting) {
                        zyf_entry.target.classList.add('zyf_visible');
                        zyf_revealObserver.unobserve(zyf_entry.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

            zyf_reveals.forEach(function (zyf_element) {
                zyf_revealObserver.observe(zyf_element);
            });
        } else {
            zyf_reveals.forEach(function (zyf_element) {
                zyf_element.classList.add('zyf_visible');
            });
        }
    }

    var zyf_navLinks = document.querySelectorAll('.zyf_nav_link[href^="#"]');
    var zyf_sections = document.querySelectorAll('main section[id]');

    if (zyf_navLinks.length && zyf_sections.length && 'IntersectionObserver' in window) {
        var zyf_sectionObserver = new IntersectionObserver(function (zyf_entries) {
            zyf_entries.forEach(function (zyf_entry) {
                if (!zyf_entry.isIntersecting) {
                    return;
                }

                zyf_navLinks.forEach(function (zyf_link) {
                    zyf_link.classList.toggle('zyf_active', zyf_link.getAttribute('href') === '#' + zyf_entry.target.id);
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        zyf_sections.forEach(function (zyf_section) {
            zyf_sectionObserver.observe(zyf_section);
        });
    }

    if (!zyf_canvas || !zyf_canvas.getContext) {
        return;
    }

    var zyf_ctx = zyf_canvas.getContext('2d');
    var zyf_dots = [];
    var zyf_pointer = { x: -9999, y: -9999, active: false };
    var zyf_width = 0;
    var zyf_height = 0;
    var zyf_ratio = Math.min(window.devicePixelRatio || 1, 2);
    var zyf_frame = 0;
    var zyf_resizeTimer = 0;

    function zyf_createDots() {
        var zyf_count = Math.round((zyf_width * zyf_height) / 18000);
        var zyf_i;

        zyf_count = Math.max(34, Math.min(110, zyf_count));
        zyf_dots = [];

        for (zyf_i = 0; zyf_i < zyf_count; zyf_i += 1) {
            zyf_dots.push({
                x: Math.random() * zyf_width,
                y: Math.random() * zyf_height,
                vx: (Math.random() - 0.5) * 0.3,
                vy: (Math.random() - 0.5) * 0.3,
                r: Math.random() * 1.6 + 0.8
            });
        }
    }

    function zyf_resize() {
        zyf_width = window.innerWidth;
        zyf_height = window.innerHeight;

        zyf_canvas.width = Math.floor(zyf_width * zyf_ratio);
        zyf_canvas.height = Math.floor(zyf_height * zyf_ratio);
        zyf_canvas.style.width = zyf_width + 'px';
        zyf_canvas.style.height = zyf_height + 'px';

        zyf_ctx.setTransform(zyf_ratio, 0, 0, zyf_ratio, 0, 0);
        zyf_createDots();

        if (zyf_reduced) {
            zyf_paint();
        }
    }

    function zyf_paint() {
        var zyf_linkDistance = 140;
        var zyf_pointerDistance = 170;
        var zyf_i;
        var zyf_j;
        var zyf_dot;
        var zyf_other;
        var zyf_dx;
        var zyf_dy;
        var zyf_distance;
        var zyf_alpha;

        zyf_ctx.clearRect(0, 0, zyf_width, zyf_height);
        zyf_ctx.lineWidth = 1;

        for (zyf_i = 0; zyf_i < zyf_dots.length; zyf_i += 1) {
            zyf_dot = zyf_dots[zyf_i];

            for (zyf_j = zyf_i + 1; zyf_j < zyf_dots.length; zyf_j += 1) {
                zyf_other = zyf_dots[zyf_j];
                zyf_dx = zyf_dot.x - zyf_other.x;
                zyf_dy = zyf_dot.y - zyf_other.y;
                zyf_distance = Math.sqrt(zyf_dx * zyf_dx + zyf_dy * zyf_dy);

                if (zyf_distance < zyf_linkDistance) {
                    zyf_alpha = (1 - zyf_distance / zyf_linkDistance) * 0.2;
                    zyf_ctx.strokeStyle = 'rgba(255, 87, 34, ' + zyf_alpha.toFixed(3) + ')';
                    zyf_ctx.beginPath();
                    zyf_ctx.moveTo(zyf_dot.x, zyf_dot.y);
                    zyf_ctx.lineTo(zyf_other.x, zyf_other.y);
                    zyf_ctx.stroke();
                }
            }

            if (zyf_pointer.active) {
                zyf_dx = zyf_dot.x - zyf_pointer.x;
                zyf_dy = zyf_dot.y - zyf_pointer.y;
                zyf_distance = Math.sqrt(zyf_dx * zyf_dx + zyf_dy * zyf_dy);

                if (zyf_distance < zyf_pointerDistance) {
                    zyf_alpha = (1 - zyf_distance / zyf_pointerDistance) * 0.34;
                    zyf_ctx.strokeStyle = 'rgba(0, 212, 255, ' + zyf_alpha.toFixed(3) + ')';
                    zyf_ctx.beginPath();
                    zyf_ctx.moveTo(zyf_dot.x, zyf_dot.y);
                    zyf_ctx.lineTo(zyf_pointer.x, zyf_pointer.y);
                    zyf_ctx.stroke();
                }
            }
        }

        for (zyf_i = 0; zyf_i < zyf_dots.length; zyf_i += 1) {
            zyf_dot = zyf_dots[zyf_i];
            zyf_ctx.beginPath();
            zyf_ctx.fillStyle = 'rgba(255, 138, 101, 0.7)';
            zyf_ctx.arc(zyf_dot.x, zyf_dot.y, zyf_dot.r, 0, Math.PI * 2);
            zyf_ctx.fill();
        }
    }

    function zyf_update() {
        var zyf_i;
        var zyf_dot;
        var zyf_dx;
        var zyf_dy;
        var zyf_distance;

        for (zyf_i = 0; zyf_i < zyf_dots.length; zyf_i += 1) {
            zyf_dot = zyf_dots[zyf_i];

            zyf_dot.x += zyf_dot.vx;
            zyf_dot.y += zyf_dot.vy;

            if (zyf_dot.x < 0 || zyf_dot.x > zyf_width) {
                zyf_dot.vx *= -1;
                zyf_dot.x = Math.max(0, Math.min(zyf_width, zyf_dot.x));
            }

            if (zyf_dot.y < 0 || zyf_dot.y > zyf_height) {
                zyf_dot.vy *= -1;
                zyf_dot.y = Math.max(0, Math.min(zyf_height, zyf_dot.y));
            }

            if (zyf_pointer.active) {
                zyf_dx = zyf_pointer.x - zyf_dot.x;
                zyf_dy = zyf_pointer.y - zyf_dot.y;
                zyf_distance = Math.sqrt(zyf_dx * zyf_dx + zyf_dy * zyf_dy);

                if (zyf_distance > 1 && zyf_distance < 200) {
                    zyf_dot.x += (zyf_dx / zyf_distance) * 0.18;
                    zyf_dot.y += (zyf_dy / zyf_distance) * 0.18;
                }
            }
        }
    }

    function zyf_loop() {
        zyf_update();
        zyf_paint();
        zyf_frame = window.requestAnimationFrame(zyf_loop);
    }

    function zyf_start() {
        if (zyf_reduced || zyf_frame) {
            return;
        }
        zyf_frame = window.requestAnimationFrame(zyf_loop);
    }

    function zyf_stop() {
        if (zyf_frame) {
            window.cancelAnimationFrame(zyf_frame);
            zyf_frame = 0;
        }
    }

    window.addEventListener('resize', function () {
        window.clearTimeout(zyf_resizeTimer);
        zyf_resizeTimer = window.setTimeout(zyf_resize, 120);
    });

    window.addEventListener('pointermove', function (zyf_event) {
        zyf_pointer.x = zyf_event.clientX;
        zyf_pointer.y = zyf_event.clientY;
        zyf_pointer.active = true;
    });

    document.addEventListener('pointerleave', function () {
        zyf_pointer.active = false;
        zyf_pointer.x = -9999;
        zyf_pointer.y = -9999;
    });

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            zyf_stop();
        } else {
            zyf_start();
        }
    });

    zyf_resize();

    if (!zyf_reduced) {
        zyf_start();
    }
})();
