/* EpicShow service worker: makes the whole site installable (customer site, admin panel, organizer
   workspace and door scanner) and gives it a friendly offline screen. It never caches API responses or
   signed-in data, and it never touches requests to other origins (the API lives on another origin). */
const VERSION = "epicshow-pwa-v2";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];
const IMAGE_CACHE = VERSION + "-images";
const MAX_IMAGES = 80;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== IMAGE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/** Keep the image cache from growing forever: drop the oldest entries. */
async function trimImages() {
  const cache = await caches.open(IMAGE_CACHE);
  const keys = await cache.keys();
  if (keys.length > MAX_IMAGES) await Promise.all(keys.slice(0, keys.length - MAX_IMAGES).map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // the API lives on another origin: never touched

  // Pages: always try the network, fall back to the offline screen.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Build assets and icons never change for a given URL, so serve them from cache once seen.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((cache) => cache.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Site images (posters, team logos, optimised images): show the saved copy at once, refresh it quietly.
  if (request.destination === "image" && (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/teams/") || url.pathname.startsWith("/_next/image"))) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then((cache) =>
        cache.match(request).then((hit) => {
          const network = fetch(request)
            .then((res) => {
              if (res.ok) {
                cache.put(request, res.clone()).then(trimImages);
              }
              return res;
            })
            .catch(() => hit);
          return hit || network;
        })
      )
    );
  }
});
