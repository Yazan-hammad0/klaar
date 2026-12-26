// Klaar offline cache. release.py stamps VERSION; a new VERSION makes phones download everything fresh.
const VERSION = "a9299ae34d";
const CACHE = "klaar-" + VERSION;
// Kept across releases. A clip's name is a hash of its text, so bump the number here if you re-record existing clips.
const AUDIO = "klaar-audio-1";
// The street (look/a2/drive/data), the places of the questions (look/a2/places/<name>/) and its still pictures. Big, and they change less often than the app, so they have a cache of their own.
// release.py stamps a new name when one of them changes. Only what this phone really uses is in here: one mood, not four.
const STREET = "klaar-street-0";
const isStreet = rest => /^(look\/a2\/drive\/data|look\/a2\/places\/\w+|street\/stills)\/(?!mood-)[\w.-]+$/.test(rest);   // the four small mood pictures belong to the app
const SHELL = ["./", "./css/app.css", "./css/street.css", "./js/i18n-data.js", "./js/i18n.js", "./js/content.js", "./js/lessons.js", "./js/untaught.js", "./js/view.js", "./js/map.js", "./js/glossary.js", "./js/stats.js", "./js/config.js", "./js/backend.js", "./look/a2/drive/draw.js", "./js/street.js", "./look/a2/places/place.js", "./js/scene.js", "./js/ride.js", "./js/road.js", "./js/guide.js", "./js/app.js", "./js/sync.js", "./js/shell.js", "./js/exchange.js", "./js/setup.js", "./js/onboard.js", "./manifest.webmanifest", "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./street/stills/mood-evening.webp", "./street/stills/mood-night.webp", "./street/stills/mood-morning.webp", "./street/stills/mood-misty.webp", "./fonts/overpass-latin-wght-normal.woff2"];
// "no-cache" asks the server about every file, so nothing stale gets in, and a file the phone already has is not sent twice.
// addAll is all or nothing: if one file does not arrive, the old version stays in charge.
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "no-cache"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys(), was = keys.filter(k => k.startsWith("klaar-street-") && k !== STREET);
    // a new street: fetch again what this phone had of the old one. Without internet that fails, and the next visit does it.
    for (const k of was) { const c = await caches.open(STREET); for (const r of await (await caches.open(k)).keys()) await street(c, r.url).catch(() => {}); }
    // the test drive (look/a2/drive/) looks after its own caches
    await Promise.all(keys.filter(k => k.startsWith("klaar-") && !k.startsWith("klaar-look-") && ![CACHE, AUDIO, STREET].includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Only the app itself is cached. The landing page (welcome/), privacy/, terms/ and marketing/ are ordinary web pages: leave them to the browser,
  // or a visit to them would overwrite the app's saved page and break opening the app offline.
  const root = new URL("./", self.location).pathname, rest = url.pathname.slice(root.length);
  if (url.pathname.indexOf(root) !== 0 || /^(welcome|privacy|terms|marketing|docs)\//.test(rest)) return;
  if (req.mode === "navigate" && rest !== "" && rest !== "index.html") return;
  // news is fetched fresh whenever the phone is online; never cache it here
  if (rest === "news.json") return;
  if (/^audio\/[^\/]+\.mp3$/.test(rest)) { e.respondWith(clip(url.href, req.headers.get("range"))); return; }
  if (/^look\//.test(rest) && !isStreet(rest) && rest !== "look/a2/drive/draw.js" && rest !== "look/a2/places/place.js") return;   // the look previews are pages of their own
  if (isStreet(rest)) { e.respondWith(caches.open(STREET).then(c => street(c, url.href))); return; }
  // The page and its files all come from this version's own cache, so an old page never runs with new files or the other
  // way round. A new release arrives as a new sw.js with a full cache of its own; shell.js then reloads or offers to.
  // "./" and not "./index.html": some hosts redirect index.html, and a redirected answer cannot open a page.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req.mode === "navigate" ? "./" : req, {ignoreSearch: true});
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && !res.redirected) c.put(req, res.clone()).catch(() => {});
    return res;
  }));
});

async function street(cache, href) {
  const hit = await cache.match(href);
  if (hit) return hit;
  const res = await fetch(href, {cache: "no-cache"});
  if (res.ok) await cache.put(href, res.clone()).catch(() => {});
  return res;
}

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
  // the street was there before this worker: keep what the page already uses, so the next start works without internet
  const st = e.data && e.data.street;
  if (Array.isArray(st)) e.waitUntil(caches.open(STREET).then(async c => { for (const f of st) if (isStreet(f)) await street(c, new URL(f, self.location).href).catch(() => {}); }));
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
