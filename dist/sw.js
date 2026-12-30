/* Service Worker AND-MKT-001 — cache app shell (offline fallback).
   v0.7.5: naikkan versi cache agar semua perangkat mengambil app terbaru
   yang berisi sinkronisasi cloud otomatis. */
const CACHE = 'and-mkt-001-v0.7.5';
const SHELL = ['./index.html', './manifest.webmanifest', './icon-192.svg', './icon-512.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Network-first, fallback ke cache (jangan pernah cache data sensitif/localStorage) */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok && e.request.url.includes(location.origin)) {
      const cl = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cl));
    }
    return res;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html'))));
});
