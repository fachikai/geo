/* GeoLekcja service worker: app-shell cache only.
   Cross-origin requests (OSM tiles, Nominatim, Overpass) always go to the network –
   per OSM policy tiles must not be cached or stored. */
const CACHE = "geolekcja-v4";
const SHELL = ["./", "./index.html", "./icon.svg", "./manifest.webmanifest"];

async function cacheShell(cache, path) {
  const url = new URL(path, self.registration.scope);
  url.searchParams.set("precache", CACHE);
  const response = await fetch(url, {cache: "reload"});
  if (!response.ok) throw new Error("Failed to cache app shell: " + path);
  await cache.put(new URL(path, self.registration.scope), response);
}

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) =>
    Promise.all(SHELL.map(path => cacheShell(cache, path)))
  ));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; /* tiles & APIs: network */
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((resp) => {
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return resp;
      });
    })
  );
});
