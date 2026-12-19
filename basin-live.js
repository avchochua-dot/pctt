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
  var data = null;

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
  function load() {
    return fetch(API, { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.stations) { data = j; draw(); } }).catch(function () { /* giữ nhãn cũ */ });
  }
  function boot() {
    load();
    setInterval(function () { if (!document.hidden) load(); }, 10 * 60000);
    // Sơ đồ có thể được vẽ lại khi đổi tab: kiểm tra và gắn lại nhãn
    setInterval(function () { var svg = document.getElementById('basinNetworkSVG'); if (svg && data && !svg.querySelector('.b94-live-pill')) draw(); }, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
