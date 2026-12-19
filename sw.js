/* sw.js — Service worker cho pctt.avuonghydro.com
 * - Trang HTML: lấy mạng trước, mất mạng thì dùng bản đã lưu.
 * - Ảnh, icon, nguoidan.js: dùng bản lưu, đồng thời tải bản mới ở nền.
 * - Số liệu (Supabase, Vercel, thongbao.json): KHÔNG lưu ở đây, luôn lấy mới
 *   (nguoidan.js tự giữ bản số liệu gần nhất trong máy).
 * Khi sửa file này, tăng VERSION để điện thoại người dân nhận bản mới.
 */
const VERSION = 'avc-nd-v2.2.1';
const SHELL = ['./nguoidan.html', './nguoidan.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './qr-nguoidan.png', './logo-avc.png', './antoan-noidung.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // API ngoài: không can thiệp
  if (url.pathname.endsWith('thongbao.json') || url.pathname.endsWith('videos.json')) return; // luôn lấy mới
  if (url.pathname.includes('/video/') || req.headers.has('range')) return;              // video: để trình duyệt tự tải

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match('./nguoidan.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
