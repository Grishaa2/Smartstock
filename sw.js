// Service worker: caches the app shell so SmartStock works offline after
// the first visit. Bump CACHE when adding or renaming files.
const CACHE = 'smartstock-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/fonts.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/views.css',
  './fonts/bricolage-grotesque-latin-500-800.woff2',
  './fonts/dm-sans-latin.woff2',
  './fonts/noto-sans-khmer-khmer.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/main.js',
  './js/strings.js',
  './js/config.js',
  './js/utils.js',
  './js/store.js',
  './js/seed.js',
  './js/domain.js',
  './js/router.js',
  './js/events.js',
  './js/actions.js',
  './js/forms.js',
  './js/ui/chart.js',
  './js/ui/dialogs.js',
  './js/ui/text.js',
  './js/ui/toast.js',
  './js/views/dashboard.js',
  './js/views/inventory.js',
  './js/views/sell.js',
  './js/views/reports.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => (request.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
