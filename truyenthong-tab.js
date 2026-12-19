/* truyenthong-tab.js — Tab "Truyền thông" cho pctt.avuonghydro.com (v1.0 · 12/2026)
 *
 * Thư viện bài viết về hoạt động truyền thông, phòng chống thiên tai, an toàn hạ du
 * và an sinh xã hội của Công ty CP Thủy điện A Vương, đăng trên trang EVNGENCO2.
 * - Danh sách bài: truyenthong.json (sửa/thêm bài trong file này, không cần sửa code).
 * - Link: #truyenthong, #truyenthong/pctt | vanhanh | ansinh
 * - Bấm thẻ bài: mở bài gốc trên evngenco2.vn ở thẻ mới.
 */
(function () {
  'use strict';

  var CFG = { data: 'truyenthong.json', pageSize: 12, banner: 'img/hoavuong-toancanh-1280.jpg', fbPage: 'https://www.facebook.com/avuongjsc', youtube: 'https://www.youtube.com/@AVuongCompany' };
  var TAB_ID = 'tabTruyenThong', VIEW_ID = 'view-truyenthong', HASH = '#truyenthong';
  var ICON = '<svg class="tt-ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 6.2v3.6h2l4.5 3V3.2l-4.5 3zM11.3 5.6a3.2 3.2 0 0 1 0 4.8M12.9 4a5.4 5.4 0 0 1 0 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CAT_COLOR = { pctt: '#f59e0b', vanhanh: '#38bdf8', ansinh: '#34d399' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase(); }

  var CSS = [
    '#' + VIEW_ID + '{margin-top:8px}',
    '.tt-wrap{border:1px solid #2e5570;border-radius:18px;padding:10px;background:linear-gradient(150deg,#123751,#0b253c);box-shadow:0 16px 40px rgba(0,0,0,.28);color:#effaff;box-sizing:border-box;max-width:100%}',
    '.tt-ico{width:1.05em;height:1.05em;vertical-align:-.15em;margin-right:6px}',
    '.tt-hero{position:relative;border-radius:14px;overflow:hidden;padding:38px 34px 30px;background:#0b2941 center/cover no-repeat;isolation:isolate}',
    '.tt-hero:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(100deg,rgba(6,28,48,.94) 0%,rgba(6,28,48,.78) 45%,rgba(6,28,48,.35) 100%)}',
    '.tt-kick{font-size:11.5px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;color:#7cc8ff}',
    '.tt-hero h2{margin:8px 0 8px;font-size:clamp(24px,3.4vw,40px);line-height:1.1;letter-spacing:-.03em;max-width:760px}',
    '.tt-hero p{margin:0;max-width:680px;font-size:14.5px;line-height:1.6;color:#cfe4f2}',
    '.tt-nums{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}',
    '.tt-num{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border-radius:12px;padding:8px 14px;min-width:110px}',
    '.tt-num b{display:block;font-size:22px;letter-spacing:-.02em}.tt-num span{font-size:12px;color:#cfe4f2}',
    '.tt-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0 10px}',
    '.tt-chips{display:flex;gap:6px;flex-wrap:wrap}',
    '.tt-chip{border:1px solid #2e5570;background:#0b2941;color:#cfe4f2;border-radius:999px;padding:7px 13px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:7px}',
    '.tt-chip i{width:8px;height:8px;border-radius:50%}.tt-chip small{font-weight:700;color:#8fb0c4}',
    '.tt-chip[aria-pressed=true]{background:#1d6fd8;border-color:#1d6fd8;color:#fff}.tt-chip[aria-pressed=true] small{color:#dbeafe}',
    '.tt-search{margin-left:auto;min-width:220px;flex:0 1 300px;border:1px solid #2e5570;background:#081f33;color:#fff;border-radius:10px;padding:8px 11px;font:inherit;font-size:13.5px}',
    '.tt-feat{display:grid;grid-template-columns:1.45fr 1fr;gap:10px;margin-bottom:10px}',
    '.tt-feat .tt-side{display:grid;gap:10px}',
    '.tt-card{position:relative;display:flex;flex-direction:column;border:1px solid #284b65;background:#0b2941;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;transition:transform .18s,border-color .18s,box-shadow .18s;min-width:0}',
    '.tt-card:hover,.tt-card:focus-visible{transform:translateY(-3px);border-color:#4a8fc0;box-shadow:0 12px 26px rgba(0,0,0,.35);outline:none}',
    '.tt-img{position:relative;aspect-ratio:16/10;background:#123751 linear-gradient(135deg,#123751,#1d4e74);overflow:hidden}',
    '.tt-img img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}.tt-card:hover .tt-img img{transform:scale(1.04)}',
    '.tt-img .ph{position:absolute;inset:0;display:grid;place-items:center;font-size:12px;font-weight:800;color:#8fb6cf;letter-spacing:.08em}',
    '.tt-date{position:absolute;left:10px;top:10px;background:rgba(6,28,48,.78);color:#fff;border-radius:8px;padding:3px 8px;font-size:11.5px;font-weight:800}',
    '.tt-body{padding:11px 13px 12px;display:flex;flex-direction:column;gap:7px;flex:1}',
    '.tt-tag{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:850;color:#a9c8dc;text-transform:uppercase;letter-spacing:.04em}.tt-tag i{width:7px;height:7px;border-radius:50%}',
    '.tt-body h3{margin:0;font-size:15px;line-height:1.38;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.tt-more{margin-top:auto;font-size:12.5px;font-weight:850;color:#8fd0ff}',
    '.tt-card.big .tt-img{aspect-ratio:2/1}.tt-card.big h3{font-size:19px;-webkit-line-clamp:3}',
    '.tt-card.row{flex-direction:row}.tt-card.row .tt-img{aspect-ratio:auto;width:42%;flex:none;min-height:130px}.tt-card.row h3{font-size:14.5px}',
    '.tt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}',
    '.tt-empty{padding:26px;text-align:center;color:#a9c8dc;border:1px dashed #2e5570;border-radius:14px}',
    '.tt-layout{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;align-items:start}',
    '.tt-fb{position:sticky;top:var(--tt-top,120px);border:1px solid #284b65;background:#0b2941;border-radius:14px;padding:10px;min-width:0}',
    '.tt-fb h3{margin:2px 2px 8px;font-size:14.5px;display:flex;align-items:center;gap:8px}.tt-fb h3 svg{width:18px;height:18px;flex:none}',
    '.tt-fb p{margin:0 2px 8px;font-size:12px;color:#a9c8dc;line-height:1.45}',
    '.tt-fbf{border-radius:10px;overflow:hidden;background:#fff;min-height:200px}.tt-fbf iframe{display:block;width:100%;border:0}',
    '.tt-fbl{display:flex;gap:6px;margin-top:8px}.tt-fbl a{flex:1;text-align:center;text-decoration:none;border-radius:9px;padding:8px 6px;font-size:12.5px;font-weight:850}',
    '.tt-fbl .fb{background:#1877f2;color:#fff}.tt-fbl .yt{background:#ff0033;color:#fff}',
    '.tt-post{border:1px solid #284b65;background:#fff;border-radius:14px;overflow:hidden;min-height:300px}.tt-post iframe{display:block;width:100%;border:0;min-height:520px}',
    '.tt-loadmore{display:block;margin:12px auto 2px;border:1px solid #3a6f94;background:#0b2941;color:#d8efff;border-radius:10px;padding:9px 18px;font:inherit;font-size:13.5px;font-weight:850;cursor:pointer}',
    '.tt-foot{margin-top:12px;font-size:12px;color:#8fb0c4;line-height:1.55;padding:0 4px}.tt-foot a{color:#8fd0ff}',
    '@media(max-width:1180px){.tt-layout{grid-template-columns:1fr}.tt-fb{position:static;order:-1}}',
    '@media(max-width:900px){.tt-feat{grid-template-columns:1fr}.tt-search{margin-left:0;flex:1 1 100%}}',
    '@media(max-width:600px){.tt-wrap{padding:8px;border-radius:14px}.tt-hero{padding:24px 18px 20px}.tt-hero p{font-size:13.5px}.tt-num{min-width:0;flex:1}.tt-card.row .tt-img{width:38%}.tt-chip{padding:6px 10px;font-size:12.5px}}'
  ].join('\n');

  var root, data = null, cat = 'all', text = '', limit = CFG.pageSize, loading = null;

  function mount() {
    var tablist = document.querySelector('.site-tablist');
    var firstView = document.querySelector('.site-view');
    if (!tablist || !firstView || document.getElementById(TAB_ID)) return false;
    var st = document.createElement('style'); st.id = 'tt-style'; st.textContent = CSS; document.head.appendChild(st);
    var btn = document.createElement('button');
    btn.className = 'site-tab'; btn.type = 'button'; btn.id = TAB_ID;
    btn.setAttribute('role', 'tab'); btn.setAttribute('aria-controls', VIEW_ID); btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1; btn.dataset.view = 'truyenthong';
    btn.innerHTML = ICON + 'Truyền thông';
    tablist.appendChild(btn);
    var view = document.createElement('section');
    view.className = 'site-view'; view.id = VIEW_ID; view.setAttribute('role', 'tabpanel'); view.setAttribute('aria-labelledby', TAB_ID); view.hidden = true;
    root = document.createElement('div'); root.className = 'tt-wrap';
    view.appendChild(root);
    firstView.parentNode.insertBefore(view, firstView);
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); show(true); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var all = Array.prototype.slice.call(tablist.querySelectorAll('.site-tab'));
      var i = all.indexOf(btn), n = all.length, next = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n];
      if (!next) return; e.preventDefault(); e.stopPropagation(); next.focus(); next.click();
    });
    tablist.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.site-tab') : null;
      if (b && b !== btn && isOurHash()) { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { } }
    });
    // Đưa tab về cuối nếu tab khác (video-tab.js...) được chèn sau
    setTimeout(function () { if (btn.nextSibling) tablist.appendChild(btn); }, 400);
    return true;
  }
  function isOurHash() { return /^#truyenthong(\/|$)/.test(location.hash); }
  function catFromHash() { var m = location.hash.match(/^#truyenthong\/(\w+)/); return m ? m[1] : null; }

  function load() {
    if (data) return Promise.resolve();
    if (loading) return loading;
    loading = fetch(CFG.data + '?v=' + Math.floor(Date.now() / 3600000), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        j.items = (j.items || []).filter(function (x) { return x && x.title && x.url; });
        j.items.sort(function (a, b) { return String(b.iso || '').localeCompare(String(a.iso || '')); });
        data = j;
      }).catch(function () { data = { categories: [], items: [], error: true }; });
    return loading;
  }
  function catName(id, sh) { var c = (data.categories || []).filter(function (x) { return x.id === id; })[0]; return c ? (sh && c.short ? c.short : c.name) : ''; }

  function build() {
    var items = data.items, years = items.map(function (x) { return Number(String(x.iso || '').slice(0, 4)); }).filter(Boolean);
    var y0 = years.length ? Math.min.apply(null, years) : '', nAnsinh = items.filter(function (x) { return x.cat === 'ansinh'; }).length;
    root.innerHTML =
      '<div class="tt-hero" style="background-image:url(\'' + CFG.banner + '\')"><div class="tt-kick">Truyền thông cộng đồng</div>' +
      '<h2>Thủy điện A Vương đồng hành cùng người dân</h2>' +
      '<p>Hoạt động truyền thông phòng chống thiên tai, vận hành hồ chứa bảo đảm an toàn hạ du, cấp nước mùa khô và an sinh xã hội của Công ty CP Thủy điện A Vương tại địa phương.</p>' +
      '<div class="tt-nums"><div class="tt-num"><b>' + items.length + '</b><span>bài viết</span></div><div class="tt-num"><b>' + nAnsinh + '</b><span>hoạt động an sinh</span></div>' +
      (y0 ? '<div class="tt-num"><b>' + y0 + ' – nay</b><span>đồng hành</span></div>' : '') + '</div></div>' +
      '<div class="tt-tools"><div class="tt-chips" role="group" aria-label="Lọc theo chủ đề">' + chip('all', 'Tất cả', '', items.length) +
      (data.categories || []).map(function (c) { return chip(c.id, c.name, CAT_COLOR[c.id] || '#94a3b8', items.filter(function (x) { return x.cat === c.id; }).length); }).join('') + '</div>' +
      '<input class="tt-search" type="search" placeholder="Tìm bài viết (vd: cắt lũ, nhà Đại đoàn kết)…" aria-label="Tìm bài viết"></div>' +
      '<div class="tt-layout"><div class="tt-main"><div data-k="feat"></div><div class="tt-grid" data-k="grid"></div><div data-k="more"></div></div>' +
      '<aside class="tt-fb" aria-label="Fanpage Công ty CP Thủy điện A Vương"><h3><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path d="M13.4 19.5v-6.2h2.1l.3-2.5h-2.4V9.3c0-.7.2-1.2 1.2-1.2h1.3V5.9c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3v1.8H8.7v2.5h2.1v6.2z" fill="#fff"/></svg>Fanpage Thủy điện A Vương</h3>' +
      '<p>Hình ảnh, hoạt động mới nhất đăng trên Facebook của Công ty. Cuộn trong khung để xem thêm.</p><div class="tt-fbf" data-k="fb"></div>' +
      '<div class="tt-fbl"><a class="fb" href="' + CFG.fbPage + '" target="_blank" rel="noopener">Mở Fanpage ↗</a><a class="yt" href="' + CFG.youtube + '" target="_blank" rel="noopener">Kênh YouTube ↗</a></div></aside></div>' +
      '<div class="tt-foot">Bài viết đăng trên trang của <a href="https://evngenco2.vn/vi/news/tag/a-vuong" target="_blank" rel="noopener">Tổng công ty Phát điện 2 (EVNGENCO2)</a>; bấm vào từng bài để đọc đầy đủ. Ảnh thuộc bài viết gốc.</div>';
    root.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cat]'); if (c) { setCat(c.dataset.cat, true); return; }
      if (e.target.closest('[data-act="more"]')) { limit += CFG.pageSize; renderList(); }
    });
    root.querySelector('.tt-search').addEventListener('input', function (e) { text = e.target.value; limit = CFG.pageSize; renderList(); });
  }
  // Khung nhúng chính thức của Facebook (Page Plugin): ảnh luôn lấy trực tiếp từ Facebook, tự có bài mới
  function mountFb() {
    var box = root.querySelector('[data-k="fb"]'); if (!box || box.firstChild) return;
    var w = Math.max(280, Math.min(500, Math.round(box.clientWidth || 380))), h = window.innerWidth <= 1180 ? 620 : 760;
    var src = 'https://www.facebook.com/plugins/page.php?href=' + encodeURIComponent(CFG.fbPage) + '&tabs=timeline&width=' + w + '&height=' + h +
      '&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false&locale=vi_VN';
    box.innerHTML = '<iframe title="Fanpage Công ty CP Thủy điện A Vương trên Facebook" src="' + src + '" width="' + w + '" height="' + h + '" style="height:' + h + 'px" scrolling="no" loading="lazy" allow="encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>';
    var st = document.querySelector('.v9-shell-header'); if (st) root.style.setProperty('--tt-top', (st.offsetHeight + 12) + 'px');
  }
  function chip(id, name, color, n) { return '<button type="button" class="tt-chip" data-cat="' + id + '" aria-pressed="false">' + (color ? '<i style="background:' + color + '"></i>' : '') + esc(name) + ' <small>' + n + '</small></button>'; }
  function setCat(c, push) {
    if (c !== 'all' && !(data.categories || []).some(function (x) { return x.id === c; })) c = 'all';
    cat = c; limit = CFG.pageSize;
    root.querySelectorAll('[data-cat]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.cat === cat)); });
    if (push) { try { history.replaceState(null, '', HASH + (cat === 'all' ? '' : '/' + cat)); } catch (_) { } }
    renderList();
  }
  function card(x, kind) {
    if (x.type === 'facebook' && x.embed) {
      return '<div class="tt-post"><iframe title="' + esc(x.title || 'Bài viết Facebook') + '" src="https://www.facebook.com/plugins/post.php?href=' + encodeURIComponent(x.embed) + '&show_text=true&width=350&locale=vi_VN" width="350" height="560" scrolling="no" loading="lazy" allow="encrypted-media; picture-in-picture; web-share"></iframe></div>';
    }
    var col = CAT_COLOR[x.cat] || '#94a3b8';
    return '<a class="tt-card' + (kind ? ' ' + kind : '') + '" href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + esc(x.title) + '">' +
      '<div class="tt-img"><span class="ph">A VƯƠNG</span>' + (x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer-when-downgrade" onerror="this.remove()">' : '') +
      (x.date ? '<span class="tt-date">' + esc(x.date) + '</span>' : '') + '</div>' +
      '<div class="tt-body"><span class="tt-tag"><i style="background:' + col + '"></i>' + esc(catName(x.cat, true)) + '</span><h3>' + esc(x.title) + '</h3>' +
      '<span class="tt-more">Đọc bài trên ' + esc(x.source || 'EVNGENCO2') + ' ↗</span></div></a>';
  }
  function renderList() {
    var t = norm(text.trim());
    var list = data.items.filter(function (x) { return (cat === 'all' || x.cat === cat) && (!t || norm(x.title).indexOf(t) > -1); });
    var feat = root.querySelector('[data-k="feat"]'), grid = root.querySelector('[data-k="grid"]'), more = root.querySelector('[data-k="more"]');
    if (data.error) { feat.innerHTML = ''; grid.innerHTML = '<div class="tt-empty">Chưa tải được danh sách bài viết. Vui lòng thử lại sau.</div>'; more.innerHTML = ''; return; }
    var rest = list;
    if (cat === 'all' && !t) {
      var pinned = list.filter(function (x) { return x.featured; }), top = (pinned.length ? pinned : list).slice(0, 3);
      if (top.length === 3) {
        feat.innerHTML = '<div class="tt-feat">' + card(top[0], 'big') + '<div class="tt-side">' + card(top[1], 'row') + card(top[2], 'row') + '</div></div>';
        rest = list.filter(function (x) { return top.indexOf(x) < 0; });
      } else feat.innerHTML = '';
    } else feat.innerHTML = '';
    grid.innerHTML = rest.slice(0, limit).map(function (x) { return card(x); }).join('') || '<div class="tt-empty" style="grid-column:1/-1">Không tìm thấy bài viết phù hợp.</div>';
    more.innerHTML = rest.length > limit ? '<button type="button" class="tt-loadmore" data-act="more">Xem thêm ' + Math.min(CFG.pageSize, rest.length - limit) + ' bài (còn ' + (rest.length - limit) + ')</button>' : '';
  }

  function show(setHash) {
    var view = document.getElementById(VIEW_ID); if (!view) return;
    var views = document.querySelectorAll('.site-view');
    for (var i = 0; i < views.length; i++) views[i].hidden = views[i] !== view;
    var tabs = document.querySelectorAll('.site-tab');
    for (var j = 0; j < tabs.length; j++) { var on = tabs[j].id === TAB_ID; tabs[j].setAttribute('aria-selected', String(on)); tabs[j].tabIndex = on ? 0 : -1; }
    if (setHash && !isOurHash()) { try { history.replaceState(null, '', HASH + (cat === 'all' ? '' : '/' + cat)); } catch (_) { location.hash = HASH; } }
    var me = document.getElementById(TAB_ID), bar = me && me.parentNode;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = me.offsetLeft - bar.offsetLeft - 12;
    if (!root.firstChild) root.innerHTML = '<div class="tt-empty">Đang tải bài viết…</div>';
    load().then(function () {
      if (!root.querySelector('.tt-hero')) build();
      mountFb();
      setCat(catFromHash() || cat, false);
    });
  }
  function boot() {
    if (!mount()) return;
    window.addEventListener('hashchange', function () { if (isOurHash()) show(false); });
    if (isOurHash()) setTimeout(function () { show(false); }, 150);
    window.TruyenThong = { show: show };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
