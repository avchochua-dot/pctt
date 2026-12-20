/*!
 * nguoidan.js — Tab "An toàn hạ du" · AVC Hydro Monitor
 * Phiên bản 2.1.1 · 12/2026 · Công ty CP Thủy điện A Vương
 *
 * Một thanh chọn nhanh ở đầu (Tình hình hôm nay · 5 điều cần nhớ · Video · Khi có lũ ·
 * Mốc báo động · Hỏi – đáp · Liên hệ khẩn cấp · Lưu & chia sẻ). Các mục xếp nối tiếp;
 * bấm nút thì cuộn mượt tới mục, cuộn tay thì nút của mục đang xem tự sáng.
 *
 *  1) Trang chính (index.html): <script src="nguoidan.js?v=2.0.0" defer></script>
 *     → tự chèn tab "An toàn hạ du" cuối thanh tab. Link: #antoan, #antoan/hoi-dap,
 *       #antoan/lien-he, #antoan/video-V3 …
 *  2) nguoidan.html: <div id="nd-live"></div> → vẽ cùng giao diện. Link: #hoi-dap, #video-V3 …
 *
 * Nội dung chữ (5 điều, tình huống, hỏi – đáp, danh bạ) nằm trong antoan-noidung.json;
 * danh sách video trong videos.json. Ghi đè cấu hình bằng window.ND_CONFIG = {...}.
 * Module chỉ ĐỌC dữ liệu công khai (khóa publishable của Supabase), không ghi gì.
 */
