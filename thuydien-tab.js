/* thuydien-tab.js — Tab "Bản đồ thủy điện" cho pctt.avuonghydro.com (v1.0 · 12/2026)
 *
 * Bản đồ vị trí thực các đập, nhà máy thủy điện và trạm thủy văn trên lưu vực Vu Gia – Thu Bồn,
 * gắn số liệu vận hành trực tiếp:
 *  - Hồ chứa: Ban Chỉ huy PCTT Đà Nẵng (mã hồ 1–19), qua API Vercel /api/qt1865-compliance?mode=pctt-hydro.
 *    Hồ chính (A Vương, Đăk Mi 4, Sông Bung 4, Sông Tranh 2, Đăk Mi 3) cập nhật theo giờ; các hồ khác 6 giờ/lần.
 *  - Trạm thủy văn: Đài KTTV khu vực Trung Bộ, qua /api/downstream-forecast?mode=stations (dự phòng: mode=debug-ttb).
 *  - Toạ độ đập, nhà máy: OpenStreetMap (12/2026); Khe Diên theo Google Maps. Toạ độ trạm thủy văn: theo vị trí cầu/khu dân cư, một số gần đúng.
 * Link: #bandothuydien. Dùng lại giao diện (CSS) của tab Bản đồ mưa (rain-tab.js) — nạp file này sau rain-tab.js.
 */
