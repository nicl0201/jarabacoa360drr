const CACHE_NAME = "jarabacoa360-shell-v13";
const APP_SHELL = ["/index.html", "/manifest.webmanifest", "/apple-touch-icon.png?v=10", "/icon.svg?v=9"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("jarabacoa360-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (/^\/admin(?:\.html|\/|$)/i.test(url.pathname)) return;
  if (request.mode === "navigate") {
    if (!["/", "/index.html"].includes(url.pathname) || url.search) return;
    event.respondWith(fetch(request).then(async response => {
      if (response.ok && !response.redirected && response.headers.get("content-type")?.includes("text/html")) {
        try { await (await caches.open(CACHE_NAME)).put("/index.html", response.clone()); } catch {}
      }
      return response;
    }).catch(async () => (await caches.match("/index.html", {cacheName:CACHE_NAME})) || new Response("Sin conexión", {status:503})));
    return;
  }
  if (!APP_SHELL.includes(url.pathname + url.search)) return;
  event.respondWith(fetch(request).catch(async () => (await caches.match(request, {cacheName:CACHE_NAME})) || new Response("", {status:503})));
});
