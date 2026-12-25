// Wonder OS service worker — deliberately minimal and conservative.
//
// It exists so the app is installable (PWA) and the brand icons load fast.
// It NEVER caches pages, /portal, /api, or any authenticated / Supabase
// traffic: everything except the static icon and manifest files below is
// passed straight through to the network, uncached.

const STATIC_CACHE = "wonder-os-static-v1";
const STATIC_PATHS = [
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_PATHS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE)
            .map((key) => caches.delete(key))
        )
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isStatic =
    url.origin === self.location.origin && STATIC_PATHS.includes(url.pathname);

  if (!isStatic) {
    // Network passthrough — nothing is cached, ever, for app pages, the
    // portal, API routes, or third-party (Supabase) requests.
    event.respondWith(fetch(request));
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
