// Rotbee Admin SW
const CACHE_NAME = 'rotbee-admin-v1';
const ASSETS = ['./admin.html', './admin.js', './manifest-admin.json', './config.js', './icons/logo.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    for (const a of ASSETS) { try { await cache.add(a); } catch(_) {} }
  }));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  const isNet = url.endsWith('.html') || url.endsWith('.js') || url.endsWith('/') || url.includes('/?');
  if (isNet) {
    e.respondWith(
      fetch(e.request, {cache:'no-store'}).then(r => {
        if (r && r.status === 200) {
          const cl = r.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, cl)).catch(()=>{});
        }
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then(c => c || fetch(e.request)));
});
