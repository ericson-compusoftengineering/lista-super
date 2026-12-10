// Lista Super service worker: lets the app open without internet.
// Strategy: answer from the saved copy at once (fast in the shop), and fetch a fresh
// copy in the background when online, so the next start shows the latest version.
// Change CACHE when files are added or removed.

const CACHE = 'lista-super-v3';
const FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
      }
      return response;
    })
    .catch(() => undefined);

  event.waitUntil(fresh);
  event.respondWith(
    caches.match(request, { ignoreSearch: true })
      .then((saved) => saved || fresh)
      .then((response) => response || new Response('Offline', { status: 503 }))
  );
});
