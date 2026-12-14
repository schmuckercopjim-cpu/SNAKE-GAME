// Service Worker: macht Snake Adventure offline-fähig und schnell startbar.
// • Beim Installieren werden ALLE Spieldateien gespeichert (Cache).
// • Danach kommt alles sofort aus dem Cache – auch ohne Internet.
// • Updates: Eine neue Version wird im Hintergrund vollständig geladen und wartet.
//   Aktiv wird sie erst, wenn die App es sagt (beim nächsten Start oder per Knopf im Menü) –
//   nie mitten in einer Runde. Spielstände liegen in IndexedDB und bleiben dabei unberührt.
//
// WICHTIG bei jeder Änderung am Spiel: VERSION erhöhen (gleich wie in js/config.js),
// und neue Dateien unten in FILES eintragen.
const VERSION = '0.9.1';
const CACHE = 'snake-adventure-' + VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/main.js',
  'js/config.js',
  'js/storage.js',
  'js/profiles.js',
  'js/achievements.js',
  'js/audio.js',
  'js/music.js',
  'js/game/game.js',
  'js/game/snake.js',
  'js/game/ai.js',
  'js/game/input.js',
  'js/game/skinfx.js',
  'js/game/sprites.js',
  'assets/icons/icon-180.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/maskable-512.png',
  'assets/icons/favicon-32.png',
  'assets/icons/splash-1536x2048.png',
  'assets/icons/splash-2048x1536.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' = am HTTP-Cache vorbei, damit wirklich die neuen Dateien gespeichert werden
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  // kein skipWaiting(): die neue Version wartet, bis die App sie aktiviert
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('snake-adventure-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'VERSION') e.source?.postMessage({ version: VERSION });
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Die Pfoten-Patrouille (2D und 3D) in den Unterordnern hat eigene Service Worker – nicht abfangen.
  if (url.pathname.includes('/pfoten-patrouille')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Seitenaufruf (auch mit ?… oder #…): immer die gespeicherte Startseite
    if (req.mode === 'navigate') {
      const hit = await cache.match('index.html');
      if (hit) return hit;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        const fallback = await cache.match('./');
        if (fallback) return fallback;
      }
      throw err;
    }
  })());
});
