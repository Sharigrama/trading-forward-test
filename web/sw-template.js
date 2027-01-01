// The installed app's worker. The build id and the file list are filled in at the build (vite.config.ts).
//   the page and the data: always from the network first, the last copy when there is none
//   the site's own files (their names change with every build): from the phone
//   push: one notification a matter; a tap opens the app at the right place
const BUILD = "__BUILD__";
const FILES = __FILES__;
const SHELL = "shell-" + BUILD;
const DATA = "data-v1";
const at = (p) => new URL(p, self.registration.scope).href;

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then((c) => Promise.all(["./", ...FILES].map((f) => c.add(new Request(at(f), { cache: "reload" })).catch(() => {})))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("shell-") && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

async function fresh(req, cacheName, key) {
  const c = await caches.open(cacheName);
  const net = fetch(req).then((r) => {
    if (r.ok) c.put(key, r.clone());
    return r;
  });
  const old = await c.match(key);
  if (!old) return net;
  // a slow or dead network: the last copy after 5 seconds, marked so that the app can say so
  const saved = () => old.blob().then((b) => new Response(b, { headers: { "Content-Type": old.headers.get("Content-Type") || "", "X-Saved": "1" } }));
  return Promise.race([net.catch(saved), new Promise((ok) => setTimeout(() => ok(saved()), 5000))]);
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  const path = u.href.slice(self.registration.scope.length).split(/[?#]/)[0];
  if (e.request.mode === "navigate") return e.respondWith(fresh(e.request, SHELL, at("./")));
  if (path.startsWith("data/") || path === "config.json") return e.respondWith(fresh(e.request, DATA, at(path)));
  e.respondWith(caches.match(at(path)).then((r) => r || fetch(e.request)));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* an empty message still has to show something */ }
  e.waitUntil(self.registration.showNotification(d.title || "בוט המסחר", {
    body: d.body || "", tag: d.id || undefined, timestamp: Date.now(), icon: at("icon-192.png"), badge: at("badge-96.png"),
    lang: "he", dir: "rtl", vibrate: d.kind === "report" ? [80] : [120, 60, 120], data: { url: d.url || "#/" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const hash = String((e.notification.data || {}).url || "#/");
  const url = at("./") + (hash.startsWith("#/") ? hash : "#/");
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (open.length) {
      const c = await open[0].focus().catch(() => open[0]);
      c.postMessage({ goto: url.slice(url.indexOf("#")) });
    } else await self.clients.openWindow(url);
  })());
});
