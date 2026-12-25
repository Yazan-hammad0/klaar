/* Looking at the places: pick a place, a light and a view. No questions yet. Each view is the camera behind the yellow car,
   with a few vehicles standing where the rules allow. A new place adds its views here. */
(function(){
"use strict";
var $ = function(s){ return document.querySelector(s); }, ask = new URLSearchParams(location.search), Q = Math.PI / 2, W = Math.PI;
var PAINTS = [[.05, .08, .16], [.30, .31, .32], [.62, .62, .60], [.10, .02, .02], [.05, .07, .06]], WHO = [[.03, .05, .10], [.32, .12, .05], [.10, .13, .08], [.38, .30, .14]];

/* ---- what a view is made of. Turns are clockwise from above, 0 looks along +y ---- */
function you(x, y, turn, more){ return Object.assign({mesh:"car", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.86}, more); }
function car(x, y, turn, c){ return {mesh:"other", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.84, coat:PAINTS[c], high:1 + .02 * c}; }
function rider(x, y, turn, c, k){ return {mesh:"bike" + (k || 0), x:x, y:y, z:.006, turn:turn, half:.2, len:.8, dark:.6, coat:WHO[c], look:[1 + 8 * 2 + 64, 4 + 64, 3 + 8 * 1 + 128][c % 3], extra:0}; }
/* behind a car that goes straight */
function behind(q, fov){ var d = [Math.sin(q.turn), Math.cos(q.turn)]; return {eye:[q.x - d[0] * 11.2 + d[1] * .5, q.y - d[1] * 11.2 - d[0] * .5, 4.3], at:[q.x + d[0] * 9 + d[1] * .7, q.y + d[1] * 9 - d[0] * .7, 1.5], fov:fov || 60, shift:.05}; }
/* a place on a circle round the middle, and the way you face when you go round it anticlockwise */
function round(r, deg){ var a = deg * W / 180; return [r * Math.cos(a), r * Math.sin(a), Math.atan2(-Math.sin(a), Math.cos(a))]; }
function ringCar(deg, c){ var p = round(13, deg); return car(p[0], p[1], p[2], c); }
function ringBike(deg, c, k){ var p = round(22.2, deg); return rider(p[0], p[1], p[2], c, k); }

/* The roundabout: you come along +x from the west, so your lane is at y below zero */
var far = function(){ return [car(1.8, -42, W, 2), car(46, 1.8, -Q, 3)]; };
function roundabout(){
  var coming = you(-60, -1.7, Q), path = you(-26.6, -1.7, Q), ring = you(-19.1, -2.2, Q), on = round(13, 232), mine = you(on[0], on[1], on[2]), out = you(17.9, -1.75, Q, {blink:1});
  var views = [
    {name:"Coming up to the roundabout", cam:behind(coming), things:[coming, ringCar(75, 1), car(-1.75, 29, W, 4), rider(-44, -6.7, Q, 0, 2), car(-44, 1.75, -Q, 0)]},
    {name:"Before the cycle path", cam:behind(path), things:[path, ringBike(177, 0, 1), ringCar(100, 1), car(-1.75, 26.8, W, 4)]},
    {name:"Before the roundabout", cam:{eye:[-27, -1.2, 5.6], at:[-12, -5, .3], fov:66, shift:.05}, things:[ring, ringCar(150, 3), ringCar(-20, 1), rider(1.5, 22.2, -Q - .06, 1, 4)]},
    {name:"On the roundabout", cam:{eye:[-15.6, -4.2, 5.6], at:[-3.6, -13.4, .6], fov:64, shift:.05}, things:[mine, ringCar(330, 1), car(-1.75, 26.8, W, 4), ringBike(250, 2, 3)]},
    {name:"Leaving, before the cycle path", cam:{eye:[7.4, -8.4, 4.8], at:[23, -.5, .9], fov:62, shift:.05}, things:[out, ringBike(-13, 1, 5), ringCar(130, 0)]},
    {name:"From above", cam:{eye:[-17, -23, 72], at:[0, 0, 0], fov:66, shift:0}, things:[path, ringCar(70, 1), ringCar(305, 3), car(-1.75, 26.8, W, 4), ringBike(150, 0, 1), ringBike(20, 2, 3), car(27, -1.75, Q, 2)]}
  ];
  views.forEach(function(v){ v.things = v.things.concat(far()); }); return views;
}

var PLACES = Object.assign({roundabout:{title:"Roundabout", button:"Roundabout", views:roundabout}}, window.KLAAR_VIEWS);      /* a place may bring its views in a file of its own */

/* ---- the screen ---- */
var MOODS = ["evening", "night", "morning", "misty"], names = window.KLAAR_PLACE.names.filter(function(n){ return PLACES[n]; });
var place = null, mood = MOODS.indexOf(ask.get("m")) >= 0 ? ask.get("m") : "morning", view = Math.max(0, (+ask.get("v") || 1) - 1), draw = null, canvas = $("#view"), shared = null, quality = 1, turn = 0, walkers = 7;

/* people walk up and down the pavement; here they stand still at one moment, as in the drive */
function walking(){
  var l = [];
  function beside(q, mesh, side, ahead, more){ var s = Math.sin(q.turn), c = Math.cos(q.turn); l.push(Object.assign({mesh:mesh, x:q.x + side * c + ahead * s, y:q.y - side * s + ahead * c, z:q.z, turn:q.turn, half:.3, len:.4, dark:.02}, more)); }
  draw.walks.forEach(function(w){ var dx = w[2] - w[0], dy = w[3] - w[1], d = Math.hypot(dx, dy), s = (walkers + w[5]) * w[4] % (2 * d), back = s > d; if (back) s = 2 * d - s; var t = Math.atan2(dx, dy) + (back ? W : 0), aside = w[11] || 0;
    var q = {mesh:"who", x:w[0] + dx * s / d + aside * Math.cos(t), y:w[1] + dy * s / d - aside * Math.sin(t), z:.12, turn:t, half:.16, len:.12, dark:.45, coat:w[6], high:w[7], look:w[8], extra:w[9], long:w[10], step:.001 + (walkers + w[5]) * w[4] * 4.2, dry:!!w[12]}; l.push(q);
    if (w[12] == 1) beside(q, "rollator", 0, .55); if (w[12] == 2) beside(q, "dog", .55, .6); });
  return l;
}
function now(){ return PLACES[place].views()[view]; }
function size(){ var d = Math.min(2, window.devicePixelRatio || 1) * quality, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (canvas.width != w || canvas.height != h){ canvas.width = w; canvas.height = h; } }
function paint(){ if (!draw) return; size(); var v = now(), nt = mood == "night", th = v.things.map(function(q){ return q.mesh == "car" && nt ? Object.assign({beam:1.1}, q) : q; }); draw.draw(v.cam, th.concat(walking()), 3); }
function marks(){
  var P = PLACES[place], v = now(); $("#name").textContent = P.title; $("#where").textContent = v.name; canvas.setAttribute("aria-label", P.title + ". " + v.name);
  document.querySelectorAll("[data-place]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.place == place)); });
  document.querySelectorAll("[data-mood]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.mood == mood)); });
  history.replaceState(null, "", "?p=" + place + "&m=" + mood + "&v=" + (view + 1));
}
function fail(e){ console.error(e); $("#note").textContent = "This did not load. Connect to the internet once and try again."; }
function lose(){ location.reload(); }
/* each place has its own street, so it gets a fresh canvas and lets the old one go */
function build(name){
  var mine = ++turn; $("#note").textContent = "Loading the street";
  return window.KLAAR_PLACE.load(name).then(function(files){
    if (mine != turn) return;
    if (draw){ var old = canvas, ext = draw.gl.getExtension("WEBGL_lose_context"); old.removeEventListener("webglcontextlost", lose); canvas = old.cloneNode(); old.replaceWith(canvas); if (ext) ext.loseContext(); }
    draw = window.KlaarDraw(canvas, files); if (!draw) throw new Error("no WebGL2"); shared = files.shared; place = name; canvas.addEventListener("webglcontextlost", lose);
  });
}
function show(name, v, m){
  var next = m || mood, p = name || place;
  return (p == place && draw ? Promise.resolve() : build(p)).then(function(){
    return window.KLAAR_PLACE.mood(p, next).then(function(f){ var n = PLACES[place].views().length; view = ((v === undefined ? view : v) % n + n) % n; mood = next; draw.setMood(f); marks(); paint(); $("#note").textContent = ""; });
  });
}

names.forEach(function(n){ var b = document.createElement("button"); b.type = "button"; b.dataset.place = n; b.textContent = PLACES[n].button; b.onclick = function(){ show(n, 0).catch(fail); }; $("#places").appendChild(b); });
document.querySelectorAll("[data-mood]").forEach(function(b){ b.onclick = function(){ show(null, view, b.dataset.mood).catch(fail); }; });
$("#next").onclick = function(){ show(null, view + 1).catch(fail); };
addEventListener("resize", paint);
window.KlaarPlaces = {names:names, show:function(p, v){ return show(p, v); }, mood:function(m){ return show(null, view, m); }, stats:function(){ return draw.stats(); }, info:function(){ return {place:place, mood:mood, view:view, views:PLACES[place].views().length, name:now().name, cam:now().cam, things:now().things, people:walking(), shared:shared}; }, pixels:function(k){ quality = k; paint(); }, paint:paint, gl:function(){ return draw.gl; }};
if (!window.DecompressionStream || !names.length) $("#note").textContent = "This phone cannot show the places.";
else show(names.indexOf(ask.get("p")) >= 0 ? ask.get("p") : names[0], view).then(function(){ window.KlaarPlaces.ready = true; }).catch(fail);
})();
