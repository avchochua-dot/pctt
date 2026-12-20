/* basin-live.js — Gắn mực nước trực tiếp lên "Sơ đồ lưu vực" (v1.0 · 12/2026)
 * Trạm: Thành Mỹ, Nông Sơn, Câu Lâu (Hội Khách, Ái Nghĩa đã có thẻ LIVE riêng).
 * Số liệu: Đài KTTV khu vực Trung Bộ qua API Vercel /api/downstream-forecast?mode=stations.
 * Sửa mã trạm hoặc mốc báo động: sửa trong api/downstream-forecast.js (PUBLIC_TTB_STATIONS).
 */
(function () {
  'use strict';
  var API = 'https://av-monitor-reservoir.vercel.app/api/downstream-forecast?mode=stations';
  // node: id marker trên sơ đồ; dx, dy: vị trí nhãn so với chấm trạm (đơn vị toạ độ SVG 1800×1000)
  var PLACE = {
    THANHMY: { node: 'THANHMY', dx: -8, dy: 58 },
    NONGSON: { node: 'NONGSON', dx: 10, dy: 60 },
    CAULAU: { node: 'CAULAU', dx: 10, dy: 34 }
  };
  var COLORS = [
    { k: 'normal', fill: '#0b5a46', stroke: '#34d399', label: 'Dưới BĐ I' },
    { k: 'bd1', fill: '#7a5a00', stroke: '#facc15', label: 'Trên BĐ I' },
    { k: 'bd2', fill: '#7c2d12', stroke: '#fb923c', label: 'Trên BĐ II' },
    { k: 'bd3', fill: '#7f1d1d', stroke: '#f87171', label: 'Trên BĐ III' }
  ];
  var data = null, sb6 = null;
  // TĐ Sông Bung 6 (mã hồ 11 trên hệ thống PCTT Đà Nẵng, cập nhật 6 giờ/lần: 1h, 7h, 13h, 19h)
  var RES_API = 'https://av-monitor-reservoir.vercel.app/api/qt1865-compliance?mode=pctt-hydro&ids=11';
  function f2(v, d) { return v == null ? '—' : Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function loadSb6() {
    var e = new Date(), st = new Date(e.getTime() - 36 * 3600000);
    return fetch(RES_API + '&start=' + encodeURIComponent(st.toISOString()) + '&end=' + encodeURIComponent(e.toISOString()), { cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(function (j) {
        var rows = (j && j.data ? j.data.slice() : []); if (j && j.latest) rows.push(j.latest);
        rows = rows.filter(function (d) { return d && d.raw && d.raw.htl11 != null; }).sort(function (a, b) { return Date.parse(b.time) - Date.parse(a.time); });
        if (rows.length) { var r0 = rows[0].raw; sb6 = { t: rows[0].time, z: Number(r0.htl11), qin: r0.qvao11, qm: r0.luuluongnhamay11, qx: r0.qxaquacua11 }; drawSb6(); }
      }).catch(function () { });
  }
  function drawSb6() {
    var svg = document.getElementById('basinNetworkSVG'); if (!svg || !sb6) return;
    var old = svg.querySelector('[data-live-res="SB6"]'); if (old) old.remove();
    var x = 812, y = 372, w = 196, h = 74, out = (Number(sb6.qm) || 0) + (Number(sb6.qx) || 0);
    var g = el('g', { 'data-live-res': 'SB6', 'class': 'b94-live-pill' });
    var tp = new Date(Date.parse(sb6.t.length > 19 ? sb6.t : sb6.t + '+07:00') + 7 * 3600000);
    var tt = ('0' + tp.getUTCHours()).slice(-2) + 'h ' + ('0' + tp.getUTCDate()).slice(-2) + '/' + ('0' + (tp.getUTCMonth() + 1)).slice(-2);
    g.appendChild(el('title', {}, 'TĐ Sông Bung 6 (tràn tự do, MNDBT 31,8 m) · Mực nước hồ ' + f2(sb6.z, 2) + ' m · Q về ' + f2(sb6.qin, 2) + ' · Q máy ' + f2(sb6.qm, 2) + ' · Q tràn ' + f2(sb6.qx, 2) + ' m³/s · lúc ' + tt + ' · Nguồn: PCTT Đà Nẵng (cập nhật 6 giờ/lần)'));
    g.appendChild(el('path', { d: 'M' + x + ' ' + (y + h / 2) + ' L780 468', stroke: '#9fd8ff', 'stroke-width': 1.4, 'stroke-dasharray': '4 3', fill: 'none' }));
    g.appendChild(el('rect', { x: x, y: y, width: w, height: h, rx: 10, fill: '#0b2941', 'fill-opacity': '0.94', stroke: '#7cc8ff', 'stroke-width': 1.4 }));
    var tx = function (dx, dy, size, weight, fill, text) { g.appendChild(el('text', { x: x + dx, y: y + dy, 'font-size': size, 'font-weight': weight, fill: fill, 'font-family': 'Inter,system-ui,sans-serif' }, text)); };
    tx(10, 17, 12.5, 900, '#ffffff', 'TĐ Sông Bung 6');
    tx(w - 52, 17, 10, 800, out > 0.5 ? '#ffd08a' : '#8fe3c0', out > 0.5 ? 'Đang xả' : 'Không xả');
    tx(10, 39, 10, 800, '#9fc4dc', 'MNH'); tx(36, 40, 17, 900, '#7cc8ff', f2(sb6.z, 2) + ' m');
    tx(10, 56, 10.5, 700, '#d7ecf7', 'Q về ' + f2(sb6.qin, 1) + ' · Q máy ' + f2(sb6.qm, 1) + ' · Q tràn ' + f2(sb6.qx, 1));
    tx(10, 69, 9.5, 700, '#8fb0c4', 'PCTT Đà Nẵng · ' + tt + ' (6 giờ/lần)');
    svg.appendChild(g);
  }

  function fm(v) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hm(t) { var d = new Date(Date.parse(t) + 7 * 3600000); return ('0' + d.getUTCHours()).slice(-2) + 'h ' + ('0' + d.getUTCDate()).slice(-2) + '/' + ('0' + (d.getUTCMonth() + 1)).slice(-2); }
  function lvOf(v, s) { return v >= s.a3 ? COLORS[3] : v >= s.a2 ? COLORS[2] : v >= s.a1 ? COLORS[1] : COLORS[0]; }
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }

  function draw() {
    var svg = document.getElementById('basinNetworkSVG'); if (!svg || !data) return;
    (data.stations || []).forEach(function (s) {
      var p = PLACE[s.code]; if (!p) return;
      var mk = document.getElementById('b94-marker-' + p.node); if (!mk) return;
      var x = Number(mk.getAttribute('data-x')) + p.dx, y = Number(mk.getAttribute('data-y')) + p.dy;
      var old = svg.querySelector('[data-live-st="' + s.code + '"]'); if (old) old.remove();
      if (!s.latest) return;
      var lv = lvOf(s.latest.v, s), w = 132, h = 38;
      var g = el('g', { 'data-live-st': s.code, transform: 'translate(' + (x - w / 2) + ',' + y + ')', 'class': 'b94-live-pill', style: 'cursor:default' });
      g.appendChild(el('title', {}, 'Trạm ' + s.name + ': ' + fm(s.latest.v) + ' m lúc ' + hm(s.latest.t) + ' · ' + lv.label + ' (BĐ I ' + fm(s.a1) + ' m, BĐ II ' + fm(s.a2) + ' m, BĐ III ' + fm(s.a3) + ' m)' + (s.verified === false ? ' · số liệu tham khảo, đang đối chiếu mã trạm' : '') + ' · Nguồn: Đài KTTV khu vực Trung Bộ'));
      g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, rx: 10, fill: lv.fill, 'fill-opacity': '0.92', stroke: lv.stroke, 'stroke-width': 1.6 }));
      g.appendChild(el('circle', { cx: 13, cy: 13, r: 4, fill: lv.stroke }));
      g.appendChild(el('text', { x: 23, y: 17, 'font-size': 15.5, 'font-weight': 900, fill: '#ffffff', 'font-family': 'Inter,system-ui,sans-serif' }, fm(s.latest.v) + ' m'));
      g.appendChild(el('text', { x: 10, y: 31, 'font-size': 10.5, 'font-weight': 700, fill: '#d7ecf7', 'font-family': 'Inter,system-ui,sans-serif' }, lv.label + ' · ' + hm(s.latest.t) + (s.verified === false ? ' *' : '')));
      svg.appendChild(g);
    });
  }
  // Dự phòng khi API ?mode=stations chưa sẵn sàng: đọc từng trạm qua ?mode=debug-ttb
  var META = [
    { code: 'THANHMY', ttb: '553000', name: 'Thành Mỹ', a1: 15, a2: 19, a3: 22, verified: true },
    { code: 'NONGSON', ttb: '553600', name: 'Nông Sơn', a1: 11, a2: 13, a3: 15, verified: true },
    { code: 'CAULAU', ttb: '553700', name: 'Câu Lâu', a1: 2, a2: 3, a3: 4, verified: false }
  ];
  function rawToIso(raw) { var m = String(raw || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00+07:00' : null; }
  function loadEach() {
    var base = API.replace(/mode=stations.*/, 'mode=debug-ttb&hours=6&station_id=');
    return Promise.all(META.map(function (m) {
      return fetch(base + m.ttb, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        var rows = (j && j.result && j.result.data) || [], last = rows[rows.length - 1];
        return Object.assign({}, m, { latest: last && last.value_m != null ? { t: rawToIso(last.raw_time), v: Number(last.value_m) } : null });
      }).catch(function () { return Object.assign({}, m, { latest: null }); });
    })).then(function (st) { return { stations: st }; });
  }
  function load() {
    return fetch(API, { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.stations) throw new Error('no stations'); return j; })
      .catch(loadEach)
      .then(function (j) { if (j && j.stations && j.stations.some(function (s) { return s.latest; })) { data = j; draw(); } })
      .catch(function () { /* giữ nhãn cũ */ });
  }
  function boot() {
    load(); loadSb6();
    setInterval(function () { if (!document.hidden) { load(); loadSb6(); } }, 10 * 60000);
    // Sơ đồ có thể được vẽ lại khi đổi tab: kiểm tra và gắn lại nhãn
    setInterval(function () { var svg = document.getElementById('basinNetworkSVG'); if (!svg) return; if (data && !svg.querySelector('[data-live-st]')) draw(); if (sb6 && !svg.querySelector('[data-live-res]')) drawSb6(); }, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
