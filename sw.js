// ═══════════════════════════════════════════════════════════
// Rotbee Service Worker v4 — Cache-First + Multi-CDN
// ═══════════════════════════════════════════════════════════

const CACHE_NAME = 'rotbee-v10';
const CACHE_TIMEOUT = 4000;

// فایل‌های محلی (از همون دامنه PWA)
const LOCAL_ASSETS = [
  './',
  './index.html',
  './admin.html',
  './styles.css',
  './app.js',
  './admin.js',
  './manifest.json',
  './manifest-admin.json',
  './icons/icon-192.png', './icons/logo.png',
  './icons/icon-512.png',
  './icons/icon.svg'
];

// فایل‌های CDN (از jsDelivr / GitHub Pages)
const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/gh/samirotbee-design/Rotbee@main/questions.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // فایل‌های محلی
      for (const asset of LOCAL_ASSETS) {
        try { await cache.add(asset); } catch (e) { console.warn('کش نشد:', asset); }
      }
      // فایل‌های CDN
      for (const asset of CDN_ASSETS) {
        try { await cache.add(asset); } catch (e) { console.warn('CDN کش نشد:', asset); }
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => {
      return Promise.all(names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // فقط GET
  if (event.request.method !== 'GET') return;

  // version.json → همیشه شبکه، کش نکن
  if (url.includes('version.json')) {
    event.respondWith(fetch(event.request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // questions.json → Cache-First
  if (url.includes('questions.json')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone)).catch(() => {});
          }
          return response;
        }).catch(() => new Response('{"questions":[]}', { headers: { 'Content-Type': 'application/json' } }));
      })
    );
    return;
  }

  // بقیه فایل‌ها → Stale-While-Revalidate
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone)).catch(() => {});
        }
        return response;
      }).catch(() => cached || new Response('Offline', { status: 503 }));

      return cached || fetchPromise;
    })
  );
});
