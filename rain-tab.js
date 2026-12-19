/* rain-tab.js — Tab "Bản đồ mưa" cho pctt.avuonghydro.com (v1.0 · 12/2026)
 *
 * - Mưa thực đo hôm nay: các trạm đo mưa VRAIN công khai trên địa bàn TP Đà Nẵng
 *   (gồm lưu vực Vu Gia – Thu Bồn), lấy qua API Vercel: /api/rain?source=vrain-public&city=32
 * - Dự báo 24h / 48h / 72h: mô hình châu Âu ECMWF (Open-Meteo) tại đúng vị trí các trạm,
 *   qua /api/rain?source=ecmwf-map (máy chủ lưu đệm 30 phút). Nếu API chưa sẵn sàng,
 *   trang tự gọi thẳng Open-Meteo.
 * - Link: #bandomua, #bandomua/24h, #bandomua/48h, #bandomua/72h
 * - Bản đồ Leaflet chỉ tải khi mở tab. Nạp file này sau nguoidan.js và video-tab.js.
 */
(function () {
  'use strict';

  var CFG = {
    api: 'https://av-monitor-reservoir.vercel.app/api/rain',
    city: '32',
    refreshMs: 5 * 60000,
    center: [15.66, 107.95],
    zoom: 9
  };
  var TAB_ID = 'tabRainMap', VIEW_ID = 'view-rainmap', HASH = '#bandomua';
  var ICON = '<svg class="rm-ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.4 9.6h7.3a2.8 2.8 0 0 0 .2-5.6A3.8 3.8 0 0 0 4.6 5 2.3 2.3 0 0 0 4.4 9.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5.2 11.4l-.8 2M8.2 11.4l-.8 2M11.2 11.4l-.8 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var MODES = [
    { id: 'thucdo', label: 'Mưa thực đo hôm nay', short: 'Thực đo' },
    { id: '24h', label: 'Dự báo 24 giờ tới', short: '24h' },
    { id: '48h', label: 'Dự báo 48 giờ tới', short: '48h' },
    { id: '72h', label: 'Dự báo 72 giờ tới', short: '72h' }
  ];
  // Thang màu theo tổng lượng mưa (mm)
  var BINS = [
    { max: 0, c: '#5b6b78', t: '#eaf2f8', l: 'Không mưa' },
    { max: 5, c: '#7fd3f7', t: '#04223a', l: '0,1 – 5' },
    { max: 16, c: '#1dade9', t: '#04223a', l: '5 – 16' },
    { max: 50, c: '#2f6fe6', t: '#fff', l: '16 – 50' },
    { max: 100, c: '#f2b705', t: '#1f1600', l: '50 – 100' },
    { max: 200, c: '#ea580c', t: '#fff', l: '100 – 200' },
    { max: Infinity, c: '#dc2626', t: '#fff', l: 'Trên 200' }
  ];

  var CSS = [
    '.rm-ico{width:1.05em;height:1.05em;vertical-align:-.17em;margin-right:.32em}',
    '#' + VIEW_ID + '{margin-top:8px}',
    '.rm-wrap{background:linear-gradient(130deg,rgba(16,47,71,.86),rgba(8,30,47,.96));border:1px solid #35556d;border-radius:18px;padding:10px;box-shadow:0 12px 40px rgba(0,9,23,.24);color:#effaff}',
    '.rm-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}',
    '.rm-title{display:flex;align-items:center;gap:8px;min-width:0}.rm-title h2{margin:0;font-size:17px;letter-spacing:-.02em;white-space:nowrap}',
    '.rm-title .rm-kick{margin:0;font-size:10px;letter-spacing:.1em;white-space:nowrap}',
    '.rm-stats{display:flex;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}.rm-stats::-webkit-scrollbar{display:none}',
    '.rm-stat{display:flex;align-items:baseline;gap:6px;background:#0b2941;border:1px solid #284b65;border-radius:10px;padding:5px 10px;white-space:nowrap;min-width:0}',
    '.rm-stat .k{font-size:10px;font-weight:900;letter-spacing:.05em;text-transform:uppercase;color:#8fb6cf}',
    '.rm-stat .v{font-size:15px;font-weight:900;letter-spacing:-.02em;color:#fff}',
    '.rm-stat .s{font-size:11.5px;color:#85aabc;max-width:220px;overflow:hidden;text-overflow:ellipsis}',
    '.rm-kick{text-transform:uppercase;letter-spacing:.13em;font-size:11px;font-weight:900;color:#66baff;margin-bottom:4px}',
    
    '.rm-modes{display:flex;gap:4px;flex-wrap:nowrap;padding:4px;border:1px solid #2e5570;border-radius:12px;background:#0b2941;margin-left:auto}',
    '.rm-modes button{border:1px solid transparent;background:transparent;color:#a9c8dc;border-radius:9px;padding:6px 12px;font:inherit;font-size:13px;font-weight:850;cursor:pointer;white-space:nowrap}',
    '.rm-modes button:hover{color:#fff;background:#12374f}',
    '.rm-modes button[aria-pressed=true]{background:linear-gradient(135deg,#3577f3,#2255c4);border-color:#5d9aff;color:#fff}',
    '.rm-modes .sh{display:none}.rm-bar>*{min-width:0}.rm-wrap{box-sizing:border-box;max-width:100%}',
    '.rm-modes .sep{width:1px;background:#2e5570;margin:4px 2px}',
    '.rm-main{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:12px}',
    '.rm-map{position:relative;height:var(--rm-h,640px);min-height:360px;border-radius:16px;overflow:hidden;border:1px solid #2e5570;background:#0b1f31}',
    '.rm-side{display:flex;flex-direction:column;min-height:0;height:var(--rm-h,640px);min-height:360px;background:linear-gradient(150deg,#123751,#0b253c);border:1px solid #284b65;border-radius:16px;overflow:hidden}',
    '.rm-side-h{padding:12px 14px 8px;border-bottom:1px solid #284b65}',
    '.rm-side-h b{display:block;font-size:14.5px;margin-bottom:8px}',
    '.rm-side-h input{width:100%;min-height:38px;border-radius:10px;border:1px solid #325b77;background:#0b2841;color:#effaff;padding:6px 10px;font:inherit;font-size:13.5px}',
    '.rm-list{overflow:auto;flex:1;scrollbar-color:#527e99 #0b293f}',
    '.rm-item{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:1px solid rgba(40,75,101,.6);cursor:pointer}',
    '.rm-item:hover,.rm-item.on{background:#16405f}',
    '.rm-item .n{font-weight:800;font-size:13.5px;line-height:1.3}.rm-item .a{font-size:12px;color:#8fb1c6}',
    '.rm-item .mm{text-align:right;white-space:nowrap;font-weight:900;font-size:15px}.rm-item .lv{display:block;font-size:11.5px;font-weight:800}',
    '.rm-pin{display:inline-block;transform:translate(-50%,-50%);padding:2px 7px;border-radius:999px;font:800 11.5px/1.35 Inter,system-ui,sans-serif;white-space:nowrap;border:1.5px solid rgba(255,255,255,.85);box-shadow:0 2px 6px rgba(0,0,0,.45);cursor:pointer}',
    '.rm-pin.big{font-size:12.5px;padding:3px 9px}',
    '.leaflet-div-icon.rm-di{background:none;border:0}',
    '.rm-dot.x{border-radius:2px;transform:translate(-50%,-50%) rotate(45deg)}.rm-pin.x{border-style:dashed;border-radius:6px}',
    '.rm-legend .lx{width:10px;height:10px;border-radius:1px;transform:rotate(45deg);background:#9fb3c2;margin:0 1px}',
    '.rm-item .tg{display:inline-block;margin-left:6px;padding:0 6px;border-radius:6px;font-size:10.5px;font-weight:800;background:#23476a;color:#bfe0f5;vertical-align:1px}',
    '.rm-pop .xn{font-size:11.5px;color:#7a4b00;background:#fff4d6;border-radius:6px;padding:4px 7px;margin:0 0 6px}',
    '.rm-dot{display:block;transform:translate(-50%,-50%);border-radius:50%;border:1.5px solid rgba(255,255,255,.85);box-shadow:0 1px 4px rgba(0,0,0,.5);cursor:pointer}',
    '.rm-legend{position:absolute;left:10px;bottom:10px;z-index:500;background:rgba(7,27,45,.9);border:1px solid #2e5570;border-radius:12px;padding:8px 10px;font-size:11.5px;color:#d5e9f6}',
    '.rm-legend b{display:block;margin-bottom:4px;font-size:11.5px}',
    '.rm-legend span{display:flex;align-items:center;gap:6px;margin:2px 0}.rm-legend i{width:12px;height:12px;border-radius:50%;display:inline-block;border:1px solid rgba(255,255,255,.6)}',
    '.rm-base{position:absolute;right:10px;top:10px;z-index:500;display:flex;gap:4px;background:rgba(7,27,45,.9);border:1px solid #2e5570;border-radius:10px;padding:4px}',
    '.rm-base button{border:0;background:transparent;color:#a9c8dc;font:inherit;font-size:12px;font-weight:800;padding:5px 9px;border-radius:7px;cursor:pointer}',
    '.rm-base button[aria-pressed=true]{background:#2a66cf;color:#fff}',
    '.rm-msg{position:absolute;inset:0;z-index:600;display:grid;place-items:center;text-align:center;padding:20px;background:rgba(6,22,38,.78);color:#d5e9f6;font-weight:700}',
    '.rm-msg[hidden]{display:none}',
    '.rm-pop{font-family:Inter,system-ui,sans-serif;min-width:230px;color:#0f2133}',
    '.rm-pop h4{margin:0 0 2px;font-size:15px}.rm-pop .a{font-size:12px;color:#4f6578;margin-bottom:8px}',
    '.rm-pop .row{display:flex;justify-content:space-between;gap:10px;font-size:13px;margin:3px 0}.rm-pop .row b{font-size:14px}',
    '.rm-pop .lvl{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:800;margin:2px 0 6px}',
    '.rm-pop .ch{margin-top:8px;border-top:1px solid #d6e2ec;padding-top:6px}.rm-pop .ch small{color:#4f6578;font-size:11.5px}',
    '.rm-pop svg{display:block;width:100%;height:70px;margin-top:4px}',
    '.rm-foot{margin-top:8px;padding:0 4px;font-size:12px;color:#94b7ce;line-height:1.55}',
    '.rm-foot b{color:#e2f4fb}',
    '@media(max-width:1100px){.rm-main{grid-template-columns:1fr}.rm-side{height:420px;min-height:0}}',
    '@media(max-width:700px){.rm-wrap{padding:8px;border-radius:14px}.rm-title .rm-kick{display:none}.rm-modes{margin-left:0;width:100%;box-sizing:border-box}.rm-modes button{padding:7px 4px;font-size:12.5px;flex:1 1 0;min-width:0}.rm-modes .sh{display:inline}.rm-modes .lg{display:none}.rm-title h2{font-size:16px}.rm-legend{bottom:20px}.rm-stats{order:3;flex-basis:100%}.rm-modes .sep{display:none}.rm-legend{font-size:10.5px;padding:6px 8px}.rm-legend span{margin:1px 0}}'
  ].join('\n');

  /* ---------- Tiện ích ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fm(x, d) { if (x == null || !isFinite(x)) return '—'; return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d }); }
  function bin(mm) { mm = Number(mm) || 0; if (mm <= 0) return BINS[0]; for (var i = 1; i < BINS.length; i++) if (mm <= BINS[i].max) return BINS[i]; return BINS[BINS.length - 1]; }
  function level24(mm) { mm = Number(mm) || 0; return mm <= 0 ? 'Không mưa' : mm < 16 ? 'Mưa nhỏ' : mm <= 50 ? 'Mưa vừa' : mm <= 100 ? 'Mưa to' : 'Mưa rất to'; }
  function fTime(iso, withDate) {
    if (!iso) return '—';
    var p = {};
    try { new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', hour12: false }).formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; }); }
    catch (e) { return new Date(iso).toLocaleString('vi-VN'); }
    var hh = (p.hour === '24' ? '00' : p.hour) + ':' + p.minute;
    return withDate === false ? hh : hh + ' ' + p.day + '/' + p.month;
  }
  function todayVN() { return fTime(new Date().toISOString()).split(' ')[1]; }
  function getJSON(url, ms) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, ms || 20000);
    return fetch(url, { cache: 'no-cache', signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
      clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
    }, function (e) { clearTimeout(t); throw e; });
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function loadOnce(tag, attrs) {
    return new Promise(function (ok, bad) {
      var el = document.createElement(tag);
      for (var k in attrs) el.setAttribute(k, attrs[k]);
      el.onload = ok; el.onerror = function () { bad(new Error('Không tải được ' + (attrs.src || attrs.href))); };
      document.head.appendChild(el);
    });
  }

  /* ---------- Dữ liệu ---------- */
  var obs = null, fc = null, mode = 'thucdo', loadingObs = false, loadingFc = false;
  function loadObs(force) {
    if (loadingObs) return Promise.resolve();
    if (obs && !force && Date.now() - obs._at < 60000) return Promise.resolve();
    loadingObs = true;
    return getJSON(CFG.api + '?source=vrain-public&city=' + CFG.city).then(function (j) {
      if (!j || !j.ok || !j.stations) throw new Error('Dữ liệu không hợp lệ');
      j._at = Date.now(); obs = j; lsSet('rm_obs_v1', j);
    }).catch(function (e) {
      var c = lsGet('rm_obs_v1');
      if (c && !obs) { obs = c; obs._stale = true; }
      if (!obs) obs = { error: e.message || String(e), stations: [] };
    }).then(function () { loadingObs = false; });
  }
  // Điểm dự báo bổ sung: xã miền núi phía tây chưa có trạm VRAIN (dùng khi phải tự gọi Open-Meteo)
  var EXTRA = [["x01","Trung tâm xã Đông Giang","Đông Giang","xã",15.9301,107.6633],["x02","Trung tâm xã Sông Kôn","Sông Kôn","xã",15.9772,107.7883],["x03","Trung tâm xã Sông Vàng","Sông Vàng","xã",15.9877,107.9004],["x04","Trung tâm xã Thạnh Mỹ","Thạnh Mỹ","xã",15.7558,107.7696],["x05","Trung tâm xã Bến Giằng","Bến Giằng","xã",15.667,107.7051],["x06","Trung tâm xã La Êê","La Êê","xã",15.6596,107.348],["x07","Trung tâm xã La Dêê","La Dêê","xã",15.5535,107.45],["x08","Trung tâm xã Khâm Đức","Khâm Đức","xã",15.5009,107.7693],["x09","Trung tâm xã Trà Đốc","Trà Đốc","xã",15.3523,108.0626],["x10","Trung tâm xã Trà Tập","Trà Tập","xã",15.1404,108.054],["x11","Trung tâm xã Trà Linh","Trà Linh","xã",15.0235,108.0573],["x12","Trung tâm xã Trà Tân","Trà Tân","xã",15.2565,108.1986],["x13","Trung tâm xã Thạnh Bình","Thạnh Bình","xã",15.4395,108.3208],["x14","Đắc Pring (phía nam)","Đắc Pring","xã",15.4,107.56],["x15","Bến Giằng (phía đông)","Bến Giằng","xã",15.64,107.86],["x16","Tây Giang (phía tây nam)","Tây Giang","xã",15.79,107.41],["x17","Avương (phía đông bắc)","Avương","xã",16.06,107.62],["x18","Hải Vân (phía tây)","Hải Vân","phường",16.15,107.86],["x19","Hùng Sơn (phía đông bắc)","Hùng Sơn","xã",15.88,107.35],["x20","Đắc Pring (phía đông nam)","Đắc Pring","xã",15.46,107.65],["x21","Trà Leng (phía tây nam)","Trà Leng","xã",15.19,107.95],["x22","Bến Giằng (phía tây bắc)","Bến Giằng","xã",15.73,107.59],["x23","Phước Năng (phía tây nam)","Phước Năng","xã",15.34,107.68],["x24","Phước Chánh (phía nam)","Phước Chánh","xã",15.22,107.8],["x25","Quế Phước (phía nam)","Quế Phước","xã",15.58,107.95],["x26","Thượng Đức (phía nam)","Thượng Đức","xã",15.76,107.89],["x27","Đắc Pring (phía đông bắc)","Đắc Pring","xã",15.55,107.68],["x28","Phước Hiệp (phía nam)","Phước Hiệp","xã",15.37,107.95],["x29","Hải Vân (phía tây nam)","Hải Vân","phường",16.06,107.83],["x30","Trà Đốc (phía đông)","Trà Đốc","xã",15.34,108.16],["x31","Nam Trà My (phía tây bắc)","Nam Trà My","xã",15.22,108.1],["x32","Đắc Pring (phía tây)","Đắc Pring","xã",15.49,107.53],["x33","Quế Phước (phía tây nam)","Quế Phước","xã",15.55,107.86],["x34","Trà Linh (phía tây bắc)","Trà Linh","xã",15.07,107.98],["x35","Phước Trà (phía đông nam)","Phước Trà","xã",15.46,108.07],["x36","Bến Giằng (phía đông nam)","Bến Giằng","xã",15.61,107.77],["x37","Nam Giang (phía bắc)","Nam Giang","xã",15.76,107.5],["x38","Bến Giằng (phía tây)","Bến Giằng","xã",15.64,107.62],["x39","Trà Linh (phía đông nam)","Trà Linh","xã",14.98,108.13],["x40","Trà Vân (phía nam)","Trà Vân","xã",15.04,108.22]].map(function (a) { return { uuid: a[0], name: a[1], area: a[2], areaType: a[3], lat: a[4], lng: a[5], extra: true }; });
  function loadFc() {
    if (loadingFc) return Promise.resolve();
    if (fc && !fc.error && Date.now() - fc._at < 20 * 60000) return Promise.resolve();
    loadingFc = true;
    return getJSON(CFG.api + '?source=ecmwf-map&city=' + CFG.city, 30000).then(function (j) {
      if (!j || !j.ok || !j.points) throw new Error('Dữ liệu không hợp lệ');
      j._at = Date.now(); fc = j; lsSet('rm_fc_v1', j);
    }).catch(function () {
      return fcDirect();
    }).then(function () { loadingFc = false; });
  }
  // Dự phòng: tự gọi Open-Meteo (gộp điểm gần nhau để giảm số lượng)
  function fcDirect() {
    var c = lsGet('rm_fc_v1');
    if (c && c.points && Date.now() - (c._at || 0) < 60 * 60000) { fc = c; return Promise.resolve(); }
    var src = ((obs && obs.stations) || []).concat(EXTRA);
    var seen = {}, pts = [];
    src.forEach(function (s) { if (s.extra) { pts.push(s); return; } var k = (Math.round(s.lat * 12) / 12) + ',' + (Math.round(s.lng * 12) / 12); if (!seen[k]) { seen[k] = 1; pts.push(s); } });
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + pts.map(function (p) { return p.lat.toFixed(4); }).join(',') +
      '&longitude=' + pts.map(function (p) { return p.lng.toFixed(4); }).join(',') + '&hourly=precipitation&models=ecmwf_ifs&forecast_days=4&timezone=Asia%2FHo_Chi_Minh';
    return getJSON(url, 30000).then(function (arr) {
      arr = Array.isArray(arr) ? arr : [arr];
      var now = Date.now(), startIso = null;
      var points = pts.map(function (p, i) {
        var h = (arr[i] && arr[i].hourly) || {}, times = h.time || [], vals = h.precipitation || [];
        var st = -1; for (var k = 0; k < times.length; k++) if (Date.parse(times[k] + ':00+07:00') > now) { st = k; break; }
        if (st < 0) st = times.length;
        if (!startIso && times[st]) startIso = times[st] + ':00+07:00';
        var next = vals.slice(st, st + 72).map(function (v) { return v == null ? null : Math.round(v * 10) / 10; });
        var sum = function (n) { return Math.round(next.slice(0, n).reduce(function (a, b) { return a + (Number(b) || 0); }, 0) * 10) / 10; };
        var pk = -1, pv = 0; next.forEach(function (v, q) { if ((Number(v) || 0) > pv) { pv = Number(v); pk = q; } });
        return { uuid: p.uuid, name: p.name, area: p.area, areaType: p.areaType, extra: !!p.extra, lat: p.lat, lng: p.lng, h24: sum(24), h48: sum(48), h72: sum(72), peak: pk >= 0 ? { time: times[st + pk] + ':00+07:00', mm: pv } : null, hourly: next };
      });
      fc = { ok: true, model: 'ECMWF IFS HRES 9 km', provider: 'Open-Meteo (CC BY 4.0)', startTime: startIso, fetchedAt: new Date().toISOString(), points: points, _at: Date.now(), _direct: true };
      lsSet('rm_fc_v1', fc);
    }).catch(function (e) { fc = { error: e.message || String(e), points: [] }; });
  }
  function fcById(uuid) { return fc && fc.points ? fc.points.filter(function (p) { return p.uuid === uuid; })[0] : null; }

  /* ---------- Giao diện ---------- */
  var root, map, layer, baseLayers = {}, markers = {}, filterText = '', selected = null;

  function mount() {
    var tablist = document.querySelector('.site-tablist');
    var firstView = document.querySelector('.site-view');
    if (!tablist || !firstView || document.getElementById(TAB_ID)) return false;
    var st = document.createElement('style'); st.id = 'rm-style'; st.textContent = CSS; document.head.appendChild(st);

    var btn = document.createElement('button');
    btn.className = 'site-tab'; btn.type = 'button'; btn.id = TAB_ID;
    btn.setAttribute('role', 'tab'); btn.setAttribute('aria-controls', VIEW_ID); btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1; btn.dataset.view = 'rainmap';
    btn.innerHTML = ICON + 'Bản đồ mưa';
    var after = document.getElementById('tabWeather');
    if (after && after.parentNode === tablist) tablist.insertBefore(btn, after.nextSibling); else tablist.appendChild(btn);

    var view = document.createElement('section');
    view.className = 'site-view'; view.id = VIEW_ID; view.setAttribute('role', 'tabpanel'); view.setAttribute('aria-labelledby', TAB_ID); view.hidden = true;
    root = document.createElement('div'); root.className = 'rm-wrap';
    view.appendChild(root);
    firstView.parentNode.insertBefore(view, firstView);
    buildUI();

    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); show(true); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var all = Array.prototype.slice.call(tablist.querySelectorAll('.site-tab'));
      var i = all.indexOf(btn), n = all.length, next = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n];
      if (!next) return; e.preventDefault(); e.stopPropagation(); next.focus(); next.click();
    });
    btn.addEventListener('focus', function () { setTimeout(function () { if (document.activeElement === btn && btn.getAttribute('aria-selected') !== 'true') show(true); }, 0); });
    tablist.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.site-tab') : null;
      if (b && b !== btn && isOurHash()) { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { } }
    });
    return true;
  }
  function isOurHash() { return /^#bandomua(\/|$)/.test(location.hash); }
  function modeFromHash() { var m = location.hash.match(/^#bandomua\/(\w+)/); return m && MODES.some(function (x) { return x.id === m[1]; }) ? m[1] : null; }

  function buildUI() {
    root.innerHTML =
      '<div class="rm-bar"><div class="rm-title"><h2>' + ICON + 'Bản đồ mưa</h2><span class="rm-kick">Đà Nẵng · Vu Gia – Thu Bồn</span></div>' +
      '<div class="rm-stats"><div class="rm-stat"><span class="k" data-k="c1k">Trạm</span><b class="v" data-k="c1">—</b><span class="s" data-k="c1s"></span></div>' +
      '<div class="rm-stat"><span class="k" data-k="c2k">Lớn nhất</span><b class="v" data-k="c2">—</b><span class="s" data-k="c2s"></span></div>' +
      '<div class="rm-stat"><span class="k" data-k="c3k">Cập nhật</span><b class="v" data-k="c3">—</b><span class="s" data-k="c3s"></span></div></div>' +
      '<div class="rm-modes" role="group" aria-label="Chọn lớp số liệu">' +
      MODES.map(function (m, i) { return (i === 1 ? '<span class="sep" aria-hidden="true"></span>' : '') + '<button type="button" data-mode="' + m.id + '" aria-pressed="false" title="' + esc(m.label) + '">' + (i === 0 ? '<span class="lg">' + esc(m.label) + '</span><span class="sh">Thực đo</span>' : '<span class="lg">Dự báo </span>' + esc(m.short)) + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="rm-main"><div class="rm-map"><div class="rm-mapc" style="position:absolute;inset:0"></div>' +
      '<div class="rm-base" role="group" aria-label="Nền bản đồ"><button type="button" data-base="dark" aria-pressed="true">Nền tối</button><button type="button" data-base="light" aria-pressed="false">Nền sáng</button><button type="button" data-base="topo" aria-pressed="false">Địa hình</button></div>' +
      '<div class="rm-legend"></div><div class="rm-msg">Đang tải bản đồ…</div></div>' +
      '<aside class="rm-side"><div class="rm-side-h"><b data-k="lt">Danh sách</b><input type="search" placeholder="Tìm trạm, xã…" aria-label="Tìm trạm"></div><div class="rm-list" role="list"></div></aside></div>' +
      '<div class="rm-foot" data-k="foot"></div>';
    root.addEventListener('click', function (e) {
      var mb = e.target.closest('[data-mode]'); if (mb) { setMode(mb.dataset.mode, true); return; }
      var bb = e.target.closest('[data-base]'); if (bb) { setBase(bb.dataset.base); return; }
      var it = e.target.closest('.rm-item'); if (it) { focusStation(it.dataset.id, true); }
    });
    root.querySelector('.rm-side-h input').addEventListener('input', function (e) { filterText = e.target.value; renderList(); });
  }
  function q(k) { return root.querySelector('[data-k="' + k + '"]'); }

  function show(setHash) {
    var view = document.getElementById(VIEW_ID); if (!view) return;
    var views = document.querySelectorAll('.site-view');
    for (var i = 0; i < views.length; i++) views[i].hidden = views[i] !== view;
    var tabs = document.querySelectorAll('.site-tab');
    for (var j = 0; j < tabs.length; j++) { var on = tabs[j].id === TAB_ID; tabs[j].setAttribute('aria-selected', String(on)); tabs[j].tabIndex = on ? 0 : -1; }
    var m = modeFromHash(); if (m) mode = m;
    if (setHash) setHashMode();
    var me = document.getElementById(TAB_ID), bar = me && me.parentNode;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = me.offsetLeft - bar.offsetLeft - 12;
    fitHeight(); scrollToView();
    ensureMap().then(function () { fitHeight(); map.invalidateSize(); setMode(mode, false); refreshData(); });
  }
  function stickyH() {
    var e = document.querySelector('.site-tablist');
    while (e && e !== document.body) { var p = getComputedStyle(e).position; if (p === 'sticky' || p === 'fixed') return e.offsetHeight; e = e.parentElement; }
    return 0;
  }
  function fitHeight() {
    var mapEl = root && root.querySelector('.rm-map'); if (!mapEl || !mapEl.offsetParent) return;
    var top = mapEl.getBoundingClientRect().top - root.getBoundingClientRect().top + stickyH() + 8 + 10;
    var h = Math.round(window.innerHeight - top - 12);
    if (window.innerWidth <= 700) h = Math.min(h, Math.round(window.innerHeight * 0.68));
    root.style.setProperty('--rm-h', Math.max(360, Math.min(h, 1100)) + 'px');
    if (map) map.invalidateSize();
  }
  function scrollToView() {
    var v = document.getElementById(VIEW_ID); if (!v) return;
    var y = v.getBoundingClientRect().top + window.pageYOffset - stickyH() - 6;
    if (Math.abs(window.pageYOffset - y) > 4) window.scrollTo({ top: Math.max(0, y), behavior: 'auto' });
  }
  var rzT; window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(fitHeight, 150); });
  function setHashMode() { try { history.replaceState(null, '', HASH + (mode !== 'thucdo' ? '/' + mode : '')); } catch (_) { } }

  var mapPromise = null;
  function ensureMap() {
    if (mapPromise) return mapPromise;
    mapPromise = (window.L ? Promise.resolve() : Promise.all([
      loadOnce('link', { rel: 'stylesheet', href: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css' }),
      loadOnce('script', { src: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js' })
    ])).then(function () {
      var L = window.L;
      map = L.map(root.querySelector('.rm-mapc'), { zoomControl: true, attributionControl: true, minZoom: 7, maxZoom: 16 }).setView(CFG.center, CFG.zoom);
      var esri = function (n, o) { return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/' + n + '/MapServer/tile/{z}/{y}/{x}', Object.assign({ maxZoom: 16 }, o || {})); };
      var ESRI_ATT = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap';
      baseLayers.dark = L.layerGroup([esri('World_Dark_Gray_Base', { attribution: ESRI_ATT }), esri('World_Dark_Gray_Reference')]);
      baseLayers.light = L.layerGroup([esri('World_Light_Gray_Base', { attribution: ESRI_ATT }), esri('World_Light_Gray_Reference')]);
      baseLayers.topo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, attribution: 'Tiles &copy; Esri' });
      var b = lsGet('rm_base') || 'dark'; if (!baseLayers[b]) b = 'dark';
      baseLayers[b].addTo(map); markBase(b);
      layer = L.layerGroup().addTo(map);
      map.on('zoomend', drawMarkers);
      root.querySelector('.rm-msg').hidden = true;
    }).catch(function (e) {
      var m = root.querySelector('.rm-msg'); m.hidden = false; m.textContent = 'Không tải được thư viện bản đồ. Kiểm tra kết nối mạng rồi tải lại trang.';
      mapPromise = null; throw e;
    });
    return mapPromise;
  }
  function setBase(b) {
    if (!map || !baseLayers[b]) return;
    Object.keys(baseLayers).forEach(function (k) { if (map.hasLayer(baseLayers[k])) map.removeLayer(baseLayers[k]); });
    baseLayers[b].addTo(map); markBase(b); lsSet('rm_base', b);
  }
  function markBase(b) { root.querySelectorAll('[data-base]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.base === b)); }); }

  function setMode(m, user) {
    mode = m;
    root.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.mode === m)); });
    if (user) setHashMode();
    if (m !== 'thucdo' && !fc) { msg('Đang tải dự báo ECMWF…'); loadFc().then(render); }
    render();
  }
  function refreshData() {
    msg(obs ? '' : 'Đang tải số liệu mưa…');
    loadObs(true).then(function () { render(); if (mode !== 'thucdo' || !fc) return loadFc().then(render); });
  }
  function msg(t) { var m = root.querySelector('.rm-msg'); if (!m) return; m.hidden = !t; if (t) m.textContent = t; }

  // Danh sách điểm theo chế độ hiện tại
  function rows() {
    if (mode === 'thucdo') {
      return (obs && obs.stations || []).map(function (s) { return { id: s.uuid, name: s.name, area: s.area, areaType: s.areaType, lat: s.lat, lng: s.lng, mm: s.mm, level: s.level, color: s.color }; });
    }
    var key = mode === '24h' ? 'h24' : mode === '48h' ? 'h48' : 'h72';
    return (fc && fc.points || []).map(function (p) { return { id: p.uuid, name: p.name, area: p.area, areaType: p.areaType || areaTypeOf(p.uuid), extra: !!p.extra, lat: p.lat, lng: p.lng, mm: p[key], level: mode === '24h' ? level24(p[key]) : '' }; });
  }

  function render() {
    if (!root || !layer) return;
    var L = window.L, data = rows();
    var err = mode === 'thucdo' ? (obs && obs.error) : (fc && fc.error);
    if (err && !data.length) msg((mode === 'thucdo' ? 'Chưa lấy được số liệu đo mưa VRAIN. ' : 'Chưa lấy được dự báo ECMWF. ') + 'Sẽ thử lại sau ít phút.');
    else if (!data.length) msg(mode === 'thucdo' ? 'Đang tải số liệu mưa…' : 'Đang tải dự báo ECMWF…');
    else msg('');

    lastData = data;
    drawMarkers();
    if (!fitted && data.length && map) { fitted = true; map.fitBounds(L.latLngBounds(data.map(function (r) { return [r.lat, r.lng]; })).pad(0.06)); }
    renderLegend(); renderCards(data); renderList(); renderFoot();
  }

  // Thu nhỏ: chấm màu (điểm mưa lớn nhất vẫn ghi số); phóng to từ mức 11: ghi số cho mọi điểm
  var lastData = [], fitted = false, openId = null, redrawing = false;
  function drawMarkers() {
    if (!layer || !map) return;
    var L = window.L, z = map.getZoom(), full = z >= 11;
    var top = {}; lastData.filter(function (r) { return r.mm > 0; }).sort(function (a, b) { return b.mm - a.mm; }).slice(0, z >= 10 ? 15 : 8).forEach(function (r) { top[r.id] = 1; });
    var reopen = openId; redrawing = true;
    layer.clearLayers(); markers = {};
    lastData.slice().sort(function (a, b) { return (a.mm || 0) - (b.mm || 0); }).forEach(function (r) {
      var bn = bin(r.mm), html;
      if (full || top[r.id]) html = '<span class="rm-pin' + ((r.mm || 0) >= 16 ? ' big' : '') + (r.extra ? ' x' : '') + '" style="background:' + bn.c + ';color:' + bn.t + '">' + fm(r.mm) + '</span>';
      else { var d = r.mm > 0 ? 14 : 10; html = '<span class="rm-dot' + (r.extra ? ' x' : '') + '" style="width:' + d + 'px;height:' + d + 'px;background:' + bn.c + '"></span>'; }
      var mk = L.marker([r.lat, r.lng], { icon: L.divIcon({ className: 'rm-di', html: html, iconSize: [0, 0] }), title: r.name + ': ' + fm(r.mm) + ' mm', riseOnHover: true, zIndexOffset: Math.round((r.mm || 0) * 10) + (top[r.id] ? 5000 : 0) });
      mk.bindPopup(function () { return popupHTML(r); }, { maxWidth: 320 });
      mk.on('click', function () { selected = r.id; highlightList(); });
      mk.on('popupopen', function () { openId = r.id; });
      mk.on('popupclose', function () { if (openId === r.id && !redrawing) openId = null; });
      mk.addTo(layer); markers[r.id] = mk;
    });
    if (reopen && markers[reopen]) markers[reopen].openPopup();
    redrawing = false;
  }
  function areaTypeOf(id) { var s = obs && obs.stations ? obs.stations.filter(function (x) { return x.uuid === id; })[0] : null; return s ? s.areaType : ''; }

  function popupHTML(r) {
    var f = fcById(r.id), bn = bin(r.mm);
    var at = r.areaType || areaTypeOf(r.id) || 'xã';
    var h = '<div class="rm-pop"><h4>' + esc(r.name) + '</h4><div class="a">' + esc(r.area ? at + ' ' + r.area : '') + '</div>' +
      (r.extra ? '<div class="xn">Điểm dự báo bổ sung (vùng núi chưa có trạm đo mưa)</div>' : '');
    if (mode === 'thucdo') {
      h += '<div class="row"><span>Tổng mưa hôm nay</span><b>' + fm(r.mm) + ' mm</b></div>' +
        '<span class="lvl" style="background:' + (r.color || bn.c) + ';color:#fff">' + esc(r.level || level24(r.mm)) + '</span>';
    } else {
      h += '<div class="row"><span>' + esc(MODES.filter(function (m) { return m.id === mode; })[0].label) + '</span><b>' + fm(r.mm) + ' mm</b></div>';
    }
    if (f) {
      h += '<div class="ch"><small>Dự báo ECMWF tại điểm này</small>' +
        '<div class="row"><span>24 giờ tới</span><b>' + fm(f.h24) + ' mm</b></div>' +
        '<div class="row"><span>48 giờ tới</span><b>' + fm(f.h48) + ' mm</b></div>' +
        '<div class="row"><span>72 giờ tới</span><b>' + fm(f.h72) + ' mm</b></div>' +
        (f.peak && f.peak.mm > 0 ? '<div class="row"><span>Giờ mưa lớn nhất</span><b>' + fm(f.peak.mm) + ' mm lúc ' + esc(fTime(f.peak.time)) + '</b></div>' : '') +
        bars(f.hourly, fc && fc.startTime) + '</div>';
    } else if (mode === 'thucdo') {
      h += '<div class="ch"><small>' + (fc ? 'Chưa có dự báo cho điểm này.' : 'Bấm “Dự báo 24h” để xem dự báo ECMWF.') + '</small></div>';
    }
    return h + '</div>';
  }
  function hourColor(v) { v = Number(v) || 0; return v < 1 ? '#7fd3f7' : v < 5 ? '#1dade9' : v < 10 ? '#2f6fe6' : v < 20 ? '#f2b705' : '#dc2626'; }
  // Biểu đồ cột mưa từng giờ (72 giờ tới)
  function bars(vals, startIso) {
    if (!vals || !vals.length) return '';
    var w = 288, hgt = 70, n = vals.length, mx = Math.max(1, Math.max.apply(null, vals.map(function (v) { return Number(v) || 0; })));
    var bw = w / n, out = '';
    vals.forEach(function (v, i) { var y = (Number(v) || 0) / mx * (hgt - 16); if (y > 0) out += '<rect x="' + (i * bw).toFixed(1) + '" y="' + (hgt - 12 - y).toFixed(1) + '" width="' + Math.max(1, bw - 0.6).toFixed(1) + '" height="' + y.toFixed(1) + '" fill="' + hourColor(v) + '"/>'; });
    for (var d = 24; d < n; d += 24) out += '<line x1="' + (d * bw).toFixed(1) + '" x2="' + (d * bw).toFixed(1) + '" y1="0" y2="' + (hgt - 12) + '" stroke="#9fb3c2" stroke-dasharray="2 2"/>';
    out += '<text x="0" y="' + hgt + '" font-size="9" fill="#4f6578">' + esc(startIso ? fTime(startIso) : 'Bây giờ') + '</text>' +
      '<text x="' + (24 * bw + 2).toFixed(0) + '" y="' + hgt + '" font-size="9" fill="#4f6578">+24h</text><text x="' + (48 * bw + 2).toFixed(0) + '" y="' + hgt + '" font-size="9" fill="#4f6578">+48h</text>' +
      '<text x="' + w + '" y="10" font-size="9" fill="#4f6578" text-anchor="end">tối đa ' + fm(mx) + ' mm/giờ</text>';
    return '<svg viewBox="0 0 ' + w + ' ' + hgt + '" role="img" aria-label="Mưa từng giờ 72 giờ tới">' + out + '</svg>';
  }
  function renderLegend() {
    var lg = root.querySelector('.rm-legend');
    lg.innerHTML = '<b>' + (mode === 'thucdo' ? 'Tổng mưa hôm nay (mm)' : 'Tổng mưa ' + mode + ' tới (mm)') + '</b>' +
      BINS.map(function (b) { return '<span><i style="background:' + b.c + '"></i>' + esc(b.l) + '</span>'; }).join('') +
      (mode === 'thucdo' ? '' : '<span style="margin-top:4px"><i style="background:#9fb3c2"></i>Trạm VRAIN</span><span><i class="lx"></i>Điểm bổ sung vùng núi</span>');
  }
  function renderCards(data) {
    var withData = data.filter(function (r) { return r.mm != null; });
    var rainy = withData.filter(function (r) { return r.mm > 0; }).length;
    var top = withData.slice().sort(function (a, b) { return b.mm - a.mm; })[0];
    if (mode === 'thucdo') {
      q('c1k').textContent = 'Trạm'; q('c1').textContent = withData.length || '—'; q('c1s').textContent = withData.length ? rainy + ' có mưa' : '';
      q('c2k').textContent = 'Lớn nhất';
      q('c3k').textContent = 'Cập nhật'; q('c3').textContent = obs && obs.lastModified ? fTime(obs.lastModified, false) : '—';
      q('c3s').textContent = obs && obs.lastModified ? fTime(obs.lastModified).split(' ')[1] + ' · Nguồn VRAIN' + (obs._stale ? ' · số liệu lưu lần trước' : '') : 'Nguồn VRAIN';
    } else {
      var nx = withData.filter(function (r) { return r.extra; }).length;
      q('c1k').textContent = 'Điểm'; q('c1').textContent = withData.length || '—'; q('c1s').textContent = withData.length ? (withData.length - nx) + ' trạm + ' + nx + ' bổ sung' : '';
      q('c2k').textContent = 'Lớn nhất ' + mode;
      q('c3k').textContent = 'Tính từ'; q('c3').textContent = fc && fc.startTime ? fTime(fc.startTime, false) : '—';
      q('c3s').textContent = fc && fc.startTime ? fTime(fc.startTime).split(' ')[1] + ' · ' + (fc.model || 'ECMWF') : 'ECMWF';
    }
    q('c2').textContent = top ? fm(top.mm) + ' mm' : '—';
    q('c2s').textContent = top ? top.name + (top.area && top.name.indexOf(top.area) < 0 ? ' (' + top.area + ')' : '') : '';
  }
  function renderList() {
    var data = rows(), t = filterText.trim().toLowerCase();
    var norm = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase(); };
    if (t) data = data.filter(function (r) { return norm(r.name + ' ' + r.area).indexOf(norm(t)) > -1; });
    data.sort(function (a, b) { return (b.mm || 0) - (a.mm || 0) || String(a.name).localeCompare(String(b.name), 'vi'); });
    q('lt').textContent = (mode === 'thucdo' ? 'Lượng mưa tại các trạm đo ngày ' + todayVN() : 'Dự báo mưa ' + mode + ' tới (ECMWF)') + ' · ' + data.length;
    root.querySelector('.rm-list').innerHTML = data.map(function (r) {
      var bn = bin(r.mm), lv = mode === 'thucdo' ? (r.level || level24(r.mm)) : (mode === '24h' ? level24(r.mm) : '');
      return '<div class="rm-item' + (r.id === selected ? ' on' : '') + '" role="listitem" data-id="' + esc(r.id) + '"><div><div class="n">' + esc(r.name) + (r.extra ? '<span class="tg">bổ sung</span>' : '') + '</div><div class="a">' + esc(r.area ? (r.areaType || 'xã') + ' ' + r.area : '') + '</div></div>' +
        '<div class="mm" style="color:' + (r.mm > 0 ? bn.c : '#9fb3c2') + '">' + fm(r.mm) + ' mm<span class="lv">' + esc(lv) + '</span></div></div>';
    }).join('') || '<div class="rm-item"><div class="a">Không có điểm phù hợp.</div></div>';
  }
  function highlightList() { root.querySelectorAll('.rm-item').forEach(function (x) { x.classList.toggle('on', x.dataset.id === selected); }); }
  function focusStation(id, fly) {
    var mk = markers[id]; if (!mk || !map) return;
    selected = id; highlightList();
    if (fly) map.flyTo(mk.getLatLng(), Math.max(map.getZoom(), 11), { duration: 0.6 });
    openId = id;
    setTimeout(function () { if (markers[id]) markers[id].openPopup(); }, fly ? 700 : 0);
  }
  function renderFoot() {
    q('foot').innerHTML = 'Bấm vào điểm trên bản đồ hoặc trong danh sách để xem chi tiết và biểu đồ mưa từng giờ. <b>Mưa thực đo:</b> số liệu công khai của <b>VRAIN – Hệ thống đo mưa chuyên dùng</b> (vrain.vn), tổng lượng mưa từ đầu ngày đến thời điểm cập nhật, tự làm mới mỗi 5 phút. ' +
      '<b>Dự báo:</b> mô hình châu Âu <b>ECMWF</b>' + (fc && fc.model ? ' (' + esc(fc.model) + ')' : '') + ' qua ' + esc(fc && fc.provider ? fc.provider : 'Open-Meteo (CC BY 4.0)') + ', tính tại vị trí các trạm VRAIN và ' + EXTRA.length + ' điểm bổ sung (◆) ở các xã miền núi phía tây chưa có trạm; là <b>số liệu mô hình, chỉ để tham khảo</b>, thường thấp hơn thực tế khi mưa lớn cục bộ vùng núi. ' +
      'Bản tin dự báo và cảnh báo chính thức do cơ quan khí tượng thủy văn công bố.';
  }

  /* ---------- Khởi động ---------- */
  function boot() {
    if (!mount()) return;
    window.addEventListener('hashchange', function () { if (isOurHash()) show(false); });
    if (isOurHash()) setTimeout(function () { show(false); }, 120);
    setInterval(function () {
      var v = document.getElementById(VIEW_ID);
      if (!document.hidden && v && !v.hidden) loadObs(true).then(render);
    }, CFG.refreshMs);
    window.RainMap = { show: show, reload: refreshData };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
