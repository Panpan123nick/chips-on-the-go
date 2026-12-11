// Saves every file of the app on the phone the first time it opens,
// so after that it works with no internet at all.
// Bump VERSION whenever you change any file, so phones pick up the update.
const VERSION = 'v15';
const CACHE = `chips-${VERSION}`;

const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/chips.js',
  './js/skins.js',
  './js/state.js',
  './js/table.js',
  './js/poker.js',
  './js/cards.js',
  './js/sound.js',
  './js/ui.js',
  './js/screens/title.js',
  './js/screens/games.js',
  './js/screens/settings.js',
  './js/screens/players.js',
  './js/screens/names.js',
  './js/screens/chips.js',
  './js/screens/blinds.js',
  './js/screens/table.js',
  './fonts/DMSerifDisplay_400Regular.ttf',
  './fonts/DMSerifDisplay_400Regular_Italic.ttf',
  './fonts/BarlowCondensed_500Medium.ttf',
  './fonts/BarlowCondensed_600SemiBold.ttf',
  './fonts/BarlowCondensed_700Bold.ttf',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('chips-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Answer from the phone right away (fast, works offline). If there's internet,
// quietly fetch a fresh copy for next time, so updates show up on the next open.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      if (hit) {
        event.waitUntil(fresh);
        return hit;
      }
      const res = await fresh;
      if (res) return res;
      if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }),
  );
});
