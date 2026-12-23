// Klaar offline cache. release.py stamps VERSION; a new VERSION makes phones download everything fresh.
const VERSION = "ef382bf0fb";
const CACHE = "klaar-" + VERSION, FONTS = "klaar-fonts";
// Kept across releases. A clip's name is a hash of its text, so bump the number here if you re-record existing clips.
const AUDIO = "klaar-audio-1";
const SHELL = ["./", "./index.html", "./css/app.css", "./js/i18n-data.js", "./js/i18n.js", "./js/content.js", "./js/audio.js", "./js/lessons.js", "./js/untaught.js", "./js/view.js", "./js/map.js", "./js/glossary.js", "./js/stats.js", "./js/config.js", "./js/backend.js", "./js/app.js", "./js/sync.js", "./js/shell.js", "./js/setup.js", "./js/onboard.js", "./manifest.webmanifest", "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./fonts/familjen-grotesk-latin.woff2", "./fonts/atkinson-next-latin.woff2"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONTS && k !== AUDIO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => hit))));
    return;
  }
  if (url.origin !== location.origin) return;
  // Only the app itself is cached. The landing page (welcome/), privacy/, terms/ and marketing/ are ordinary web pages: leave them to the browser,
  // or a visit to them would overwrite the app's saved page and break opening the app offline.
  const root = new URL("./", self.location).pathname, rest = url.pathname.slice(root.length);
  if (url.pathname.indexOf(root) !== 0 || /^(welcome|privacy|terms|marketing|docs)\//.test(rest)) return;
  if (req.mode === "navigate" && rest !== "" && rest !== "index.html") return;
  // news is fetched fresh whenever the phone is online; never cache it here
  if (rest === "news.json") return;
  if (/^audio\/[^\/]+\.mp3$/.test(rest)) { e.respondWith(clip(url.href, req.headers.get("range"))); return; }
  // network first for the page (so updates arrive), cache when offline
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./index.html", copy)); return res; })
      .catch(() => caches.match("./index.html", {ignoreSearch: true})));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })));
});

// Listening clips. Cached whole, and cut into the byte range asked for, because iPhone Safari only plays ranged answers.
async function fetchClip(cache, href) {
  const hit = await cache.match(href);
  if (hit) return hit;
  const res = await fetch(href, {cache: "reload"});
  if (res.status === 200) await cache.put(href, res.clone()).catch(() => {}); // a full phone must still play it
  return res;
}
async function clip(href, range) {
  const res = await fetchClip(await caches.open(AUDIO), href);
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || "");
  if (!m || (!m[1] && !m[2]) || res.status !== 200) return res;
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const start = m[1] ? +m[1] : Math.max(0, size - +m[2]), end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (start >= size || start > end) return new Response(null, {status: 416, headers: {"Content-Range": "bytes */" + size}});
  return new Response(buf.slice(start, end + 1), {status: 206, headers: {"Content-Type": "audio/mpeg", "Content-Range": "bytes " + start + "-" + end + "/" + size, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes"}});
}
// The app sends the clip list once someone is in inburgering mode, so listening also works offline.
self.addEventListener("message", e => {
  const list = e.data && e.data.audio;
  if (!Array.isArray(list)) return;
  e.waitUntil(caches.open(AUDIO).then(async c => {
    for (const h of list) if (/^\w+$/.test(h)) await fetchClip(c, new URL("audio/" + h + ".mp3", self.location).href).catch(() => {});
  }));
});

// Notifications. Sending them needs a small server (see notes); this part shows them and opens the app when you tap one.
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {body: e.data ? e.data.text() : ""}; }
  e.waitUntil(self.registration.showNotification(d.title || "Klaar", {body: d.body || "", icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: d.tag || "klaar", data: {url: d.url || "./"}}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.location).href;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(list => {
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