(function () {
  'use strict';
  if (window.__ND_LOADED__) return;
  window.__ND_LOADED__ = true;

  /* ===================== 1. CẤU HÌNH ===================== */
  var DEFAULTS = {
    version: '2.1.1',
    contentUrl: 'antoan-noidung.json', // nội dung 5 điều, tình huống, hỏi–đáp, danh bạ
    videosUrl: 'videos.json',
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

    // ttb: mã trạm Đài KTTV khu vực Trung Bộ (đọc qua API Vercel ?mode=stations); ref: true = mã trạm đang đối chiếu
    ttbApi: 'https://av-monitor-reservoir.vercel.app/api/downstream-forecast?mode=stations',
    stations: [
      { code: 'THANHMY', ttb: '553000', name: 'Thành Mỹ', a1: 15, a2: 19, a3: 22, min: 10, max: 23,
        area: 'Thượng lưu sông Vu Gia (xã Thạnh Mỹ)' },
      { code: 'HOIKHACH', ttb: '553100', rf: 'HOI_KHACH', col: 'hoi_khach_m', name: 'Hội Khách',
        a1: 14.5, a2: 15.5, a3: 16.5, peak: 19.32, peakTime: '22:00 29/10/2025', min: 11.5, max: 20.5,
        area: 'Thượng nguồn sông Vu Gia' },
      { code: 'AINGHIA', ttb: '553300', rf: 'AI_NGHIA', col: 'ai_nghia_m', name: 'Ái Nghĩa',
        a1: 6.5, a2: 8.0, a3: 9.0, peak: 10.6, peakTime: '02:00 30/10/2025', min: 3.5, max: 11.5,
        area: 'Hạ lưu sông Vu Gia' },
      { code: 'NONGSON', ttb: '553600', name: 'Nông Sơn', a1: 11, a2: 13, a3: 15, min: 3, max: 16,
        area: 'Trung lưu sông Thu Bồn' },
      { code: 'CAULAU', ttb: '553700', ref: true, name: 'Câu Lâu', a1: 2, a2: 3, a3: 4, min: -0.5, max: 5,
        area: 'Hạ lưu sông Thu Bồn' }
    ],
    reservoirs: [
      { id: 1, name: 'A Vương', main: true },
      { id: 2, name: 'Đăk Mi 4' },
      { id: 3, name: 'Sông Bung 4' },
      { id: 4, name: 'Sông Tranh 2' },
      { id: 11, name: 'Sông Bung 6', note: 'cập nhật 6 giờ/lần' }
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
  function summarize(list) {
    // list: [{ms, v}] mới nhất trước
    if (!list.length) return null;
    var last = list[0], d3 = null, d1 = null;
    for (var i = 1; i < list.length; i++) {
      var dt = (last.ms - list[i].ms) / 3600000;
      if (d1 == null && dt >= 0.9 && dt <= 1.6) d1 = last.v - list[i].v;
      if (d3 == null && dt >= 2.5 && dt <= 3.6) { d3 = last.v - list[i].v; }
    }
    return { level: last.v, ms: last.ms, d1: d1, d3: d3, series: list.slice(0, 13).reverse() };
  }
  function loadSb() {
    var u = CFG.supabaseUrl + '/rest/v1/downstream_manual_observations?select=obs_time,obs_hour,hoi_khach_m,ai_nghia_m&order=obs_time.desc&limit=24';
    return getJSON(u, { headers: sbHeaders() }).then(function (rows) {
      var out = {};
      CFG.stations.forEach(function (st) {
        if (!st.col) return;
        var list = (rows || []).map(function (r) {
          return { ms: toMs(r.obs_hour || r.obs_time), v: num(r[st.col]) };
        }).filter(function (x) { return x.ms != null && x.v != null && x.ms <= Date.now() + 15 * 60000; })
          .sort(function (a, b) { return b.ms - a.ms; });
        out[st.code] = summarize(list);
      });
      return out;
    });
  }
  function ttbToObs(list) {
    return list.map(function (p) { return { ms: toMs(p.t), v: num(p.v) }; })
      .filter(function (x) { return x.ms != null && x.v != null && x.ms <= Date.now() + 15 * 60000; })
      .sort(function (a, b) { return b.ms - a.ms; });
  }
  function rawToIso(raw) { var m = String(raw || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00+07:00' : null; }
  // Dự phòng khi API ?mode=stations chưa sẵn sàng: đọc từng trạm qua ?mode=debug-ttb
  function loadTtbEach() {
    var base = CFG.ttbApi.replace(/mode=stations.*/, 'mode=debug-ttb&hours=26&station_id=');
    var out = {};
    return Promise.all(CFG.stations.filter(function (st) { return st.ttb; }).map(function (st) {
      return getJSON(base + st.ttb, { timeout: 20000 }).then(function (j) {
        var rows = (j && j.result && j.result.data) || [];
        out[st.code] = summarize(ttbToObs(rows.map(function (r) { return { t: rawToIso(r.raw_time), v: r.value_m }; })));
      }).catch(function () { });
    })).then(function () { return out; });
  }
  function loadTtb() {
    return getJSON(CFG.ttbApi, { timeout: 25000 }).then(function (j) {
      if (!j || !j.stations) throw new Error('no stations');
      var out = {};
      j.stations.forEach(function (s) {
        var st = CFG.stations.filter(function (x) { return x.ttb && x.ttb === String(s.ttb); })[0]; if (!st) return;
        out[st.code] = summarize(ttbToObs(s.series || []));
      });
      return out;
    }).catch(loadTtbEach);
  }
  // Hội Khách, Ái Nghĩa: ưu tiên số liệu Supabase (PCTT Đà Nẵng); các trạm khác (và khi Supabase chậm/lỗi): Đài KTTV Trung Bộ
  function loadObs() {
    var none = function () { return {}; };
    return Promise.all([loadSb().catch(none), loadTtb().catch(none)]).then(function (r) {
      var sb = r[0], tt = r[1], out = {}, any = false;
      CFG.stations.forEach(function (st) {
        var a = sb[st.code], b = tt[st.code], pick = a || b || null;
        if (a && b && b.ms - a.ms > 2 * 3600000) pick = b;
        out[st.code] = pick; if (pick) any = true;
      });
      if (!any) throw new Error('Không có số liệu trạm');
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
    var end = new Date(), start = new Date(end.getTime() - 26 * 3600000);
    var u = CFG.apiBase + '/api/qt1865-compliance?mode=pctt-hydro&start=' + encodeURIComponent(start.toISOString()) +
      '&end=' + encodeURIComponent(end.toISOString()) + '&ids=' + CFG.reservoirs.map(function (r) { return r.id; }).join(',');
    return getJSON(u, { timeout: 20000 }).then(function (j) {
      var rows = (j && j.data ? j.data.slice() : []);
      if (j && j.latest) rows.push(j.latest);
      rows.sort(function (a, b) { return (toMs(b.time) || 0) - (toMs(a.time) || 0); });
      var out = {};
      CFG.reservoirs.forEach(function (rs) {
        for (var i = 0; i < rows.length; i++) {
          var r = (rows[i].reservoirs || []).filter(function (x) { return Number(x.id) === rs.id; })[0];
          var rw = rows[i].raw || {};
          if (!r && rw['htl' + rs.id] != null) r = { waterLevel: rw['htl' + rs.id], inflow: rw['qvao' + rs.id], turbineFlow: rw['luuluongnhamay' + rs.id], spillwayFlow: rw['qxaquacua' + rs.id] };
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
    /* ===== Ứng dụng nhiều mục (v2) ===== */
    '.nd-root{--nd-btn:#0b5fa5;--nd-field:#fff;--nd-chk:#e7f2ff;--nd-no:#ffe9e9;--nd-ok-bg:#e9f9ef;--nd-ok-ink:#0b4a24;--nd-warn-bg:#fff4dc;--nd-warn-ink:#5a3b00;--nd-bad-bg:#ffe9e9;--nd-bad-ink:#7f1010;--nd-rem:linear-gradient(135deg,#fff8e1,#fff);--nd-sticky:rgba(247,250,252,.96)}',
    '.nd-root[data-theme=dark]{--nd-btn:#2a66cf;--nd-field:#0b2841;--nd-chk:#173f5f;--nd-no:#4a2230;--nd-ok-bg:#123a2a;--nd-ok-ink:#cbf5dc;--nd-warn-bg:#3a2d16;--nd-warn-ink:#ffe2a8;--nd-bad-bg:#43202a;--nd-bad-ink:#ffd0d6;--nd-rem:linear-gradient(135deg,#3a2f12,#14324a);--nd-sticky:rgba(7,27,45,.95)}',
    '.nd-app{display:grid;gap:14px}',
    '.nd-mh-alert:empty{display:none}',
    '.nd-sub{position:sticky;top:var(--nd-top,0px);z-index:30;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:7px;border:1px solid var(--nd-edge);border-radius:16px;background:var(--nd-sticky);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 8px 22px rgba(0,0,0,.12)}',
    '.nd-sub::-webkit-scrollbar{display:none}',
    '.nd-sub button{flex:none;display:inline-flex;align-items:center;gap:7px;min-height:42px;padding:8px 14px;border-radius:11px;border:1px solid transparent;background:transparent;color:var(--nd-muted);font:inherit;font-weight:800;font-size:14.5px;cursor:pointer;white-space:nowrap}',
    '.nd-sub button:hover{color:var(--nd-text);background:var(--nd-soft)}',
    '.nd-sub button:focus-visible{outline:3px solid #60a5fa;outline-offset:1px}',
    '.nd-sub button[aria-selected=true]{background:var(--nd-btn);border-color:var(--nd-btn);color:#fff;box-shadow:0 4px 12px rgba(11,95,165,.3)}',
    '.nd-sub button[hidden]{display:none}',
    '.nd-sub svg{width:17px;height:17px;flex:none}',
    '.nd-panel{display:grid;gap:14px}',
    '.nd-panel[hidden]{display:none!important}',
    '.nd-panel+.nd-panel{margin-top:18px;padding-top:26px;border-top:1px dashed var(--nd-edge)}',
    '.nd-sub button[aria-current=true]{background:var(--nd-btn);border-color:var(--nd-btn);color:#fff;box-shadow:0 4px 12px rgba(11,95,165,.3)}',
    '@keyframes ndIn{from{opacity:.35;transform:translateY(5px)}to{opacity:1;transform:none}}',
    '.nd-ph h2{margin:0;font-size:clamp(20px,2.3vw,26px);letter-spacing:-.02em;line-height:1.2}',
    '.nd-ph p{margin:5px 0 0;color:var(--nd-muted);max-width:1000px}',
    '.nd-root a{color:var(--nd-accent)}',
    '.nd-rem{background:var(--nd-rem);border:2px solid #f2b705;border-radius:18px;padding:18px 24px}',
    '.nd-rem ol{margin:0;padding-left:26px;font-size:17.5px;font-weight:700}.nd-rem li{margin:9px 0}',
    '.nd-sits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}',
    'details.nd-sit,details.nd-qa{background:var(--nd-card);border:1px solid var(--nd-edge);border-radius:16px;overflow:hidden}',
    'details.nd-sit summary,details.nd-qa summary{list-style:none;cursor:pointer;position:relative}',
    'details.nd-sit summary::-webkit-details-marker,details.nd-qa summary::-webkit-details-marker{display:none}',
    'details.nd-sit summary{display:flex;gap:12px;align-items:center;padding:15px 48px 15px 16px;font-weight:850;font-size:17px}',
    'details.nd-sit summary:after,details.nd-qa summary:after{content:"+";position:absolute;right:16px;top:50%;transform:translateY(-50%);font-size:24px;color:var(--nd-accent);font-weight:700}',
    'details.nd-sit[open] summary:after,details.nd-qa[open] summary:after{content:"–"}',
    'details.nd-sit[open] summary{background:var(--nd-soft);border-bottom:1px solid var(--nd-edge)}',
    '.nd-sit-ic{font-size:25px;flex:none}',
    '.nd-check{list-style:none;padding:6px 18px 14px;margin:0}',
    '.nd-check li{position:relative;padding:7px 0 7px 34px;border-bottom:1px dashed var(--nd-edge)}.nd-check li:last-child{border-bottom:0}',
    '.nd-check li:before{content:"✓";position:absolute;left:2px;top:8px;width:22px;height:22px;border-radius:50%;background:var(--nd-chk);color:var(--nd-accent);display:grid;place-items:center;font-weight:900;font-size:13px}',
    '.nd-check li.no:before{content:"✕";background:var(--nd-no);color:#e04b4b}',
    '.nd-tbl-wrap{overflow-x:auto;border:1px solid var(--nd-edge);border-radius:14px}',
    'table.nd-tbl{width:100%;border-collapse:collapse;background:var(--nd-card);font-size:15.5px}',
    '.nd-tbl th,.nd-tbl td{padding:11px 13px;border-bottom:1px solid var(--nd-edge);text-align:left;vertical-align:top}',
    '.nd-tbl tr:last-child td{border-bottom:0}',
    '.nd-tbl th{background:var(--nd-soft);font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--nd-muted)}',
    '.nd-tbl td.num{font-variant-numeric:tabular-nums;font-weight:800;white-space:nowrap}.nd-tbl small{color:var(--nd-muted);font-weight:600}',
    '.nd-lv{display:inline-block;padding:3px 10px;border-radius:999px;font-weight:900;font-size:13px;white-space:nowrap}',
    '.nd-lv.lv1{background:#eab308;color:#1f1600}.nd-lv.lv2{background:#ea580c;color:#fff}.nd-lv.lv3{background:#dc2626;color:#fff}',
    '.nd-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}',
    '.nd-grid3 .nd-card p{margin:8px 0 0}',
    '.nd-mh{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end}',
    '.nd-mh label{display:block;font-size:14px;font-weight:800;margin-bottom:4px}',
    '.nd-root select,.nd-root input[type=number],.nd-root input[type=search]{width:100%;min-height:46px;border:1px solid var(--nd-edge);border-radius:12px;padding:8px 12px;font:inherit;font-size:16px;background:var(--nd-field);color:var(--nd-text)}',
    '.nd-mh-res{margin-top:12px;padding:13px 15px;border-radius:14px;font-weight:700;background:var(--nd-soft)}',
    '.nd-mh-res.ok{background:var(--nd-ok-bg);color:var(--nd-ok-ink)}.nd-mh-res.warn{background:var(--nd-warn-bg);color:var(--nd-warn-ink)}.nd-mh-res.bad{background:var(--nd-bad-bg);color:var(--nd-bad-ink)}',
    '.nd-faq-tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.nd-faq-tools input{flex:1;min-width:220px;width:auto}',
    '.nd-chips{display:flex;gap:6px;flex-wrap:wrap}',
    '.nd-chip{min-height:40px;padding:6px 14px;border-radius:999px;border:1px solid var(--nd-edge);background:var(--nd-field);color:var(--nd-text);font:inherit;font-weight:750;cursor:pointer}',
    '.nd-chip[aria-pressed=true]{background:var(--nd-btn);border-color:var(--nd-btn);color:#fff}',
    '.nd-faq{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px;align-items:start}',
    'details.nd-qa summary{padding:14px 48px 14px 16px;font-weight:800}',
    '.nd-qa-cat{display:block;font-size:11.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--nd-accent);margin-bottom:2px}',
    '.nd-qa-a{padding:0 16px 14px;opacity:.94}.nd-qa-a p{margin:6px 0}',
    '.nd-root .todo-note{background:var(--nd-warn-bg);color:var(--nd-warn-ink);border:1px dashed #d39a2c;border-radius:10px;padding:2px 8px;font-size:13px;font-weight:700}',
    '.nd-empty{padding:16px;color:var(--nd-muted)}',
    '.nd-cts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
    '.nd-ct{display:flex;gap:12px;align-items:center;background:var(--nd-card);border:1px solid var(--nd-edge);border-radius:16px;padding:14px 16px;text-decoration:none;color:var(--nd-text)!important;min-height:84px}',
    'a.nd-ct:hover{border-color:var(--nd-accent)}',
    '.nd-ct .ic{font-size:28px;flex:none}.nd-ct b{display:block;font-size:15.5px;line-height:1.3}',
    '.nd-ct .n{display:block;font-size:21px;font-weight:950;color:var(--nd-accent)}.nd-ct.urgent .n{color:#e23b3b}.nd-root[data-theme=dark] .nd-ct.urgent .n{color:#ff8b98}',
    '.nd-ct.todo .n{color:var(--nd-muted);font-size:15px;font-weight:700}.nd-ct small{display:block;color:var(--nd-muted);font-size:13px}',
    '.nd-share{display:grid;grid-template-columns:auto 1fr;gap:22px;align-items:center}',
    '.nd-share img{width:176px;height:176px;border-radius:14px;background:#fff;padding:8px;border:1px solid var(--nd-edge)}',
    '.nd-share-acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}',
    '.nd-vfeat{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);background:var(--nd-card);border:1px solid var(--nd-edge);border-radius:20px;overflow:hidden}',
    '.nd-vfeat .nd-vbody{padding:22px 24px;justify-content:center}.nd-vfeat .nd-vbody h3{font-size:clamp(20px,2vw,26px)}.nd-vfeat .nd-vbody p{flex:0;font-size:16px}',
    '.nd-vtag{align-self:flex-start;font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#1f1600;background:#f2b705;border-radius:999px;padding:4px 10px}',
    '.nd-vmeta{font-size:13.5px;color:var(--nd-muted);font-weight:700}',
    '.nd-vgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px}',
    '.nd-vcard{background:var(--nd-card);border:1px solid var(--nd-edge);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;transition:transform .15s,box-shadow .15s}',
    '.nd-vcard:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,0,0,.18)}',
    '.nd-vcard.hl,.nd-vfeat.hl{outline:3px solid #f2b705;outline-offset:2px}',
    '.nd-vbox{position:relative;aspect-ratio:16/9;background:#072c4f}',
    '.nd-vbox video,.nd-vbox iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}',
    '.nd-vplay{position:absolute;inset:0;width:100%;border:0;padding:0 0 12px 12px;cursor:pointer;background:#072c4f center/cover no-repeat;display:flex;align-items:flex-end;justify-content:flex-start;font:inherit}',
    '.nd-vplay:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 55%,rgba(0,0,0,.45))}',
    '.nd-vplay span{position:relative;z-index:1;display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px 0 12px;border-radius:999px;background:#d62828;color:#fff;font-size:15px;font-weight:900;box-shadow:0 6px 18px rgba(0,0,0,.4);transition:transform .15s}',
    '.nd-vfeat .nd-vplay span{height:52px;font-size:18px;padding:0 22px 0 16px}.nd-vplay:hover span{transform:scale(1.06)}',
    '.nd-vplay b{position:absolute;z-index:1;left:12px;top:10px;background:rgba(11,95,165,.92);color:#fff;border-radius:8px;padding:2px 9px;font-size:13px}',
    '.nd-vplay i{position:absolute;z-index:1;right:10px;bottom:10px;background:rgba(0,0,0,.72);color:#fff;border-radius:6px;padding:1px 7px;font-size:12.5px;font-style:normal;font-weight:800}',
    '.nd-vnext{position:absolute;inset:0;z-index:3;display:grid;place-items:center;background:rgba(4,17,30,.84);color:#fff;text-align:center;padding:16px}.nd-vnext .nd-btn{margin:10px 4px 0}',
    '.nd-vbody{padding:12px 14px 14px;display:flex;flex-direction:column;gap:7px;flex:1}',
    '.nd-vbody h3{margin:0;font-size:17px;line-height:1.3}.nd-vbody p{margin:0;color:var(--nd-muted);font-size:14.5px;flex:1}',
    '.nd-vact{display:flex;gap:8px;flex-wrap:wrap}.nd-vact .nd-btn{min-height:40px;padding:6px 12px;font-size:14px}',
    '@media(min-width:1100px){.nd-rem ol{columns:2;column-gap:44px}.nd-rem li{break-inside:avoid}}',
    '@media(min-width:1500px){.nd-vgrid{grid-template-columns:repeat(5,minmax(0,1fr))}}',
    '@media(max-width:900px){.nd-sits,.nd-faq,.nd-grid3{grid-template-columns:1fr}.nd-cts{grid-template-columns:1fr 1fr}.nd-vfeat{grid-template-columns:1fr}}',
    '@media(max-width:640px){.nd-cts{grid-template-columns:1fr}.nd-mh{grid-template-columns:1fr}.nd-share{grid-template-columns:1fr;justify-items:center;text-align:center}.nd-share-acts{justify-content:center}.nd-sub button{min-height:40px;padding:7px 11px;font-size:14px}.nd-rem{padding:16px 18px}.nd-rem ol{font-size:16.5px}}',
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
      '<div class="nd-gap">' + esc(o ? gapText(o.level, st) : 'Chưa có số đo') + (st.peak ? ' · Đỉnh lũ 2025: ' + fm(st.peak) + ' m' : '') + '</div>' +
      (st.ref ? '<div class="nd-time" style="margin:2px 0 6px">ⓘ Số liệu tham khảo: đang đối chiếu mã trạm với bản tin của Đài KTTV.</div>' : '') +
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
      if (!o || st.ref) return;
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
      normal: 'Mực nước sông Vu Gia – Thu Bồn đang dưới mức báo động.',
      watch: 'Mực nước đang gần mức báo động I. Hãy theo dõi thêm.',
      bd1: 'Đã có trạm vượt báo động I. Hạn chế ra sông.',
      bd2: 'Đã có trạm vượt báo động II. Chủ động phòng tránh.',
      bd3: 'Đã có trạm vượt báo động III. Chấp hành lệnh sơ tán.'
    };
    return '<section class="nd-head" style="--bg:' + lv.color + ';--ink:' + lv.ink + '">' +
      '<div><div class="nd-head-k">Tình hình sông Vu Gia – Thu Bồn</div><div class="nd-head-t">' + esc(lv.label.toUpperCase()) + '</div>' +
      '<div class="nd-head-s">' + esc(subs[lv.key]) + '</div></div>' +
      '<div class="nd-head-r">Cập nhật: ' + esc(ov.newest ? fTime(ov.newest) : '—') +
      (isStale ? '<br><span class="nd-stale">Đang hiển thị số liệu lưu lần trước</span>' : '') +
      '<div style="margin-top:8px"><button type="button" class="nd-btn sm" data-nd-share="status">↗ Chia sẻ tình hình</button><span class="nd-toast" data-nd-toast="status" role="status"></span></div></div></section>';
  }

  /* ===================== 6. ỨNG DỤNG NHIỀU MỤC (v2) =====================
   * Một thanh chọn nhanh ở đầu; bấm mục nào thì nội dung mục đó hiện ngay bên dưới,
   * không chuyển trang. Dùng chung cho tab "An toàn hạ du" (trang chính) và nguoidan.html.
   */
  function ico(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>'; }
  var PANELS = [
    { id: 'tinh-hinh', label: 'Tình hình hôm nay', icon: ico('<path d="M3 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2"/><path d="M3 12c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2"/><path d="M12 3v4"/>') },
    { id: 'can-nho', label: '5 điều cần nhớ', icon: ico('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>') },
    { id: 'video', label: 'Video', icon: ico('<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/>') },
    { id: 'tinh-huong', label: 'Khi có lũ, làm gì?', icon: ico('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/>') },
    { id: 'moc-bao-dong', label: 'Mốc báo động', icon: ico('<path d="M5 21V3"/><path d="M5 6h4M5 10h6M5 14h4M5 18h6"/><path d="M14 21v-6l3-3 3 3v6z"/>') },
    { id: 'hoi-dap', label: 'Hỏi – đáp', icon: ico('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17v.5"/>') },
    { id: 'lien-he', label: 'Liên hệ khẩn cấp', icon: ico('<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>') },
    { id: 'chia-se', label: 'Lưu & chia sẻ', icon: ico('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.9l7.6-4.6M8.2 13.1l7.6 4.6"/>') }
  ];
  var ALIAS = { 'nha-toi': 'moc-bao-dong', 'tinhhinh': 'tinh-hinh', 'tong-quan': 'tinh-hinh' };
  function panelOf(key) {
    if (!key) return null;
    if (/^video-/.test(key)) return 'video';
    key = ALIAS[key] || key;
    for (var i = 0; i < PANELS.length; i++) if (PANELS[i].id === key) return key;
    return null;
  }

  var state = { obs: null, rf: null, res: null, notice: null, savedAt: null };
  var content = null, videos = null;
  var apps = [];            // mỗi app: { root, main (bool), panel, els }
  var MH_KEY = 'nd_myhouse_v1';

  function buildApp(root, isMain) {
    root.innerHTML =
      '<div class="nd-app">' +
        '<div class="nd-notice-slot"></div>' +
        '<nav class="nd-sub" aria-label="Các mục An toàn hạ du">' +
          PANELS.map(function (p) {
            return '<button type="button" id="nd-t-' + p.id + (isMain ? '-m' : '') + '" data-p="' + p.id + '" aria-selected="false"' + (p.id === 'video' ? ' hidden' : '') + '>' + p.icon + '<span>' + esc(p.label) + '</span></button>';
          }).join('') +
        '</nav>' +
        PANELS.map(function (p) {
          return '<section class="nd-panel" data-panel="' + p.id + '" id="nd-' + p.id + (isMain ? '-m' : '') + '" aria-label="' + esc(p.label) + '"' + (p.id === 'video' ? ' hidden' : '') + '></section>';
        }).join('') +
      '</div>';
    var app = { root: root, main: isMain, panel: null, ready: {} };
    app.q = function (s) { return root.querySelector(s); };
    app.p = function (id) { return root.querySelector('[data-panel="' + id + '"]'); };
    // Khung tĩnh cho mục Tình hình
    app.p('tinh-hinh').innerHTML = '<div class="nd-live-slot"><div class="nd-skel">Đang tải tình hình mực nước…</div></div>';
    root.addEventListener('click', function (e) { onClick(app, e); });
    root.addEventListener('input', function (e) { if (e.target.classList.contains('nd-faq-q')) filterFaq(app); });
    root.addEventListener('keydown', function (e) {
      var b = e.target.closest ? e.target.closest('.nd-sub button') : null;
      if (!b || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      var all = Array.prototype.slice.call(root.querySelectorAll('.nd-sub button:not([hidden])'));
      var i = all.indexOf(b), n = all.length, nx = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n];
      e.preventDefault(); nx.focus(); go(app, nx.dataset.p, true);
    });
    apps.push(app);
    return app;
  }

  /* Mọi mục xếp nối tiếp trên một trang dài (cuộn tự nhiên).
   * - Bấm nút trên thanh chọn nhanh → cuộn mượt tới mục đó.
   * - Cuộn tay → nút của mục đang xem tự sáng (scrollspy), link trên thanh địa chỉ cập nhật theo. */
  function setActive(app, id) {
    if (app.panel === id) return;
    app.panel = id;
    var btns = app.root.querySelectorAll('.nd-sub button');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].dataset.p === id;
      btns[i].setAttribute('aria-current', on ? 'true' : 'false');
      btns[i].setAttribute('aria-selected', String(on));
      if (on) {
        var bar = btns[i].parentNode;
        if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: btns[i].offsetLeft - 40, behavior: 'smooth' });
      }
    }
  }
  function navOffset(app) {
    var sub = app.q('.nd-sub');
    return (parseFloat(getComputedStyle(sub).top) || 0) + sub.getBoundingClientRect().height + 12;
  }
  function scrollToEl(app, el, smooth) {
    if (!el || !app.root.offsetParent) return;
    var y = el.getBoundingClientRect().top + window.pageYOffset - navOffset(app);
    app.lock = Date.now() + (smooth ? 900 : 150);
    window.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto' });
  }
  function go(app, key, userAction, focusId, noScroll) {
    var id = panelOf(key) || 'tinh-hinh';
    if (id === 'video' && !(videos && videos.length)) id = 'tinh-hinh';
    PANELS.forEach(function (p) { renderPanel(app, p.id); });
    setActive(app, id);
    if (userAction) setHash(app, focusId || id);
    if (noScroll) return;
    var target = app.p(id);
    if (focusId === 'nha-toi') target = app.q('.nd-mh-box') || target;
    if (id === 'tinh-hinh' && userAction) target = app.q('.nd-app');
    scrollToEl(app, target, userAction !== false);
    if (focusId && /^video-/.test(focusId)) highlightVideo(app, focusId);
  }
  // Theo dõi cuộn để sáng nút tương ứng
  var spyRaf = 0;
  function spy() {
    spyRaf = 0;
    apps.forEach(function (app) {
      if (!app.root.offsetParent || (app.lock && Date.now() < app.lock)) return;
      var line = navOffset(app) + 40, cur = 'tinh-hinh';
      PANELS.forEach(function (p) {
        var el = app.p(p.id);
        if (el && !el.hidden && el.getBoundingClientRect().top <= line) cur = p.id;
      });
      // Cuộn chạm đáy trang → sáng mục cuối
      if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) {
        for (var i = PANELS.length - 1; i >= 0; i--) { var e = app.p(PANELS[i].id); if (e && !e.hidden && e.getBoundingClientRect().top < window.innerHeight) { cur = PANELS[i].id; break; } }
      }
      if (cur !== app.panel) { setActive(app, cur); setHash(app, cur); }
    });
  }
  window.addEventListener('scroll', function () { if (!spyRaf) spyRaf = requestAnimationFrame(spy); }, { passive: true });

  function setHash(app, id) {
    var h = app.main ? '#antoan' + (id && id !== 'tinh-hinh' ? '/' + id : '') : (id && id !== 'tinh-hinh' ? '#' + id : '');
    try { history.replaceState(null, '', h || (location.pathname + location.search)); } catch (_) { }
  }
  function keyFromHash(isMain) {
    var h = location.hash.replace(/^#/, '');
    if (isMain) {
      if (h === 'antoan' || h === 'nguoidan') return 'tinh-hinh';
      var m = h.match(/^(?:antoan|nguoidan)\/(.+)$/);
      return m ? m[1] : null;
    }
    return h || null;
  }

  function onClick(app, e) {
    var t = e.target;
    var tab = t.closest('.nd-sub button');
    if (tab) { go(app, tab.dataset.p, true); return; }
    var g = t.closest('[data-go]');
    if (g) { e.preventDefault(); go(app, g.getAttribute('data-go'), true, g.getAttribute('data-go')); return; }
    var sh = t.closest('[data-nd-share]');
    if (sh) { e.preventDefault(); share(sh.getAttribute('data-nd-share'), sh); return; }
    var chip = t.closest('.nd-chip');
    if (chip) { app.faqCat = chip.dataset.cat; app.root.querySelectorAll('.nd-chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); }); filterFaq(app); return; }
    if (t.closest('.nd-mh-save')) { saveHouse(app); return; }
    if (t.closest('.nd-mh-clear')) { try { localStorage.removeItem(MH_KEY); } catch (_) { } var inp = app.q('.nd-mh-lv'); if (inp) inp.value = ''; updateHouse(); return; }
    var pl = t.closest('.nd-vplay');
    if (pl) { playVideo(app, pl.dataset.id, true); return; }
    var vs = t.closest('[data-vshare]');
    if (vs) { shareVideo(app, vs.getAttribute('data-vshare'), vs); return; }
    if (t.closest('.nd-install')) { installApp(); return; }
    if (t.closest('.nd-share-page')) { sharePage(app, t.closest('.nd-share-page')); return; }
  }

  /* ---------- Vẽ từng mục (chỉ vẽ một lần, trừ mục Tình hình) ---------- */
  function renderPanel(app, id) {
    if (id === 'tinh-hinh') return; // cập nhật qua renderLive
    if (app.ready[id]) return;
    if (id !== 'video' && !content) return; // chờ nội dung
    var el = app.p(id), h = '';
    var C = content || {};
    if (id === 'can-nho') {
      h = ph('5 điều cần nhớ mùa mưa lũ', 'Nhớ kỹ, nhắc người thân cùng làm.') +
        '<div class="nd-rem"><ol>' + (C.remember || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>' +
        '<div><button type="button" class="nd-btn" data-go="tinh-huong">Xem hướng dẫn từng tình huống →</button></div>';
    } else if (id === 'tinh-huong') {
      h = ph('Khi có lũ, làm gì?', 'Hướng dẫn ngắn cho từng tình huống. Bấm để mở.') +
        '<div class="nd-sits">' + (C.situations || []).map(function (s, i) {
          return '<details class="nd-sit"' + (i === 0 ? ' open' : '') + '><summary><span class="nd-sit-ic">' + s.icon + '</span>' + esc(s.title) + '</summary><ul class="nd-check">' +
            s.items.map(function (it) { return '<li' + (it.no ? ' class="no"' : '') + '>' + esc(it.text) + '</li>'; }).join('') + '</ul></details>';
        }).join('') + '</div>';
    } else if (id === 'moc-bao-dong') {
      h = ph('Mốc báo động lũ là gì?', 'Mốc báo động là mực nước quy định tại trạm thủy văn để báo mức độ nguy hiểm của lũ. Mực nước vượt mốc càng cao, vùng ngập càng rộng.') +
        '<div class="nd-tbl-wrap"><table class="nd-tbl"><thead><tr><th>Trạm</th><th><span class="nd-lv lv1">BĐ I</span></th><th><span class="nd-lv lv2">BĐ II</span></th><th><span class="nd-lv lv3">BĐ III</span></th><th>Đỉnh lũ năm 2025</th></tr></thead><tbody>' +
        CFG.stations.map(function (s) {
          return '<tr><td><b>' + esc(s.name) + '</b><br><small>' + esc(s.area) + '</small></td><td class="num">' + fm(s.a1) + ' m</td><td class="num">' + fm(s.a2) + ' m</td><td class="num">' + fm(s.a3) + ' m</td><td class="num">' + (s.peak ? fm(s.peak) + ' m<br><small>' + esc(s.peakTime) + '</small>' : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="nd-grid3">' + ((C.levels && C.levels.length) ? C.levels : []).map(function (l) {
          return '<div class="nd-card"><span class="nd-lv ' + esc(l.cls) + '">' + esc(l.label) + '</span><p>' + l.html + '</p></div>';
        }).join('') + '</div>' +
        '<div class="nd-card nd-mh-box"><h3 style="margin:0 0 4px">🏠 Nhà tôi ngập ở mức nào?</h3>' +
        '<p style="margin:0 0 12px;color:var(--nd-muted)">Nếu biết nhà mình bắt đầu ngập khi trạm gần nhà đạt mức bao nhiêu (ví dụ năm 2025 nước vào sân khi Ái Nghĩa ở 9,5 m), hãy ghi vào đây. Điện thoại sẽ nhớ và mục <b>Tình hình hôm nay</b> sẽ báo còn cách bao xa. Thông tin chỉ lưu trên máy của bạn.</p>' +
        '<div class="nd-mh"><div><label>Trạm gần nhà<select class="nd-mh-st">' + CFG.stations.map(function (s) { return '<option value="' + s.code + '">' + esc(s.name) + '</option>'; }).join('') + '</select></label></div>' +
        '<div><label>Nhà ngập khi trạm đạt (m)<input class="nd-mh-lv" type="number" inputmode="decimal" step="0.05" min="0" max="30" placeholder="Ví dụ 9,5"></label></div>' +
        '<div style="display:flex;gap:8px"><button type="button" class="nd-btn primary nd-mh-save">Lưu</button><button type="button" class="nd-btn nd-mh-clear">Xóa</button></div></div>' +
        '<div class="nd-mh-res" role="status" aria-live="polite" hidden></div></div>';
    } else if (id === 'hoi-dap') {
      var cats = C.faqCats || {};
      h = ph('Hỏi – đáp', 'Những câu hỏi bà con thường quan tâm về hồ thủy điện và lũ hạ du.') +
        '<div class="nd-faq-tools"><input type="search" class="nd-faq-q" placeholder="Gõ để tìm, ví dụ: ban đêm, xả lũ, mùa khô…" aria-label="Tìm câu hỏi">' +
        '<div class="nd-chips" role="group" aria-label="Lọc theo nhóm"><button type="button" class="nd-chip" data-cat="" aria-pressed="true">Tất cả</button>' +
        Object.keys(cats).map(function (k) { return '<button type="button" class="nd-chip" data-cat="' + k + '" aria-pressed="false">' + esc(cats[k]) + '</button>'; }).join('') + '</div></div>' +
        '<div class="nd-faq">' + (C.faq || []).map(function (f) {
          return '<details class="nd-qa" data-cat="' + esc(f.cat) + '"><summary><span class="nd-qa-cat">' + esc(cats[f.cat] || '') + '</span>' + esc(f.q) + '</summary><div class="nd-qa-a">' + f.a + '</div></details>';
        }).join('') + '</div><div class="nd-empty" hidden>Không tìm thấy câu hỏi phù hợp. Bà con có thể gọi số của nhà máy ở mục Liên hệ khẩn cấp.</div>';
    } else if (id === 'lien-he') {
      var cts = window.ND_CONTACTS || C.contacts || [];
      h = ph('Liên hệ khẩn cấp', 'Bấm vào số để gọi ngay.') +
        '<div class="nd-cts">' + cts.map(function (c) {
          var tel = String(c.tel || '').replace(/[^\d+]/g, ''), has = tel.length >= 3, tag = has ? 'a' : 'div';
          var shown = tel.length > 6 ? tel.replace(/(\d{3,4})(\d{3})(\d{3,4})$/, '$1 $2 $3') : tel;
          return '<' + tag + ' class="nd-ct' + (c.urgent ? ' urgent' : '') + (has ? '' : ' todo') + '"' + (has ? ' href="tel:' + esc(tel) + '"' : '') + '>' +
            '<span class="ic" aria-hidden="true">' + esc(c.icon || c.ic || '☎️') + '</span><span><b>' + esc(c.name) + '</b><span class="n">' + (has ? esc(shown) : 'Đang cập nhật') + '</span><small>' + esc(c.note || '') + '</small></span></' + tag + '>';
        }).join('') + '</div>';
    } else if (id === 'chia-se') {
      var guide = CFG.siteUrl + CFG.guideUrl;
      h = ph('Lưu trang về điện thoại & chia sẻ', '') +
        '<div class="nd-card nd-share"><img src="qr-nguoidan.png" alt="Mã QR mở trang An toàn hạ du" width="176" height="176"><div>' +
        '<p style="margin:0">Quét mã QR hoặc gửi đường dẫn <b>' + esc(guide.replace(/^https?:\/\//, '')) + '</b> cho người thân. Bấm <b>“Thêm vào màn hình chính”</b> để mở trang như một ứng dụng, xem được cả khi mạng yếu.</p>' +
        '<div class="nd-share-acts"><button type="button" class="nd-btn primary nd-install"' + (deferredPrompt ? '' : ' hidden') + '>📲 Cài vào màn hình chính</button>' +
        '<button type="button" class="nd-btn nd-share-page">↗ Chia sẻ trang</button><a class="nd-btn" href="poster.html" target="_blank" rel="noopener">🖨️ In tờ rơi có mã QR</a></div>' +
        '<div class="nd-toast" role="status" aria-live="polite" style="margin:8px 0 0"></div>' +
        (/iphone|ipad|ipod/i.test(navigator.userAgent) ? '<p style="font-size:14.5px;color:var(--nd-muted);margin:6px 0 0">Trên iPhone: mở bằng Safari → bấm nút Chia sẻ → “Thêm vào MH chính”.</p>' : '') +
        '</div></div>';
    } else if (id === 'video') {
      if (!videos) return;
      var feat = videos.filter(function (v) { return v.featured; })[0];
      h = ph('Video hướng dẫn', 'Video ngắn, dễ hiểu do Thủy điện A Vương thực hiện. Xem ngay tại đây, chia sẻ qua Zalo hoặc tải về máy để xem khi không có mạng.') +
        (feat ? '<article class="nd-vfeat" data-vid="' + esc(feat.id) + '">' + vbox(feat) + '<div class="nd-vbody"><span class="nd-vtag">Xem trước tiên</span><h3>' + esc(feat.title) + '</h3><div class="nd-vmeta">' + esc(feat.id) + (feat.duration ? ' · ' + esc(feat.duration) : '') + '</div><p>' + esc(feat.desc || '') + '</p>' + vacts(feat) + '</div></article>' : '') +
        '<div class="nd-vgrid">' + videos.filter(function (v) { return v !== feat; }).map(function (v) {
          return '<article class="nd-vcard" data-vid="' + esc(v.id) + '">' + vbox(v) + '<div class="nd-vbody"><h3>' + esc(v.title) + '</h3><p>' + esc(v.desc || '') + '</p>' + vacts(v) + '</div></article>';
        }).join('') + '</div>';
    }
    el.innerHTML = h;
    app.ready[id] = true;
    if (id === 'moc-bao-dong') { var sv = lsGet(MH_KEY); if (sv) { app.q('.nd-mh-st').value = sv.code; app.q('.nd-mh-lv').value = sv.level; } updateHouse(); }
  }
  function ph(t, p) { return '<div class="nd-ph"><h2>' + esc(t) + '</h2>' + (p ? '<p>' + esc(p) + '</p>' : '') + '</div>'; }

  /* ---------- Mục Tình hình: vẽ lại khi có số liệu mới ---------- */
  function renderLive(isStale) {
    apps.forEach(function (app) {
      var slot = app.q('.nd-notice-slot');
      if (slot) slot.innerHTML = noticeHTML(state.notice);
      var live = app.q('.nd-live-slot');
      if (!live) return;
      if (!state.obs && !state.res) { live.innerHTML = '<div class="nd-skel">Đang tải tình hình mực nước…</div>'; return; }
      live.innerHTML = '<div class="nd-app" style="gap:14px">' + headHTML(state, isStale) +
        '<div class="nd-mh-alert"></div>' +
        '<div class="nd-grid2">' + CFG.stations.map(function (st) { return stationHTML(st, state.obs, state.rf, isStale); }).join('') + '</div>' +
        resHTML(state.res) +
        '<p class="nd-foot">Số liệu quan trắc lấy từ hệ thống của Ban Chỉ huy PCTT Đà Nẵng (pctt.danang.gov.vn) và Đài Khí tượng Thủy văn khu vực Trung Bộ, tự động cập nhật mỗi ' + Math.round(CFG.refreshMs / 60000) +
        ' phút. Dự báo do mô hình máy học của Công ty CPTĐ A Vương tính, <b>chỉ để tham khảo</b>. Mức báo động và lệnh sơ tán chính thức do cơ quan khí tượng thủy văn và chính quyền địa phương công bố.</p></div>';
    });
    updateHouse();
  }

  /* ---------- Nhà tôi ngập ở mức nào ---------- */
  function saveHouse(app) {
    var st = app.q('.nd-mh-st').value, v = parseFloat(String(app.q('.nd-mh-lv').value).replace(',', '.'));
    var res = app.q('.nd-mh-box .nd-mh-res');
    if (!isFinite(v) || v <= 0) { res.hidden = false; res.className = 'nd-mh-res warn'; res.textContent = 'Vui lòng nhập mực nước hợp lệ, ví dụ 9,5'; return; }
    lsSet(MH_KEY, { code: st, level: v });
    updateHouse();
  }
  function houseMsg() {
    var sv = lsGet(MH_KEY); if (!sv) return null;
    var s = CFG.stations.filter(function (x) { return x.code === sv.code; })[0]; if (!s) return null;
    var o = state.obs && state.obs[s.code];
    if (!o) return { cls: '', text: 'Đã lưu: nhà ngập khi trạm ' + s.name + ' đạt ' + fm(sv.level) + ' m. Đang chờ số liệu trạm.' };
    var gap = sv.level - o.level;
    if (gap <= 0) return { cls: 'bad', text: '⚠ Mực nước trạm ' + s.name + ' (' + fm(o.level) + ' m) đã ĐẠT mức nhà bạn bắt đầu ngập (' + fm(sv.level) + ' m). Hãy đưa người và tài sản lên cao ngay.' };
    if (gap < 1) return { cls: 'warn', text: 'Còn ' + fm(gap) + ' m nữa là tới mức nhà bạn bắt đầu ngập (trạm ' + s.name + ' đang ' + fm(o.level) + ' m). Hãy chuẩn bị kê cao đồ đạc.' };
    return { cls: 'ok', text: 'Nhà bạn: còn cách mức ngập ' + fm(gap) + ' m (trạm ' + s.name + ' đang ' + fm(o.level) + ' m, nhà ngập khi đạt ' + fm(sv.level) + ' m).' };
  }
  function updateHouse() {
    var m = houseMsg();
    apps.forEach(function (app) {
      var r = app.q('.nd-mh-box .nd-mh-res'), a = app.q('.nd-mh-alert');
      if (r) { r.hidden = !m; if (m) { r.className = 'nd-mh-res ' + m.cls; r.textContent = m.text; } }
      if (a) a.innerHTML = m ? '<div class="nd-mh-res ' + m.cls + '">🏠 ' + esc(m.text) + ' <a href="#" data-go="nha-toi">Sửa</a></div>' : '';
    });
  }

  /* ---------- Hỏi – đáp ---------- */
  function norm(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function filterFaq(app) {
    var qi = app.q('.nd-faq-q'); if (!qi) return;
    var q = norm(qi.value.trim()), cat = app.faqCat || '', shown = 0;
    app.root.querySelectorAll('details.nd-qa').forEach(function (d) {
      var ok = (!cat || d.dataset.cat === cat) && (!q || norm(d.textContent).indexOf(q) > -1);
      d.style.display = ok ? '' : 'none'; if (ok) shown++;
      if (q && ok) d.open = true;
    });
    var em = app.q('.nd-empty'); if (em) em.hidden = !!shown;
  }

  /* ---------- Video ---------- */
  function ytId(v) { var m = String(v || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : (/^[\w-]{11}$/.test(v || '') ? v : ''); }
  function vposter(v) { var y = ytId(v.youtube); return v.poster || (y ? 'https://i.ytimg.com/vi/' + y + '/hqdefault.jpg' : ''); }
  function vbox(v) {
    var p = vposter(v);
    return '<div class="nd-vbox"><button type="button" class="nd-vplay" data-id="' + esc(v.id) + '" aria-label="Xem video: ' + esc(v.title) + '"' + (p ? ' style="background-image:url(\'' + esc(p) + '\')"' : '') + '><b>' + esc(v.id) + '</b><span>▶ Xem video</span>' + (v.duration ? '<i>' + esc(v.duration) + '</i>' : '') + '</button></div>';
  }
  function vacts(v) {
    return '<div class="nd-vact"><button type="button" class="nd-btn" data-vshare="' + esc(v.id) + '">↗ Chia sẻ</button>' +
      (v.src ? '<a class="nd-btn" href="' + esc(v.src) + '" download="' + esc(v.id) + ' - ' + esc(v.title) + '.mp4">⬇ Tải về' + (v.sizeMB ? ' (' + String(v.sizeMB).replace('.', ',') + ' MB)' : '') + '</a>' : '') + '</div>';
  }
  function vById(id) { return (videos || []).filter(function (v) { return v.id === id; })[0]; }
  function pauseVideos(app) { app.root.querySelectorAll('video').forEach(function (x) { try { x.pause(); } catch (_) { } }); }
  function playVideo(app, id, autoplay) {
    var v = vById(id); if (!v) return;
    pauseVideos(app);
    var art = app.root.querySelector('[data-vid="' + id + '"]'), bx = art && art.querySelector('.nd-vbox'); if (!bx) return;
    var y = ytId(v.youtube);
    if (y) { bx.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + y + '?autoplay=1&rel=0" title="' + esc(v.title) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'; return; }
    bx.innerHTML = '<video src="' + esc(v.src) + '" controls playsinline preload="metadata"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + '></video>';
    var el = bx.querySelector('video');
    el.addEventListener('play', function () { app.root.querySelectorAll('video').forEach(function (x) { if (x !== el) x.pause(); }); });
    el.addEventListener('ended', function () {
      var i = videos.indexOf(v), nx = videos[(i + 1) % videos.length]; if (nx === v) return;
      var ov = document.createElement('div'); ov.className = 'nd-vnext';
      ov.innerHTML = '<div><div style="font-weight:800;opacity:.85">Xem tiếp</div><div style="font-size:18px;font-weight:900;margin-top:4px">' + esc(nx.id) + ' · ' + esc(nx.title) + '</div><button type="button" class="nd-btn primary">▶ Phát</button><button type="button" class="nd-btn">Xem lại</button></div>';
      bx.appendChild(ov);
      var bs = ov.querySelectorAll('button');
      bs[0].addEventListener('click', function (e) { e.stopPropagation(); ov.remove(); var a2 = app.root.querySelector('[data-vid="' + nx.id + '"]'); if (a2) a2.scrollIntoView({ block: 'center', behavior: 'smooth' }); playVideo(app, nx.id, true); });
      bs[1].addEventListener('click', function (e) { e.stopPropagation(); ov.remove(); el.currentTime = 0; el.play(); });
    });
    if (autoplay) { var pr = el.play(); if (pr && pr.catch) pr.catch(function () { }); }
  }
  function highlightVideo(app, key) {
    var id = key.replace(/^video-/, ''), a = app.root.querySelector('[data-vid="' + id + '"]'); if (!a) return;
    a.classList.add('hl'); setTimeout(function () { a.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 150);
    setTimeout(function () { a.classList.remove('hl'); }, 4500);
  }
  function linkFor(app, key) {
    return app.main ? CFG.siteUrl + '#antoan' + (key ? '/' + key : '') : CFG.siteUrl + CFG.guideUrl + (key ? '#' + key : '');
  }
  function shareVideo(app, id, btn) {
    var v = vById(id); if (!v) return;
    var text = v.title + ' – Thủy điện A Vương', url = linkFor(app, 'video-' + id);
    if (navigator.share) navigator.share({ title: text, text: text, url: url }).catch(function () { });
    else copy(text + ' ' + url, function (m) { var o = btn.textContent; btn.textContent = '✓ ' + m; setTimeout(function () { btn.textContent = o; }, 2500); });
  }

  /* ---------- Chia sẻ trang, cài ứng dụng ---------- */
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredPrompt = e;
    document.querySelectorAll('.nd-install').forEach(function (b) { b.hidden = false; });
  });
  function installApp() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () { deferredPrompt = null; document.querySelectorAll('.nd-install').forEach(function (b) { b.hidden = true; }); });
  }
  function sharePage(app, btn) {
    var url = CFG.siteUrl + CFG.guideUrl, title = 'An toàn hạ du sông Vu Gia – Thủy điện A Vương';
    var toast = app.q('.nd-share .nd-toast');
    var say = function (m) { if (toast) { toast.textContent = m; setTimeout(function () { toast.textContent = ''; }, 2600); } };
    if (navigator.share) navigator.share({ title: title, text: 'Xem mực nước sông Vu Gia, thông báo xả lũ và hướng dẫn an toàn:', url: url }).then(function () { say('Đã chia sẻ'); }, function () { });
    else copy(title + ' ' + url, say);
  }

  /* ---------- Tóm tắt để chia sẻ ---------- */
  function summaryText() {
    var lines = ['TÌNH HÌNH SÔNG VU GIA – THU BỒN – ' + fTime(overall(state.obs).newest || Date.now())];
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

  /* ---------- Tải dữ liệu ---------- */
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
      renderLive(false);
      maybeAlertNotice();
    });
  }
  function warn(what) { return function (e) { if (window.console) console.warn('[nguoidan] Lỗi tải ' + what + ':', e && e.message ? e.message : e); }; }
  function refreshNoticeOnly() {
    return loadNotice().then(function (v) {
      var changed = JSON.stringify(v) !== JSON.stringify(state.notice);
      state.notice = v;
      if (changed) { lsSet(CACHE_KEY, state); renderLive(false); maybeAlertNotice(); }
    }, function () { });
  }
  function loadContent() {
    return getJSON(CFG.contentUrl, { timeout: 15000 }).then(function (j) { content = j; }, warn('nội dung')).then(function () {
      apps.forEach(function (app) { PANELS.forEach(function (p) { renderPanel(app, p.id); }); });
      afterLoad();
    });
  }
  // Link mở thẳng một mục: cuộn tới sau khi nội dung + video đã vẽ xong (tránh lệch do bố cục thay đổi)
  var loadedParts = 0;
  function afterLoad() {
    if (++loadedParts < 2) return;
    apps.forEach(function (app) {
      var k = keyFromHash(app.main);
      if (k && panelOf(k) && panelOf(k) !== 'tinh-hinh') setTimeout(function () { go(app, k, false, k); }, 60);
    });
  }
  function loadVideos() {
    return getJSON(CFG.videosUrl, { timeout: 15000 }).then(function (j) {
      videos = ((j && j.videos) || []).filter(function (v) { return (v.src || ytId(v.youtube)) && v.antoan !== false; });
    }, function () { videos = []; }).then(function () {
      apps.forEach(function (app) {
        var b = app.root.querySelector('.nd-sub button[data-p="video"]');
        if (b) b.hidden = !videos.length;
        var vp = app.p('video'); if (vp) vp.hidden = !videos.length;
        renderPanel(app, 'video');
      });
      afterLoad();
    });
  }

  /* ---------- Chấm báo trên tab trang chính ---------- */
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
    tab.innerHTML = TAB_LABEL + (lv.rank >= 1 ? dot(lv.color, 'Tình hình: ' + lv.label) : '') + (on ? dot('#ff4d5e', 'Có thông báo mới') : '');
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
    btn.className = 'site-tab'; btn.type = 'button'; btn.id = 'tabNguoiDan';
    btn.setAttribute('role', 'tab'); btn.setAttribute('aria-controls', 'view-nguoidan'); btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1; btn.dataset.view = 'nguoidan'; btn.innerHTML = TAB_LABEL;
    tablist.appendChild(btn);

    var view = document.createElement('section');
    view.className = 'site-view'; view.id = 'view-nguoidan';
    view.setAttribute('role', 'tabpanel'); view.setAttribute('aria-labelledby', 'tabNguoiDan'); view.hidden = true;
    var root = document.createElement('div');
    root.className = 'nd-root'; root.setAttribute('data-theme', 'dark');
    view.appendChild(root);
    firstView.parentNode.insertBefore(view, firstView);

    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); showOurTab(true); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var all = Array.prototype.slice.call(tablist.querySelectorAll('.site-tab'));
      var i = all.indexOf(btn), n = all.length, next = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n];
      if (!next) return;
      e.preventDefault(); e.stopPropagation(); next.focus(); next.click();
    });
    // Phím mũi tên của mã gốc có thể focus vào tab này rồi mở "Tổng quan"; bắt lại để mở đúng tab.
    btn.addEventListener('focus', function () {
      setTimeout(function () { if (document.activeElement === btn && btn.getAttribute('aria-selected') !== 'true') showOurTab(true); }, 0);
    });
    tablist.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.site-tab') : null;
      if (b && b !== btn) {
        apps.forEach(function (a) { if (a.main) pauseVideos(a); });
        if (isOurHash()) { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { } }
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
      tabs[j].setAttribute('aria-selected', String(on)); tabs[j].tabIndex = on ? 0 : -1;
    }
    var app = apps.filter(function (a) { return a.main; })[0];
    if (setHash && app) { try { history.replaceState(null, '', '#antoan' + (app.panel && app.panel !== 'tinh-hinh' ? '/' + app.panel : '')); } catch (_) { } }
    var me = document.getElementById('tabNguoiDan'), bar = me && me.parentNode;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = me.offsetLeft - bar.offsetLeft - 12;
    stickyTop();
    markSeen();
  }
  function isOurHash() { return /^#(antoan|nguoidan)(\/|$)/.test(location.hash); }

  // Thanh chọn nhanh dính ngay dưới thanh đầu trang (trang chính hoặc nguoidan.html)
  function stickyTop() {
    var hdr = document.querySelector('.v9-shell-header') || document.querySelector('.hdr');
    var h = 0;
    if (hdr) { var cs = getComputedStyle(hdr); if (cs.position === 'sticky' || cs.position === 'fixed') h = hdr.getBoundingClientRect().height + (parseFloat(cs.top) || 0); }
    document.documentElement.style.setProperty('--nd-top', (h + 6) + 'px');
  }

  /* ===================== 8. KHỞI ĐỘNG ===================== */
  function boot() {
    injectCSS();
    var guideRoot = document.getElementById('nd-live');
    if (guideRoot) {
      guideRoot.classList.add('nd-root');
      if (!guideRoot.getAttribute('data-theme')) guideRoot.setAttribute('data-theme', 'light');
      buildApp(guideRoot, false);
    }
    var mainRoot = mountInMainSite();
    if (mainRoot) buildApp(mainRoot, true);
    if (!apps.length) return;

    var cached = lsGet(CACHE_KEY);
    if (cached && cached.savedAt && Date.now() - cached.savedAt < 7 * 24 * 3600000) { state = cached; renderLive(true); }
    else renderLive(false);

    apps.forEach(function (app) { setActive(app, 'tinh-hinh'); });
    if (mainRoot) {
      var wantOurs = isOurHash() ||
        (CFG.openOnMobile && window.matchMedia && window.matchMedia('(max-width: 760px)').matches && !location.hash);
      if (wantOurs) setTimeout(function () { showOurTab(false); }, 50);
      maybeAlertNotice();
    }
    stickyTop();
    window.addEventListener('resize', stickyTop);

    loadContent();
    loadVideos();
    refresh();
    setInterval(function () { if (!document.hidden) refresh(); }, CFG.refreshMs);
    if (CFG.noticeUrl) setInterval(function () { if (!document.hidden) refreshNoticeOnly(); }, CFG.noticeRefreshMs);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.savedAt && Date.now() - state.savedAt > 60000) refresh();
    });
    window.addEventListener('hashchange', function () {
      apps.forEach(function (app) {
        var k = keyFromHash(app.main);
        if (app.main && isOurHash()) showOurTab(false);
        if (k && Date.now() > (app.lock || 0)) go(app, k, false, k);
      });
    });
  }

  // API nhỏ để kiểm thử / gỡ lỗi từ Console
  window.NguoiDan = {
    refresh: refresh, state: function () { return state; }, classify: classify, summaryText: summaryText, config: CFG,
    go: function (id) { apps.forEach(function (a) { go(a, id, true, id); }); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
