const CACHE = "expense-tracker-v2";
const OFFLINE_URL = "/offline";

async function saveOfflinePage() {
  const response = await fetch(new Request(OFFLINE_URL, { cache: "reload" }));

  if (!response.ok) {
    throw new Error("Offline page didn't load");
  }

  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const files = new Set(
    Array.from(
      html.matchAll(/(?:\/_next\/)?(static\/[\w./~@-]+\.(?:js|css|woff2))/g),
      (match) => `/_next/${match[1]}`,
    ),
  );

  await cache.put(OFFLINE_URL, response);
  await Promise.all(
    Array.from(files, async (file) => {
      if (!(await cache.match(file))) {
        await cache.add(file).catch(() => {});
      }
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(saveOfflinePage().then(() => self.skipWaiting()));
});

self.addEventListener("message", (event) => {
  if (event.data === "refresh-offline-page") {
    event.waitUntil(saveOfflinePage().catch(() => {}));
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match(OFFLINE_URL);
        return offline || Response.error();
      }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              event.waitUntil(
                caches.open(CACHE).then((cache) => cache.put(request, copy)),
              );
            }

            return response;
          }),
      ),
    );
  }
});