(function () {
  'use strict';

  var API_RES = 'https://av-monitor-reservoir.vercel.app/api/qt1865-compliance?mode=pctt-hydro';
  var API_ST = 'https://av-monitor-reservoir.vercel.app/api/downstream-forecast?mode=stations';
  var TAB_ID = 'tabHydroMap', VIEW_ID = 'view-hydromap', HASH = '#bandothuydien';
  var ICON = '<svg class="rm-ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 3h12M3.5 3v10h9V3M6 3v6.5M10 3v6.5M5 13c1 0 1-.8 2-.8s1 .8 2 .8 1-.8 2-.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // id: mã hồ trên hệ thống PCTT Đà Nẵng; dam/plant: [vĩ độ, kinh độ] (OpenStreetMap); mndbt: m
  var RES = [
    { id: 1, name: 'A Vương', river: 'Vu Gia', sub: 'sông A Vương', dam: [15.7997, 107.6173], plant: [15.7758, 107.6843], mndbt: 380, mnc: 340, mw: 210, main: true, avc: true },
    { id: 2, name: 'Đăk Mi 4', river: 'Vu Gia – Thu Bồn', sub: 'sông Đăk Mi (chuyển nước sang Thu Bồn)', dam: [15.4533, 107.8321], plant: [15.4443, 107.8924], mndbt: 258, mnc: 240, mw: 148, main: true },
    { id: 3, name: 'Sông Bung 4', river: 'Vu Gia', sub: 'sông Bung', dam: [15.6980, 107.6394], plant: [15.7258, 107.6513], mndbt: 222.5, mnc: 205, mw: 156, main: true },
    { id: 4, name: 'Sông Tranh 2', river: 'Thu Bồn', sub: 'sông Tranh', dam: [15.3306, 108.1477], plant: [15.3647, 108.1605], mndbt: 175, mnc: 140, mw: 190, main: true },
    { id: 9, name: 'Sông Bung 2', river: 'Vu Gia', sub: 'sông Bung', dam: [15.7150, 107.3955], plant: [15.7000, 107.4849], mndbt: 605 },
    { id: 7, name: 'Sông Bung 4A', river: 'Vu Gia', sub: 'sông Bung', dam: [15.7648, 107.6804] },
    { id: 8, name: 'Sông Bung 5', river: 'Vu Gia', sub: 'sông Bung', dam: [15.8082, 107.7473], mndbt: 60 },
    { id: 11, name: 'Sông Bung 6', river: 'Vu Gia', sub: 'sông Bung (tràn tự do)', dam: [15.8186, 107.7789], mndbt: 31.8 },
    { id: 13, name: 'Za Hưng', river: 'Vu Gia', sub: 'sông A Vương', dam: [15.8599, 107.6537], plant: [15.8477, 107.6538], mndbt: 450 },
    { id: 16, name: 'Sông Côn 2', river: 'Vu Gia', sub: 'sông Côn', dam: [15.9334, 107.8084], plant: [15.8904, 107.8193], mndbt: 278 },
    { id: 18, name: 'Đăk Mi 2', river: 'Vu Gia', sub: 'sông Đăk Mi', dam: [15.2286, 107.8158], plant: [15.2954, 107.8192] },
    { id: 14, name: 'Đăk Mi 3', river: 'Vu Gia', sub: 'sông Đăk Mi', dam: [15.3191, 107.8257], plant: [15.3369, 107.8325], mndbt: 359, main: true },
    { id: 19, name: 'Đăk Mi 4C', river: 'Vu Gia', sub: 'sông Đăk Mi', dam: [15.4640, 107.9291], mndbt: 67.2 },
    { id: 12, name: 'Sông Tranh 3', river: 'Thu Bồn', sub: 'sông Tranh', dam: [15.4445, 108.1433], mndbt: 71.5 },
    { id: 17, name: 'Sông Tranh 4', river: 'Thu Bồn', sub: 'sông Tranh', dam: [15.5265, 108.1480] },
    { id: 15, name: 'Khe Diên', river: 'Thu Bồn', sub: 'nhánh sông Thu Bồn', dam: [15.6883, 107.9434], plant: [15.6987, 107.9634], mndbt: 206.94 },
    // Không có trên hệ thống PCTT Đà Nẵng (nopctt): chỉ hiện vị trí và camera. Toạ độ theo Google Maps do anh Phong gửi (12/2026)
    { id: 'ad', name: 'An Điềm', river: 'Vu Gia', sub: 'thủy điện nhỏ', dam: [15.8874, 107.8779], nopctt: true },
    { id: 'ad2', name: 'An Điềm 2', river: 'Vu Gia', sub: 'thủy điện nhỏ', dam: [15.9335, 107.9037], plant: [15.9035, 107.8888], nopctt: true }
  ];
  // Trạm thủy văn (mã Đài KTTV Trung Bộ); approx: vị trí gần đúng
  var STA = [
    { code: 'THANHMY', ttb: '553000', name: 'Thành Mỹ', river: 'Vu Gia', pos: [15.7667, 107.8291], a1: 15, a2: 19, a3: 22 },
    { code: 'HOIKHACH', ttb: '553100', name: 'Hội Khách', river: 'Vu Gia', pos: [15.8211, 107.9104], a1: 14.5, a2: 15.5, a3: 16.5 },
    { code: 'AINGHIA', ttb: '553300', name: 'Ái Nghĩa', river: 'Vu Gia', pos: [15.8807, 108.1105], a1: 6.5, a2: 8, a3: 9 },
    { code: 'NONGSON', ttb: '553600', name: 'Nông Sơn', river: 'Thu Bồn', pos: [15.7010, 108.0340], a1: 11, a2: 13, a3: 15, approx: true },
    { code: 'CAULAU', ttb: '553700', name: 'Câu Lâu', river: 'Thu Bồn', pos: [15.8624, 108.2731], a1: 2, a2: 3, a3: 4, ref: true }
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { var n = Number(v); return v === null || v === undefined || v === '' || !isFinite(n) ? null : n; }
  function fm(v, d) { if (v == null) return '—'; d = d == null ? 2 : d; return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function fq(v) { return v == null ? '—' : fm(v, Math.abs(v) < 100 ? 1 : 0); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toMs(t) { if (!t) return null; var s = String(t); if (!/[zZ]|[+-]\d\d:?\d\d$/.test(s)) s += '+07:00'; var x = Date.parse(s); return isFinite(x) ? x : null; }
  function fT(ms) { if (!ms) return '—'; var d = new Date(ms + 7 * 3600000); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' ' + pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1); }
  function getJSON(u, ms) {
    var c = window.AbortController ? new AbortController() : null, t = c ? setTimeout(function () { c.abort(); }, ms || 25000) : 0;
    return fetch(u, { cache: 'no-store', signal: c ? c.signal : undefined }).then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function rawToIso(raw) { var m = String(raw || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00+07:00' : null; }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ---------- Camera (cameras.json, ảnh công khai từ camera.thuydienvietnam.vn) ---------- */
  var camsByPlant = {};
  function loadCams() {
    return fetch('cameras.json?v=' + Math.floor(Date.now() / 600000), { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
      var m = {}; ((j && j.cameras) || []).forEach(function (c) { if (c && c.url && c.plant) (m[c.plant] = m[c.plant] || []).push(c); }); camsByPlant = m;
    }).catch(function () { });
  }
  function camSrc(c) { return c.url + (c.url.indexOf('?') > -1 ? '&' : '?') + 'NoCache=' + Math.floor(Date.now() / 60000); }
  function camsOf(rs) { return camsByPlant[rs.name] || []; }

  /* ---------- Số liệu ---------- */
  var resData = {}, staData = {}, loadedAt = 0, loading = false;
  function loadRes() {
    var e = new Date(), s = new Date(e.getTime() - 30 * 3600000);
    // Máy chủ PCTT lỗi khi một lần hỏi quá nhiều mã hồ ("Invalid object name") → chia nhóm 8 mã, gộp theo thời điểm
    var ids = RES.filter(function (r) { return typeof r.id === 'number'; }).map(function (r) { return r.id; }).sort(function (a, b) { return a - b; }), groups = [];
    for (var g = 0; g < ids.length; g += 8) groups.push(ids.slice(g, g + 8).join(','));
    var qs = '&start=' + encodeURIComponent(s.toISOString()) + '&end=' + encodeURIComponent(e.toISOString());
    return Promise.all(groups.map(function (grp) {
      return getJSON(API_RES + '&ids=' + grp + qs, 30000).catch(function () { return null; });
    })).then(function (list) {
      var byT = {};
      list.forEach(function (j) {
        if (!j) return;
        var rr = (j.data ? j.data.slice() : []); if (j.latest) rr.push(j.latest);
        rr.forEach(function (row) {
          var k = row.time; if (!k) return;
          if (!byT[k]) byT[k] = { time: k, reservoirs: [], raw: {} };
          byT[k].reservoirs = byT[k].reservoirs.concat(row.reservoirs || []);
          var raw = row.raw || {}; for (var f in raw) if (raw[f] != null) byT[k].raw[f] = raw[f];
        });
      });
      var rows = Object.keys(byT).map(function (k) { return byT[k]; });
      if (!rows.length) throw new Error('Không có số liệu hồ chứa');
      var out = {};
      RES.forEach(function (rs) {
        var ser = [];
        rows.forEach(function (row) {
          var raw = row.raw || {}, z = num(raw['htl' + rs.id]);
          if (z == null) { var r = (row.reservoirs || []).filter(function (x) { return Number(x.id) === rs.id; })[0]; if (r) z = num(r.waterLevel); if (r && z != null) raw = { qin: r.inflow, qm: r.turbineFlow, qx: r.spillwayFlow }; }
          if (z == null) return;
          ser.push({ ms: toMs(row.time), z: z, qin: num(raw['qvao' + rs.id] != null ? raw['qvao' + rs.id] : raw.qin), qm: num(raw['luuluongnhamay' + rs.id] != null ? raw['luuluongnhamay' + rs.id] : raw.qm), qx: num(raw['qxaquacua' + rs.id] != null ? raw['qxaquacua' + rs.id] : raw.qx) });
        });
        ser = ser.filter(function (p) { return p.ms; }).sort(function (a, b) { return a.ms - b.ms; });
        var seen = {}; ser = ser.filter(function (p) { if (seen[p.ms]) return false; seen[p.ms] = 1; return true; });
        out[rs.id] = ser.length ? { last: ser[ser.length - 1], series: ser } : null;
      });
      resData = out;
    });
  }
  function loadSta() {
    return getJSON(API_ST, 25000).then(function (j) {
      if (!j || !j.stations) throw new Error('no stations');
      var out = {};
      j.stations.forEach(function (s) {
        var st = STA.filter(function (x) { return x.ttb === String(s.ttb); })[0]; if (!st) return;
        var ser = (s.series || []).map(function (p) { return { ms: toMs(p.t), v: num(p.v) }; }).filter(function (p) { return p.ms && p.v != null; });
        out[st.code] = ser.length ? { last: ser[ser.length - 1], series: ser } : null;
      });
      staData = out;
    }).catch(function () {
      var base = API_ST.replace(/mode=stations.*/, 'mode=debug-ttb&hours=26&station_id='), out = {};
      return Promise.all(STA.map(function (st) {
        return getJSON(base + st.ttb, 20000).then(function (j) {
          var ser = ((j && j.result && j.result.data) || []).map(function (r) { return { ms: toMs(rawToIso(r.raw_time)), v: num(r.value_m) }; }).filter(function (p) { return p.ms && p.v != null; });
          out[st.code] = ser.length ? { last: ser[ser.length - 1], series: ser } : null;
        }).catch(function () { });
      })).then(function () { staData = out; });
    });
  }
  function refresh(force) {
    if (loading || (!force && Date.now() - loadedAt < 5 * 60000)) { render(); return Promise.resolve(); }
    loading = true; setMsg('Đang tải số liệu hồ chứa và trạm thủy văn…');
    return Promise.all([loadRes().catch(function () { }), loadSta().catch(function () { }), loadCams()]).then(function () {
      loading = false; loadedAt = Date.now();
      if (Object.keys(resData).some(function (k) { return resData[k]; })) lsSet('td_cache_v1', { at: loadedAt, res: resData, sta: staData });
      else { var c = lsGet('td_cache_v1'); if (c) { resData = c.res || {}; staData = c.sta || {}; } }
      render();
    });
  }

  /* ---------- Giao diện ---------- */
  var CSS = [
    '#' + VIEW_ID + '{margin-top:8px}',
    '.td-chips{display:flex;gap:4px;padding:4px;border:1px solid #2e5570;border-radius:12px;background:#0b2941;margin-left:auto;flex-wrap:nowrap}',
    '.td-chips button{border:0;background:transparent;color:#cfe4f2;border-radius:9px;padding:6px 11px;font:inherit;font-size:13px;font-weight:850;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:6px}',
    '.td-chips button[aria-pressed=true]{background:#1d6fd8;color:#fff}.td-chips button[aria-pressed=false]{opacity:.6}',
    '.td-dam{transform:translate(-12px,-50%);display:flex;align-items:center;gap:5px;white-space:nowrap;cursor:pointer}',
    '.td-dam .ic{flex:none;width:24px;height:24px;border-radius:7px;display:grid;place-items:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)}',
    '.td-dam .ic svg{width:15px;height:15px}',
    '.td-dam.main{transform:translate(-15px,-50%)}.td-dam.main .ic{width:30px;height:30px;border-radius:9px}.td-dam.avc .ic{box-shadow:0 0 0 4px rgba(255,209,102,.55),0 2px 6px rgba(0,0,0,.45)}',
    '.td-dam .lb{background:rgba(6,28,48,.88);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:8px;padding:2px 7px;font:800 11.5px/1.3 Inter,system-ui,sans-serif}',
    '.td-dam .lb b{color:#7cc8ff}.td-dam .lb i{font-style:normal;color:#ffd08a}',
    '.td-plant{transform:translate(-50%,-50%);width:18px;height:18px;border-radius:50%;background:#7c3aed;border:2px solid #fff;display:grid;place-items:center;box-shadow:0 2px 5px rgba(0,0,0,.4)}',
    '.td-plant svg{width:10px;height:10px}',
    '.td-st{transform:translate(-8px,-50%);display:flex;align-items:center;gap:5px;white-space:nowrap;cursor:pointer}',
    '.td-st .dot{flex:none;width:16px;height:16px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.45)}',
    '.td-st .lb{border-radius:999px;padding:2px 8px;font:800 11.5px/1.3 Inter,system-ui,sans-serif;color:#fff;border:1px solid rgba(255,255,255,.6)}',
    '.td-pop h4{margin:0 0 2px;font-size:15px}.td-pop .a{font-size:12px;color:#5b7a90;margin-bottom:6px}',
    '.td-pop .row{display:flex;justify-content:space-between;gap:12px;font-size:12.5px;padding:2px 0;border-bottom:1px dashed #d7e3ec}.td-pop .row b{color:#0b2a44}',
    '.td-pop .tag{display:inline-block;border-radius:6px;padding:2px 7px;font-size:11.5px;font-weight:800;margin:4px 0}',
    '.td-pop small{display:block;color:#5b7a90;font-size:11px;margin-top:5px;line-height:1.35}',
    '.td-pop svg{display:block;width:100%;height:auto;margin-top:6px}',
    '.td-cams{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:7px}.td-cams.one{grid-template-columns:1fr}',
    '.td-cams a{position:relative;display:block;border-radius:7px;overflow:hidden;background:#0b2941;aspect-ratio:16/9;text-decoration:none}',
    '.td-cams img{width:100%;height:100%;object-fit:cover;display:block}.td-cams span{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(transparent,rgba(0,0,0,.75));color:#fff;font-size:10.5px;font-weight:700;padding:8px 5px 3px;line-height:1.2}',
    '.td-cams i{position:absolute;left:4px;top:4px;background:#dc2626;color:#fff;font-style:normal;font-size:9px;font-weight:900;border-radius:4px;padding:1px 4px}',
    '.td-dam{position:relative}.td-dam .cam{position:absolute;left:14px;top:-9px;background:#dc2626;color:#fff;border:1.5px solid #fff;border-radius:6px;font:900 9px/1 Inter,system-ui,sans-serif;padding:2px 3px}.td-dam.main .cam{left:18px;top:-10px}',
    '.td-item .cm{display:inline-block;margin-left:6px;background:#7f1d1d;color:#fecaca;border-radius:6px;padding:0 6px;font-size:10.5px;font-weight:800;vertical-align:1px}',
    '.td-grp{padding:7px 14px 5px;font-size:11px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#7cc8ff;background:#0a2438;border-bottom:1px solid #1f4260;position:sticky;top:0;z-index:1}',
    '.td-item .mm small{display:block;font-size:11px;font-weight:700;color:#8fb0c4;text-align:right}',
    '@media(max-width:700px){.td-chips{margin-left:0;width:100%}.td-chips button{flex:1;justify-content:center;padding:6px 4px;font-size:12px}}'
  ].join('\n');
  var IC_DAM = '<svg viewBox="0 0 16 16" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M2 3.5h12M4 3.5v9M12 3.5v9M7 3.5v6M9 3.5v6M3 13c1.2 0 1.2-.8 2.5-.8S6.8 13 8 13s1.2-.8 2.5-.8 1.2.8 2.5.8"/></svg>';
  var IC_BOLT = '<svg viewBox="0 0 16 16" fill="#fff"><path d="M9.2 1.5 3.5 9h3.7l-1 5.5L12.5 7H8.7z"/></svg>';

  var SPILL_M3S = 10; // xả tràn từ 10 m³/s trở lên mới tô màu cảnh báo (dưới mức này thường là xả duy trì dòng chảy)
  var root, map, layer, baseLayers = {}, mapPromise = null, markers = {}, show = { res: true, plant: true, sta: true }, filterText = '', fitted = false;

  function resState(rs) {
    var d = resData[rs.id]; if (!d) return { key: 'none', color: '#64748b', label: rs.nopctt ? (camsOf(rs).length ? 'Có camera · chưa có số liệu PCTT' : 'Chưa có số liệu PCTT') : 'Chưa có số liệu' };
    var L = d.last, stale = Date.now() - L.ms > 8 * 3600000;
    if ((L.qx || 0) >= SPILL_M3S) return { key: 'spill', color: '#ea580c', label: 'Đang xả qua tràn ' + fq(L.qx) + ' m³/s', stale: stale };
    var run = (L.qm || 0) > 0 ? 'Đang phát điện' : 'Tổ máy dừng';
    return { key: 'ok', color: stale ? '#64748b' : '#1d6fd8', label: (L.qx || 0) >= 0.5 ? run + ', xả nhỏ qua tràn ' + fq(L.qx) + ' m³/s' : run + ', không xả tràn', stale: stale };
  }
  function staLv(st, v) { return v == null ? { c: '#64748b', l: 'Chưa có số liệu' } : v >= st.a3 ? { c: '#dc2626', l: 'Trên BĐ III' } : v >= st.a2 ? { c: '#ea580c', l: 'Trên BĐ II' } : v >= st.a1 ? { c: '#ca8a04', l: 'Trên BĐ I' } : { c: '#16a34a', l: 'Dưới BĐ I' }; }

  function mount() {
    var tablist = document.querySelector('.site-tablist'), firstView = document.querySelector('.site-view');
    if (!tablist || !firstView || document.getElementById(TAB_ID)) return false;
    var st = document.createElement('style'); st.id = 'td-style'; st.textContent = CSS; document.head.appendChild(st);
    var btn = document.createElement('button');
    btn.className = 'site-tab'; btn.type = 'button'; btn.id = TAB_ID;
    btn.setAttribute('role', 'tab'); btn.setAttribute('aria-controls', VIEW_ID); btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1; btn.dataset.view = 'hydromap'; btn.innerHTML = ICON + 'Bản đồ thủy điện';
    var after = document.getElementById('tabBasin');
    if (after && after.parentNode === tablist) tablist.insertBefore(btn, after.nextSibling); else tablist.appendChild(btn);
    var view = document.createElement('section');
    view.className = 'site-view'; view.id = VIEW_ID; view.setAttribute('role', 'tabpanel'); view.setAttribute('aria-labelledby', TAB_ID); view.hidden = true;
    root = document.createElement('div'); root.className = 'rm-wrap'; view.appendChild(root);
    firstView.parentNode.insertBefore(view, firstView);
    buildUI();
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); showTab(true); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var all = Array.prototype.slice.call(tablist.querySelectorAll('.site-tab')), i = all.indexOf(btn), n = all.length, next = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n];
      if (!next) return; e.preventDefault(); e.stopPropagation(); next.focus(); next.click();
    });
    tablist.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('.site-tab') : null; if (b && b !== btn && location.hash === HASH) { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { } } });
    return true;
  }
  function buildUI() {
    root.innerHTML =
      '<div class="rm-bar"><div class="rm-title"><h2>' + ICON + 'Bản đồ thủy điện</h2><span class="rm-kick">Vu Gia – Thu Bồn</span></div>' +
      '<div class="rm-stats"><div class="rm-stat"><span class="k">Hồ có số liệu</span><b class="v" data-k="s1">—</b><span class="s" data-k="s1s"></span></div>' +
      '<div class="rm-stat"><span class="k">Xả tràn ≥10 m³/s</span><b class="v" data-k="s2">—</b><span class="s" data-k="s2s"></span></div>' +
      '<div class="rm-stat"><span class="k">Trạm thủy văn</span><b class="v" data-k="s3">—</b><span class="s" data-k="s3s"></span></div></div>' +
      '<div class="td-chips" role="group" aria-label="Lớp hiển thị"><button type="button" data-ly="res" aria-pressed="true">Hồ chứa</button><button type="button" data-ly="plant" aria-pressed="true">Nhà máy</button><button type="button" data-ly="sta" aria-pressed="true">Trạm thủy văn</button></div></div>' +
      '<div class="rm-main"><div class="rm-map"><div class="rm-mapc" style="position:absolute;inset:0"></div>' +
      '<div class="rm-base" role="group" aria-label="Nền bản đồ"><button type="button" data-base="dark" aria-pressed="false">Nền tối</button><button type="button" data-base="light" aria-pressed="false">Nền sáng</button><button type="button" data-base="topo" aria-pressed="false">Địa hình</button></div>' +
      '<div class="rm-legend"><b>Chú giải</b><span><i style="background:#1d6fd8;border-radius:3px"></i>Hồ chứa – không xả tràn</span><span><i style="background:#ea580c;border-radius:3px"></i>Hồ chứa – đang xả tràn (≥10 m³/s)</span><span><i style="background:#64748b;border-radius:3px"></i>Chưa có / số liệu cũ</span>' +
      '<span><i style="background:#dc2626;border-radius:3px"></i>CAM: hồ có camera trực tiếp</span><span><i style="background:#7c3aed"></i>Nhà máy (- - đường dẫn nước)</span><span><i style="background:#16a34a"></i>Trạm TV dưới BĐ I</span><span><i style="background:#ca8a04"></i>Trên BĐ I</span><span><i style="background:#dc2626"></i>Trên BĐ II–III</span></div>' +
      '<div class="rm-msg">Đang tải bản đồ…</div></div>' +
      '<aside class="rm-side"><div class="rm-side-h"><b data-k="lt">Hồ chứa và trạm thủy văn</b><input type="search" placeholder="Tìm hồ, trạm…" aria-label="Tìm hồ, trạm"></div><div class="rm-list" role="list"></div></aside></div>' +
      '<div class="rm-foot">Bấm vào biểu tượng trên bản đồ hoặc trong danh sách để xem chi tiết. <b>Hồ chứa:</b> số liệu vận hành từ hệ thống của Ban Chỉ huy PCTT Đà Nẵng (pctt.danang.gov.vn); A Vương, Đăk Mi 4, Sông Bung 4, Sông Tranh 2, Đăk Mi 3 cập nhật theo giờ, các hồ khác 6 giờ/lần (1h, 7h, 13h, 19h). ' +
      '<b>Trạm thủy văn:</b> Đài Khí tượng Thủy văn khu vực Trung Bộ. Vị trí đập, nhà máy theo OpenStreetMap và Google Maps; vị trí trạm Nông Sơn là gần đúng. Mũi tên nét đứt nối đập với nhà máy (đường hầm, kênh dẫn nước). <b>Camera:</b> ảnh camera giám sát vận hành công trình từ hệ thống camera.thuydienvietnam.vn.</div>';
    root.addEventListener('click', function (e) {
      var l = e.target.closest('[data-ly]'); if (l) { show[l.dataset.ly] = !show[l.dataset.ly]; l.setAttribute('aria-pressed', String(show[l.dataset.ly])); draw(); renderList(); return; }
      var b = e.target.closest('[data-base]'); if (b) { setBase(b.dataset.base); return; }
      var it = e.target.closest('.rm-item[data-id]'); if (it) focusOn(it.dataset.id);
    });
    root.querySelector('.rm-side-h input').addEventListener('input', function (e) { filterText = e.target.value; renderList(); });
  }
  function q(k) { return root.querySelector('[data-k="' + k + '"]'); }
  function setMsg(t) { var m = root && root.querySelector('.rm-msg'); if (!m) return; m.hidden = !t; m.textContent = t || ''; }
  function loadOnce(tag, attrs) {
    return new Promise(function (res, rej) {
      var sel = tag === 'script' ? 'script[src="' + attrs.src + '"]' : 'link[href="' + attrs.href + '"]', ex = document.querySelector(sel);
      if (ex) { if (tag === 'link' || window.L) return res(); ex.addEventListener('load', res); ex.addEventListener('error', rej); return; }
      var el = document.createElement(tag); for (var k in attrs) el.setAttribute(k, attrs[k]); el.onload = res; el.onerror = rej; document.head.appendChild(el); if (tag === 'link') res();
    });
  }
  function ensureMap() {
    if (mapPromise) return mapPromise;
    mapPromise = (window.L ? Promise.resolve() : Promise.all([
      loadOnce('link', { rel: 'stylesheet', href: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css' }),
      loadOnce('script', { src: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js' })
    ])).then(function () {
      var L = window.L;
      map = L.map(root.querySelector('.rm-mapc'), { minZoom: 7, maxZoom: 17 }).setView([15.62, 107.85], 9);
      var esri = function (n, o) { return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/' + n + '/MapServer/tile/{z}/{y}/{x}', Object.assign({ maxZoom: 16 }, o || {})); };
      var ATT = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap';
      baseLayers.dark = L.layerGroup([esri('World_Dark_Gray_Base', { attribution: ATT }), esri('World_Dark_Gray_Reference')]);
      baseLayers.light = L.layerGroup([esri('World_Light_Gray_Base', { attribution: ATT }), esri('World_Light_Gray_Reference')]);
      baseLayers.topo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, attribution: 'Tiles &copy; Esri' });
      var b = lsGet('td_base') || 'topo'; if (!baseLayers[b]) b = 'topo';
      baseLayers[b].addTo(map); markBase(b);
      layer = L.layerGroup().addTo(map);
      map.on('zoomend', draw);
      setMsg('');
    }).catch(function (e) { setMsg('Không tải được thư viện bản đồ. Kiểm tra kết nối mạng rồi tải lại trang.'); mapPromise = null; throw e; });
    return mapPromise;
  }
  function markBase(b) { root.querySelectorAll('[data-base]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.base === b)); }); }
  function setBase(b) { if (!map || !baseLayers[b]) return; Object.keys(baseLayers).forEach(function (k) { if (map.hasLayer(baseLayers[k])) map.removeLayer(baseLayers[k]); }); baseLayers[b].addTo(map); markBase(b); lsSet('td_base', b); }

  function spark(ser, key, color, ref) {
    if (!ser || ser.length < 2) return '';
    var w = 260, h = 54, p = 4, vals = ser.map(function (x) { return x[key]; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals); if (hi - lo < 0.1) { lo -= 0.05; hi += 0.05; }
    var t0 = ser[0].ms, t1 = ser[ser.length - 1].ms;
    var pts = ser.map(function (x) { return (p + (w - 2 * p) * (x.ms - t0) / Math.max(1, t1 - t0)).toFixed(1) + ',' + (h - p - (h - 2 * p) * (x[key] - lo) / (hi - lo)).toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>' +
      '<small>' + esc(ref) + ': ' + fm(lo + (hi - lo < 0.11 ? 0.05 : 0), 2) + ' → ' + fm(hi - (hi - lo < 0.11 ? 0.05 : 0), 2) + ' m (' + fT(t0) + ' – ' + fT(t1) + ')</small>';
  }
  function resPopup(rs) {
    var d = resData[rs.id], s = resState(rs), L = d && d.last;
    var h = '<div class="td-pop"><h4>' + (rs.avc ? '⭐ ' : '') + 'Thủy điện ' + esc(rs.name) + '</h4><div class="a">' + esc(rs.sub) + ' · lưu vực ' + esc(rs.river) + (rs.mw ? ' · ' + rs.mw + ' MW' : '') + '</div>' +
      '<span class="tag" style="background:' + s.color + ';color:#fff">' + esc(s.label) + '</span>';
    if (L) {
      h += '<div class="row"><span>Mực nước hồ</span><b>' + fm(L.z, 2) + ' m</b></div>' +
        (rs.mndbt ? '<div class="row"><span>So với MNDBT ' + fm(rs.mndbt, rs.mndbt % 1 ? 2 : 0) + ' m</span><b>' + (L.z - rs.mndbt >= 0 ? '+' : '−') + fm(Math.abs(L.z - rs.mndbt), 2) + ' m</b></div>' : '') +
        '<div class="row"><span>Lưu lượng về hồ</span><b>' + fq(L.qin) + ' m³/s</b></div>' +
        '<div class="row"><span>Qua nhà máy</span><b>' + fq(L.qm) + ' m³/s</b></div>' +
        '<div class="row"><span>Xả qua tràn</span><b>' + fq(L.qx) + ' m³/s</b></div>' +
        '<div class="row"><span>Tổng xả về hạ du</span><b>' + fq((L.qm || 0) + (L.qx || 0)) + ' m³/s</b></div>' +
        spark(d.series, 'z', '#1d6fd8', 'Mực nước 30 giờ qua') + camHTML(rs) +
        '<small>Số liệu lúc ' + fT(L.ms) + (rs.main ? ' · cập nhật theo giờ' : ' · cập nhật 6 giờ/lần') + (s.stale ? ' · <b style="color:#dc2626">số liệu cũ</b>' : '') + ' · Nguồn: PCTT Đà Nẵng</small>';
    } else h += '<small>' + (rs.nopctt ? 'Nhà máy này chưa báo cáo số liệu vận hành lên hệ thống PCTT Đà Nẵng.' : 'Hệ thống PCTT Đà Nẵng chưa có số liệu hồ này trong 30 giờ qua.') + '</small>' + camHTML(rs);
    return h + '</div>';
  }
  function camHTML(rs) {
    var cs = camsOf(rs); if (!cs.length) return '';
    return '<div class="td-cams' + (cs.length === 1 ? ' one' : '') + '">' + cs.map(function (c) {
      return '<a href="' + esc(camSrc(c)) + '" target="_blank" rel="noopener" title="Mở ảnh lớn: ' + esc(c.name) + '"><img src="' + esc(camSrc(c)) + '" alt="' + esc(c.name) + '" loading="lazy" onerror="this.style.opacity=.15"><i>● TRỰC TIẾP</i><span>' + esc(c.name) + '</span></a>';
    }).join('') + '</div><small>Camera giám sát vận hành công trình (camera.thuydienvietnam.vn), ảnh cập nhật mỗi phút. Bấm ảnh để xem lớn.</small>';
  }
  function staPopup(st) {
    var d = staData[st.code], v = d && d.last ? d.last.v : null, lv = staLv(st, v);
    return '<div class="td-pop"><h4>Trạm thủy văn ' + esc(st.name) + '</h4><div class="a">Sông ' + esc(st.river) + (st.approx ? ' · vị trí gần đúng' : '') + '</div>' +
      '<span class="tag" style="background:' + lv.c + ';color:#fff">' + esc(lv.l) + '</span>' +
      (v != null ? '<div class="row"><span>Mực nước</span><b>' + fm(v, 2) + ' m</b></div>' : '') +
      '<div class="row"><span>Báo động I / II / III</span><b>' + fm(st.a1, 1) + ' / ' + fm(st.a2, 1) + ' / ' + fm(st.a3, 1) + ' m</b></div>' +
      (d ? spark(d.series, 'v', lv.c, 'Mực nước 26 giờ qua') + '<small>Số liệu lúc ' + fT(d.last.ms) + ' · Nguồn: Đài KTTV khu vực Trung Bộ' + (st.ref ? ' · số liệu tham khảo, đang đối chiếu mã trạm' : '') + '</small>' : '<small>Chưa có số liệu.</small>') + '</div>';
  }

  function draw() {
    if (!map || !layer) return;
    var L = window.L, z = map.getZoom(), showLabel = z >= 10;
    layer.clearLayers(); markers = {};
    if (show.plant) RES.forEach(function (rs) {
      if (!rs.plant || !rs.dam) return;
      L.polyline([rs.dam, rs.plant], { color: '#a78bfa', weight: 2, dashArray: '5 5', opacity: .9 }).addTo(layer);
      var m = L.marker(rs.plant, { icon: L.divIcon({ className: 'td-di', html: '<span class="td-plant" title="Nhà máy ' + esc(rs.name) + '">' + IC_BOLT + '</span>', iconSize: [0, 0] }), title: 'Nhà máy thủy điện ' + rs.name });
      m.bindPopup('<div class="td-pop"><h4>Nhà máy thủy điện ' + esc(rs.name) + '</h4><div class="a">' + (rs.mw ? 'Công suất ' + rs.mw + ' MW · ' : '') + 'nước từ hồ dẫn về qua đường hầm/kênh</div>' + (resData[rs.id] ? '<div class="row"><span>Lưu lượng qua nhà máy</span><b>' + fq(resData[rs.id].last.qm) + ' m³/s</b></div><small>Số liệu lúc ' + fT(resData[rs.id].last.ms) + '</small>' : '') + '</div>');
      m.addTo(layer);
    });
    if (show.res) RES.forEach(function (rs) {
      if (!rs.dam) return;
      var d = resData[rs.id], s = resState(rs), big = rs.main || rs.avc;
      var lab = (showLabel || big) ? '<span class="lb">' + esc(rs.name) + (d ? ' · <b>' + fm(d.last.z, 2) + ' m</b>' : '') + (s.key === 'spill' ? ' · <i>xả ' + fq(d.last.qx) + '</i>' : '') + '</span>' : '';
      var m = L.marker(rs.dam, { icon: L.divIcon({ className: 'td-di', html: '<span class="td-dam' + (big ? ' main' : '') + (rs.avc ? ' avc' : '') + '"><span class="ic" style="background:' + s.color + '">' + IC_DAM + '</span>' + (camsOf(rs).length ? '<span class="cam" title="Có camera">CAM</span>' : '') + lab + '</span>', iconSize: [0, 0] }), title: 'Hồ thủy điện ' + rs.name, zIndexOffset: big ? 1000 : 0, riseOnHover: true });
      m.bindPopup(function () { return resPopup(rs); }, { maxWidth: 320, minWidth: camsOf(rs).length ? 280 : 50 });
      m.addTo(layer); markers['r' + rs.id] = m;
    });
    if (show.sta) STA.forEach(function (st) {
      var d = staData[st.code], v = d && d.last ? d.last.v : null, lv = staLv(st, v);
      var m = L.marker(st.pos, { icon: L.divIcon({ className: 'td-di', html: '<span class="td-st"><span class="dot" style="background:' + lv.c + '"></span><span class="lb" style="background:' + lv.c + '">' + esc(st.name) + (v != null ? ' ' + fm(v, 2) + ' m' : '') + (st.ref ? '*' : '') + '</span></span>', iconSize: [0, 0] }), title: 'Trạm thủy văn ' + st.name, zIndexOffset: 2000 });
      m.bindPopup(function () { return staPopup(st); }, { maxWidth: 300 });
      m.addTo(layer); markers['s' + st.code] = m;
    });
  }
  function renderList() {
    var t = String(filterText || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase().trim();
    var match = function (s) { return !t || String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase().indexOf(t) > -1; };
    var html = '';
    if (show.sta) {
      var sl = STA.filter(function (s) { return match(s.name + ' ' + s.river); });
      if (sl.length) html += '<div class="td-grp">Trạm thủy văn</div>' + sl.map(function (st) {
        var d = staData[st.code], v = d && d.last ? d.last.v : null, lv = staLv(st, v);
        return '<div class="rm-item td-item" role="listitem" data-id="s' + st.code + '"><div><div class="n">' + esc(st.name) + (st.ref ? ' *' : '') + '</div><div class="a">Sông ' + esc(st.river) + ' · ' + esc(lv.l) + '</div></div><div class="mm" style="color:' + lv.c + '">' + (v != null ? fm(v, 2) + ' m' : '—') + '<small>' + (d ? fT(d.last.ms) : '') + '</small></div></div>';
      }).join('');
    }
    if (show.res) ['Vu Gia', 'Thu Bồn'].forEach(function (rv) {
      var rl = RES.filter(function (r) { return (rv === 'Thu Bồn' ? r.river === 'Thu Bồn' : r.river !== 'Thu Bồn') && match(r.name + ' ' + r.sub); });
      rl.sort(function (a, b) { return (b.avc ? 2 : b.main ? 1 : 0) - (a.avc ? 2 : a.main ? 1 : 0); });
      if (rl.length) html += '<div class="td-grp">Hồ chứa – lưu vực ' + rv + '</div>' + rl.map(function (rs) {
        var d = resData[rs.id], s = resState(rs);
        return '<div class="rm-item td-item" role="listitem"' + (rs.dam ? ' data-id="r' + rs.id + '"' : '') + '><div><div class="n">' + (rs.avc ? '⭐ ' : '') + esc(rs.name) + (camsOf(rs).length ? '<span class="cm">📷 ' + camsOf(rs).length + '</span>' : '') + '</div><div class="a">' + esc(s.label) + '</div></div>' +
          '<div class="mm" style="color:' + (s.key === 'spill' ? '#ff9b5a' : '#7cc8ff') + '">' + (d ? fm(d.last.z, 2) + ' m' : '—') + '<small>' + (d ? 'xả ' + fq((d.last.qm || 0) + (d.last.qx || 0)) + ' m³/s · ' + fT(d.last.ms) : '') + '</small></div></div>';
      }).join('');
    });
    root.querySelector('.rm-list').innerHTML = html || '<div class="rm-item"><div class="a">Không có mục phù hợp.</div></div>';
  }
  function focusOn(id) {
    var m = markers[id]; if (!m || !map) return;
    map.flyTo(m.getLatLng(), Math.max(map.getZoom(), 11), { duration: .6 });
    setTimeout(function () { if (markers[id]) markers[id].openPopup(); }, 700);
  }
  function render() {
    if (!root) return;
    var have = RES.filter(function (r) { return resData[r.id]; }), spill = have.filter(function (r) { return resState(r).key === 'spill'; });
    var sHave = STA.filter(function (s) { return staData[s.code]; }), over = sHave.filter(function (s) { return staData[s.code].last.v >= s.a1; });
    q('s1').textContent = have.length || '—'; q('s1s').textContent = '/ ' + RES.filter(function (r) { return !r.nopctt; }).length + ' hồ';
    q('s2').textContent = have.length ? spill.length : '—'; q('s2s').textContent = spill.length ? spill.map(function (r) { return r.name; }).slice(0, 3).join(', ') + (spill.length > 3 ? '…' : '') : 'hồ';
    q('s3').textContent = sHave.length || '—'; q('s3s').textContent = sHave.length ? (over.length ? over.length + ' trạm trên BĐ I' : 'đều dưới BĐ I') : '';
    if (!loading) setMsg(have.length || sHave.length ? '' : 'Chưa lấy được số liệu. Trang sẽ thử lại sau ít phút.');
    draw(); renderList();
    if (map && !fitted) {
      fitted = true;
      var pts = RES.filter(function (r) { return r.dam; }).map(function (r) { return r.dam; }).concat(STA.map(function (s) { return s.pos; }));
      map.fitBounds(window.L.latLngBounds(pts).pad(0.05));
    }
  }

  function stickyH() { var e = document.querySelector('.site-tablist'); while (e && e !== document.body) { var p = getComputedStyle(e).position; if (p === 'sticky' || p === 'fixed') return e.offsetHeight; e = e.parentElement; } return 0; }
  function fitHeight() {
    var mapEl = root && root.querySelector('.rm-map'); if (!mapEl || !mapEl.offsetParent) return;
    var top = mapEl.getBoundingClientRect().top - root.getBoundingClientRect().top + stickyH() + 18;
    var h = Math.round(window.innerHeight - top - 12); if (window.innerWidth <= 700) h = Math.min(h, Math.round(window.innerHeight * 0.68));
    root.style.setProperty('--rm-h', Math.max(360, Math.min(h, 1100)) + 'px'); if (map) map.invalidateSize();
  }
  function showTab(setHash) {
    var view = document.getElementById(VIEW_ID); if (!view) return;
    var views = document.querySelectorAll('.site-view'); for (var i = 0; i < views.length; i++) views[i].hidden = views[i] !== view;
    var tabs = document.querySelectorAll('.site-tab'); for (var j = 0; j < tabs.length; j++) { var on = tabs[j].id === TAB_ID; tabs[j].setAttribute('aria-selected', String(on)); tabs[j].tabIndex = on ? 0 : -1; }
    if (setHash && location.hash !== HASH) { try { history.replaceState(null, '', HASH); } catch (_) { location.hash = HASH; } }
    var me = document.getElementById(TAB_ID), bar = me && me.parentNode; if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = me.offsetLeft - bar.offsetLeft - 12;
    fitHeight();
    var y = view.getBoundingClientRect().top + window.pageYOffset - stickyH() - 6; if (Math.abs(window.pageYOffset - y) > 4) window.scrollTo({ top: Math.max(0, y) });
    ensureMap().then(function () { fitHeight(); refresh(false); });
  }
  function boot() {
    if (!mount()) return;
    window.addEventListener('hashchange', function () { if (location.hash === HASH) showTab(false); });
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(fitHeight, 150); });
    if (location.hash === HASH) setTimeout(function () { showTab(false); }, 150);
    setInterval(function () { var v = document.getElementById(VIEW_ID); if (!document.hidden && v && !v.hidden) refresh(true); }, 10 * 60000);
    window.HydroMap = { show: showTab, reload: function () { return refresh(true); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
