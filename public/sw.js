// Cache only built application shell. Never cache Supabase, images from storage,
// auth responses, submitted orders, or any POST. No background order submission.
const CACHE = "star-kitchen-shell-v1";
const BUILD_ASSETS = [];
const SHELL = [
  "/",
  "/offline.html",
  "/manifest.webmanifest",
  "/icon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/table.svg",
  "/table-scene.svg",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([...SHELL, ...BUILD_ASSETS])),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("star-kitchen-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() =>
        caches
          .open(CACHE)
          .then((cache) =>
            cache
              .match("/", { ignoreVary: true })
              .then(
                (r) => r || cache.match("/offline.html", { ignoreVary: true }),
              ),
          ),
      ),
    );
    return;
  }
  if (SHELL.includes(url.pathname) || BUILD_ASSETS.includes(url.pathname))
    event.respondWith(
      // Own immutable shell only. Vite's Vary: Origin differs between precache
      // requests and module requests; never apply this to API/private responses.
      caches
        .open(CACHE)
        .then((cache) => cache.match(req, { ignoreVary: true }))
        .then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              if (res.ok)
                void caches
                  .open(CACHE)
                  .then((cache) => cache.put(req, res.clone()));
              return res;
            }),
        ),
    );
});
