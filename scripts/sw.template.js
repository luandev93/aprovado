/* Aprova360 service worker. Cache version is stamped by scripts/parse_questions.py. */
const CACHE = "aprova360-__CACHE_VERSION__";

function scopeUrl(path) {
  return new URL(path, self.registration.scope);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch(scopeUrl("data/precache.json"), { cache: "no-store" });
      const data = await response.json();
      const cache = await caches.open(CACHE);
      await cache.addAll(data.files.map((file) => scopeUrl(file).toString()));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("aprova360-") && key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) cache.put(scopeUrl("index.html"), fresh.clone());
          return fresh;
        } catch (error) {
          return (await cache.match(request)) || (await cache.match(scopeUrl("index.html"))) || Response.error();
        }
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      const fetching = fetch(request)
        .then((response) => {
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => null);
      if (cached) return cached;
      const fresh = await fetching;
      return fresh || Response.error();
    })()
  );
});
