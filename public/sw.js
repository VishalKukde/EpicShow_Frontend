/* EpicShow service worker: makes the whole site installable (customer site, admin panel, organizer
   workspace and door scanner), gives it an offline screen that also lists the customer's saved tickets
   (kept in IndexedDB by the app, never here), and shows phone push notifications. It never caches API
   responses or signed-in data, and it never touches requests to other origins (the API lives on another origin). */
const VERSION = "epicshow-pwa-v5";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png?v=2", "/icons/icon-512.png?v=2"];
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

  // The door scanner must open with no signal at the gate: keep its page after it loads once online, and use
  // that copy when the network is gone. (The tickets it checks come from the phone's own offline list.)
  if (request.mode === "navigate" && url.pathname.startsWith("/scan/")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match(OFFLINE_URL)))
    );
    return;
  }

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

// ---- Phone push notifications ----
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "EpicShow", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "EpicShow";
  event.waitUntil(
    self.registration
      .showNotification(title, {
        body: data.body || "",
        icon: "/icons/icon-192.png?v=2",
        badge: "/icons/icon-192.png?v=2",
        tag: data.tag || "epicshow",
        renotify: true,
        data: { url: data.url || "/profile/notifications" },
      })
      .then(() => (self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(() => undefined) : undefined))
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(
    (async () => {
      if (self.navigator && self.navigator.clearAppBadge) self.navigator.clearAppBadge().catch(() => undefined);
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clients) {
        if (new URL(client.url).origin === self.location.origin && "focus" in client) {
          await client.focus();
          if ("navigate" in client) return client.navigate(target).catch(() => undefined);
          return undefined;
        }
      }
      return self.clients.openWindow(target);
    })()
  );
});
