/* Keeps the drive on the phone. The street, the cars and all four moods. */
var STORE = "klaar-look-drive-6", FIRST = ["./", "drive.css", "questions.js", "draw.js", "drive.js", "data/shared.json", "data/street.bin.gz", "data/live.bin.gz", "data/surfaces.webp", "../../fonts/overpass-latin-wght-normal.woff2"];
["evening", "night", "morning", "misty"].forEach(function(m){ [".json", "-mats.json", "-sky.webp", "-mirror.webp"].forEach(function(f){ FIRST.push("data/" + m + f); }); });
self.addEventListener("install", function(e){ e.waitUntil(caches.open(STORE).then(function(c){ return c.addAll(FIRST); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener("activate", function(e){ e.waitUntil(caches.keys().then(function(k){ return Promise.all(k.filter(function(n){ return n.indexOf("klaar-look-drive-") == 0 && n != STORE; }).map(function(n){ return caches.delete(n); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener("fetch", function(e){
  var u = new URL(e.request.url); if (e.request.method != "GET" || u.origin != location.origin) return;
  e.respondWith(fetch(e.request).then(function(r){ if (r.ok){ var k = r.clone(); e.waitUntil(caches.open(STORE).then(function(c){ return c.put(u.pathname, k); })); } return r; }).catch(function(){ return caches.open(STORE).then(function(c){ return c.match(u.pathname); }).then(function(r){ return r || Response.error(); }); }));
});
