/**
 * Service worker بسيط: وظيفته الوحيدة إن أي بيلد جديد يوصل فورًا.
 * - مفيش أي precache: مفيش نسخة قديمة تتقدّم من الكاش.
 * - install: skipWaiting عشان النسخة الجديدة تاخد مكانها على طول.
 * - activate: clients.claim + مسح أي كاش قديم.
 * - fetch: طلبات التنقل (HTML) بتروح للشبكة بـno-store دايمًا،
 *   ولو الشبكة وقعت بنقدّم آخر نسخة مخزّنة لو موجودة (التطبيق شغال أوفلاين).
 */
const SW_VERSION = 'sesh-sw-3';

self.addEventListener('install', function () {
  self.skipWaiting();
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
  // HTML بس: شبكة أولًا وبدون كاش. الملفات المتحزمة (v-<hash>) أسماءها بتتغير،
  // فالكاش بتاعها مش خطر — بس بنسيبها للمتصفح عادي.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || Response.error(); });
    }));
  }
});
