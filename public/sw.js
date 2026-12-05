// Service worker (offline-first). The two placeholders below are filled at build
// time by the `pwa-precache` plugin in vite.config.js (version = hash of all files).
// Updates: a new worker waits until the page sends SKIP_WAITING (user taps "Update").
const VERSION = '__VERSION__';
const PRECACHE = /*PRECACHE*/ [];
const CACHE = `pgo-${VERSION}`;
const scope = self.registration.scope;
const urls = PRECACHE.map((p) => new URL(p, scope).href);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(urls)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('pgo-') && n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
      const clients = await self.clients.matchAll();
      clients.forEach((c) => c.postMessage({ type: 'CACHE_READY', version: VERSION }));
    })(),
  );
});

self.addEventListener('message', async (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'GET_STATUS') {
    const cache = await caches.open(CACHE);
    const hits = await Promise.all(urls.map((u) => cache.match(u)));
    event.ports[0]?.postMessage({ ready: hits.every(Boolean), version: VERSION });
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = (await cache.match(new URL('./index.html', scope).href)) || (await cache.match(scope));
        if (shell) return shell;
      }
      try {
        return await fetch(req);
      } catch {
        return Response.error();
      }
    })(),
  );
});
