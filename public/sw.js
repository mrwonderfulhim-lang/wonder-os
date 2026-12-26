// Wonder OS service worker — deliberately minimal and conservative.
//
// It exists so the app is installable (PWA), the brand icons load fast,
// and Web Push reminders can land (Dec 26, 2026 upgrade). It NEVER
// caches pages, /portal, /api, or any authenticated / Supabase
// traffic: everything except the static icon and manifest files below
// is passed straight through to the network, uncached.

const STATIC_CACHE = "wonder-os-static-v2";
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

// ------------------------------------------------------------- Web Push
//
// The server (src/lib/push.ts) sends a JSON payload:
// { title, body, url, icon }. `url` is always a same-origin portal
// path chosen by the sender (e.g. /portal/messages), so a tap lands
// the member exactly where the nudge points.

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = { body: event.data ? event.data.text() : "" };
  }
  const title = payload.title || "Wonder OS";
  const options = {
    body: payload.body || "",
    icon: payload.icon || "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: { url: payload.url || "/portal" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target =
    (event.notification.data && event.notification.data.url) || "/portal";
  const targetUrl = new URL(target, self.location.origin).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        // Reuse an open Wonder OS tab when there is one.
        for (const client of windows) {
          if (client.url.startsWith(self.location.origin)) {
            client.focus();
            if ("navigate" in client && client.url !== targetUrl) {
              return client.navigate(targetUrl);
            }
            return undefined;
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
