const CACHE_NAME = 'bible-reader-shell-v44';
const APP_SHELL = [
  './index.html',
  './manifest.json',
  './pwa-icon-180.png',
  './pwa-icon-192.png',
  './pwa-icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('bible-reader-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const freshUrl = new URL(request.url);
          freshUrl.searchParams.set('__reader_version', '44');
          const response = await fetch(new Request(freshUrl.toString(), { cache: 'reload' }));
          if (!response.ok) throw new Error('Network response was not successful');
          const copy = response.clone();
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', copy);
          return response;
        } catch (error) {
          return (await caches.match(request)) || (await caches.match('./index.html'));
        }
      })()
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
