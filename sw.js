// Precache the whole game on first visit, then serve it from the cache.
// VERSION is the hash of the html: a new build is a new cache, and the old one is deleted.
const VERSION = "faniente-919c0850b136";
const REST = ["./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png"];

// "reload" means: ask the server, do not take the browser's own copy. GitHub Pages lets a
// browser keep a file for ten minutes, and the install used to read from that copy -- so a
// build pushed within ten minutes of the phone's last download was stored under the NEW
// version name with the OLD page inside, and the phone stayed on the old page until the push
// after that. The page is also fetched once and stored under both of its addresses, instead
// of being downloaded twice.
const fresh = (u) => new Request(u, { cache: "reload" });

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then(async (c) => {
    const page = await fetch(fresh("./index.html"));
    if (!page.ok) throw new Error("page " + page.status);
    await c.put("./", page.clone());
    await c.put("./index.html", page);
    await c.addAll(REST.map(fresh));
  }).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache first. The game never calls the network, so anything that misses the cache is a
// navigation; fall back to the cached page rather than an offline error.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then((hit) =>
      hit || fetch(e.request).catch(() => caches.match("./index.html"))));
});
