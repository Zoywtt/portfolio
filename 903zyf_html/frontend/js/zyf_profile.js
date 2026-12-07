/**
 * 姓名：张耀夫 | 学号：24001010903 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 * 功能：个人中心脚本，加载与修改个人资料、修改密码并展示当前用户发表的评价
 */
(function () {
    'use strict';

    var zyf_profileUser = null;

    function zyf_showMsg(zyf_id, zyf_text, zyf_ok) {
        var zyf_msg = document.getElementById(zyf_id);
        zyf_msg.textContent = zyf_text;
        zyf_msg.className = 'zyf_msg zyf_msg_show ' + (zyf_ok ? 'zyf_msg_ok' : 'zyf_msg_error');
    }

    function zyf_renderUser(zyf_user) {
        zyf_profileUser = zyf_user;
        var zyf_name = zyf_user.nickname || zyf_user.username;
        document.getElementById('zyf_profile_name').textContent = zyf_name;
        document.getElementById('zyf_profile_username').textContent = '@' + zyf_user.username;
        document.getElementById('zyf_avatar').textContent = zyf_name.slice(0, 1).toUpperCase();
        document.getElementById('zyf_profile_userid').textContent = zyf_user.userId;
        document.getElementById('zyf_profile_role').textContent =
            zyf_user.role === 'admin' ? '管理员' : '普通用户';
        document.getElementById('zyf_profile_city').textContent = zyf_user.city;
        document.getElementById('zyf_profile_house').textContent = zyf_user.houseType;
        document.getElementById('zyf_profile_date').textContent = zyf_user.registerDate;

        document.getElementById('zyf_edit_nickname').value = zyf_user.nickname;
        document.getElementById('zyf_edit_city').value = zyf_user.city;
        document.getElementById('zyf_edit_house').value = zyf_user.houseType;
    }

    function zyf_renderMyReviews(zyf_list) {
        var zyf_box = document.getElementById('zyf_my_reviews');
        document.getElementById('zyf_my_reviews_meta').textContent = '共 ' + zyf_list.length + ' 条评价';
        if (!zyf_list.length) {
            zyf_box.innerHTML = '<p class="zyf_empty">你还没有发表评价，去<a href="list.html">品类列表</a>看看吧</p>';
            return;
        }
        zyf_box.innerHTML = zyf_list.map(function (zyf_item) {
            return '' +
                '<article class="zyf_review_item">' +
                '<div class="zyf_review_top">' +
                '<span><a class="zyf_review_user" href="detail.html?id=' + encodeURIComponent(zyf_item.categoryId) + '">' +
                zyfApi.escape(zyf_item.category) + '</a>' +
                '<span class="zyf_review_score">口碑 ' + Number(zyf_item.reputation).toFixed(1) + ' / 10</span></span>' +
                '<span class="zyf_review_date">' + zyfApi.escape(zyf_item.date) +
                '<span class="zyf_stars" style="margin-left:8px">' + zyfApi.stars(zyf_item.rating) + '</span></span>' +
                '</div>' +
                '<p class="zyf_review_content">' + zyfApi.escape(zyf_item.content) + '</p>' +
                '</article>';
        }).join('');
    }

    async function zyf_loadProfile() {
        try {
            var zyf_results = await Promise.all([
                zyfApi.request('/user/profile'),
                zyfApi.request('/user/reviews')
            ]);
            var zyf_data = zyf_results[0];
            zyf_renderUser(zyf_data.user);
            document.getElementById('zyf_profile_reviews').textContent = zyf_data.stats.reviewCount;
            document.getElementById('zyf_profile_avg').textContent =
                Number(zyf_data.stats.avgRating).toFixed(1);
            document.getElementById('zyf_profile_cats').textContent = zyf_data.stats.categoryCount;
            zyf_renderMyReviews(zyf_results[1].list || []);
        } catch (zyf_error) {
            console.error('[zyf] 加载个人中心失败：', zyf_error);
            document.getElementById('zyf_my_reviews').innerHTML =
                '<p class="zyf_empty">个人资料加载失败：' + zyfApi.escape(zyf_error.message) + '</p>';
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (!zyfApi.requireLogin('profile.html')) {
            return;
        }

        document.getElementById('zyf_profile_form').addEventListener('submit', async function (zyf_event) {
            zyf_event.preventDefault();
            var zyf_nickname = document.getElementById('zyf_edit_nickname').value.trim();
            var zyf_city = document.getElementById('zyf_edit_city').value.trim();
            var zyf_house = document.getElementById('zyf_edit_house').value;
            var zyf_submit = document.getElementById('zyf_profile_submit');

            if (zyf_nickname.length < 1 || zyf_nickname.length > 20) {
                zyf_showMsg('zyf_profile_msg', '昵称长度需为 1-20 个字符', false);
                return;
            }
            if (!zyf_city) {
                zyf_showMsg('zyf_profile_msg', '请填写所在城市', false);
                return;
            }

            zyf_submit.disabled = true;
            zyf_submit.textContent = '保存中…';
            try {
                var zyf_data = await zyfApi.request('/user/profile', {
                    method: 'PUT',
                    body: { nickname: zyf_nickname, city: zyf_city, houseType: zyf_house }
                });
                zyf_renderUser(zyf_data.user);
                zyfApi.setSession(zyfApi.getToken(), zyf_data.user);
                zyf_showMsg('zyf_profile_msg', '个人资料已更新', true);
            } catch (zyf_error) {
                console.error('[zyf] 修改个人资料失败：', zyf_error);
                zyf_showMsg('zyf_profile_msg', zyf_error.message, false);
            } finally {
                zyf_submit.disabled = false;
                zyf_submit.textContent = '保存资料';
            }
        });

        document.getElementById('zyf_password_form').addEventListener('submit', async function (zyf_event) {
            zyf_event.preventDefault();
            var zyf_current = document.getElementById('zyf_current_password').value;
            var zyf_new = document.getElementById('zyf_new_password').value;
            var zyf_submit = document.getElementById('zyf_password_submit');

            if (!zyf_current) {
                zyf_showMsg('zyf_password_msg', '请输入当前密码', false);
                return;
            }
            if (zyf_new.length < 6 || zyf_new.length > 32) {
                zyf_showMsg('zyf_password_msg', '新密码长度需为 6-32 位', false);
                return;
            }

            zyf_submit.disabled = true;
            zyf_submit.textContent = '更新中…';
            try {
                await zyfApi.request('/user/profile', {
                    method: 'PUT',
                    body: { currentPassword: zyf_current, newPassword: zyf_new }
                });
                document.getElementById('zyf_current_password').value = '';
                document.getElementById('zyf_new_password').value = '';
                zyf_showMsg('zyf_password_msg', '密码已更新', true);
            } catch (zyf_error) {
                console.error('[zyf] 修改密码失败：', zyf_error);
                zyf_showMsg('zyf_password_msg', zyf_error.message, false);
            } finally {
                zyf_submit.disabled = false;
                zyf_submit.textContent = '更新密码';
            }
        });

        zyf_loadProfile();
    });
})();
