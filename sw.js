// Offline support: network-first (so updates show straight away), cached copy when offline.
const VERSION = 'hiragana-v2';
const SHELL = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/data.js', './js/romaji.js', './js/store.js', './js/srs.js', './js/audio.js',
  './js/ui.js', './js/quiz.js', './js/lessons.js', './js/views.js', './js/settings.js', './js/importer.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Only clear this app's own caches: other apps on the same website (e.g. かな Daily) have theirs.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('hiragana-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      try {
        const res = await fetch(e.request, { cache: 'no-cache' }); // revalidate, avoids stale modules
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      } catch {
        return (await cache.match(e.request, { ignoreSearch: true })) || (await cache.match('./index.html'));
      }
    }),
  );
});
