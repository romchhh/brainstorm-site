/* Eco monitoring lightweight service worker — cache shell assets for offline reopen */
const CACHE = 'eco-shell-v1';
const PRECACHE = ['/ecomonitoring/', '/ecomonitoring/birds/', '/ecomonitoring/water/', '/ecomonitoring/cabinet/'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/ecomonitoring') && !url.pathname.startsWith('/eco/')) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        void caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        return cached || caches.match('/ecomonitoring/');
      }),
  );
});
