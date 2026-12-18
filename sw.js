const CACHE_NAME = 'rotbee-v20';
const LOCAL_ASSETS = [
  './', './index.html', './admin.html', './styles.css',
  './app.js', './admin.js', './manifest.json', './manifest-admin.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon.svg', './icons/logo.png',
  './laws.js', './laws.html', './features.js', './features.html', './mydash.js', './config.js', './timer_planner.js', './planner_plus.js',
  './store.js', './onboarding.js'
];
const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/gh/samirotbee-design/Rotbee@main/questions.json'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      for (const a of LOCAL_ASSETS) { try { await cache.add(a); } catch(_) {} }
      for (const a of CDN_ASSETS) { try { await cache.add(a); } catch(_) {} }
    })
  );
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
  const url = e.request.url;
  if (e.request.method !== 'GET') return;

  if (url.includes('version.json')) {
    e.respondWith(fetch(e.request).catch(() => new Response('', {status: 503})));
    return;
  }

  const isNetworkFirst =
    url.endsWith('.html') || url.endsWith('.js') || url.endsWith('.css') ||
    url.endsWith('/') || url.includes('/?');

  if (isNetworkFirst) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone)).catch(()=>{});
        }
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone)).catch(()=>{});
        }
        return res;
      }).catch(() => new Response('Offline', {status: 503}));
    })
  );
});
