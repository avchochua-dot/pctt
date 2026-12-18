/* video-tab.js — Tab "Video hướng dẫn" cho trang chính pctt.avuonghydro.com (V9.14)
 *
 * - Chèn tab ngay sau tab "An toàn hạ du" (nếu chưa có tab đó thì đặt cuối thanh tab).
 * - Link mở thẳng tab: https://pctt.avuonghydro.com/#video ; từng video: #video-V1, #video-V7…
 * - Danh sách video đọc từ videos.json (dùng chung với nguoidan.html).
 *   Mỗi video có thể có "group" để xếp nhóm; video chưa có src/youtube hiện ở dạng "Sắp có".
 * - Nạp file này SAU nguoidan.js (cùng defer) để tab đứng đúng vị trí.
 */
(function () {
  'use strict';

  var TAB_ID = 'tabVideo', VIEW_ID = 'view-video', HASH = '#video';
  var SITE = 'https://pctt.avuonghydro.com/';
  var DEFAULT_GROUP = 'An toàn hạ du – dành cho người dân';
  // Biểu tượng đơn sắc, cùng kiểu với ▦ ▤ ▥ ◈ ⌖ ☁ của các tab trước
  var ICON = '<svg class="vt-ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="1" y="2.5" width="14" height="11" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6.4 5.4v5.2L10.9 8z" fill="currentColor"/></svg>';

  var CSS = [
    '.vt-ico{width:1.05em;height:1.05em;vertical-align:-.17em;margin-right:.32em}',
    '#' + VIEW_ID + '{margin-top:12px}',
    '.vt-wrap{background:linear-gradient(130deg,rgba(16,47,71,.86),rgba(8,30,47,.96));border:1px solid #35556d;border-radius:23px;padding:18px;box-shadow:0 12px 40px rgba(0,9,23,.24);color:#effaff}',
    '.vt-head{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:14px}',
    '.vt-head h2{margin:0 0 4px;font-size:22px;letter-spacing:-.025em}.vt-head p{margin:0;font-size:13px;color:#9fbdd2;max-width:760px;line-height:1.5}',
    '.vt-kick{text-transform:uppercase;letter-spacing:.13em;font-size:11px;font-weight:900;color:#66baff;margin-bottom:4px}',
    '.vt-group{margin:18px 0 10px;font-size:13px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#a3c8df;display:flex;align-items:center;gap:10px}',
    '.vt-group:after{content:"";flex:1;height:1px;background:#284b65}',
    '.vt-feat{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(280px,1fr);gap:18px;align-items:start;background:linear-gradient(150deg,#123751,#0b253c);border:1px solid #2f6a8f;border-radius:18px;padding:14px}',
    '.vt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}',
    '.vt-card{background:linear-gradient(150deg,#123751,#0b253c);border:1px solid #284b65;border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:9px;min-width:0}',
    '.vt-card.hl,.vt-feat.hl{outline:3px solid #ffd166;outline-offset:2px}',
    '.vt-box{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#04121f}',
    '.vt-box video,.vt-box iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}',
    '.vt-play{position:absolute;inset:0;width:100%;border:0;padding:0;background:#0b2941 center/cover no-repeat;color:#fff;display:grid;place-items:center}',
    '.vt-play:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,18,31,.05),rgba(4,18,31,.55))}',
    '.vt-play span{position:relative;display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:50px;background:rgba(53,119,243,.92);border:1px solid #7fb2ff;font-weight:900;font-size:14px;box-shadow:0 6px 18px rgba(0,0,0,.35)}',
    '.vt-play:hover span{background:#2f6fe6}',
    '.vt-play b{position:absolute;left:10px;top:10px;padding:3px 8px;border-radius:7px;background:rgba(6,22,38,.85);font-size:12px}',
    '.vt-play i{position:absolute;right:10px;bottom:10px;padding:3px 8px;border-radius:7px;background:rgba(6,22,38,.85);font-size:12px;font-style:normal;font-weight:800}',
    '.vt-soon{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:#9fbdd2;font-weight:800;font-size:14px;background:repeating-linear-gradient(135deg,#0b2941 0 14px,#0d2e48 14px 28px)}',
    '.vt-soon b{display:block;font-size:12px;color:#ffc66f;letter-spacing:.08em;margin-bottom:4px}',
    '.vt-body h3{margin:0 0 4px;font-size:15.5px;line-height:1.3}.vt-feat .vt-body h3{font-size:20px}',
    '.vt-meta{font-size:11.5px;color:#6fa5c5;font-weight:800;margin-bottom:5px}',
    '.vt-body p{margin:0;font-size:13px;line-height:1.5;color:#b9d3e4}',
    '.vt-tag{display:inline-block;margin-bottom:8px;padding:3px 9px;border-radius:50px;background:#3a2c08;border:1px solid #ffc66f;color:#ffd58e;font-size:11px;font-weight:900;letter-spacing:.04em}',
    '.vt-acts{display:flex;gap:7px;flex-wrap:wrap;margin-top:auto}.vt-feat .vt-acts{margin-top:12px}',
    '.vt-btn{border-radius:10px;padding:8px 11px;font-size:12px;font-weight:800;color:#e3f5ff;border:1px solid #325b77;background:linear-gradient(#164363,#10314e);text-decoration:none;display:inline-flex;align-items:center;gap:5px;cursor:pointer}',
    '.vt-btn:hover{background:#1b4b6c}.vt-btn.main{background:linear-gradient(135deg,#3577f3,#2255c4);border-color:#5d9aff;color:#fff}',
    '.vt-toast{font-size:12px;font-weight:800;color:#54ead2;align-self:center}',
    '.vt-empty{padding:30px;text-align:center;color:#9fbdd2;font-weight:700}',
    '.vt-next{position:absolute;inset:0;display:grid;place-items:center;background:rgba(4,18,31,.88);text-align:center;padding:14px}',
    '.vt-next div{font-size:14px;font-weight:800;margin-bottom:10px}',
    '@media(max-width:820px){.vt-feat{grid-template-columns:1fr}.vt-wrap{padding:12px;border-radius:16px}.vt-head h2{font-size:19px}}'
  ].join('\n');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ytId(s) {
    if (!s) return '';
    s = String(s).trim();
    var m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(s) ? s : '');
  }
  function playable(v) { return !!(v.src || ytId(v.youtube)); }
  function isOurHash() { return location.hash === HASH || /^#video-/.test(location.hash); }

  var list = [], byId = {}, root = null, loaded = false;

  /* ---------- Tab + khung xem ---------- */
  function mount() {
    var tablist = document.querySelector('.site-tablist');
    var firstView = document.querySelector('.site-view');
    if (!tablist || !firstView || document.getElementById(TAB_ID)) return false;

    var st = document.createElement('style');
    st.id = 'vt-style'; st.textContent = CSS;
    document.head.appendChild(st);

    var btn = document.createElement('button');
    btn.className = 'site-tab'; btn.type = 'button'; btn.id = TAB_ID;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-controls', VIEW_ID);
    btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1;
    btn.dataset.view = 'video';
    btn.innerHTML = ICON + 'Video hướng dẫn';
    var after = document.getElementById('tabNguoiDan');
    if (after && after.parentNode === tablist) tablist.insertBefore(btn, after.nextSibling);
    else tablist.appendChild(btn);

    var view = document.createElement('section');
    view.className = 'site-view'; view.id = VIEW_ID;
    view.setAttribute('role', 'tabpanel');
    view.setAttribute('aria-labelledby', TAB_ID);
    view.hidden = true;
    root = document.createElement('div');
    root.className = 'vt-wrap';
    root.innerHTML = '<div class="vt-empty">Đang tải danh sách video…</div>';
    view.appendChild(root);
    firstView.parentNode.insertBefore(view, firstView);

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation(); // mã gốc không biết tab này, sẽ mở "Tổng quan"
      show(true);
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var all = Array.prototype.slice.call(tablist.querySelectorAll('.site-tab'));
      var i = all.indexOf(btn), n = all.length;
      var next = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n];
      if (!next) return;
      e.preventDefault(); e.stopPropagation();
      next.focus(); next.click();
    });
    btn.addEventListener('focus', function () {
      setTimeout(function () {
        if (document.activeElement === btn && btn.getAttribute('aria-selected') !== 'true') show(true);
      }, 0);
    });
    // Bấm tab khác: mã gốc tự ẩn khung này; chỉ cần dừng video và bỏ hash.
    tablist.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.site-tab') : null;
      if (b && b !== btn) {
        pauseAll();
        if (isOurHash()) { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { } }
      }
    });
    return true;
  }

  function show(setHash) {
    var view = document.getElementById(VIEW_ID);
    if (!view) return;
    var views = document.querySelectorAll('.site-view');
    for (var i = 0; i < views.length; i++) views[i].hidden = views[i] !== view;
    var tabs = document.querySelectorAll('.site-tab');
    for (var j = 0; j < tabs.length; j++) {
      var on = tabs[j].id === TAB_ID;
      tabs[j].setAttribute('aria-selected', String(on));
      tabs[j].tabIndex = on ? 0 : -1;
    }
    if (setHash && !isOurHash()) { try { history.replaceState(null, '', HASH); } catch (_) { } }
    var me = document.getElementById(TAB_ID), bar = me && me.parentNode;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = me.offsetLeft - bar.offsetLeft - 12;
    load();
  }

  /* ---------- Danh sách video ---------- */
  function load() {
    if (loaded) { focusHash(); return; }
    loaded = true;
    fetch('videos.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        list = (j && j.videos) || [];
        list.forEach(function (v) { byId[v.id] = v; });
        render();
        focusHash();
      })
      .catch(function () {
        loaded = false;
        root.innerHTML = '<div class="vt-empty">Chưa tải được danh sách video. Kiểm tra mạng rồi bấm lại tab.</div>';
      });
  }

  function box(v) {
    if (!playable(v)) {
      return '<div class="vt-box"><div class="vt-soon"><div><b>SẮP CÓ</b>Video đang được thực hiện</div></div></div>';
    }
    var yt = ytId(v.youtube);
    var p = v.poster || (yt ? 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg' : '');
    return '<div class="vt-box"><button type="button" class="vt-play" data-vt-play="' + esc(v.id) + '" aria-label="Xem video: ' + esc(v.title) + '"' +
      (p ? ' style="background-image:url(\'' + esc(p) + '\')"' : '') + '><b>' + esc(v.id) + '</b><span>▶ Xem video</span>' +
      (v.duration ? '<i>' + esc(v.duration) + '</i>' : '') + '</button></div>';
  }
  function acts(v) {
    if (!playable(v)) return '';
    var dl = v.src ? '<a class="vt-btn" href="' + esc(v.src) + '" download>⤓ Tải về' + (v.sizeMB ? ' (' + esc(v.sizeMB) + ' MB)' : '') + '</a>' : '';
    return '<div class="vt-acts"><button type="button" class="vt-btn main" data-vt-play="' + esc(v.id) + '">▶ Xem</button>' +
      '<button type="button" class="vt-btn" data-vt-share="' + esc(v.id) + '">⇪ Chia sẻ</button>' + dl +
      '<span class="vt-toast" aria-live="polite"></span></div>';
  }
  function meta(v) {
    return '<div class="vt-meta">' + esc(v.id) + (v.duration ? ' · ' + esc(v.duration) : '') + (playable(v) ? '' : ' · đang thực hiện') + '</div>';
  }

  function render() {
    if (!list.length) { root.innerHTML = '<div class="vt-empty">Chưa có video.</div>'; return; }
    var groups = [], gmap = {};
    list.forEach(function (v) {
      var g = v.group || DEFAULT_GROUP;
      if (!gmap[g]) { gmap[g] = []; groups.push(g); }
      gmap[g].push(v);
    });
    var feat = list.filter(function (v) { return v.featured && playable(v); })[0];
    var html = '<div class="vt-head"><div><div class="vt-kick">Thủy điện A Vương · Truyền thông cộng đồng</div>' +
      '<h2>Video hướng dẫn</h2><p>Video ngắn hướng dẫn xem số liệu trên trang và cách giữ an toàn khi hồ xả lũ. Bấm để xem ngay, chia sẻ qua Zalo, hoặc tải về máy để xem khi không có mạng.</p></div>' +
      '<a class="vt-btn" href="nguoidan.html#video">Mở trang An toàn hạ du ↗</a></div>';
    if (feat) {
      html += '<article class="vt-feat" id="video-' + esc(feat.id) + '">' + box(feat) +
        '<div class="vt-body"><span class="vt-tag">XEM TRƯỚC TIÊN</span><h3>' + esc(feat.title) + '</h3>' + meta(feat) +
        '<p>' + esc(feat.desc || '') + '</p>' + acts(feat) + '</div></article>';
    }
    groups.forEach(function (g) {
      var items = gmap[g].filter(function (v) { return v !== feat; });
      if (!items.length) return;
      html += '<div class="vt-group">' + esc(g) + '</div><div class="vt-grid">' + items.map(function (v) {
        return '<article class="vt-card" id="video-' + esc(v.id) + '">' + box(v) + '<div class="vt-body"><h3>' + esc(v.title) + '</h3>' +
          meta(v) + '<p>' + esc(v.desc || '') + '</p></div>' + acts(v) + '</article>';
      }).join('') + '</div>';
    });
    root.innerHTML = html;
  }

  function pauseAll(except) {
    var vids = document.querySelectorAll('#' + VIEW_ID + ' video');
    for (var i = 0; i < vids.length; i++) if (vids[i] !== except) vids[i].pause();
  }

  function play(v, autoplay) {
    var art = document.getElementById('video-' + v.id);
    if (!art) return;
    var bx = art.querySelector('.vt-box'), yt = ytId(v.youtube);
    pauseAll();
    if (yt && !v.src) {
      bx.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0" title="' + esc(v.title) +
        '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
      return;
    }
    bx.innerHTML = '<video src="' + esc(v.src) + '" controls playsinline preload="metadata"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + (autoplay ? ' autoplay' : '') + '></video>';
    var el = bx.querySelector('video');
    el.addEventListener('play', function () { pauseAll(el); });
    el.addEventListener('ended', function () {
      var ready = list.filter(playable), i = ready.indexOf(v), nx = ready[i + 1];
      if (!nx) return;
      var ov = document.createElement('div');
      ov.className = 'vt-next';
      ov.innerHTML = '<div><div>Xem tiếp: ' + esc(nx.title) + '</div><button type="button" class="vt-btn main">▶ Xem tiếp</button> <button type="button" class="vt-btn">Đóng</button></div>';
      bx.appendChild(ov);
      var bs = ov.querySelectorAll('button');
      bs[0].addEventListener('click', function () {
        ov.remove();
        var t = document.getElementById('video-' + nx.id);
        if (t) t.scrollIntoView({ block: 'center', behavior: 'smooth' });
        play(nx, true);
      });
      bs[1].addEventListener('click', function () { ov.remove(); });
    });
    if (autoplay) { var pr = el.play(); if (pr && pr.catch) pr.catch(function () { }); }
  }

  function share(v, btn) {
    var link = SITE + '#video-' + v.id, text = v.title + ' – Thủy điện A Vương';
    var toast = btn.parentNode.querySelector('.vt-toast');
    var say = function (m) { if (toast) { toast.textContent = m; setTimeout(function () { toast.textContent = ''; }, 2600); } };
    if (navigator.share) {
      navigator.share({ title: text, text: text, url: link }).then(function () { say('Đã chia sẻ'); }, function (e) {
        if (!e || e.name !== 'AbortError') copy(text + '\n' + link, say);
      });
    } else copy(text + '\n' + link, say);
  }
  function copy(t, say) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(t).then(function () { say('Đã sao chép link – dán vào Zalo'); }, function () { say('Không sao chép được'); });
    } else {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); say('Đã sao chép link – dán vào Zalo'); } catch (_) { say('Không sao chép được'); }
      ta.remove();
    }
  }

  function focusHash() {
    if (!/^#video-/.test(location.hash)) return;
    var t = document.getElementById(location.hash.slice(1));
    if (!t) return;
    t.classList.add('hl');
    setTimeout(function () { t.scrollIntoView({ block: 'center' }); }, 250);
    setTimeout(function () { t.classList.remove('hl'); }, 4000);
  }

  function boot() {
    if (!mount()) return;
    root.addEventListener('click', function (e) {
      var p = e.target.closest ? e.target.closest('[data-vt-play]') : null;
      if (p && byId[p.getAttribute('data-vt-play')]) { e.preventDefault(); play(byId[p.getAttribute('data-vt-play')], true); return; }
      var s = e.target.closest ? e.target.closest('[data-vt-share]') : null;
      if (s && byId[s.getAttribute('data-vt-share')]) { e.preventDefault(); share(byId[s.getAttribute('data-vt-share')], s); }
    });
    window.addEventListener('hashchange', function () { if (isOurHash()) show(false); });
    // Mở thẳng tab khi link có #video hoặc #video-V1… (chạy sau nguoidan.js để không bị ghi đè)
    if (isOurHash()) setTimeout(function () { show(false); }, 80);
    window.VideoTab = { show: show, reload: function () { loaded = false; load(); } };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
