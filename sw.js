// Меняй номер версии при каждой загрузке обновления на GitHub
const CACHE = 'yaest-v2';
const FILES = [
  './', './index.html', './style.css', './script.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(FILES);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) { return key !== CACHE; })
            .map(function (key) { return caches.delete(key); })
      );
    })
  );
  self.clients.claim();
});

// сначала пробуем сеть (свежая версия), если сети нет — берём из памяти
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) return;

  event.respondWith(
       fetch(event.request, { cache: 'no-cache' })
      .then(function (response) {
        // кэшируем только обычные ответы (не куски аудио)
        if (response.status === 200 && !event.request.headers.has('range')) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return response;
      })
      .catch(function () {
        return caches.match(event.request).then(function (found) {
          return found || Response.error();
        });
      })
  );
});
