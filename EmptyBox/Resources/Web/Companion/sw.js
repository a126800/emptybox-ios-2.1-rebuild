const CACHE = "emptybox-pwa-v71";
const ASSETS = [
  "./",
  "index.html",
  "listen.html",
  "styles.css",
  "app.js",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "sprites/load_normal.webp",
  "sprites/load_smile.webp",
  "sprites/load_happy.webp",
  "sprites/load_shy.webp",
  "sprites/load_shy2.webp",
  "sprites/load_shy_eye.webp",
  "sprites/load_shy_happy.webp",
  "sprites/load_worry.webp",
  "sprites/load_eye_shy.webp",
  "sprites/load_eye_smile.webp",
  "sprites/load_okfine.webp",
  "sprites/load_cute.webp",
  "sprites/zj_normal.webp",
  "sprites/zj_smile.webp",
  "sprites/zj_happy.webp",
  "sprites/zj_shy.webp",
  "sprites/zj_worry.webp",
  "sprites/zj_angry.webp",
  "sprites/zj_eye.webp",
  "sprites/zj_fun.webp",
  "sprites/lc_normal.webp",
  "sprites/lc_smile.webp",
  "sprites/lc_happy.webp",
  "sprites/lc_shy.webp",
  "sprites/lc_worry.webp",
  "sprites/lc_sad.webp",
  "sprites/lc_angry.webp",
  "sprites/lc_eye.webp",
  "sprites/lc_think.webp",
  "sprites/lc_okfine.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put("index.html", copy));
          }
          return res;
        })
        .catch(() => caches.match("index.html"))
    );
    return;
  }

  const path = url.pathname;
  if (path.endsWith("/app.js") || path.endsWith("/styles.css")) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
