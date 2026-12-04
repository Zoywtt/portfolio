/* 姓名：张耀夫  日期：2026-11-19  功能名称：自研提示框组件（toast 轻提示 / confirm 确认框 / alert 提示框，纯原生实现，无第三方库） */
window.zyf_ui = (function () {
    "use strict";

    /* ---------- 四种类型的线性图标（内联 SVG，不依赖 iconfont 之外资源） ---------- */
    var zyf_icons = {
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.7 2.7L16 9.6"/></svg>',
        error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M12 4.2l8.4 14.6H3.6z"/><path d="M12 9.4v4.4"/>' +
            '<circle cx="12" cy="16.6" r="0.9" fill="currentColor" stroke="none"/></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.4"/>' +
            '<circle cx="12" cy="7.8" r="0.9" fill="currentColor" stroke="none"/></svg>'
    };

    /** 类型归一化：兼容 ok / err / warn 简写，未知类型落到 info */
    function zyf_normType(zyf_type) {
        if (zyf_type === "ok") {
            return "success";
        }
        if (zyf_type === "err") {
            return "error";
        }
        if (zyf_type === "warn") {
            return "warning";
        }
        var zyf_kind = String(zyf_type || "").toLowerCase();
        return Object.prototype.hasOwnProperty.call(zyf_icons, zyf_kind) ? zyf_kind : "info";
    }

    /* ---------- 轻提示 toast ---------- */
    var zyf_toastBox = null;
    var zyf_toastSeq = 0;

    function zyf_getToastBox() {
        if (!zyf_toastBox || !document.body.contains(zyf_toastBox)) {
            zyf_toastBox = document.createElement("div");
            zyf_toastBox.id = "zyf_uiToastBox";
            zyf_toastBox.className = "zyf_ui_toastBox";
            zyf_toastBox.setAttribute("role", "status");
            zyf_toastBox.setAttribute("aria-live", "polite");
            document.body.appendChild(zyf_toastBox);
        }
        return zyf_toastBox;
    }

    function zyf_removeToast(zyf_item) {
        if (!zyf_item || zyf_item.dataset.zyf_leaving === "1") {
            return;
        }
        zyf_item.dataset.zyf_leaving = "1";
        if (zyf_item.zyf_timer) {
            clearTimeout(zyf_item.zyf_timer);
        }
        zyf_item.classList.add("zyf_ui_toast_out");
        setTimeout(function () {
            if (zyf_item.parentNode) {
                zyf_item.parentNode.removeChild(zyf_item);
            }
        }, 220);
    }

    /**
     * 轻提示
     * @param {string} zyf_message 提示文案
     * @param {string} zyf_type success | error | warning | info（兼容 ok / err / warn）
     * @param {object} [zyf_opt] { duration: 毫秒，0 表示不自动消失；closable: 是否显示关闭按钮 }
     * @returns {{close: Function}} 句柄，可手动关闭
     */
    function zyf_toast(zyf_message, zyf_type, zyf_opt) {
        zyf_opt = zyf_opt || {};
        var zyf_kind = zyf_normType(zyf_type);
        var zyf_box = zyf_getToastBox();

        var zyf_item = document.createElement("div");
        zyf_item.className = "zyf_ui_toast zyf_ui_toast_" + zyf_kind;
        zyf_item.dataset.zyf_id = String(++zyf_toastSeq);
        zyf_item.setAttribute("role", "alert");

        var zyf_icon = document.createElement("span");
        zyf_icon.className = "zyf_ui_icon";
        zyf_icon.innerHTML = zyf_icons[zyf_kind];

        var zyf_text = document.createElement("span");
        zyf_text.className = "zyf_ui_toast_text";
        zyf_text.textContent = zyf_message === null || zyf_message === undefined ? "" : String(zyf_message);

        zyf_item.appendChild(zyf_icon);
        zyf_item.appendChild(zyf_text);

        if (zyf_opt.closable !== false) {
            var zyf_close = document.createElement("button");
            zyf_close.type = "button";
            zyf_close.className = "zyf_ui_toast_close";
            zyf_close.setAttribute("aria-label", "关闭提示");
            zyf_close.innerHTML = "&times;";
            zyf_close.addEventListener("click", function () {
                zyf_removeToast(zyf_item);
            });
            zyf_item.appendChild(zyf_close);
        }

        zyf_box.appendChild(zyf_item);

        var zyf_duration = zyf_opt.duration === undefined ? 3200 : Number(zyf_opt.duration) || 0;
        if (zyf_duration > 0) {
            zyf_item.zyf_timer = setTimeout(function () {
                zyf_removeToast(zyf_item);
            }, zyf_duration);
        }

        return {
            close: function () {
                zyf_removeToast(zyf_item);
            }
        };
    }

    /* ---------- 弹窗（confirm / alert 共用） ---------- */
    var zyf_dialogStack = [];
    var zyf_scrollLock = 0;
    var zyf_dialogSeq = 0;
    var zyf_keysBound = false;

    function zyf_lockScroll() {
        zyf_scrollLock += 1;
        document.documentElement.classList.add("zyf_ui_locked");
    }

    function zyf_unlockScroll() {
        zyf_scrollLock = Math.max(0, zyf_scrollLock - 1);
        if (zyf_scrollLock === 0) {
            document.documentElement.classList.remove("zyf_ui_locked");
        }
    }

    /** 全局键盘：ESC 关闭最上层弹窗、Tab 在弹窗内循环 */
    function zyf_bindKeys() {
        if (zyf_keysBound) {
            return;
        }
        zyf_keysBound = true;
        document.addEventListener("keydown", function (zyf_ev) {
            var zyf_top = zyf_dialogStack[zyf_dialogStack.length - 1];
            if (!zyf_top) {
                return;
            }
            if (zyf_ev.key === "Escape") {
                zyf_ev.preventDefault();
                zyf_top.close(false);
                return;
            }
            if (zyf_ev.key !== "Tab") {
                return;
            }
            var zyf_nodes = zyf_top.modal.querySelectorAll(".zyf_ui_btn");
            if (!zyf_nodes.length) {
                return;
            }
            var zyf_first = zyf_nodes[0];
            var zyf_last = zyf_nodes[zyf_nodes.length - 1];
            if (!zyf_top.modal.contains(document.activeElement)) {
                zyf_ev.preventDefault();
                zyf_first.focus();
                return;
            }
            if (zyf_ev.shiftKey && document.activeElement === zyf_first) {
                zyf_ev.preventDefault();
                zyf_last.focus();
            } else if (!zyf_ev.shiftKey && document.activeElement === zyf_last) {
                zyf_ev.preventDefault();
                zyf_first.focus();
            }
        });
    }

    function zyf_dialog(zyf_opt, zyf_isConfirm) {
        zyf_bindKeys();
        return new Promise(function (zyf_resolve) {
            var zyf_kind = zyf_normType(zyf_opt.type || (zyf_isConfirm ? "warning" : "info"));
            var zyf_trigger = document.activeElement;
            var zyf_maskClose = zyf_opt.maskClose !== undefined ? !!zyf_opt.maskClose : !zyf_opt.danger;
            var zyf_finished = false;
            var zyf_seq = ++zyf_dialogSeq;

            var zyf_mask = document.createElement("div");
            zyf_mask.className = "zyf_ui_mask";

            var zyf_modal = document.createElement("div");
            zyf_modal.className = "zyf_ui_modal zyf_ui_modal_" + zyf_kind +
                (zyf_opt.danger ? " zyf_ui_modal_danger" : "");
            zyf_modal.setAttribute("role", "dialog");
            zyf_modal.setAttribute("aria-modal", "true");
            zyf_modal.setAttribute("aria-labelledby", "zyf_ui_title_" + zyf_seq);
            zyf_modal.setAttribute("aria-describedby", "zyf_ui_msg_" + zyf_seq);

            var zyf_head = document.createElement("div");
            zyf_head.className = "zyf_ui_head";
            var zyf_headIcon = document.createElement("span");
            zyf_headIcon.className = "zyf_ui_icon";
            zyf_headIcon.innerHTML = zyf_icons[zyf_kind];
            var zyf_title = document.createElement("h2");
            zyf_title.className = "zyf_ui_title";
            zyf_title.id = "zyf_ui_title_" + zyf_seq;
            zyf_title.textContent = zyf_opt.title || (zyf_isConfirm ? "请确认" : "提示");
            zyf_head.appendChild(zyf_headIcon);
            zyf_head.appendChild(zyf_title);

            var zyf_message = document.createElement("p");
            zyf_message.className = "zyf_ui_message";
            zyf_message.id = "zyf_ui_msg_" + zyf_seq;
            zyf_message.textContent = zyf_opt.message === null || zyf_opt.message === undefined
                ? "" : String(zyf_opt.message);

            var zyf_foot = document.createElement("div");
            zyf_foot.className = "zyf_ui_foot";

            var zyf_cancelBtn = null;
            if (zyf_isConfirm) {
                zyf_cancelBtn = document.createElement("button");
                zyf_cancelBtn.type = "button";
                zyf_cancelBtn.className = "zyf_ui_btn";
                zyf_cancelBtn.textContent = zyf_opt.cancelText || "取消";
                zyf_cancelBtn.addEventListener("click", function () {
                    zyf_finish(false);
                });
                zyf_foot.appendChild(zyf_cancelBtn);
            }

            var zyf_okBtn = document.createElement("button");
            zyf_okBtn.type = "button";
            zyf_okBtn.className = "zyf_ui_btn " + (zyf_opt.danger ? "zyf_ui_btn_danger" : "zyf_ui_btn_primary");
            zyf_okBtn.textContent = zyf_opt.confirmText || (zyf_isConfirm ? "确定" : "知道了");
            zyf_okBtn.addEventListener("click", function () {
                zyf_finish(true);
            });
            zyf_foot.appendChild(zyf_okBtn);

            zyf_modal.appendChild(zyf_head);
            zyf_modal.appendChild(zyf_message);
            zyf_modal.appendChild(zyf_foot);

            function zyf_finish(zyf_result) {
                if (zyf_finished) {
                    return;
                }
                zyf_finished = true;
                var zyf_at = zyf_dialogStack.indexOf(zyf_entry);
                if (zyf_at >= 0) {
                    zyf_dialogStack.splice(zyf_at, 1);
                }
                zyf_mask.classList.remove("zyf_ui_mask_show");
                zyf_unlockScroll();
                setTimeout(function () {
                    if (zyf_mask.parentNode) {
                        zyf_mask.parentNode.removeChild(zyf_mask);
                    }
                    if (zyf_trigger && document.contains(zyf_trigger) && typeof zyf_trigger.focus === "function") {
                        zyf_trigger.focus();
                    }
                }, 200);
                if (zyf_result && typeof zyf_opt.onConfirm === "function") {
                    zyf_opt.onConfirm();
                } else if (!zyf_result && typeof zyf_opt.onCancel === "function") {
                    zyf_opt.onCancel();
                }
                zyf_resolve(!!zyf_result);
            }

            var zyf_entry = { modal: zyf_modal, close: zyf_finish };

            zyf_mask.addEventListener("click", function (zyf_ev) {
                if (zyf_ev.target !== zyf_mask) {
                    return;
                }
                if (!zyf_maskClose) {
                    return;
                }
                zyf_finish(false);
            });

            zyf_mask.appendChild(zyf_modal);
            document.body.appendChild(zyf_mask);
            zyf_lockScroll();
            zyf_dialogStack.push(zyf_entry);

            var zyf_raf = window.requestAnimationFrame || function (zyf_cb) {
                return setTimeout(zyf_cb, 16);
            };
            zyf_raf(function () {
                zyf_mask.classList.add("zyf_ui_mask_show");
                zyf_okBtn.focus();
            });
        });
    }

    /**
     * 确认弹窗（危险操作传 danger: true，遮罩默认不关闭）
     * @param {object|string} zyf_opt { title, message, type, danger, confirmText, cancelText, maskClose, onConfirm, onCancel }
     * @returns {Promise<boolean>} 确认 true / 取消 false
     */
    function zyf_confirm(zyf_opt) {
        if (typeof zyf_opt === "string") {
            zyf_opt = { message: zyf_opt };
        }
        return zyf_dialog(Object.assign({}, zyf_opt), true);
    }

    /**
     * 提示弹窗（只有一个主按钮）
     * @param {object|string} zyf_opt { title, message, type, confirmText, maskClose }
     * @returns {Promise<boolean>}
     */
    function zyf_alert(zyf_opt) {
        if (typeof zyf_opt === "string") {
            zyf_opt = { message: zyf_opt };
        }
        return zyf_dialog(Object.assign({}, zyf_opt), false);
    }

    return {
        toast: zyf_toast,
        confirm: zyf_confirm,
        alert: zyf_alert
    };
})();
