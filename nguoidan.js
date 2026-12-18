/*!
 * nguoidan.js — Tab "An toàn hạ du" · AVC Hydro Monitor
 * Phiên bản 1.5.0 · 12/2026 · Công ty CP Thủy điện A Vương
 *
 * Cách dùng:
 *  1) Trên trang chính (index.html): thêm trước </body>
 *       <script src="nguoidan.js?v=1.0.0" defer></script>
 *     → tự chèn tab "🛟 An toàn hạ du" ở cuối thanh tab (link: #antoan).
 *  2) Trên trang nguoidan.html: có sẵn <div id="nd-live" data-theme="light"></div>
 *     → module vẽ khối "Tình hình sông hôm nay" vào đó.
 *
 * Mọi thông số có thể ghi đè bằng window.ND_CONFIG = {...} đặt TRƯỚC thẻ script này.
 * Module chỉ ĐỌC dữ liệu công khai (khóa publishable của Supabase), không ghi gì.
 */
(function () {
  'use strict';
  if (window.__ND_LOADED__) return;
  window.__ND_LOADED__ = true;

  /* ===================== 1. CẤU HÌNH ===================== */
  var DEFAULTS = {
    version: '1.5.0',
    logoUrl: 'logo-avc.png',
    supabaseUrl: 'https://ycthhachfxczwkburnfa.supabase.co',
    supabaseKey: 'sb_publishable_Q0KbTLPBE4owO72Mz-GN6A_khF9z_Ss',
    apiBase: 'https://av-monitor-reservoir.vercel.app',
    rfModel: 'RF_DOWNSTREAM_V2_SEQ6_20261020_R1',

    // Nguồn thông báo vận hành: file tĩnh trong repo (thongbao.json)
    // hoặc URL Google Apps Script (xem thư mục thongbao/). Để '' nếu chưa dùng.
    noticeUrl: 'thongbao.json',
    noticeRefreshMs: 60000,

    siteUrl: 'https://pctt.avuonghydro.com/',
    guideUrl: 'nguoidan.html',
    refreshMs: 120000,          // 2 phút làm mới số liệu
    staleMs: 3 * 3600 * 1000,   // quá 3 giờ coi là số liệu chậm
    rfMaxAgeMs: 3 * 3600 * 1000,
    rfMaxHorizon: 4,            // chỉ hiển thị dự báo 1–4 giờ như trang chính// dự báo phát hành quá 3 giờ thì không hiển thị
    bigSpillM3s: 50,            // xả tràn từ 50 m³/s trở lên mới tô cảnh báo
    watchMarginM: 0.5,          // cách BĐ I dưới 0,5 m → "Cần theo dõi"
    trendEpsM: 0.05,            // |Δ3h| < 5 cm → "ổn định"
    openOnMobile: true,         // điện thoại mở lần đầu sẽ vào tab An toàn hạ du

    stations: [
      { code: 'HOIKHACH', rf: 'HOI_KHACH', col: 'hoi_khach_m', name: 'Hội Khách',
        a1: 14.5, a2: 15.5, a3: 16.5, peak: 19.32, peakTime: '22:00 29/10/2025', min: 11.5, max: 20.5,
        area: 'Thượng nguồn sông Vu Gia' },
      { code: 'AINGHIA', rf: 'AI_NGHIA', col: 'ai_nghia_m', name: 'Ái Nghĩa',
        a1: 6.5, a2: 8.0, a3: 9.0, peak: 10.6, peakTime: '02:00 30/10/2025', min: 3.5, max: 11.5,
        area: 'Hạ lưu sông Vu Gia' }
    ],
    reservoirs: [
      { id: 1, name: 'A Vương', main: true },
      { id: 2, name: 'Đăk Mi 4' },
      { id: 3, name: 'Sông Bung 4' },
      { id: 4, name: 'Sông Tranh 2' }
    ]
  };
  var CFG = mergeCfg(DEFAULTS, window.ND_CONFIG || {});
  window.ND_CONFIG = CFG;

  function mergeCfg(a, b) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    for (k in b) o[k] = b[k];
    return o;
  }

  var CACHE_KEY = 'nd_cache_v1';
  // Biểu tượng phao cứu sinh đơn sắc (SVG) cho đồng bộ với ▦ ▤ ▥ ◈ ⌖ ☁ của các tab khác
  var TAB_LABEL = '<svg class="nd-tab-ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.6 3.6l2.6 2.6M12.4 3.6L9.8 6.2M3.6 12.4l2.6-2.6M12.4 12.4L9.8 9.8" stroke="currentColor" stroke-width="2.2"/></svg>An toàn hạ du';
  // #antoan là link chính; #nguoidan giữ lại để link cũ vẫn dùng được
  function isOurHash() { return location.hash === '#antoan' || location.hash === '#nguoidan'; }
  var SEEN_KEY = 'nd_seen_v1';
  var TZ = 'Asia/Ho_Chi_Minh';

  /* ===================== 2. TIỆN ÍCH ===================== */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(x) { var n = Number(x); return x === null || x === undefined || x === '' || !isFinite(n) ? null : n; }
  function fm(x, d) {
    if (x == null) return '—';
    return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
  }
  function fTime(ms, withDate) {
    if (ms == null) return '—';
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hour12: false })
        .formatToParts(new Date(ms)).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) {
      var d = new Date(ms + 7 * 3600000);
      parts = { hour: pad2(d.getUTCHours()), minute: pad2(d.getUTCMinutes()), day: pad2(d.getUTCDate()), month: pad2(d.getUTCMonth() + 1), year: String(d.getUTCFullYear()) };
    }
    var hh = (parts.hour === '24' ? '00' : parts.hour) + ':' + parts.minute;
    return withDate === false ? hh : hh + ' ' + parts.day + '/' + parts.month;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ago(ms) {
    if (ms == null) return '';
    var m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return 'vừa xong';
    if (m < 60) return m + ' phút trước';
    var h = Math.floor(m / 60);
    if (h < 48) return h + ' giờ ' + (m % 60 ? (m % 60) + ' phút ' : '') + 'trước';
    return Math.floor(h / 24) + ' ngày trước';
  }
  function toMs(t) { var v = Date.parse(t); return isFinite(v) ? v : null; }

  function getJSON(url, opts) {
    opts = opts || {};
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, opts.timeout || 15000);
    return fetch(url, { headers: opts.headers || { Accept: 'application/json' }, cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }, function (e) { clearTimeout(timer); throw e; });
  }
  function sbHeaders() { return { apikey: CFG.supabaseKey, Accept: 'application/json' }; }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }

  /* ===================== 3. ĐỌC DỮ LIỆU ===================== */
  function loadObs() {
    var u = CFG.supabaseUrl + '/rest/v1/downstream_manual_observations?select=obs_time,obs_hour,hoi_khach_m,ai_nghia_m&order=obs_time.desc&limit=24';
    return getJSON(u, { headers: sbHeaders() }).then(function (rows) {
      var out = {};
      CFG.stations.forEach(function (st) {
        var list = (rows || []).map(function (r) {
          return { ms: toMs(r.obs_hour || r.obs_time), v: num(r[st.col]) };
        }).filter(function (x) { return x.ms != null && x.v != null && x.ms <= Date.now() + 15 * 60000; })
          .sort(function (a, b) { return b.ms - a.ms; });
        if (!list.length) { out[st.code] = null; return; }
        var last = list[0], d3 = null, d1 = null;
        for (var i = 1; i < list.length; i++) {
          var dt = (last.ms - list[i].ms) / 3600000;
          if (d1 == null && dt >= 0.9 && dt <= 1.6) d1 = last.v - list[i].v;
          if (d3 == null && dt >= 2.5 && dt <= 3.6) { d3 = last.v - list[i].v; }
        }
        out[st.code] = { level: last.v, ms: last.ms, d1: d1, d3: d3,
          series: list.slice(0, 13).reverse() };
      });
      return out;
    });
  }

  function loadRF() {
    var u = CFG.supabaseUrl + '/rest/v1/rf_downstream_shadow_forecasts?select=station_code,issue_time,forecast_time,horizon_hours,forecast_level_m&model_version=eq.' +
      encodeURIComponent(CFG.rfModel) + '&order=issue_time.desc,horizon_hours.asc&limit=24';
    return getJSON(u, { headers: sbHeaders() }).then(function (rows) {
      var out = {};
      CFG.stations.forEach(function (st) {
        var mine = (rows || []).filter(function (r) { return r.station_code === st.rf && num(r.forecast_level_m) != null; });
        if (!mine.length) { out[st.code] = null; return; }
        var issue = mine[0].issue_time, ims = toMs(issue);
        if (ims == null || Date.now() - ims > CFG.rfMaxAgeMs) { out[st.code] = null; return; }
        var pts = mine.filter(function (r) { return r.issue_time === issue && Number(r.horizon_hours) <= CFG.rfMaxHorizon; })
          .map(function (r) { return { h: Number(r.horizon_hours), ms: toMs(r.forecast_time), v: num(r.forecast_level_m) }; })
          .sort(function (a, b) { return a.h - b.h; });
        if (!pts.length) { out[st.code] = null; return; }
        var mx = pts.reduce(function (m, p) { return p.v > m.v ? p : m; }, pts[0]);
        out[st.code] = { issueMs: ims, pts: pts, max: mx, last: pts[pts.length - 1] };
      });
      return out;
    });
  }

  function loadRes() {
    var end = new Date(), start = new Date(end.getTime() - 12 * 3600000);
    var u = CFG.apiBase + '/api/qt1865-compliance?mode=pctt-hydro&start=' + encodeURIComponent(start.toISOString()) +
      '&end=' + encodeURIComponent(end.toISOString()) + '&ids=1,2,3,4';
    return getJSON(u, { timeout: 20000 }).then(function (j) {
      var rows = (j && j.data ? j.data.slice() : []);
      if (j && j.latest) rows.push(j.latest);
      rows.sort(function (a, b) { return (toMs(b.time) || 0) - (toMs(a.time) || 0); });
      var out = {};
      CFG.reservoirs.forEach(function (rs) {
        for (var i = 0; i < rows.length; i++) {
          var r = (rows[i].reservoirs || []).filter(function (x) { return Number(x.id) === rs.id; })[0];
          if (r && num(r.waterLevel) != null) {
            out[rs.id] = { level: num(r.waterLevel), inflow: num(r.inflow), turbine: num(r.turbineFlow),
              spill: num(r.spillwayFlow), ms: toMs(rows[i].time) };
            break;
          }
        }
        if (!out[rs.id]) out[rs.id] = null;
      });
      return out;
    });
  }

  function loadNotice() {
    if (!CFG.noticeUrl) return Promise.resolve(null);
    var url = CFG.noticeUrl + (CFG.noticeUrl.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now();
    return getJSON(url, { timeout: 12000 }).then(function (j) {
      var n = j && (j.notice || j);
      if (!n || !(n.active === true || n.active === 'TRUE' || n.active === 1 || n.active === '1') || !n.message) return null;
      if (n.expiresAt && toMs(n.expiresAt) && toMs(n.expiresAt) < Date.now()) return null;
      return {
        type: String(n.type || 'other').toLowerCase(),
        title: n.title || '',
        message: String(n.message),
        ms: toMs(n.noticeTime) || null,
        ref: n.ref || '',
        issuer: n.issuer || 'Công ty CP Thủy điện A Vương'
      };
    });
  }

  /* ===================== 4. DIỄN GIẢI CHO NGƯỜI DÂN ===================== */
  var LEVELS = {
    nodata: { rank: -1, key: 'nodata', label: 'Chưa có số liệu', short: 'Chưa có số liệu', lower: 'chưa có số liệu', color: '#7b8a97', ink: '#fff',
      advice: 'Chưa nhận được số liệu mới. Theo dõi thông báo của chính quyền địa phương.' },
    normal: { rank: 0, key: 'normal', label: 'Bình thường', short: 'Dưới báo động I', lower: 'dưới báo động I', color: '#16a34a', ink: '#fff',
      advice: 'Sinh hoạt bình thường. Vẫn cần cẩn thận khi xuống sông, bơi lội, đánh bắt cá.' },
    watch: { rank: 1, key: 'watch', label: 'Cần theo dõi', short: 'Gần báo động I', lower: 'gần báo động I', color: '#0284c7', ink: '#fff',
      advice: 'Mực nước gần mức báo động I. Theo dõi thông báo, hạn chế xuống sông, chuẩn bị kê cao đồ đạc.' },
    bd1: { rank: 2, key: 'bd1', name2: 'báo động I', label: 'Báo động I', short: 'Trên báo động I', lower: 'trên báo động I', color: '#eab308', ink: '#1f1600',
      advice: 'Không xuống sông, không đánh bắt cá, không qua ngầm tràn khi nước chảy mạnh. Kê cao tài sản, theo dõi loa phát thanh.' },
    bd2: { rank: 3, key: 'bd2', name2: 'báo động II', label: 'Báo động II', short: 'Trên báo động II', lower: 'trên báo động II', color: '#ea580c', ink: '#fff',
      advice: 'Nước lên cao. Di chuyển người già, trẻ nhỏ, tài sản, gia súc lên chỗ cao. Sẵn sàng sơ tán theo hướng dẫn của chính quyền.' },
    bd3: { rank: 4, key: 'bd3', name2: 'báo động III', label: 'Báo động III', short: 'Trên báo động III', lower: 'trên báo động III', color: '#dc2626', ink: '#fff',
      advice: 'NGUY HIỂM. Tuyệt đối không ra sông, không đi qua vùng ngập. Sơ tán ngay khi chính quyền yêu cầu. Gọi số khẩn cấp khi cần.' }
  };

  function classify(level, st) {
    if (level == null) return LEVELS.nodata;
    if (level >= st.a3) return LEVELS.bd3;
    if (level >= st.a2) return LEVELS.bd2;
    if (level >= st.a1) return LEVELS.bd1;
    if (level >= st.a1 - CFG.watchMarginM) return LEVELS.watch;
    return LEVELS.normal;
  }
  function trend(d) {
    if (d == null) return { key: 'na', icon: '•', text: 'chưa đủ số liệu để tính xu hướng' };
    if (Math.abs(d) < CFG.trendEpsM) return { key: 'flat', icon: '→', text: 'ổn định' };
    return d > 0 ? { key: 'up', icon: '↑', text: 'đang lên ' + fm(Math.abs(d)) + ' m trong 3 giờ' }
      : { key: 'down', icon: '↓', text: 'đang xuống ' + fm(Math.abs(d)) + ' m trong 3 giờ' };
  }
  function gapText(level, st) {
    if (level == null) return '';
    var nxt = level < st.a1 ? ['báo động I', st.a1] : level < st.a2 ? ['báo động II', st.a2] : level < st.a3 ? ['báo động III', st.a3] : null;
    if (!nxt) return 'Cao hơn báo động III ' + fm(level - st.a3) + ' m';
    return 'Thấp hơn ' + nxt[0] + ' ' + fm(nxt[1] - level) + ' m';
  }
  function rfText(rf, st) {
    if (!rf) return '';
    var lv = classify(rf.max.v, st), now = rf.pts[0];
    var s = 'Dự báo đến ' + fTime(rf.last.ms, false) + ': khoảng ' + fm(rf.last.v) + ' m';
    if (lv.rank >= 2) s += ' — có thể đạt mức ' + lv.name2 + ' (cao nhất ~' + fm(rf.max.v) + ' m lúc ' + fTime(rf.max.ms, false) + ')';
    return s + '.';
  }

  /* ===================== 5. GIAO DIỆN ===================== */
  var CSS = [
    '.nd-root{--nd-bg:#ffffff;--nd-card:#ffffff;--nd-soft:#f1f6fb;--nd-text:#0f2133;--nd-muted:#4f6578;--nd-edge:#d6e2ec;--nd-accent:#0b5fa5;',
    'font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--nd-text);line-height:1.5;font-size:16px}',
    '.nd-root[data-theme=dark]{--nd-bg:transparent;--nd-card:linear-gradient(155deg,#123751,#0b253c);--nd-soft:#0e2f48;--nd-text:#effaff;--nd-muted:#a9c8dc;--nd-edge:#2e5570;--nd-accent:#75c6ff}',
    '.nd-root *{box-sizing:border-box}',
    '.nd-wrap{display:grid;gap:14px;margin:0 auto}',
    '.nd-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--nd-edge);border-radius:18px;background:var(--nd-soft)}',
    '.nd-top-l{display:flex;align-items:center;gap:12px;min-width:0}',
    '.nd-logo{display:block;height:46px;width:auto;padding:5px 10px;background:#fff;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.18)}',
    '.nd-top-t{font-weight:900;font-size:16px;line-height:1.2}.nd-top-s{font-size:12.5px;color:var(--nd-muted)}',
    '@media(max-width:520px){.nd-logo{height:40px}.nd-top-s{display:none}.nd-top-t{font-size:14.5px}}',
    '.nd-notice{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:16px;border:2px solid #f59e0b;background:#fff7e6;color:#3a2600}',
    '.nd-root[data-theme=dark] .nd-notice{background:#3a2d16;color:#ffe9bf;border-color:#d39a2c}',
    '.nd-notice.t-start{border-color:#dc2626;background:#fff1f1;color:#3b0a0a}.nd-root[data-theme=dark] .nd-notice.t-start{background:#43202a;color:#ffd6d6;border-color:#e0596b}',
    '.nd-notice.t-end{border-color:#16a34a;background:#effcf3;color:#082e16}.nd-root[data-theme=dark] .nd-notice.t-end{background:#123a2a;color:#cbf5dc;border-color:#3fbf7a}',
    '.nd-notice-ico{font-size:26px;line-height:1}.nd-notice-body{flex:1;min-width:0}',
    '.nd-notice-head{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}',
    '.nd-notice-title{font-weight:900;text-transform:uppercase;letter-spacing:.03em;font-size:13px}',
    '.nd-notice-msg{margin:6px 0 4px;font-size:17px;font-weight:650;white-space:pre-line}',
    '.nd-notice-meta{font-size:12.5px;opacity:.85}',
    '.nd-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:10px 16px;border-radius:12px;border:1px solid var(--nd-edge);background:var(--nd-soft);color:var(--nd-text);font:inherit;font-weight:800;font-size:15px;text-decoration:none;cursor:pointer}',
    '.nd-btn:hover{filter:brightness(1.06)}.nd-btn:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}',
    '.nd-btn.primary{background:var(--nd-accent);border-color:var(--nd-accent);color:#fff}.nd-root[data-theme=dark] .nd-btn.primary{color:#04223a}',
    '.nd-btn.sm{min-height:36px;padding:6px 12px;font-size:13px}',
    '.nd-head{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:16px 18px;border-radius:18px;color:var(--ink);background:var(--bg)}',
    '.nd-head-k{font-size:12.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;opacity:.9}',
    '.nd-head-t{font-size:clamp(22px,4.4vw,32px);font-weight:950;line-height:1.15;letter-spacing:-.02em}',
    '.nd-head-s{font-size:14.5px;opacity:.95;margin-top:3px}',
    '.nd-head-r{text-align:right;font-size:13px;font-weight:700;opacity:.95}',
    '.nd-stale{display:inline-block;margin-top:4px;padding:3px 8px;border-radius:8px;background:rgba(0,0,0,.22);font-weight:800}',
    '.nd-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}',
    '.nd-card{background:var(--nd-card);border:1px solid var(--nd-edge);border-radius:18px;padding:16px;min-width:0}',
    '.nd-st-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}',
    '.nd-st-name{font-size:19px;font-weight:900}.nd-st-area{font-size:13px;color:var(--nd-muted)}',
    '.nd-badge{display:inline-block;padding:6px 11px;border-radius:999px;font-weight:900;font-size:13.5px;white-space:nowrap;background:var(--bg);color:var(--ink)}',
    '.nd-level{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:10px 0 2px}',
    '.nd-level b{font-size:44px;font-weight:950;letter-spacing:-.03em;line-height:1}.nd-level span{font-size:18px;font-weight:800;color:var(--nd-muted)}',
    '.nd-trend{font-size:15px;font-weight:800}.nd-trend.up{color:#dc2626}.nd-trend.down{color:#15803d}.nd-root[data-theme=dark] .nd-trend.up{color:#ff8b98}.nd-root[data-theme=dark] .nd-trend.down{color:#6ee7a8}',
    '.nd-gap{font-size:14px;color:var(--nd-muted);margin-top:2px}',
    '.nd-legend{font-size:13px;color:var(--nd-muted);margin:-4px 0 10px}',
    '.nd-scale{position:relative;height:30px;margin:14px 0 26px;border-radius:9px;overflow:visible;background:linear-gradient(90deg,#16a34a 0,#16a34a var(--p1),#eab308 var(--p1),#eab308 var(--p2),#ea580c var(--p2),#ea580c var(--p3),#dc2626 var(--p3),#dc2626 100%)}',
    '.nd-scale:after{content:"";position:absolute;inset:0;border-radius:9px;background:rgba(255,255,255,.35)}.nd-root[data-theme=dark] .nd-scale:after{background:rgba(6,22,38,.35)}',
    '.nd-tick{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--nd-text);opacity:.55;z-index:1}',
    '.nd-tick i{position:absolute;top:34px;left:50%;transform:translateX(-50%);font-style:normal;font-size:11.5px;font-weight:800;color:var(--nd-muted);white-space:nowrap}',
    '.nd-mark{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#fff;border:5px solid var(--nd-text);z-index:2;box-shadow:0 2px 8px rgba(0,0,0,.35)}',
    '.nd-advice{margin-top:4px;padding:11px 13px;border-radius:12px;background:var(--nd-soft);font-size:15px;font-weight:650;border-left:5px solid var(--bg)}',
    '.nd-rf{margin-top:9px;font-size:14px;color:var(--nd-muted)}.nd-rf b{color:var(--nd-text)}',
    '.nd-time{margin-top:8px;font-size:12.5px;color:var(--nd-muted)}',
    '.nd-spark{display:block;width:100%;height:46px;margin-top:8px}',
    '.nd-sec-t{font-size:17px;font-weight:900;margin:0 0 10px}',
    '.nd-res{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}',
    '.nd-res-i{border:1px solid var(--nd-edge);border-radius:14px;padding:11px 12px;background:var(--nd-soft);min-width:0}',
    '.nd-res-i.main{border-width:2px;border-color:var(--nd-accent)}',
    '.nd-res-n{font-weight:900;font-size:15px}.nd-res-s{font-size:13px;font-weight:800;margin:3px 0}.nd-res-s.spill{color:#c2410c}.nd-root[data-theme=dark] .nd-res-s.spill{color:#ffb27a}.nd-res-s.ok{color:#15803d}.nd-root[data-theme=dark] .nd-res-s.ok{color:#6ee7a8}',
    '.nd-res-d{font-size:12.5px;color:var(--nd-muted);line-height:1.45}',
    '.nd-actions{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}',
    '.nd-actions .nd-btn{min-height:56px;flex-direction:column;gap:2px;font-size:14px;text-align:center}.nd-actions .nd-btn span{font-size:22px}',
    '.nd-foot{font-size:12.5px;color:var(--nd-muted);line-height:1.55}',
    '.nd-toast{font-size:13px;font-weight:700;margin-left:6px}',
    '.nd-skel{padding:30px;text-align:center;color:var(--nd-muted);font-weight:700}',
    '@media(max-width:820px){.nd-grid2{grid-template-columns:1fr}.nd-res{grid-template-columns:repeat(2,minmax(0,1fr))}.nd-actions{grid-template-columns:repeat(2,minmax(0,1fr))}.nd-actions .nd-btn.primary{grid-column:span 2}.nd-head-r{text-align:left}}',
    '@media(max-width:380px){.nd-level b{font-size:38px}}',
    /* tích hợp trang chính */
    '#view-nguoidan{margin-top:12px}',
    '.site-tab#tabNguoiDan{font-weight:900}',
    '.nd-tab-ico{width:1.05em;height:1.05em;vertical-align:-.17em;margin-right:.32em}',
    '.site-tab#tabNguoiDan[aria-selected=true]{box-shadow:inset 0 -3px 0 #ffd166}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('nd-style')) return;
    var s = document.createElement('style');
    s.id = 'nd-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function noticeHTML(n) {
    if (!n) return '';
    var titles = { start: 'Thông báo xả nước / xả lũ', change: 'Thông báo thay đổi lưu lượng xả', end: 'Thông báo kết thúc xả', other: 'Thông tin chính thức' };
    var icos = { start: '🚨', change: '📢', end: '✅', other: '📢' };
    var t = titles[n.type] ? n.type : 'other';
    return '<section class="nd-notice t-' + t + '" role="alert" aria-live="assertive">' +
      '<div class="nd-notice-ico" aria-hidden="true">' + icos[t] + '</div><div class="nd-notice-body">' +
      '<div class="nd-notice-head"><span class="nd-notice-title">' + esc(n.title || titles[t]) + '</span>' +
      '<span><button type="button" class="nd-btn sm" data-nd-share="notice">↗ Chia sẻ</button><span class="nd-toast" data-nd-toast="notice" role="status"></span></span></div>' +
      '<p class="nd-notice-msg">' + esc(n.message) + '</p>' +
      '<div class="nd-notice-meta">' + (n.ms ? 'Thời gian thông báo: <b>' + esc(fTime(n.ms)) + '</b> · ' : '') + esc(n.issuer) +
      (n.ref ? ' · Số: ' + esc(n.ref) : '') + '</div></div></section>';
  }

  function sparkSVG(series, st, color) {
    if (!series || series.length < 2) return '';
    var w = 300, h = 46, pad = 4;
    var vals = series.map(function (p) { return p.v; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (hi - lo < 0.2) { var mid = (hi + lo) / 2; lo = mid - 0.1; hi = mid + 0.1; }
    var t0 = series[0].ms, t1 = series[series.length - 1].ms || t0 + 1;
    var pts = series.map(function (p) {
      var x = pad + (w - 2 * pad) * (p.ms - t0) / Math.max(1, t1 - t0);
      var y = h - pad - (h - 2 * pad) * (p.v - lo) / (hi - lo);
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    return '<svg class="nd-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="Diễn biến mực nước ' + esc(st.name) + ' 12 giờ qua">' +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
  }

  function stationHTML(st, obs, rf, stale) {
    var o = obs && obs[st.code], lv = classify(o ? o.level : null, st), tr = trend(o ? o.d3 : null);
    var lo = o ? Math.min(st.min, Math.floor(o.level - 1)) : st.min, hi = o ? Math.max(st.max, Math.ceil(o.level + 1)) : st.max;
    var span = hi - lo, pct = function (v) { return Math.max(0, Math.min(100, (v - lo) / span * 100)); };
    var style = '--bg:' + lv.color + ';--ink:' + lv.ink;
    var scale = '<div class="nd-scale" style="--p1:' + pct(st.a1) + '%;--p2:' + pct(st.a2) + '%;--p3:' + pct(st.a3) + '%" aria-hidden="true">' +
      '<div class="nd-tick" style="left:' + pct(st.a1) + '%"><i>I</i></div>' +
      '<div class="nd-tick" style="left:' + pct(st.a2) + '%"><i>II</i></div>' +
      '<div class="nd-tick" style="left:' + pct(st.a3) + '%"><i>III</i></div>' +
      (o ? '<div class="nd-mark" style="left:' + pct(o.level) + '%"></div>' : '') + '</div>';
    var rft = rf && rf[st.code] ? rfText(rf[st.code], st) : '';
    return '<article class="nd-card" style="' + style + '" aria-label="Trạm ' + esc(st.name) + '">' +
      '<div class="nd-st-top"><div><div class="nd-st-name">Trạm ' + esc(st.name) + '</div><div class="nd-st-area">' + esc(st.area) + '</div></div>' +
      '<span class="nd-badge">' + esc(lv.short) + '</span></div>' +
      '<div class="nd-level"><b>' + (o ? fm(o.level) : '—') + '</b><span>m</span>' +
      (o ? '<span class="nd-trend ' + tr.key + '">' + tr.icon + ' ' + esc(tr.text) + '</span>' : '') + '</div>' +
      '<div class="nd-gap">' + esc(o ? gapText(o.level, st) : 'Chưa có số đo') + ' · Đỉnh lũ 2025: ' + fm(st.peak) + ' m</div>' +
      scale +
      '<div class="nd-legend">Mốc báo động: <b>I</b> ' + fm(st.a1) + ' m · <b>II</b> ' + fm(st.a2) + ' m · <b>III</b> ' + fm(st.a3) + ' m</div>' +
      '<div class="nd-advice">' + esc(lv.advice) + '</div>' +
      (rft ? '<div class="nd-rf">🔮 <b>Tham khảo:</b> ' + esc(rft) + '</div>' : '') +
      (o ? sparkSVG(o.series, st, lv.color) : '') +
      '<div class="nd-time">Số đo lúc <b>' + esc(o ? fTime(o.ms) : '—') + '</b>' + (o ? ' (' + esc(ago(o.ms)) + ')' : '') +
      (o && Date.now() - o.ms > CFG.staleMs ? ' · <b style="color:#dc2626">số liệu chậm</b>' : '') + '</div></article>';
  }

  function resHTML(res) {
    var items = CFG.reservoirs.map(function (rs) {
      var r = res && res[rs.id];
      if (!r) return '<div class="nd-res-i' + (rs.main ? ' main' : '') + '"><div class="nd-res-n">Hồ ' + esc(rs.name) + '</div><div class="nd-res-s">Chưa có số liệu</div></div>';
      var spilling = r.spill != null && r.spill > 0.5, big = r.spill != null && r.spill >= CFG.bigSpillM3s;
      var out = (r.turbine || 0) + (r.spill || 0);
      return '<div class="nd-res-i' + (rs.main ? ' main' : '') + '"><div class="nd-res-n">Hồ ' + esc(rs.name) + '</div>' +
        '<div class="nd-res-s ' + (big ? 'spill' : spilling ? '' : 'ok') + '">' + (big ? '⚠ Đang xả qua tràn ' + fm(r.spill, 0) + ' m³/s' : spilling ? 'Xả qua tràn ' + fm(r.spill, 0) + ' m³/s' : '✓ Không xả qua tràn') + '</div>' +
        '<div class="nd-res-d">Mực nước hồ: <b>' + fm(r.level) + ' m</b><br>Nước về hồ: ' + fm(r.inflow, 0) + ' m³/s<br>Tổng xả về hạ du: ' + fm(out, 0) + ' m³/s<br>Lúc ' + esc(fTime(r.ms)) + '</div></div>';
    }).join('');
    return '<section class="nd-card"><h3 class="nd-sec-t">💧 Các hồ thủy điện thượng nguồn</h3><div class="nd-res">' + items + '</div>' +
      '<p class="nd-foot" style="margin:10px 0 0">“Tổng xả về hạ du” gồm nước chạy máy phát điện và nước xả qua đập tràn. Các hồ vận hành theo quy trình liên hồ chứa lưu vực sông Vu Gia – Thu Bồn.</p></section>';
  }

  function overall(obs) {
    var worst = LEVELS.nodata, any = false, newest = null;
    CFG.stations.forEach(function (st) {
      var o = obs && obs[st.code];
      if (!o) return;
      any = true;
      if (newest == null || o.ms > newest) newest = o.ms;
      var lv = classify(o.level, st);
      if (lv.rank > worst.rank) worst = lv;
    });
    return { lv: any ? worst : LEVELS.nodata, newest: newest };
  }

  function headHTML(state, isStale) {
    var ov = overall(state.obs), lv = ov.lv;
    var subs = {
      nodata: 'Đang chờ số liệu từ trạm thủy văn.',
      normal: 'Mực nước sông Vu Gia đang dưới mức báo động.',
      watch: 'Mực nước đang gần mức báo động I. Hãy theo dõi thêm.',
      bd1: 'Đã có trạm vượt báo động I. Hạn chế ra sông.',
      bd2: 'Đã có trạm vượt báo động II. Chủ động phòng tránh.',
      bd3: 'Đã có trạm vượt báo động III. Chấp hành lệnh sơ tán.'
    };
    return '<section class="nd-head" style="--bg:' + lv.color + ';--ink:' + lv.ink + '">' +
      '<div><div class="nd-head-k">Tình hình sông Vu Gia</div><div class="nd-head-t">' + esc(lv.label.toUpperCase()) + '</div>' +
      '<div class="nd-head-s">' + esc(subs[lv.key]) + '</div></div>' +
      '<div class="nd-head-r">Cập nhật: ' + esc(ov.newest ? fTime(ov.newest) : '—') +
      (isStale ? '<br><span class="nd-stale">Đang hiển thị số liệu lưu lần trước</span>' : '') +
      '<div style="margin-top:8px"><button type="button" class="nd-btn sm" data-nd-share="status">↗ Chia sẻ tình hình</button><span class="nd-toast" data-nd-toast="status" role="status"></span></div></div></section>';
  }

  function topBarHTML() {
    return '<div class="nd-top"><div class="nd-top-l">' +
      (CFG.logoUrl && !document.querySelector('.brand-logo') ? '<img class="nd-logo" src="' + esc(CFG.logoUrl) + '" alt="EVNGENCO2 – Công ty Cổ phần Thủy điện A Vương" width="288" height="73">' : '<span aria-hidden="true" style="font-size:28px">🛟</span>') +
      '<div class="nd-top-txt"><div class="nd-top-t">An toàn hạ du – tình hình sông và hướng dẫn</div><div class="nd-top-s">Tình hình sông, thông báo xả lũ, hướng dẫn an toàn</div></div></div>' +
      '<a class="nd-btn sm primary" href="' + esc(CFG.guideUrl) + '">📖 Hướng dẫn đầy đủ</a></div>';
  }
  function actionsHTML(isGuidePage) {
    var g = isGuidePage ? '' : CFG.guideUrl;
    return '<nav class="nd-actions" aria-label="Hướng dẫn an toàn hạ du">' +
      '<a class="nd-btn" href="' + g + '#tinh-huong"><span>🚨</span>Khi có lũ, làm gì?</a>' +
      '<a class="nd-btn" href="' + g + '#moc-bao-dong"><span>📏</span>Mốc báo động là gì?</a>' +
      '<a class="nd-btn" href="' + g + '#hoi-dap"><span>❓</span>Hỏi – đáp</a>' +
      '<a class="nd-btn" href="#video"><span>🎬</span>Video hướng dẫn</a>' +
      '<a class="nd-btn primary" href="' + g + '#lien-he"><span>☎️</span>Số điện thoại khẩn cấp</a></nav>';
  }

  /* ===================== 6. TRẠNG THÁI & VẼ ===================== */
  var state = { obs: null, rf: null, res: null, notice: null, savedAt: null };
  var roots = [];

  function renderAll(isStale) {
    roots.forEach(function (r) { renderInto(r, isStale); });
  }
  function renderInto(root, isStale) {
    if (!state.obs && !state.res) {
      root.innerHTML = '<div class="nd-skel">Đang tải tình hình mực nước…</div>';
      return;
    }
    var isGuide = root.getAttribute('data-guide') === '1';
    root.innerHTML = '<div class="nd-wrap">' +
      (isGuide ? '' : topBarHTML()) +
      noticeHTML(state.notice) +
      headHTML(state, isStale) +
      '<div class="nd-grid2">' + CFG.stations.map(function (st) { return stationHTML(st, state.obs, state.rf, isStale); }).join('') + '</div>' +
      resHTML(state.res) +
      (root.getAttribute('data-actions') === '0' ? '' : actionsHTML(isGuide)) +
      '<p class="nd-foot">Số liệu quan trắc lấy từ hệ thống của Ban Chỉ huy PCTT Đà Nẵng (pctt.danang.gov.vn), tự động cập nhật mỗi ' + Math.round(CFG.refreshMs / 60000) +
      ' phút. Dự báo do mô hình máy học của Công ty CPTĐ A Vương tính, <b>chỉ để tham khảo</b>. Mức báo động và lệnh sơ tán chính thức do cơ quan khí tượng thủy văn và chính quyền địa phương công bố.</p>' +
      '</div>';
  }

  function summaryText() {
    var lines = ['TÌNH HÌNH SÔNG VU GIA – ' + fTime(overall(state.obs).newest || Date.now())];
    CFG.stations.forEach(function (st) {
      var o = state.obs && state.obs[st.code];
      if (!o) { lines.push('• Trạm ' + st.name + ': chưa có số liệu'); return; }
      var lv = classify(o.level, st), tr = trend(o.d3);
      lines.push('• Trạm ' + st.name + ': ' + fm(o.level) + ' m (' + lv.lower + ', ' + tr.text + ')');
    });
    var av = state.res && state.res[1];
    if (av) lines.push('• Hồ A Vương: mực nước ' + fm(av.level) + ' m, ' + (av.spill > 0.5 ? 'đang xả tràn ' + fm(av.spill, 0) + ' m³/s' : 'không xả tràn'));
    lines.push('Xem chi tiết: ' + CFG.siteUrl + '#antoan');
    return lines.join('\n');
  }
  function noticeText() {
    var n = state.notice;
    if (!n) return '';
    return (n.issuer || 'Thủy điện A Vương').toUpperCase() + ' – ' + (n.title || 'THÔNG BÁO').toUpperCase() + '\n' + n.message +
      (n.ms ? '\nThời gian: ' + fTime(n.ms) : '') + (n.ref ? '\nSố: ' + n.ref : '') + '\nXem: ' + CFG.siteUrl + '#antoan';
  }
  function share(kind, btn) {
    var text = kind === 'notice' ? noticeText() : summaryText();
    var title = kind === 'notice' ? 'Thông báo – Thủy điện A Vương' : 'Tình hình sông Vu Gia';
    var toast = btn && btn.parentNode ? btn.parentNode.querySelector('[data-nd-toast]') : null;
    var say = function (m) { if (toast) { toast.textContent = m; setTimeout(function () { toast.textContent = ''; }, 2600); } };
    if (navigator.share) {
      navigator.share({ title: title, text: text }).then(function () { say('Đã chia sẻ'); }, function (e) {
        if (e && e.name === 'AbortError') return;
        copy(text, say);
      });
    } else copy(text, say);
  }
  function copy(text, say) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { say('Đã sao chép – dán vào Zalo'); }, function () { legacyCopy(text, say); });
    } else legacyCopy(text, say);
  }
  function legacyCopy(text, say) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); say('Đã sao chép – dán vào Zalo'); } catch (e) { say('Không sao chép được'); }
    document.body.removeChild(ta);
  }

  var busy = false;
  function refresh() {
    if (busy) return Promise.resolve();
    busy = true;
    var jobs = [
      loadObs().then(function (v) { state.obs = v; }, warn('trạm hạ du')),
      loadRF().then(function (v) { state.rf = v; }, warn('dự báo RF')),
      loadRes().then(function (v) { state.res = v; }, warn('hồ chứa')),
      loadNotice().then(function (v) { state.notice = v; }, warn('thông báo'))
    ];
    return Promise.all(jobs).then(function () {
      busy = false;
      state.savedAt = Date.now();
      lsSet(CACHE_KEY, state);
      renderAll(false);
      maybeAlertNotice();
    });
  }
  function warn(what) { return function (e) { if (window.console) console.warn('[nguoidan] Lỗi tải ' + what + ':', e && e.message ? e.message : e); }; }

  function refreshNoticeOnly() {
    return loadNotice().then(function (v) {
      var changed = JSON.stringify(v) !== JSON.stringify(state.notice);
      state.notice = v;
      if (changed) { lsSet(CACHE_KEY, state); renderAll(false); maybeAlertNotice(); }
    }, function () { });
  }

  // Đánh dấu tab có thông báo mới (chấm đỏ) để người xem đang ở tab khác biết
  function maybeAlertNotice() {
    var tab = document.getElementById('tabNguoiDan');
    if (!tab) return;
    var sig = state.notice ? (state.notice.message + '|' + state.notice.ms) : '';
    var seen = lsGet(SEEN_KEY);
    var on = sig && sig !== seen;
    var lv = overall(state.obs).lv;
    var dot = function (c, label) {
      return ' <span aria-label="' + label + '" title="' + label + '" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + c + ';box-shadow:0 0 8px ' + c + ';vertical-align:1px"></span>';
    };
    tab.setAttribute('data-new', on ? '1' : '0');
    tab.innerHTML = TAB_LABEL +
      (lv.rank >= 1 ? dot(lv.color, 'Tình hình: ' + lv.label) : '') +
      (on ? dot('#ff4d5e', 'Có thông báo mới') : '');
  }
  function markSeen() {
    if (state.notice) lsSet(SEEN_KEY, state.notice.message + '|' + state.notice.ms);
    maybeAlertNotice();
  }

  /* ===================== 7. TÍCH HỢP TRANG CHÍNH ===================== */
  function mountInMainSite() {
    var tablist = document.querySelector('.site-tablist');
    var firstView = document.querySelector('.site-view');
    if (!tablist || !firstView || document.getElementById('view-nguoidan')) return null;

    var btn = document.createElement('button');
    btn.className = 'site-tab';
    btn.type = 'button';
    btn.id = 'tabNguoiDan';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-controls', 'view-nguoidan');
    btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1;
    btn.dataset.view = 'nguoidan';
    btn.innerHTML = TAB_LABEL;
    tablist.appendChild(btn);

    var view = document.createElement('section');
    view.className = 'site-view';
    view.id = 'view-nguoidan';
    view.setAttribute('role', 'tabpanel');
    view.setAttribute('aria-labelledby', 'tabNguoiDan');
    view.hidden = true;
    var root = document.createElement('div');
    root.className = 'nd-root';
    root.setAttribute('data-theme', 'dark');
    view.appendChild(root);
    firstView.parentNode.insertBefore(view, firstView);

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation(); // không để bộ xử lý tab gốc đổi sang "Tổng quan"
      showOurTab(true);
    });
    // Phím mũi tên của mã gốc có thể chuyển focus vào tab này rồi gọi activateTab('nguoidan')
    // (mã gốc không biết tab này nên mở "Tổng quan"). Bắt lại để mở đúng tab An toàn hạ du.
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
        if (document.activeElement === btn && btn.getAttribute('aria-selected') !== 'true') showOurTab(true);
      }, 0);
    });
    // Khi bấm tab khác, mã gốc tự ẩn mọi .site-view khác; chỉ cần bỏ hash.
    tablist.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.site-tab') : null;
      if (b && b !== btn && isOurHash()) {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { }
      }
    });
    return root;
  }

  function showOurTab(setHash) {
    var view = document.getElementById('view-nguoidan');
    if (!view) return;
    var views = document.querySelectorAll('.site-view');
    for (var i = 0; i < views.length; i++) views[i].hidden = views[i] !== view;
    var tabs = document.querySelectorAll('.site-tab');
    for (var j = 0; j < tabs.length; j++) {
      var on = tabs[j].id === 'tabNguoiDan';
      tabs[j].setAttribute('aria-selected', String(on));
      tabs[j].tabIndex = on ? 0 : -1;
    }
    if (setHash) { try { history.replaceState(null, '', '#antoan'); } catch (_) { } }
    var me = document.getElementById('tabNguoiDan'), bar = me && me.parentNode;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = me.offsetLeft - bar.offsetLeft - 12;
    markSeen();
  }

  /* ===================== 8. KHỞI ĐỘNG ===================== */
  function boot() {
    injectCSS();
    var guideRoot = document.getElementById('nd-live');
    if (guideRoot) {
      guideRoot.classList.add('nd-root');
      if (!guideRoot.getAttribute('data-theme')) guideRoot.setAttribute('data-theme', 'light');
      guideRoot.setAttribute('data-guide', '1');
      roots.push(guideRoot);
    }
    var mainRoot = mountInMainSite();
    if (mainRoot) roots.push(mainRoot);
    if (!roots.length) return;

    var cached = lsGet(CACHE_KEY);
    if (cached && cached.savedAt && Date.now() - cached.savedAt < 7 * 24 * 3600000) {
      state = cached;
      renderAll(true);
    } else renderAll(false);

    if (mainRoot) {
      var wantOurs = isOurHash() ||
        (CFG.openOnMobile && window.matchMedia && window.matchMedia('(max-width: 760px)').matches && !location.hash);
      if (wantOurs) setTimeout(function () { showOurTab(isOurHash()); }, 50);
      maybeAlertNotice();
    }

    refresh();
    setInterval(function () { if (!document.hidden) refresh(); }, CFG.refreshMs);
    if (CFG.noticeUrl) setInterval(function () { if (!document.hidden) refreshNoticeOnly(); }, CFG.noticeRefreshMs);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.savedAt && Date.now() - state.savedAt > 60000) refresh();
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-nd-share]') : null;
      if (b) { e.preventDefault(); share(b.getAttribute('data-nd-share'), b); }
    });
    window.addEventListener('hashchange', function () { if (isOurHash()) showOurTab(false); });
  }

  // API nhỏ để kiểm thử / gỡ lỗi từ Console
  window.NguoiDan = { refresh: refresh, state: function () { return state; }, classify: classify, summaryText: summaryText, config: CFG };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
