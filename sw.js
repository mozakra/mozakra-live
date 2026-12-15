/**
 * Service worker: النسخة الجديدة توصل فورًا + نسخة أوفلاين حقيقية.
 * - install: skipWaiting + precache للأساسيات (الصفحة + الأسطر).
 * - activate: clients.claim + مسح أي كاش قديم.
 * - fetch: التنقل شبكة أولًا وبـno-store، وكل صفحة ناجحة بتتخزن كنسخة أوفلاين؛
 *   لو الشبكة وقعت بنقدّم آخر نسخة مخزّنة.
 */
const SW_VERSION = 'sesh-sw-4';
const CORE = ['./', './index.html', './lines.json'];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil((async function () {
    try {
      const c = await caches.open(SW_VERSION);
      await c.addAll(CORE);
    } catch (e) { /* لو أي ملف فشل، الكاش بيتعمل عند أول زيارة ناجحة */ }
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(function (k) {
        return k === SW_VERSION ? null : caches.delete(k);
      }));
    } catch (e) { /* مفيش كاش */ }
    try { await self.clients.claim(); } catch (e) {}
  })());
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.mode !== 'navigate') return;
  event.respondWith((async function () {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok) {
        try {
          const c = await caches.open(SW_VERSION);
          await c.put('./index.html', res.clone());
        } catch (e) { /* الكاش مقفول */ }
      }
      return res;
    } catch (e) {
      try {
        const hit = await caches.match('./index.html');
        if (hit) return hit;
      } catch (e2) { /* مفيش كاش */ }
      return Response.error();
    }
  })());
});
