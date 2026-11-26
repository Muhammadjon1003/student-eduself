const CACHE = "eduself-v3";
self.addEventListener("install", (e) => {
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Never cache dev/module assets — only cache top-level navigations
  if (url.pathname.startsWith("/node_modules") || url.pathname.startsWith("/@") || url.pathname.startsWith("/src") || url.search.includes("import")) return;
  e.respondWith(
    fetch(e.request).then((resp) => {
      if (resp.ok && e.request.mode === "navigate") {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return resp;
    }).catch(() => caches.match(e.request))
  );
});
