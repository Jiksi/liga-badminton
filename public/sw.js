const STATIC_CACHE = "liga-badminton-static-v2";
const API_CACHE = "liga-badminton-api-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([STATIC_CACHE, API_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !allowedCaches.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isDynamicBrandingRequest(pathname) {
  return (
    pathname === "/manifest.webmanifest" || pathname === "/api/pwa-icon"
  );
}

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|css|js)$/i.test(pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;

  // Never cache authentication endpoints
  if (url.pathname.startsWith("/api/auth/")) {
    return;
  }

  // Dynamic PWA manifest & icons: Network-first so theme/icon changes reflect immediately
  if (isDynamicBrandingRequest(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const cloned = response.clone();
            caches
              .open(API_CACHE)
              .then((cache) => cache.put(request, cloned))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // API requests: Network-first so standings, scores & settings stay always up-to-date
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const cloned = response.clone();
            caches
              .open(API_CACHE)
              .then((cache) => cache.put(request, cloned))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) =>
              cached ||
              new Response(
                JSON.stringify({
                  error: "Sedang offline. Periksa koneksi internet.",
                }),
                {
                  status: 503,
                  headers: { "Content-Type": "application/json" },
                }
              )
          )
        )
    );
    return;
  }

  // Static build assets: Cache-first with network fallback
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const cloned = response.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => cache.put(request, cloned))
              .catch(() => undefined);
          }
          return response;
        });
      })
    );
    return;
  }

  // HTML page navigations: Network-first with cached shell fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const cloned = response.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => cache.put(request, cloned))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match("/"))
        )
    );
  }
});
