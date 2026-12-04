// 姓名：张耀夫 日期：2026-11-12 功能名称：自研轻量 Markdown 渲染器（不依赖第三方库）
(function (zyf_global) {
    "use strict";

    function zyf_esc(zyf_s) {
        return String(zyf_s)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    /* 行内语法：行内代码 -> 加粗 -> 斜体 -> 链接 */
    function zyf_inline(zyf_text) {
        let zyf_s = zyf_esc(zyf_text);

        zyf_s = zyf_s.replace(/`([^`]+)`/g, function (zyf_m, zyf_code) {
            return "<code>" + zyf_code + "</code>";
        });
        zyf_s = zyf_s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        zyf_s = zyf_s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
        zyf_s = zyf_s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (zyf_m, zyf_txt, zyf_url) {
            return '<a href="' + zyf_url + '" target="_blank" rel="noopener">' + zyf_txt + "</a>";
        });
        zyf_s = zyf_s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
        return zyf_s;
    }

    /**
     * 渲染 Markdown 为 HTML 字符串
     * 支持：围栏代码块、标题、无序/有序列表、引用、分割线、表格、段落、行内样式
     */
    function zyf_renderMarkdown(zyf_src) {
        if (!zyf_src) { return ""; }

        const zyf_codeBlocks = [];
        let zyf_text = String(zyf_src).replace(/\r\n/g, "\n");

        /* 模型偶尔输出 <br> 换行标签，统一规范为换行，随后会被转义 */
        zyf_text = zyf_text.replace(/<br\s*\/?>/gi, "\n");

        /* 1. 先抽离围栏代码块，避免内部内容被当作 Markdown 处理 */
        zyf_text = zyf_text.replace(/```([a-zA-Z0-9#+_-]*)\n?([\s\S]*?)```/g, function (zyf_m, zyf_lang, zyf_code) {
            const zyf_idx = zyf_codeBlocks.length;
            zyf_codeBlocks.push(
                '<pre><code class="zyf_lang_' + zyf_esc(zyf_lang || "text") + '">' +
                zyf_esc(zyf_code.replace(/\n$/, "")) + "</code></pre>"
            );
            return "\u0000CODE" + zyf_idx + "\u0000";
        });

        const zyf_lines = zyf_text.split("\n");
        const zyf_out = [];
        let zyf_listType = "";
        let zyf_para = [];
        let zyf_inTable = false;

        function zyf_closeList() {
            if (zyf_listType) {
                zyf_out.push("</" + zyf_listType + ">");
                zyf_listType = "";
            }
        }
        function zyf_flushPara() {
            if (zyf_para.length > 0) {
                /* 逐行转义后再拼接 <br>，避免 <br> 被当作普通文本转义 */
                zyf_out.push("<p>" + zyf_para.map(zyf_inline).join("<br>") + "</p>");
                zyf_para = [];
            }
        }
        function zyf_closeAll() {
            zyf_flushPara();
            zyf_closeList();
            if (zyf_inTable) {
                zyf_out.push("</tbody></table>");
                zyf_inTable = false;
            }
        }

        for (let zyf_i = 0; zyf_i < zyf_lines.length; zyf_i++) {
            const zyf_line = zyf_lines[zyf_i];

            /* 代码块占位 */
            const zyf_codeMatch = zyf_line.match(/^\u0000CODE(\d+)\u0000$/);
            if (zyf_codeMatch) {
                zyf_closeAll();
                zyf_out.push(zyf_codeBlocks[Number(zyf_codeMatch[1])]);
                continue;
            }

            /* 空行 */
            if (/^\s*$/.test(zyf_line)) {
                zyf_closeAll();
                continue;
            }

            /* 标题 */
            const zyf_h = zyf_line.match(/^(#{1,4})\s+(.*)$/);
            if (zyf_h) {
                zyf_closeAll();
                const zyf_level = zyf_h[1].length;
                zyf_out.push("<h" + zyf_level + ">" + zyf_inline(zyf_h[2]) + "</h" + zyf_level + ">");
                continue;
            }

            /* 分割线 */
            if (/^\s*([-*_])\1{2,}\s*$/.test(zyf_line)) {
                zyf_closeAll();
                zyf_out.push("<hr>");
                continue;
            }

            /* 引用 */
            const zyf_q = zyf_line.match(/^>\s?(.*)$/);
            if (zyf_q) {
                zyf_closeAll();
                zyf_out.push("<blockquote>" + zyf_inline(zyf_q[1]) + "</blockquote>");
                continue;
            }

            /* 表格 */
            if (/^\s*\|.*\|\s*$/.test(zyf_line)) {
                const zyf_cells = zyf_line.trim().replace(/^\||\|$/g, "").split("|");
                const zyf_next = zyf_lines[zyf_i + 1] || "";
                if (!zyf_inTable && /^\s*\|[\s:|-]+\|\s*$/.test(zyf_next)) {
                    zyf_closeAll();
                    zyf_out.push("<table><thead><tr>");
                    zyf_cells.forEach(function (zyf_c) {
                        zyf_out.push("<th>" + zyf_inline(zyf_c.trim()) + "</th>");
                    });
                    zyf_out.push("</tr></thead><tbody>");
                    zyf_inTable = true;
                    zyf_i++; /* 跳过对齐行 */
                    continue;
                }
                if (zyf_inTable) {
                    zyf_out.push("<tr>");
                    zyf_cells.forEach(function (zyf_c) {
                        zyf_out.push("<td>" + zyf_inline(zyf_c.trim()) + "</td>");
                    });
                    zyf_out.push("</tr>");
                    continue;
                }
            } else if (zyf_inTable) {
                zyf_out.push("</tbody></table>");
                zyf_inTable = false;
            }

            /* 无序列表 */
            const zyf_ul = zyf_line.match(/^\s*[-*+]\s+(.*)$/);
            if (zyf_ul) {
                zyf_flushPara();
                if (zyf_listType !== "ul") {
                    zyf_closeList();
                    zyf_out.push("<ul>");
                    zyf_listType = "ul";
                }
                zyf_out.push("<li>" + zyf_inline(zyf_ul[1]) + "</li>");
                continue;
            }

            /* 有序列表 */
            const zyf_ol = zyf_line.match(/^\s*\d+\.\s+(.*)$/);
            if (zyf_ol) {
                zyf_flushPara();
                if (zyf_listType !== "ol") {
                    zyf_closeList();
                    zyf_out.push("<ol>");
                    zyf_listType = "ol";
                }
                zyf_out.push("<li>" + zyf_inline(zyf_ol[1]) + "</li>");
                continue;
            }

            /* 普通段落 */
            zyf_closeList();
            zyf_para.push(zyf_line.trim());
        }
        zyf_closeAll();

        return zyf_out.join("");
    }

    zyf_global.zyf_renderMarkdown = zyf_renderMarkdown;
})(window);
