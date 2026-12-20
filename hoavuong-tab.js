/* hoavuong-tab.js — Tab "Hồ A Vương" cho pctt.avuonghydro.com (v1.0 · 12/2026)
 *
 * Ảnh toàn cảnh công trình Thủy điện A Vương, gắn số liệu vận hành trực tiếp:
 * mực nước hồ, lưu lượng về hồ, xả qua tràn, qua nhà máy, tổng xả về hạ du,
 * dung tích (nội suy theo đường đặc tính lòng hồ), biểu đồ 24 giờ, thước mực nước.
 * - Số liệu: Ban Chỉ huy PCTT Đà Nẵng, qua API Vercel /api/qt1865-compliance?mode=pctt-hydro (cập nhật theo giờ).
 * - Link: #hoavuong
 * - Ảnh: img/hoavuong-toancanh-2400.jpg (máy tính), img/hoavuong-toancanh-1280.jpg (điện thoại).
 */
(function () {
  'use strict';

  var CFG = {
    api: 'https://av-monitor-reservoir.vercel.app/api/qt1865-compliance',
    id: 1,
    refreshMs: 5 * 60000,
    img: 'img/hoavuong-toancanh-2400.jpg',
    imgSm: 'img/hoavuong-toancanh-1280.jpg',
    cameras: 'cameras.json', camPlant: 'A Vương', camRefreshMs: 60000
  };
  // Thông số kỹ thuật hồ A Vương (theo số liệu kỹ thuật dùng trong trang)
  var R = {
    mnc: 340.0, mndbt: 380.0, crest: 363.0, damTop: 383.4,
    wTotal: 343.55, wActive: 266.48, wDead: 77.07,
    bays: 3, gate: '14 × 17,5 m', qTurbine: 78.4, mw: 210, units: 2, basin: 682, qMean: 39.8,
    curve: [[306, 0, 0], [310, 0.31, 0.66], [320, 1.89, 11.96], [330, 3.3, 38.9], [340, 4.34, 77.07], [345, 4.89, 100.13],
      [350, 5.47, 126.01], [355, 6.02, 154.73], [360, 6.61, 186.29], [365, 7.24, 220.9], [370, 7.89, 258.72],
      [375, 8.48, 299.63], [380, 9.09, 343.55], [385, 9.75, 390.64], [390, 10.4, 441.01]]
  };
  var TAB_ID = 'tabHoAVuong', VIEW_ID = 'view-hoavuong', HASH = '#hoavuong';
  var ICON = '<svg class="hv-ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 12.5c1.2 0 1.2-.9 2.4-.9s1.2.9 2.4.9 1.2-.9 2.4-.9 1.2.9 2.4.9 1.2-.9 2.4-.9M2.5 9.5 6 4l2.2 3L10 5l3.5 4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- Tiện ích ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { var n = Number(v); return v === null || v === undefined || v === '' || !isFinite(n) ? null : n; }
  function fm(v, d) { if (v == null || !isFinite(v)) return '—'; d = d == null ? 2 : d; return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function fq(v) { if (v == null) return '—'; return fm(v, Math.abs(v) < 100 ? 1 : 0); }
  function toMs(t) { var x = Date.parse(t); return isFinite(x) ? x : null; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fTime(ms) { if (!ms) return '—'; var d = new Date(ms + 7 * 3600000); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' ' + pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear(); }
  function fHour(ms) { var d = new Date(ms + 7 * 3600000); return pad(d.getUTCHours()) + 'h'; }
  function interp(z, col) {
    var c = R.curve; if (z == null) return null;
    if (z <= c[0][0]) return c[0][col];
    for (var i = 1; i < c.length; i++) if (z <= c[i][0]) { var a = c[i - 1], b = c[i]; return a[col] + (b[col] - a[col]) * (z - a[0]) / (b[0] - a[0]); }
    return c[c.length - 1][col];
  }
  function getJSON(url, ms) {
    var ctrl = window.AbortController ? new AbortController() : null, t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 20000) : 0;
    return fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined }).then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ---------- Số liệu ---------- */
  var series = [], latest = null, loading = false, lastErr = null;
  function load() {
    if (loading) return Promise.resolve();
    loading = true;
    var end = new Date(), start = new Date(end.getTime() - 27 * 3600000);
    var u = CFG.api + '?mode=pctt-hydro&ids=' + CFG.id + '&start=' + encodeURIComponent(start.toISOString()) + '&end=' + encodeURIComponent(end.toISOString());
    return getJSON(u, 25000).then(function (j) {
      var rows = (j && j.data ? j.data.slice() : []); if (j && j.latest) rows.push(j.latest);
      var seen = {}, out = [];
      rows.forEach(function (row) {
        var ms = toMs(row.time); if (!ms || seen[ms]) return;
        var r = (row.reservoirs || []).filter(function (x) { return Number(x.id) === CFG.id; })[0];
        if (!r || num(r.waterLevel) == null) return;
        seen[ms] = 1;
        out.push({ ms: ms, level: num(r.waterLevel), inflow: num(r.inflow), turbine: num(r.turbineFlow), spill: num(r.spillwayFlow) });
      });
      out.sort(function (a, b) { return a.ms - b.ms; });
      if (!out.length) throw new Error('Chưa có số liệu A Vương trong 24 giờ qua');
      series = out; latest = out[out.length - 1]; lastErr = null;
      lsSet('hv_cache_v1', { at: Date.now(), series: series });
    }).catch(function (e) {
      lastErr = e.message || String(e);
      if (!series.length) { var c = lsGet('hv_cache_v1'); if (c && c.series && c.series.length) { series = c.series; latest = series[series.length - 1]; } }
    }).then(function () { loading = false; render(); });
  }
  function ago(hours) {
    if (!latest) return null; var target = latest.ms - hours * 3600000, best = null, bd = 1e15;
    series.forEach(function (p) { var d = Math.abs(p.ms - target); if (d < bd) { bd = d; best = p; } });
    return best && bd <= 3 * 3600000 && best !== latest ? best : null;
  }

  /* ---------- Giao diện ---------- */
  var CSS = [
    '#' + VIEW_ID + '{margin-top:8px}',
    '.hv-wrap{position:relative;border:1px solid #2e5570;border-radius:18px;padding:10px;background:linear-gradient(150deg,#123751,#0b253c);box-shadow:0 16px 40px rgba(0,0,0,.28);color:#effaff;box-sizing:border-box;max-width:100%}',
    '.hv-ico{width:1.05em;height:1.05em;vertical-align:-.15em;margin-right:6px}',
    '.hv-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}',
    '.hv-bar h2{margin:0;font-size:17px;letter-spacing:-.02em;white-space:nowrap}',
    '.hv-kick{font-size:10px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#75c6ff;white-space:nowrap}',
    '.hv-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:850;border:1px solid #2d6b4c;background:#0f3a2a;color:#bff3d6;white-space:nowrap}',
    '.hv-chip:before{content:"";width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 0 0 rgba(52,211,153,.6);animation:hvp 2s infinite}',
    '.hv-chip.spill{border-color:#a14a16;background:#3d1f0c;color:#ffd3b0}.hv-chip.spill:before{background:#fb923c;box-shadow:0 0 0 0 rgba(251,146,60,.6)}',
    '.hv-chip.off{border-color:#5a6b78;background:#1d2d3a;color:#c9d6df}.hv-chip.off:before{background:#94a3b8;animation:none}',
    '@keyframes hvp{0%{box-shadow:0 0 0 0 rgba(52,211,153,.55)}70%{box-shadow:0 0 0 8px rgba(52,211,153,0)}100%{box-shadow:0 0 0 0 rgba(52,211,153,0)}}',
    '.hv-upd{font-size:12.5px;color:#a9c8dc;white-space:nowrap}',
    '.hv-btn{margin-left:auto;border:1px solid #3a6f94;background:#0b2941;color:#d8efff;border-radius:10px;padding:6px 12px;font:inherit;font-size:13px;font-weight:850;cursor:pointer;white-space:nowrap}.hv-btn:hover{background:#123a5a}',
    // Ảnh toàn cảnh + thẻ số liệu
    '.hv-hero{position:relative;margin:0;border-radius:14px;overflow:hidden;background:#0b253c;container-type:inline-size}',
    '.hv-hero img{display:block;width:100%;height:auto}',
    '.hv-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,20,34,.18),rgba(4,20,34,0) 28%,rgba(4,20,34,0) 78%,rgba(4,20,34,.22));pointer-events:none}',
    '.hv-pin{position:absolute;z-index:2;display:flex;align-items:center;gap:.7cqw;padding:.55cqw .9cqw .55cqw .6cqw;border-radius:1.1cqw;background:rgba(255,255,255,.80);-webkit-backdrop-filter:blur(10px) saturate(1.4);backdrop-filter:blur(10px) saturate(1.4);border:1px solid rgba(255,255,255,.9);box-shadow:0 .5cqw 1.6cqw rgba(4,25,45,.35);color:#0b2a44;min-width:12cqw;transition:transform .2s}',
    '.hv-pin:hover{transform:translateY(-2px)}',
    '.hv-pin .ic{flex:none;width:2.5cqw;height:2.5cqw;border-radius:.8cqw;display:grid;place-items:center;color:#fff;font-size:1.3cqw;font-weight:900}',
    '.hv-pin .ic svg{width:1.5cqw;height:1.5cqw}',
    '.hv-pin .k{display:flex;align-items:center;gap:.4cqw;font-size:.82cqw;font-weight:850;color:#2d5876;white-space:nowrap;line-height:1.2}',
    '.hv-pin .k i{width:.55cqw;height:.55cqw;border-radius:50%;background:#22c55e;flex:none}',
    '.hv-pin .v{font-size:1.75cqw;font-weight:900;letter-spacing:-.02em;line-height:1.1;color:#062b4f;white-space:nowrap}',
    '.hv-pin .v small{font-size:.85cqw;font-weight:850;color:#2d6fa8;margin-left:.25cqw}',
    '.hv-pin .s{font-size:.78cqw;color:#40637d;white-space:nowrap;line-height:1.25;margin-top:.1cqw}',
    '.hv-pin .s b{color:#0b2a44}.hv-pin .s .up{color:#c2410c}.hv-pin .s .dn{color:#15803d}',
    '.hv-pin.warn{background:rgba(255,244,232,.88);border-color:#ffd3a8}.hv-pin.warn .v{color:#9a3412}',
    '.hv-pin:before{content:"";position:absolute;width:.7cqw;height:.7cqw;border-radius:50%;background:#fff;border:.25cqw solid #1d6fd8;box-shadow:0 0 0 .35cqw rgba(29,111,216,.25)}',
    '.hv-pin.p-lake:before{left:50%;bottom:-2.2cqw;margin-left:-.35cqw}',
    '.hv-pin.p-in:before{left:-1.6cqw;top:50%;margin-top:-.35cqw}',
    '.hv-pin.p-spill:before{left:-1.6cqw;top:40%}',
    '.hv-pin.p-plant:before{right:-1.6cqw;top:50%;margin-top:-.35cqw}',
    '.hv-pin.p-down:before{right:-1.6cqw;top:50%;margin-top:-.35cqw}',
    '.hv-cap{position:absolute;z-index:2;left:1cqw;bottom:.9cqw;font-size:.85cqw;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7);background:rgba(4,20,34,.35);padding:.25cqw .6cqw;border-radius:.5cqw}',
    // Thẻ dưới ảnh
    '.hv-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:10px}',
    '.hv-kpi{border:1px solid #284b65;background:#0b2941;border-radius:14px;padding:11px 13px;min-width:0}',
    '.hv-kpi .k{font-size:10.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#8fb6cf}',
    '.hv-kpi .v{font-size:22px;font-weight:900;letter-spacing:-.02em;margin-top:3px;color:#fff}.hv-kpi .v small{font-size:12px;color:#9fc4dc;margin-left:3px}',
    '.hv-kpi .s{font-size:12px;color:#8fb0c4;margin-top:2px}',
    '.hv-meter{height:7px;border-radius:9px;background:#183b57;margin-top:8px;overflow:hidden}.hv-meter i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#1dade9,#2f6fe6)}',
    '.hv-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:10px;margin-top:10px}',
    '.hv-card{border:1px solid #284b65;background:#0b2941;border-radius:14px;padding:12px 14px;min-width:0}',
    '.hv-card h3{margin:0 0 8px;font-size:14px;letter-spacing:-.01em;display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.hv-card h3 span{font-size:11.5px;font-weight:700;color:#8fb0c4}',
    '.hv-chart svg{display:block;width:100%;height:auto}',
    '.hv-lg{display:flex;flex-wrap:wrap;gap:12px;font-size:11.5px;color:#a9c8dc;margin-top:6px}.hv-lg i{display:inline-block;width:12px;height:4px;border-radius:3px;margin-right:5px;vertical-align:middle}',
    '.hv-gauge{display:grid;grid-template-columns:88px 1fr;gap:12px;align-items:stretch}',
    '.hv-gauge svg{width:100%;height:240px}',
    '.hv-glist{display:grid;gap:6px;align-content:start;font-size:12.5px}',
    '.hv-glist div{display:flex;justify-content:space-between;gap:8px;border-bottom:1px dashed #23445e;padding-bottom:5px}.hv-glist b{color:#fff}',
    '.hv-specs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 14px;margin-top:10px}',
    '.hv-specs div{border:1px solid #23445e;border-radius:12px;padding:9px 11px;background:#0a2438}.hv-specs span{display:block;font-size:11px;color:#8fb0c4}.hv-specs b{font-size:14.5px;color:#fff}',
    '.hv-foot{margin-top:10px;font-size:12px;color:#8fb0c4;line-height:1.55;padding:0 4px}.hv-foot a{color:#8fd0ff}',
    '.hv-cams{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}',
    '.hv-cam{position:relative;border:1px solid #284b65;border-radius:12px;overflow:hidden;background:#06192a;cursor:zoom-in}',
    '.hv-cam .im{position:relative;aspect-ratio:16/9;background:#0a2236}.hv-cam img{width:100%;height:100%;object-fit:cover;display:block}',
    '.hv-cam .ph{position:absolute;inset:0;display:grid;place-items:center;font-size:12.5px;color:#8fb0c4;text-align:center;padding:10px}',
    '.hv-cam .live{position:absolute;left:8px;top:8px;background:rgba(220,38,38,.92);color:#fff;font-size:10.5px;font-weight:900;letter-spacing:.06em;border-radius:6px;padding:2px 7px}',
    '.hv-cam .cap{padding:7px 10px;font-size:12.5px;display:flex;justify-content:space-between;gap:8px}.hv-cam .cap b{color:#fff}.hv-cam .cap span{color:#8fb0c4;font-size:11.5px;white-space:nowrap}',
    '.hv-lb{position:fixed;inset:0;z-index:9999;background:rgba(2,10,18,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px}',
    '.hv-lb img{max-width:100%;max-height:82vh;border-radius:10px}.hv-lb .t{color:#fff;font-size:14px;margin-top:10px;text-align:center}.hv-lb button{position:absolute;right:16px;top:12px;border:0;background:#fff;color:#0b2a44;border-radius:50%;width:38px;height:38px;font-size:20px;font-weight:900;cursor:pointer}',
    '.hv-list{display:none}',
    '.hv-err{margin-top:8px;font-size:12.5px;color:#ffd7a8}',
    '@media(max-width:1000px){.hv-grid{grid-template-columns:1fr}.hv-specs{grid-template-columns:repeat(2,minmax(0,1fr))}.hv-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    // Điện thoại: thẻ chuyển xuống dưới ảnh
    '@media(max-width:760px){.hv-wrap{padding:8px;border-radius:14px}.hv-pin,.hv-cap{display:none}.hv-kick{display:none}',
    '.hv-list{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}',
    '.hv-li{border:1px solid #284b65;background:#0b2941;border-radius:12px;padding:9px 11px}.hv-li.warn{border-color:#a14a16;background:#2d1709}',
    '.hv-li .k{font-size:11px;font-weight:850;color:#8fb6cf}.hv-li .v{font-size:19px;font-weight:900;color:#fff;margin-top:2px}.hv-li .v small{font-size:11px;color:#9fc4dc;margin-left:3px}.hv-li .s{font-size:11.5px;color:#8fb0c4}',
    '.hv-li.big{grid-column:span 2}.hv-kpi .v{font-size:19px}.hv-btn{padding:5px 10px}}'
  ].join('\n');

  var root;
  var IC = {
    lake: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 6c1.3 0 1.3-1 2.6-1s1.3 1 2.6 1 1.3-1 2.6-1 1.3 1 2.6 1 1.3-1 2.6-1M1.5 10.5c1.3 0 1.3-1 2.6-1s1.3 1 2.6 1 1.3-1 2.6-1 1.3 1 2.6 1 1.3-1 2.6-1"/></svg>',
    down: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v10M3.5 8.5 8 13l4.5-4.5"/></svg>',
    gate: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 3h12M3.5 3v10M12.5 3v10M6 3v6.5M10 3v6.5M5 12.5c1 0 1-.8 2-.8s1 .8 2 .8 1-.8 2-.8"/></svg>',
    bolt: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M9.2 1.5 3.5 9h3.7l-1 5.5L12.5 7H8.7z"/></svg>',
    river: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8h9M8.5 4.5 12 8l-3.5 3.5"/></svg>'
  };

  function mount() {
    var tablist = document.querySelector('.site-tablist');
    var firstView = document.querySelector('.site-view');
    if (!tablist || !firstView || document.getElementById(TAB_ID)) return false;
    var st = document.createElement('style'); st.id = 'hv-style'; st.textContent = CSS; document.head.appendChild(st);
    var btn = document.createElement('button');
    btn.className = 'site-tab'; btn.type = 'button'; btn.id = TAB_ID;
    btn.setAttribute('role', 'tab'); btn.setAttribute('aria-controls', VIEW_ID); btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1; btn.dataset.view = 'hoavuong';
    btn.innerHTML = ICON + 'Hồ A Vương';
    var after = document.getElementById('tabOverview');
    if (after && after.parentNode === tablist) tablist.insertBefore(btn, after.nextSibling); else tablist.appendChild(btn);
    var view = document.createElement('section');
    view.className = 'site-view'; view.id = VIEW_ID; view.setAttribute('role', 'tabpanel'); view.setAttribute('aria-labelledby', TAB_ID); view.hidden = true;
    root = document.createElement('div'); root.className = 'hv-wrap';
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
    tablist.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.site-tab') : null;
      if (b && b !== btn && isOurHash()) { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { } }
    });
    return true;
  }
  function isOurHash() { return location.hash === HASH; }

  function pin(cls, pos, icon, color, k, id) {
    return '<div class="hv-pin ' + cls + '" style="' + pos + '" data-p="' + id + '"><span class="ic" style="background:' + color + '">' + icon + '</span>' +
      '<div><div class="k"><i></i>' + k + '</div><div class="v" data-v="' + id + '">—</div><div class="s" data-s="' + id + '"></div></div></div>';
  }
  function buildUI() {
    root.innerHTML =
      '<div class="hv-bar"><h2>' + ICON + 'Hồ chứa Thủy điện A Vương</h2><span class="hv-kick">Thượng nguồn sông Vu Gia</span>' +
      '<span class="hv-chip off" data-k="chip">Đang tải…</span><span class="hv-upd" data-k="upd"></span>' +
      '<button type="button" class="hv-btn" data-act="reload">↻ Cập nhật</button></div>' +
      '<figure class="hv-hero">' +
      '<img src="' + CFG.img + '" srcset="' + CFG.imgSm + ' 1280w, ' + CFG.img + ' 2400w" sizes="(max-width: 760px) 100vw, 1400px" width="2400" height="1535" alt="Toàn cảnh công trình Thủy điện A Vương: hồ chứa, đập dâng – tràn, tuyến ống áp lực, nhà máy và trạm cắt 220 kV bên sông Bung" decoding="async">' +
      pin('p-lake', 'left:17%;top:13%', IC.lake, '#1d6fd8', 'Mực nước hồ (thượng lưu)', 'level') +
      pin('p-in', 'left:63%;top:21%', IC.down, '#0891b2', 'Lưu lượng về hồ', 'inflow') +
      pin('p-spill', 'left:23.6%;top:49%', IC.gate, '#ea580c', 'Xả qua tràn', 'spill') +
      pin('p-plant', 'left:51%;top:68.5%', IC.bolt, '#7c3aed', 'Qua nhà máy (phát điện)', 'turbine') +
      pin('p-down', 'left:25.5%;top:86.5%', IC.river, '#0f766e', 'Tổng xả về hạ du', 'out') +
      '<figcaption class="hv-cap">Ảnh: Công ty CP Thủy điện A Vương · Số liệu gắn trên ảnh tự cập nhật</figcaption>' +
      '</figure>' +
      '<div class="hv-list" data-k="list"></div>' +
      '<div class="hv-err" data-k="err" hidden></div>' +
      '<div class="hv-kpis">' +
      '<div class="hv-kpi"><div class="k">Dung tích hiện tại</div><div class="v" data-k="w">—</div><div class="s" data-k="ws"></div><div class="hv-meter"><i data-k="wm" style="width:0"></i></div></div>' +
      '<div class="hv-kpi"><div class="k">Dung tích hữu ích đã tích</div><div class="v" data-k="wa">—</div><div class="s" data-k="was"></div><div class="hv-meter"><i data-k="wam" style="width:0"></i></div></div>' +
      '<div class="hv-kpi"><div class="k">Còn trống đến MNDBT</div><div class="v" data-k="wf">—</div><div class="s" data-k="wfs"></div></div>' +
      '<div class="hv-kpi"><div class="k">Diện tích mặt hồ</div><div class="v" data-k="area">—</div><div class="s" data-k="areas"></div></div>' +
      '</div>' +
      '<div class="hv-grid">' +
      '<div class="hv-card hv-chart"><h3>Diễn biến 24 giờ qua <span data-k="chr"></span></h3><div data-k="chart"></div>' +
      '<div class="hv-lg"><span><i style="background:#ffd166"></i>Mực nước hồ (m, trục trái)</span><span><i style="background:#38bdf8"></i>Lưu lượng về hồ (m³/s)</span><span><i style="background:#a78bfa"></i>Tổng xả về hạ du (m³/s)</span></div></div>' +
      '<div class="hv-card"><h3>Thước mực nước <span>so với các mốc thiết kế</span></h3><div class="hv-gauge"><div data-k="gauge"></div><div class="hv-glist" data-k="glist"></div></div></div>' +
      '</div>' +
      '<div class="hv-card" style="margin-top:10px" data-k="camcard" hidden><h3>Camera trực tiếp <span data-k="camupd">Ảnh tự làm mới mỗi phút</span></h3><div class="hv-cams" data-k="cams"></div>' +
      '<div class="hv-foot" style="padding:6px 0 0">Ảnh từ hệ thống camera giám sát vận hành công trình thủy điện. Bấm vào ảnh để xem lớn.</div></div>' +
      '<div class="hv-card" style="margin-top:10px"><h3>Thông số chính của công trình</h3><div class="hv-specs">' +
      spec('Công suất lắp máy', '2 × 105 MW') + spec('Diện tích lưu vực', fm(R.basin, 0) + ' km²') + spec('Lưu lượng TB nhiều năm', fm(R.qMean, 1) + ' m³/s') + spec('Lưu lượng lớn nhất qua nhà máy', fm(R.qTurbine, 1) + ' m³/s') +
      spec('Mực nước dâng bình thường', fm(R.mndbt, 1) + ' m') + spec('Mực nước chết', fm(R.mnc, 1) + ' m') + spec('Dung tích toàn bộ', fm(R.wTotal, 2) + ' triệu m³') + spec('Dung tích hữu ích', fm(R.wActive, 2) + ' triệu m³') +
      spec('Tràn xả lũ', R.bays + ' cửa van ' + R.gate) + spec('Cao trình ngưỡng tràn', fm(R.crest, 1) + ' m') + spec('Cao trình đỉnh đập', fm(R.damTop, 1) + ' m') + spec('Vận hành phát điện', '10/2008') +
      '</div></div>' +
      '<div class="hv-foot">Số liệu vận hành (mực nước hồ, lưu lượng về hồ, lưu lượng qua nhà máy, xả qua tràn) lấy từ hệ thống của Ban Chỉ huy PCTT Đà Nẵng (<a href="https://pctt.danang.gov.vn/" target="_blank" rel="noopener">pctt.danang.gov.vn</a>), cập nhật theo giờ; trang tự làm mới mỗi 5 phút. ' +
      'Dung tích và diện tích mặt hồ được nội suy từ đường đặc tính lòng hồ. Tổng xả về hạ du = lưu lượng qua nhà máy + xả qua tràn. Khi có thông báo xả lũ, người dân theo dõi tab <b>An toàn hạ du</b> và hướng dẫn của chính quyền địa phương.</div>';
    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="reload"]')) { load(); refreshCams(); return; }
      var c = e.target.closest('.hv-cam'); if (c) openCam(c.dataset.id);
    });
    root.addEventListener('keydown', function (e) { var c = e.target.closest && e.target.closest('.hv-cam'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCam(c.dataset.id); } });
  }
  function spec(k, v) { return '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>'; }
  function q(k) { return root.querySelector('[data-k="' + k + '"]'); }
  function setPin(id, v, s, warn) {
    var a = root.querySelector('[data-v="' + id + '"]'), b = root.querySelector('[data-s="' + id + '"]'), p = root.querySelector('[data-p="' + id + '"]');
    if (a) a.innerHTML = v; if (b) b.innerHTML = s || ''; if (p) p.classList.toggle('warn', !!warn);
  }
  function trend(cur, old, unit, d) {
    if (cur == null || old == null) return '';
    var x = cur - old, cls = x > 0.004 ? 'up' : x < -0.004 ? 'dn' : '';
    return '<span class="' + cls + '">' + (x > 0.004 ? '▲ +' : x < -0.004 ? '▼ ' : '● ') + fm(x, d) + ' ' + unit + '</span> so với 24 giờ trước';
  }

  function render() {
    if (!root) return;
    var err = q('err');
    if (!latest) {
      q('chip').className = 'hv-chip off'; q('chip').textContent = lastErr ? 'Chưa lấy được số liệu' : 'Đang tải…';
      err.hidden = !lastErr; err.textContent = lastErr ? 'Chưa lấy được số liệu vận hành hồ A Vương. Trang sẽ thử lại sau ít phút.' : '';
      return;
    }
    err.hidden = !lastErr; err.textContent = lastErr ? 'Không cập nhật được số liệu mới, đang hiển thị số liệu lúc ' + fTime(latest.ms) + '.' : '';
    var L = latest, out = (L.turbine || 0) + (L.spill || 0), spilling = (L.spill || 0) > 0;
    var old = ago(24);
    var stale = Date.now() - L.ms > 3 * 3600000;
    var chip = q('chip');
    chip.className = 'hv-chip' + (spilling ? ' spill' : stale ? ' off' : '');
    chip.textContent = spilling ? 'Đang xả qua tràn ' + fq(L.spill) + ' m³/s' : 'Không xả qua tràn';
    q('upd').textContent = 'Số liệu lúc ' + fTime(L.ms) + (stale ? ' (chưa có số liệu mới)' : '');

    var w = interp(L.level, 2), area = interp(L.level, 1);
    var wa = Math.max(0, w - R.wDead), pa = wa / R.wActive * 100, wf = Math.max(0, R.wTotal - w);
    var dz = L.level - R.mndbt;
    setPin('level', fm(L.level, 2) + '<small>m</small>', (dz < 0 ? 'Thấp hơn MNDBT ' : 'Cao hơn MNDBT ') + '<b>' + fm(Math.abs(dz), 2) + ' m</b><br>' + trend(L.level, old && old.level, 'm', 2));
    setPin('inflow', fq(L.inflow) + '<small>m³/s</small>', 'Trung bình nhiều năm ' + fm(R.qMean, 1) + ' m³/s');
    setPin('spill', fq(L.spill) + '<small>m³/s</small>', spilling ? '<b>Đang xả lũ qua ' + R.bays + ' cửa van</b>' : 'Các cửa van tràn đang đóng', spilling);
    setPin('turbine', fq(L.turbine) + '<small>m³/s</small>', (L.turbine > 0 ? 'Đang phát điện' : 'Tổ máy đang dừng') + ' · tối đa ' + fm(R.qTurbine, 1) + ' m³/s');
    setPin('out', fq(out) + '<small>m³/s</small>', 'Xuống sông Bung · về hạ du Vu Gia', spilling);

    q('w').innerHTML = fm(w, 1) + '<small>triệu m³</small>'; q('ws').textContent = fm(w / R.wTotal * 100, 1) + '% dung tích toàn bộ (' + fm(R.wTotal, 2) + ' triệu m³)'; q('wm').style.width = Math.min(100, w / R.wTotal * 100) + '%';
    q('wa').innerHTML = fm(pa, 1) + '<small>%</small>'; q('was').textContent = fm(wa, 1) + ' / ' + fm(R.wActive, 2) + ' triệu m³ hữu ích'; q('wam').style.width = Math.min(100, pa) + '%';
    q('wf').innerHTML = fm(wf, 1) + '<small>triệu m³</small>'; q('wfs').textContent = 'Mực nước còn cách MNDBT ' + fm(Math.max(0, -dz), 2) + ' m';
    q('area').innerHTML = fm(area, 2) + '<small>km²</small>'; q('areas').textContent = 'Ở mực nước ' + fm(L.level, 2) + ' m (MNDBT: ' + fm(R.curve[12][1], 2) + ' km²)';

    q('list').innerHTML =
      li('Mực nước hồ', fm(L.level, 2), 'm', (dz < 0 ? 'Thấp hơn' : 'Cao hơn') + ' MNDBT ' + fm(Math.abs(dz), 2) + ' m', false, true) +
      li('Lưu lượng về hồ', fq(L.inflow), 'm³/s', '') + li('Xả qua tràn', fq(L.spill), 'm³/s', spilling ? 'Đang xả lũ' : 'Cửa van đóng', spilling) +
      li('Qua nhà máy', fq(L.turbine), 'm³/s', L.turbine > 0 ? 'Đang phát điện' : 'Tổ máy dừng') + li('Tổng xả về hạ du', fq(out), 'm³/s', 'Xuống sông Bung', spilling);
    renderChart(); renderGauge(L.level);
  }
  function li(k, v, u, s, warn, big) { return '<div class="hv-li' + (warn ? ' warn' : '') + (big ? ' big' : '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + v + '<small>' + u + '</small></div>' + (s ? '<div class="s">' + esc(s) + '</div>' : '') + '</div>'; }

  function renderChart() {
    var pts = series.filter(function (p) { return p.ms >= latest.ms - 24 * 3600000; });
    var box = q('chart'); if (pts.length < 2) { box.innerHTML = '<div style="font-size:12.5px;color:#8fb0c4">Chưa đủ số liệu để vẽ biểu đồ.</div>'; return; }
    q('chr').textContent = fTime(pts[0].ms).slice(0, 5) + ' → ' + fTime(pts[pts.length - 1].ms).slice(0, 5);
    var W = 640, H = 230, l = 44, r = 44, t = 12, b = 26, iw = W - l - r, ih = H - t - b;
    var t0 = pts[0].ms, t1 = pts[pts.length - 1].ms, X = function (ms) { return l + (ms - t0) / Math.max(1, t1 - t0) * iw; };
    var zs = pts.map(function (p) { return p.level; }), zmin = Math.min.apply(null, zs), zmax = Math.max.apply(null, zs);
    var pad = Math.max(0.05, (zmax - zmin) * 0.25); zmin -= pad; zmax += pad;
    var qs = []; pts.forEach(function (p) { qs.push(p.inflow || 0, (p.turbine || 0) + (p.spill || 0)); });
    var qmax = Math.max(10, Math.max.apply(null, qs) * 1.15);
    var YZ = function (z) { return t + (1 - (z - zmin) / (zmax - zmin)) * ih; }, YQ = function (v) { return t + (1 - v / qmax) * ih; };
    var g = '';
    for (var i = 0; i <= 4; i++) { var y = t + ih * i / 4; g += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y + '" y2="' + y + '" stroke="#1f4260" stroke-width="1"/>' +
      '<text x="' + (l - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10.5" fill="#ffd166">' + fm(zmax - (zmax - zmin) * i / 4, 2) + '</text>' +
      '<text x="' + (W - r + 6) + '" y="' + (y + 4) + '" font-size="10.5" fill="#7dd3fc">' + fm(qmax - qmax * i / 4, 0) + '</text>'; }
    var step = Math.max(1, Math.ceil(pts.length / 8));
    pts.forEach(function (p, k) { if (k % step === 0 || k === pts.length - 1) g += '<text x="' + X(p.ms) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10.5" fill="#8fb0c4">' + fHour(p.ms) + '</text>'; });
    var line = function (f, c, w, dash) { return '<polyline fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' points="' + pts.map(function (p) { return X(p.ms).toFixed(1) + ',' + f(p).toFixed(1); }).join(' ') + '"/>'; };
    var areaZ = 'M' + X(t0) + ',' + (t + ih) + ' ' + pts.map(function (p) { return 'L' + X(p.ms).toFixed(1) + ',' + YZ(p.level).toFixed(1); }).join(' ') + ' L' + X(t1) + ',' + (t + ih) + 'Z';
    var lp = pts[pts.length - 1];
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ mực nước và lưu lượng hồ A Vương 24 giờ qua">' +
      '<defs><linearGradient id="hvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd166" stop-opacity=".28"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></linearGradient></defs>' + g +
      '<path d="' + areaZ + '" fill="url(#hvg)"/>' +
      line(function (p) { return YQ(p.inflow || 0); }, '#38bdf8', 2) +
      line(function (p) { return YQ((p.turbine || 0) + (p.spill || 0)); }, '#a78bfa', 2, '5 4') +
      line(function (p) { return YZ(p.level); }, '#ffd166', 2.6) +
      '<circle cx="' + X(lp.ms) + '" cy="' + YZ(lp.level) + '" r="4.5" fill="#ffd166" stroke="#0b2941" stroke-width="2"/>' +
      '</svg>';
  }
  function renderGauge(z) {
    var lo = 335, hi = 386, H = 240, top = 10, bot = 10, ih = H - top - bot;
    var Y = function (v) { return top + (1 - (v - lo) / (hi - lo)) * ih; };
    var marks = [[R.damTop, 'Đỉnh đập', '#cbd5e1'], [R.mndbt, 'MNDBT', '#60a5fa'], [R.crest, 'Ngưỡng tràn', '#f59e0b'], [R.mnc, 'MNC', '#f87171']];
    var zc = Math.max(lo, Math.min(hi, z));
    var s = '<svg viewBox="0 0 88 ' + H + '" aria-hidden="true">' +
      '<rect x="22" y="' + top + '" width="30" height="' + ih + '" rx="8" fill="#0a2236" stroke="#2e5570"/>' +
      '<rect x="23" y="' + Y(zc) + '" width="28" height="' + (top + ih - Y(zc) - 1) + '" rx="7" fill="url(#hvw)"/>' +
      '<defs><linearGradient id="hvw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#1e40af"/></linearGradient></defs>';
    marks.forEach(function (m) { s += '<line x1="16" x2="58" y1="' + Y(m[0]) + '" y2="' + Y(m[0]) + '" stroke="' + m[2] + '" stroke-width="1.5" stroke-dasharray="3 2"/><text x="62" y="' + (Y(m[0]) + 3.5) + '" font-size="9.5" fill="' + m[2] + '">' + fm(m[0], 0) + '</text>'; });
    s += '<path d="M8 ' + (Y(zc) - 5) + ' L16 ' + Y(zc) + ' L8 ' + (Y(zc) + 5) + 'Z" fill="#ffd166"/></svg>';
    q('gauge').innerHTML = s;
    q('glist').innerHTML =
      '<div><span>Mực nước hiện tại</span><b style="color:#ffd166">' + fm(z, 2) + ' m</b></div>' +
      marks.map(function (m) { var d = z - m[0]; return '<div><span style="color:' + m[2] + '">' + m[1] + ' ' + fm(m[0], 1) + ' m</span><b>' + (d >= 0 ? '+' : '−') + fm(Math.abs(d), 2) + ' m</b></div>'; }).join('') +
      '<div style="border:0;color:#8fb0c4;font-size:11.5px;display:block">Cột phải: chênh lệch giữa mực nước hiện tại và từng mốc.</div>';
  }

  /* ---------- Camera trực tiếp (cameras.json) ---------- */
  var cams = null, camTimer = null;
  function camSrc(c) { return c.url + (c.url.indexOf('?') > -1 ? '&' : '?') + 'NoCache=' + Date.now(); }
  function loadCams() {
    if (cams) return Promise.resolve();
    return fetch(CFG.cameras + '?v=' + Math.floor(Date.now() / 600000), { cache: 'no-cache' }).then(function (r) { return r.json(); })
      .then(function (j) { cams = ((j && j.cameras) || []).filter(function (c) { return c && c.url && (!c.plant || c.plant === CFG.camPlant); }); })
      .catch(function () { cams = []; });
  }
  function renderCams() {
    var card = q('camcard'), box = q('cams'); if (!card || !cams) return;
    card.hidden = !cams.length; if (!cams.length) return;
    box.innerHTML = cams.map(function (c) {
      return '<div class="hv-cam" data-id="' + esc(c.id) + '" role="button" tabindex="0" title="Xem lớn"><div class="im"><span class="ph">Đang tải hình camera…</span>' +
        '<img alt="' + esc(c.name) + '" decoding="async" onload="this.previousSibling.style.display=\'none\'" onerror="this.style.display=\'none\';this.previousSibling.style.display=\'grid\';this.previousSibling.textContent=\'Camera tạm thời chưa có hình\'">' +
        '<span class="live">● TRỰC TIẾP</span></div><div class="cap"><b>' + esc(c.name) + '</b><span data-t="' + esc(c.id) + '"></span></div></div>';
    }).join('');
    refreshCams();
  }
  function refreshCams() {
    if (!cams || !root) return;
    var now = new Date(Date.now() + 7 * 3600000), t = pad(now.getUTCHours()) + ':' + pad(now.getUTCMinutes());
    cams.forEach(function (c) {
      var im = root.querySelector('.hv-cam[data-id="' + c.id + '"] img'); if (!im) return;
      var pre = new Image(); pre.onload = function () { im.src = pre.src; im.style.display = ''; var ts = root.querySelector('[data-t="' + c.id + '"]'); if (ts) ts.textContent = 'cập nhật ' + t; };
      pre.onerror = function () { if (!im.src) im.onerror(); }; pre.src = camSrc(c);
    });
  }
  function openCam(id) {
    var c = (cams || []).filter(function (x) { return x.id === id; })[0]; if (!c) return;
    var lb = document.createElement('div'); lb.className = 'hv-lb'; lb.setAttribute('role', 'dialog');
    lb.innerHTML = '<button type="button" aria-label="Đóng">×</button><img alt="' + esc(c.name) + '" src="' + esc(camSrc(c)) + '"><div class="t"><b>' + esc(c.name) + '</b>' + (c.note ? ' · ' + esc(c.note) : '') + '</div>';
    var close = function () { lb.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.tagName === 'BUTTON') close(); });
    document.addEventListener('keydown', onKey); document.body.appendChild(lb);
  }
  function startCams() {
    loadCams().then(renderCams);
    if (!camTimer) camTimer = setInterval(function () { var v = document.getElementById(VIEW_ID); if (!document.hidden && v && !v.hidden) refreshCams(); }, CFG.camRefreshMs);
  }

  function show(setHash) {
    var view = document.getElementById(VIEW_ID); if (!view) return;
    var views = document.querySelectorAll('.site-view');
    for (var i = 0; i < views.length; i++) views[i].hidden = views[i] !== view;
    var tabs = document.querySelectorAll('.site-tab');
    for (var j = 0; j < tabs.length; j++) { var on = tabs[j].id === TAB_ID; tabs[j].setAttribute('aria-selected', String(on)); tabs[j].tabIndex = on ? 0 : -1; }
    if (setHash && location.hash !== HASH) { try { history.replaceState(null, '', HASH); } catch (_) { location.hash = HASH; } }
    var me = document.getElementById(TAB_ID), bar = me && me.parentNode;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = me.offsetLeft - bar.offsetLeft - 12;
    if (!latest || Date.now() - latest.ms > 60 * 60000) load(); else render();
    startCams();
  }
  function boot() {
    if (!mount()) return;
    window.addEventListener('hashchange', function () { if (isOurHash()) show(false); });
    if (isOurHash()) setTimeout(function () { show(false); }, 120);
    setInterval(function () { var v = document.getElementById(VIEW_ID); if (!document.hidden && v && !v.hidden) load(); }, CFG.refreshMs);
    window.HoAVuong = { show: show, reload: load };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
