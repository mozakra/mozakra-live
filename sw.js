/**
 * Service worker: النسخة الجديدة توصل فورًا + نسخة أوفلاين حقيقية.
 * - install: skipWaiting + precache من sw-manifest.json (القايمة بتتولّد مع كل بيلد،
 *   فبتشمل js/app.js وcss/app.css والـvendor والخطوط بتاعة النسخة الحالية).
 * - activate: clients.claim + مسح أي كاش قديم + مسح أصول نسخ قديمة من نفس الكاش.
 * - fetch: التنقل شبكة أولًا وبـno-store مع تخزين آخر نسخة ناجحة؛ أصول النسخة
 *   (v-<hash>/) كاش أولًا فالصفحة بتفتح من غير نت؛ أي حاجة تانية زي ما هي.
 */
const SW_VERSION = 'sesh-v-4f9a84a6';
const CORE = ['./index.html', './lines.json'];
const VER = /\/v-[0-9a-f]{8}\//i;

function manifestAssets() {
  return fetch('./sw-manifest.json', { cache: 'no-store' })
    .then(function (r) { return r && r.ok ? r.json() : null; })
    .then(function (m) { return m && Array.isArray(m.assets) ? m.assets : []; })
    .catch(function () { return []; });
}

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil((async function () {
    const extra = await manifestAssets();
    const list = CORE.concat(extra);
    let c = null;
    try { c = await caches.open(SW_VERSION); } catch (e) { return; }
    await Promise.all(list.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
    // امسح أصول النسخ القديمة اللي بقت مش في القايمة
    try {
      const keep = {};
      list.forEach(function (u) { keep[new URL(u, self.registration.scope).href] = 1; });
      const keys = await c.keys();
      await Promise.all(keys.map(function (req) {
        if (VER.test(new URL(req.url).pathname) && !keep[req.url]) return c.delete(req);
        return null;
      }));
    } catch (e) { /* مش مشكلة */ }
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
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  /* النسخة والمانيفست: دايماً من الشبكة، عمرهم ما بيتخزنوا */
  if (/\/version\.txt$|\/sw-manifest\.json$/.test(url.pathname)) {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(function () {
      return Response.error();
    }));
    return;
  }

  if (req.mode === 'navigate') {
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
    return;
  }

  if (!VER.test(url.pathname)) return;

  event.respondWith((async function () {
    try {
      const c = await caches.open(SW_VERSION);
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) {
        try { await c.put(req, res.clone()); } catch (e) { /* الكاش مقفول */ }
      }
      return res;
    } catch (e) {
      const hit = await caches.match(req).catch(function () { return null; });
      if (hit) return hit;
      return Response.error();
    }
  })());
});

/* ===== إشعارات: الاستقبال والضغط ===== */
self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : '' }; }
  var title = data.title || 'Sesh';
  var opts = {
    body: data.body || '',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    data: { url: data.url || './' }
  };
  if (data.tag) { opts.tag = data.tag; opts.renotify = true; }
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil((async function () {
    var list = [];
    try { list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch (e) { list = []; }
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url && c.url.indexOf(self.registration.scope) === 0) {
        try { await c.focus(); } catch (e) {}
        if (c.navigate) { try { await c.navigate(target); } catch (e) {} }
        return;
      }
    }
    if (self.clients.openWindow) { try { await self.clients.openWindow(target); } catch (e) {} }
  })());
});
