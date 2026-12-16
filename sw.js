const CACHE_NAME = 'aboali-news-v6';
const CORE_ASSETS = [
  './',
  './index.html',
  './news.html',
  './matches.html',
  './article.html',
  './css/style.css',
  './js/core-data.js',
  './js/news-data.js',
  './js/month-fixtures.js',
  './js/btolat-parser.js',
  './js/standings-data.js',
  './js/leagues-data.js',
  './js/app.js',
  './js/account.js',
  './leagues.html',
  './manifest.json',
  './images/player-logo.png',
  './images/broadcast-banner.jpg',
  './images/hero.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((a) => cache.add(a))))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => key !== CACHE_NAME && caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((hit) => hit || caches.match('./index.html')))
  );
});
