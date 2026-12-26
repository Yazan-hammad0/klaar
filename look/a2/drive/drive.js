/* The test drive: about a minute through Rotterdam with three decisions. Hold to drive, let go and the whole world stops.
   Everything is worked out from one clock, so every moment looks the same each time and can also be shown as a still. */
(function(){
"use strict";
var $ = function(s){ return document.querySelector(s); }, Q = window.DRIVE_QUESTIONS, ask = new URLSearchParams(location.search);
var KEY = "klaarLookDrive", set = {mood:"evening", picked:false, tap:false, stills:null};
try { Object.assign(set, JSON.parse(localStorage.getItem(KEY)) || {}); } catch(e){}
if (["evening", "night", "morning", "misty"].indexOf(ask.get("m")) >= 0) { set.mood = ask.get("m"); set.picked = true; }
function keep(){ try { localStorage.setItem(KEY, JSON.stringify(set)); } catch(e){} }
var calm = matchMedia("(prefers-reduced-motion: reduce)");
function stills(){ return set.stills === null ? calm.matches : set.stills; }

/* ---- the road: a straight, a bend of 5.4 m, a straight. The same numbers as look/studio/drive.py ---- */
var R = 5.4, BEND = -6.75, LANE = BEND + R, L1 = 130, L2 = R * Math.PI / 2, Y0 = BEND - L1, XC = 112, SIGN = 17, BAY = -5.42;
function road(s){ if (s < L1) return [1.6, Y0 + s, 0]; if (s < L1 + L2){ var a = (s - L1) / R; return [1.6 + R - R * Math.cos(a), BEND + R * Math.sin(a), a]; } return [1.6 + R + s - L1 - L2, LANE, Math.PI / 2]; }
function atX(x){ return L1 + L2 + x - 1.6 - R; }
var X2 = 60, S1 = L1 - 1.65, S2 = atX(X2), S3 = atX(XC - 6.6), S4 = atX(151.5);
function mix(a, b, k){ return a + (b - a) * k; }
function ease(k){ k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }

/* Metres a second. 50 on the avenue and 30 in the street are the limits (RVV 1990 article 20, and the zone sign, article 66); the rest is what a careful driver does. */
var V50 = 13.85, V30 = 8.3, BENDS = 4, BESIDE = 6.4, RAILS = 5.5;
/* From standing still to standing still, never faster than lim(metres) allows. Speed changes softly: half a second to put the foot down or lift it. */
function trip(d, lim, a, b){
  var n = Math.ceil(d / .1), h = d / n, v = [], t = [0], i, soft = .6, slow = [], S = [], dt = .02;
  for (i = 0; i <= n; i++) v.push(i == 0 || i == n ? 0 : lim(i * h));
  for (i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * a * (1 - v[i - 1] / 28) * h));
  for (i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * b * h));
  for (i = 1; i <= n; i++) t.push(t[i - 1] + 2 * h / (v[i - 1] + v[i]));
  var T = t[n] + soft, k = 0, raw = []; for (i = 0; i * dt <= t[n] + dt; i++){ var q = i * dt; while (k < n - 1 && t[k + 1] < q) k++; raw.push(Math.min(d, (k + Math.min(1, (q - t[k]) / (t[k + 1] - t[k]))) * h)); }
  var w = Math.round(soft / dt), sum = 0, at = function(j){ return j < 0 ? 0 : j < raw.length ? raw[j] : d; }; for (i = 0; i * dt <= T + dt; i++){ sum += at(i) - at(i - w); S.push(sum / w); }
  function where(x){ if (x <= 0) return 0; if (x >= T) return d; var j = Math.floor(x / dt), f = x / dt - j; return mix(S[j], j + 1 < S.length ? S[j + 1] : d, f); }
  return {T:T, at:where, slows:function(x){ return x > .3 && x < T + .6 && where(x) - 2 * where(x - .15) + where(x - .3) < -.012; }};
}

/* ---- the parts of the film. Each: how long, and where everybody is at time t ---- */
var NOSE = 7.3, aft = L2 + 1.65, near = S2 - S1 - 38;                        /* near: from here a cyclist is close by */
function toStreet(gone){ return function(d){ d += gone; return d < aft + 1 ? BENDS : d > near ? BESIDE : V30; }; }
var A = trip(S1, function(){ return V50; }, 2.7, 2.5), B = trip(S2 - S1, toStreet(0), 2.2, 2.3), C = trip(S3 - S2, function(){ return V30; }, 2.2, 2.3), D = trip(S4 - S3, function(d){ return d < 11 ? RAILS : d > S4 - S3 - 13 ? 5.2 : V30; }, 2.2, 2.05);
var over = trip(NOSE, function(){ return BENDS; }, 2.4, 5), aside = trip(10, function(){ return 4.6; }, 1.8, 2.6), out = trip(3.1, function(){ return 3.4; }, 2.2, 5);
var B2 = trip(S2 - S1 - NOSE, toStreet(NOSE), 2.2, 2.3), C2 = trip(S3 - S2 - 10, function(){ return V30; }, 2, 2.3), D2 = trip(S4 - S3 - 3.1, function(d){ return d < 8 ? RAILS : d > S4 - S3 - 16.1 ? 5.2 : V30; }, 2.2, 2.05);
function stopAfter(v, b, t0){ return function(t){ if (t < t0) return v * t; var u = Math.min(t - t0, v / b); return v * t0 + v * u - b * u * u / 2; }; }
var her1 = stopAfter(4.6, 6.2, .5), her2 = stopAfter(4.4, 5.2, 1.15), tram3 = stopAfter(6.5, 3.9, .35);
var PATH = 6.1, IN_LANE = -3.72, TRACK = XC - 1.65, D3 = 20.6, HER = X2 - 5.6, W0 = 2, W1 = .8, CLEAR = 3.4, W2 = 4.2, W3 = 1;      /* W: how long you wait, or she needs to ride on */
/* the cyclist of the second question: she stands on the pavement, lets you pass, joins the cycle lane, and at the question she is just behind you. left: seconds until that question */
var WAITS = 22; function joins(left){ var x = WAITS + run((HER - WAITS + 6.05) / 4.4 - left, 4.4, 1.6); return [x, mix(-7.4, IN_LANE, ease((x - WAITS) / 6)), 1, 1]; }
function run(t, v, a){ return t <= 0 ? 0 : t < v / a ? a * t * t / 2 : v * t - v * v / a / 2; }

var PARTS = {
  start:{T:A.T, f:function(t){ return {s:A.at(t), brake:A.slows(t), blink:t > A.T - 6, bikes:[[PATH, -10.6 - 4.6 * (A.T - t), 0, 1], joins(99)], cam:ease((t - A.T + 4) / 3.8), at:0}; }},
  ok0:{T:B.T + W0, f:function(t){ var u = t - W0; return {s:S1 + B.at(u), brake:u < 0 || B.slows(u), blink:u < 4.4, bikes:[[PATH, -10.6 + 4.6 * t, 0, 1], joins(B.T + W0 - t)], cam:u < 6 ? 1 - ease((u - .6) / 3.4) : ease((t - B.T - W0 + 3.4) / 3), at:u < 6 ? 0 : 1}; }},
  bad0:{T:over.T + .8, f:function(t){ return {s:S1 + over.at(t), brake:over.slows(t) || t > over.T, blink:true, bikes:[[PATH, -10.6 + her1(t), 0, t < 1.1], joins(99)], cam:1, at:0}; }},
  on0:{T:B2.T + W1, f:function(t){ var y0 = -10.6 + her1(9), y = y0 + run(t - CLEAR, 4.6, 1.6), u = t - W1; return {s:S1 + NOSE + B2.at(u), brake:u < 0 || B2.slows(u), blink:u < 3, bikes:[[PATH, y, 0, t > CLEAR], joins(B2.T + W1 - t)], cam:u < 6 ? 1 - ease((u - .4) / 3.2) : ease((t - B2.T - W1 + 3.4) / 3), at:u < 6 ? 0 : 1}; }},
  ok1:{T:C.T, f:function(t){ return {s:S2 + C.at(t), side:.15 * (ease(C.at(t) / 10) - ease((C.at(t) - 24) / 12)), brake:C.slows(t), bikes:[[HER + 4.4 * t, IN_LANE, 1, 1]], tram:D3 + 6.5 * (C.T - t), cam:t < 4 ? 1 - ease((t - .3) / 3.2) : ease((t - C.T + 3.6) / 3.4), at:t < 4 ? 1 : 2}; }},
  bad1:{T:aside.T + .9, f:function(t){ var d = aside.at(t); return {s:S2 + d, side:ease(d / 8.6) * (IN_LANE + .35 - LANE), brake:aside.slows(t) || t > aside.T, blink:true, bikes:[[HER + her2(t), IN_LANE, 1, t < 2]], cam:1, at:1}; }},
  on1:{T:C2.T + W3, f:function(t){ var u = t - W3, d = C2.at(u); return {blink:d < 10 ? -1 : 0, s:S2 + 10 + d, side:(1 - ease(d / 10)) * (IN_LANE + .35 - LANE), brake:u < 0 || C2.slows(u), bikes:[[HER + her2(9) + run(t - W3 - 1.6, 4.4, 1.3), IN_LANE, 1, t > 2.6]], tram:D3 + 6.5 * (C2.T + W3 - t), cam:t < 5 ? 1 - ease((u - .3) / 3.4) : ease((u - C2.T + 3.4) / 3.2), at:t < 5 ? 1 : 2}; }},
  ok2:{T:D.T + W2, f:function(t){ var u = t - W2; var d = D.at(u); return {s:S3 + d, side:park(d), blink:d > S4 - S3 - 38, brake:u < 0 || D.slows(u), bikes:[], tram:D3 - 6.5 * t, cam:1 - ease((u - .2) / 3.4), at:2}; }},
  bad2:{T:out.T + 1.6, f:function(t){ return {s:S3 + out.at(t), brake:out.slows(t) || t > out.T, bikes:[], tram:D3 - tram3(t), cam:1, at:2}; }},
  on2:{T:D2.T, f:function(t){ var d = 3.1 + D2.at(t); return {s:S3 + d, side:park(d), blink:d > S4 - S3 - 38, brake:D2.slows(t), bikes:[], tram:D3 - tram3(9) - run(t - 2.6, 6.5, 1.2), cam:1 - ease((t - .2) / 3.4), at:2}; }}
};
var WHY = ["She had to brake for you.", "The cyclist had to stop behind you.", "The tram had to brake hard for you."], GOOD = ["Right. She rides on, then you turn.", "Right. You drive on and the lane stays free.", "Right. The tram goes, then you."];
var SAY = {start:"You drive along a wide avenue. A cyclist rides on the red cycle path to your right.", ok0:"You wait. She rides on. Then you turn right, into a street with a cycle lane on each side.", on0:"You clear the cycle path and she rides on. You are now into a street with a cycle lane on each side.", ok1:"You drive on. At the end of the street tram rails cross the road.", on1:"You drive on. At the end of the street tram rails cross the road.", ok2:"You wait. The tram passes from left to right. Then you drive on.", on2:"You clear the rails and drive on. The tram goes on behind you."};

/* ---- where the camera is ---- */
var SPOT = [{eye:[2.0, -22.2, 4.9], at:[4.6, -1, 1.7]}, {eye:[X2 - 16.8, -.2, 5.2], at:[X2 + 4, -2.9, .9]}, {eye:[XC - 35.5, -3.6, 7.6], at:[XC - 3, 3.5, .9], fov:66}];
/* the drive ends in a free parking place */
function park(d, T){ return -ease((d - (S4 - S3 - 12.5)) / 11.5) * (LANE - BAY); }
function follow(s){ var h = 0, n = 12; for (var i = 0; i < n; i++) h += road(Math.max(0, s - 10 + i))[2] / n; var p = road(s), d = [Math.sin(h), Math.cos(h)]; return {eye:[p[0] - d[0] * 11.2 + d[1] * .5, p[1] - d[1] * 11.2 - d[0] * .5, 4.3], at:[p[0] + d[0] * 9 + d[1] * .7, p[1] + d[1] * 9 - d[0] * .7, 1.5]}; }

function spot(part, t){ var p = PARTS[part].f(Math.max(0, Math.min(PARTS[part].T, t))), r = road(p.s); return [r[0], r[1] + (p.side || 0), r[2], p]; }
/* how fast your car really moves in the picture: metres it went, by the time that took */
function pace(part, t){ var a = spot(part, t - .05), b = spot(part, t + .05), h = Math.min(PARTS[part].T, t + .05) - Math.max(0, t - .05); return t >= PARTS[part].T ? 0 : Math.hypot(b[0] - a[0], b[1] - a[1]) / h; }
function limit(part, t){ return spot(part, t)[0] < SIGN ? 50 : 30; }         /* from the zone sign on it is 30 */
/* everybody else. They have their own time, which goes on from part to part, so nobody jumps */
var PAINTS = [[.05, .08, .16], [.30, .31, .32], [.62, .62, .60], [.10, .02, .02], [.05, .07, .06]], WHO = [[.03, .05, .10], [.32, .12, .05], [.10, .13, .08], [.38, .30, .14]];
var HERS = [.05, .15, .36], late = false;                              /* after the second mistake the others are somewhere else than without it */
/* a cyclist who comes to the rails, waits for the tram and rides on at `go` */
function waits(x, stop, t, go){ var b = 4.4 * 4.4 / 2 / 1.7, free = (stop - b - x) / 4.4, u = Math.min(Math.max(0, t - free), 4.4 / 1.7); return x + 4.4 * Math.min(t, free) + 4.4 * u - 1.7 * u * u / 2 + run(t - go, 4.4, 1.3); }
/* something a person has with them: its own shape, so far to their right and ahead of them, turning with them */
function beside(q, mesh, side, ahead, half, len, more){ var s = Math.sin(q.turn), c = Math.cos(q.turn); return Object.assign({mesh:mesh, part:true, x:q.x + side * c + ahead * s, y:q.y - side * s + ahead * c, z:q.z, turn:q.turn, half:half, len:len, dark:.02}, more); }
/* who rides. The look is skin + 8 * hair + 64 * trousers, the extras are bits (draw.js). A parent with a child behind, someone delivering food, and a cargo bike */
var PARENT = {look:1 + 8 * 2 + 64 * 1, extra:2, part:"childseat", kid:[.55, .13, .05], kidLook:1 + 8 * 3}, COURIER = {look:4 + 8 * 0 + 64 * 1, extra:16, part:"courier"}, CARGO = {look:3 + 8 * 0 + 64 * 3, extra:1 + 512, part:"bakfiets", ahead:.43, half:.31, len:1.33, kid:[.07, .2, .22], kidLook:2 + 8 * 1}, AHEAD = COURIER;
function others(part, t){
  var l = [], P = PARTS, T = P[part].T, x; function car(x, y, turn, c, van){ l.push({mesh:van ? "van" : "other", x:x, y:y, z:0, turn:turn, half:van ? .97 : .92, len:van ? 2.65 : 2, dark:.84, coat:PAINTS[c], high:van ? 1 : 1 + .02 * c}); }
  function rider(x, y, turn, c, who){ var k = ((Math.floor((turn ? x * Math.sin(turn) : y) * 1.15 * 8 / 6.283) % 8) + 8) % 8, q = {mesh:"bike" + k, x:x, y:y, z:.006, turn:turn, half:.2, len:.8, dark:.6, coat:WHO[c], look:who.look, extra:who.extra}; l.push(q); if (who.part) l.push(beside(q, who.part, 0, who.ahead || 0, who.half || .2, who.len || .8, {coat:who.kid, look:who.kidLook})); }
  if (part == "start"){                                       /* the avenue: traffic from the other side, somebody far ahead, the tram on its own track */
    [58, 104, 171, 188].forEach(function(y, i){ y -= 13.6 * t; if (y > -165) car(-1.7, y, Math.PI, i, i == 2); });
    l.push({mesh:"tram", x:-8.8, y:46 - 11 * t, z:.11, turn:0, half:1.15, len:11.8, dark:.8, front:-1}); }
  var a = part == "start" ? t : part == "ok0" || part == "bad0" ? P.start.T + t : part == "on0" ? P.start.T + P.bad0.T + t : 99;
  if (a < 99){ var y = -78 + 13.5 * a; if (y < 188) car(1.65, y, 0, 4); y = -10.6 - 4.6 * (P.start.T - a) + 31; if (y < 110) rider(PATH, y, 0, 1, PARENT); y = 3 - 4.4 * (a - P.start.T); }
  if (part == "ok0" || part == "on0"){ var o = 95 - 7.8 * (t - T + 9); if (o > 14 && o < 170) car(o, 1.5, -Math.PI / 2, 1); o = 88 - 4.4 * (t - T + 6); if (o > 14 && o < 98) rider(o, 3.62, -Math.PI / 2, 3, CARGO); }
  a = part == "ok1" || part == "bad1" ? t : part == "on1" ? P.bad1.T + t : 99;
  if (a < 99){ rider(82 + 4.4 * a, IN_LANE, Math.PI / 2, 2, AHEAD); o = 61.6 - 4.4 * a; if (o > 14) rider(o, 3.62, -Math.PI / 2, 3, CARGO); if (part != "bad1"){ o = 148 - 7.8 * t; if (o > 14) car(o, 1.5, -Math.PI / 2, 2, true); } }
  if (part == "start" || part[2] == "0" || part[3] == "0"){ x = part == "ok0" || part == "on0" ? Math.max(26.5, 82 - 4.4 * (T - t)) : 26.5; rider(x, mix(-7.4, IN_LANE, ease((x - 26.5) / 5.5)), Math.PI / 2, 2, AHEAD); }      /* stands on the pavement first, then rides on ahead of you */
  a = part == "ok2" || part == "bad2" ? t : part == "on2" ? P.bad2.T + t : 99;
  if (a < 99){                                                 /* the ones from before ride on, also after a mistake */
    var gone = late ? P.bad1.T + P.on1.T : P.ok1.T; x = late ? HER + her2(9) + run(P.on1.T - W3 - 1.6, 4.4, 1.3) : HER + 4.4 * P.ok1.T; var go = part == "ok2" ? 5.6 : P.bad2.T + 8.6;
    rider(82 + 4.4 * (gone + a), IN_LANE, Math.PI / 2, 2, AHEAD); l.push({mesh:"bike" + ((Math.floor(waits(x, 106.2, a, go) * 1.15 * 8 / 6.283) % 8 + 8) % 8), x:waits(x, 106.2, a, go), y:IN_LANE, z:.006, turn:Math.PI / 2, half:.2, len:.8, dark:.6, coat:HERS});
    o = 148 - 7.8 * (late ? P.on1.T : P.ok1.T) - 7.8 * a; if (o > 14) car(o, 1.5, -Math.PI / 2, 2, true);
    if (part != "bad2"){ o = 232 - 7.8 * t; if (o > 14) car(o, 1.5, -Math.PI / 2, 0); } }
  draw.walks.forEach(function(w, i){                          /* people walk up and down the pavement. Alone they keep to their right, so two who meet pass each other */
    var dx = w[2] - w[0], dy = w[3] - w[1], d = Math.hypot(dx, dy), s = (clock + w[5]) * w[4] % (2 * d), back = s > d; if (back) s = 2 * d - s;
    var turn = Math.atan2(dx, dy) + (back ? Math.PI : 0), aside = w[11] || (w[12] ? 0 : (w[1] > -9 && w[1] < 9 || w[0] < 0 ? .2 : .14) * ease(Math.min(s, d - s) / 1.5)), extra = w[9], step = .001 + (clock + w[5]) * w[4] * (extra & 128 ? 6 : extra & 256 ? 5.4 : 4.2);
    var q = {mesh:"who", x:w[0] + dx * s / d + aside * Math.cos(turn), y:w[1] + dy * s / d - aside * Math.sin(turn), z:.12, turn:turn, half:.16, len:.12, dark:.45, coat:w[6], high:w[7], look:w[8], extra:extra, long:w[10], step:step, dry:!!(w[12] || w[11] > 0), group:w[11] ? w[4] : 0}; l.push(q);
    if (w[12] == 1) l.push(beside(q, "rollator", 0, .55, .3, .3, {}));
    if (w[12] == 2) l.push(beside(q, "dog", .55, .6, .12, .42, {step:step * 1.5, dark:.3})); });
  return l;
}
function frame(part, t){
  var r = spot(part, t), p = r[3], turn = r[2], x = r[0], y = r[1];
  if (p.side){ var q = PARTS[part].f(Math.max(0, t - .05)), dx = p.s - q.s, dy = p.side - q.side; if (Math.abs(dx) > .002) turn -= Math.atan2(dy, dx); }
  var nt = set.mood == "night", th = [{mesh:"car", x:x, y:y, z:0, turn:turn, half:.92, len:2.0, dark:.86, brake:p.brake, blink:Math.floor(clock / .36) % 2 == 0 ? +p.blink || 0 : 0, beam:nt ? 1.1 : 0}];
  p.bikes.forEach(function(b){ if (b[0] < -5 || b[2] && b[0] < 20) return; var along = b[2] ? b[0] : b[1], k = ((Math.floor(along * 1.15 * 8 / 6.283) % 8) + 8) % 8; th.push({mesh:"bike" + k, x:b[0], y:b[1], z:.006, turn:b[2] ? Math.PI / 2 : 0, half:.2, len:.8, dark:.6, coat:b[2] ? HERS : null}); });
  if (p.tram !== undefined && p.tram < 75) th.push({mesh:"tram", x:TRACK, y:p.tram, z:.02, turn:0, half:1.15, len:11.8, dark:.8, front:-1, beam:nt ? 1.1 : 0});
  others(part, t, p).forEach(function(q){ th.push(q); });
  var a = follow(p.s), b = SPOT[p.at], k = p.cam, cam = {eye:[], at:[], fov:mix(60, b.fov || 60, k), shift:.05};
  for (var i = 0; i < 3; i++){ cam.eye[i] = mix(a.eye[i], b.eye[i], k); cam.at[i] = mix(a.at[i], b.at[i], k); }
  if (part.slice(1) == "k2" || part == "on2"){ var g = -(p.side || 0) * .8; cam.eye[1] -= g; cam.at[1] -= g; }
  cam.shift = mix(.02, .085, k);
  if (part.slice(1) == "k2" || part == "on2"){ var e = ease((t - PARTS[part].T + 3.4) / 3.2); cam.shift += e * room[1]; cam.side = e * room[0]; }        /* the last picture leaves the bottom, or the right half, to the panel */
  return {cam:cam, things:th};
}

var room = [0, 0];
function measure(){ var e = $("#end"), was = e.hidden; e.style.visibility = "hidden"; e.hidden = false; var r = e.getBoundingClientRect(); room = r.left > innerWidth * .3 ? [.25, 0] : [0, r.height / innerHeight / 2 + .01]; e.hidden = was; e.style.visibility = ""; }

/* ---- the screen ---- */
var canvas = $("#view"), draw = null, clock = 0, part = "start", t = 0, n = 0, results = [], state = "load", hold = false, latch = false, speed = 0, last = 0, busy = false, quality = 1, slow = [], shown = "";
var shared = null, moods = {};
function size(){ var d = Math.min(2, window.devicePixelRatio || 1) * quality, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (canvas.width != w || canvas.height != h){ canvas.width = w; canvas.height = h; } }
function dash(){ var v = Math.round(pace(part, t) * speed * 3.6), l = limit(part, t), k = v + " " + l; if (k == shown) return; shown = k; $("#kmh").textContent = v; $("#limit text").textContent = l; }
function paint(){ if (!draw) return; size(); var f = frame(part, t); draw.draw(f.cam, f.things, clock); dash(); }
function advance(dt){
  var go = (hold || latch) && state == "drive";
  speed += ((go ? 1 : 0) - speed) * Math.min(1, dt * (go ? 5 : 11)); if (!go && speed < .02) speed = 0;                  /* the world slows down, it does not freeze in one frame */
  t += dt * speed; clock += dt * speed; if (t >= PARTS[part].T){ t = PARTS[part].T; arrive(); } return speed > 0 || (hold || latch) && state == "drive";
}
function tick(now){
  if (last) slow.push(now - last); var more = advance(Math.min(.05, (now - last) / 1000 || 0)); last = now; paint(); said();
  if (slow.length > 40){ slow.sort(function(a, b){ return a - b; }); if (slow[20] > 27 && quality > .5) quality *= .8; slow = []; }        /* an older phone gets fewer pixels, not fewer frames */
  if (more) requestAnimationFrame(tick); else { busy = false; last = 0; }
}
var byHand = false;
function wake(){ if (!busy && !byHand){ busy = true; last = 0; requestAnimationFrame(tick); } }
var told = "";
function say(s){ if (s && s != told){ told = s; $("#say").textContent = s; } }
function said(){ $("#done").style.transform = "scaleX(" + Math.min(1, (n + t / PARTS[part].T) / 4).toFixed(3) + ")"; if (state == "drive" && $("#why").classList.contains("on") && results.length && t > 7.5 && part.slice(0, 2) != "ba") $("#why").classList.remove("on"); }

function to(p){ part = p; t = 0; say(SAY[p]); label(); }
function arrive(){
  latch = false; speed = 0;
  if (part.slice(0, 3) == "bad"){ hold = false; state = "drive"; to("on" + part[3]); verdict(false); $("#hint").classList.remove("off"); label(); return; }
  if (n < 3) question(); else finish();
}
function question(){
  state = "ask"; hold = false; var q = Q[n], touched = null; $("#why").classList.remove("on"); $("#ask h2").textContent = q.q; var o = $("#answers"); o.textContent = "";
  q.o.forEach(function(a, i){ var b = document.createElement("button"); b.type = "button"; b.textContent = a; b.onpointerdown = function(){ touched = b; }; b.onclick = function(e){ if (state == "ask" && (e.detail === 0 || touched === b)) answer(i); }; o.append(b); });       /* the thumb that was driving must not answer by letting go: a touch counts only if it also began on the answer */
  document.body.classList.add("asking"); $("#ask").hidden = false; o.hidden = false; $("#go").hidden = true; requestAnimationFrame(function(){ $("#ask").classList.add("on"); o.classList.add("on"); }); $("#ask h2").focus({preventScroll:true}); label();
}
function answer(i){
  var ok = i == Q[n].c; results.push(ok); if (n == 1) late = !ok; document.body.classList.remove("asking"); $("#ask").classList.remove("on"); $("#answers").classList.remove("on"); $("#ask").hidden = true; $("#answers").hidden = true; $("#go").hidden = false; state = "drive";
  var k = n; n++; to((ok ? "ok" : "bad") + k); if (ok) verdict(true); else { $("#why").classList.remove("on"); say("You chose: " + Q[k].o[i] + ". " + (stills() ? "Next" : "Drive on") + " to see what happens."); }
  if (stills()){ if (ok){ t = [1.5, 1.6, 1.7][k]; paint(); } else { t = PARTS[part].T; paint(); verdict(false); part = "on" + k; t = 0; } }
  $("#go").focus({preventScroll:true}); label();
}
function verdict(ok){
  var k = n - 1, q = Q[k], w = $("#why"); w.className = "on " + (ok ? "good" : "bad"); $("#why b").textContent = ok ? GOOD[k] : "Not right. " + WHY[k]; $("#why span").textContent = q.e; $("#why a").href = q.source; w.setAttribute("aria-hidden", "false"); $("#say").textContent = told = (ok ? GOOD[k] : "Not right. " + WHY[k]) + " " + q.e + " " + (SAY[(ok ? "ok" : "on") + k] || "");
}
function finish(){
  state = "end"; hold = false; var ok = results.filter(Boolean).length; $("#why").classList.remove("on"); $("#go").hidden = true; $("#end").hidden = false; $("#end h2").textContent = "You are there."; $("#end p").textContent = ok + " of 3 decisions right.";
  var l = $("#end ol"); l.textContent = ""; results.forEach(function(r, i){ var li = document.createElement("li"); li.className = r ? "good" : "bad"; li.textContent = (r ? "Right: " : "Not right: ") + ["cyclist beside you", "stopping on a cycle lane", "tram from the left"][i]; l.append(li); }); $("#end h2").focus({preventScroll:true}); $("#done").style.transform = "scaleX(1)";
}
function restart(){ n = 0; late = false; results = []; part = "start"; t = 0; speed = 0; hold = latch = false; state = "drive"; $("#end").hidden = true; $("#ask").hidden = $("#answers").hidden = true; document.body.classList.remove("asking"); $("#go").hidden = false; $("#why").classList.remove("on"); $("#hint").classList.remove("off"); told = ""; measure(); paint(); said(); say(SAY.start); label(); }
function label(){ var g = $("#go"), s = stills(), on = latch || hold; g.textContent = s ? "Next" : set.tap ? (on ? "Tap to stop" : "Tap to drive") : "Hold to drive"; if (s) g.removeAttribute("aria-pressed"); else g.setAttribute("aria-pressed", String(on)); g.setAttribute("aria-label", s ? "Next picture" : "Drive"); document.body.classList.toggle("moving", on && state == "drive"); }

/* ---- hold, tap, keyboard, screen reader ---- */
function next(){ if (state != "drive") return; $("#why").classList.remove("on"); t = PARTS[part].T; clock += 1; paint(); arrive(); said(); }
function press(on){ if (state != "drive" || stills()) return; hold = on; if (on){ $("#hint").classList.add("off"); wake(); } label(); }
function toggle(){ if (state != "drive") return; if (stills()) return next(); latch = !latch; $("#hint").classList.add("off"); if (latch) wake(); label(); }
var finger = null, road_ = $("#stage");
road_.addEventListener("pointerdown", function(e){ if (e.target.closest("a, .top, #answers, #end") || finger !== null || e.button > 0) return; finger = e.pointerId; try { road_.setPointerCapture(e.pointerId); } catch(x){} if (stills()) return; if (set.tap) toggle(); else press(true); });
["pointerup", "pointercancel", "lostpointercapture"].forEach(function(k){ road_.addEventListener(k, function(e){ if (e.pointerId !== finger) return; finger = null; if (!set.tap) press(false); }); });
$("#go").addEventListener("click", function(e){ if (e.detail === 0 || stills()) toggle(); });          /* detail 0: a keyboard or a screen reader, which cannot hold */
["contextmenu", "selectstart", "dragstart", "gesturestart", "dblclick"].forEach(function(k){ document.addEventListener(k, function(e){ e.preventDefault(); }, {passive:false}); });
document.addEventListener("touchmove", function(e){ if (e.touches.length > 1 || !e.target.closest("#menu, #end")) e.preventDefault(); }, {passive:false});
document.addEventListener("visibilitychange", function(){ if (document.hidden) halt(); }); addEventListener("blur", halt); function halt(){ hold = latch = false; finger = null; label(); }
var before = null;
function menu(open){ if (open){ halt(); before = document.activeElement; $("#menu").hidden = false; $("#stage").inert = true; marks(); $("#menu h2").focus({preventScroll:true}); } else { $("#menu").hidden = true; $("#stage").inert = false; label(); (state == "ask" ? $("#ask h2") : $("#pause")).focus({preventScroll:true}); } }
$("#pause").onclick = function(){ menu(true); }; $("#on").onclick = function(){ menu(false); }; $("#again").onclick = function(){ menu(false); restart(); }; $("#more").onclick = function(){ restart(); $("#go").focus({preventScroll:true}); };
addEventListener("keydown", function(e){ if (e.key != "Escape" || state == "load") return; if ($("#moods").hidden) menu($("#menu").hidden); else if (set.picked) pick(false); });
function marks(){ document.querySelectorAll("#moods [data-mood]").forEach(function(b){ b.setAttribute("aria-pressed", String(set.picked && b.dataset.mood == set.mood)); }); $("#mood span").textContent = NAME[set.mood]; $("#mood").setAttribute("aria-label", "Mood: " + NAME[set.mood] + ". Change it"); document.querySelectorAll("[data-way]").forEach(function(b){ var w = stills() ? "stills" : set.tap ? "tap" : "hold"; b.setAttribute("aria-pressed", String(b.dataset.way == w)); }); }

/* ---- evening, night, morning or misty: the same moment in four kinds of light, side by side. One tap and you are in it ---- */
var NAME = {evening:"Evening", night:"Night", morning:"Morning", misty:"Misty"}, strip = document.querySelectorAll("#moods [data-mood]");
function strips(){ return Promise.all([].map.call(strip, function(b){ return moodFiles(b.dataset.mood).catch(function(){ return null; }); })).then(function(l){
  l.forEach(function(f, i){ if (!f) return; draw.setMood(f); var was = set.mood; set.mood = f.mood; paint(); set.mood = was; var c = strip[i].querySelector("canvas"); c.width = canvas.width; c.height = canvas.height; c.getContext("2d").drawImage(canvas, 0, 0); });
  if (moods[set.mood]) return moods[set.mood].then(function(f){ draw.setMood(f); paint(); }); }); }
function pick(open){
  if (open){ halt(); speed = 0; $("#menu").hidden = true; $("#stage").inert = true; $("#note").textContent = ""; strip.forEach(function(b){ b.classList.remove("go"); }); marks(); return strips().then(function(){ $("#moods").hidden = false; $("#when").focus({preventScroll:true}); }); }
  $("#moods").hidden = true; $("#stage").inert = false; label(); (state == "ask" ? $("#ask h2") : set.picked ? $("#mood") : $("#go")).focus({preventScroll:true});
}
strip.forEach(function(b){ b.onclick = function(){ if (b.classList.contains("go")) return; $("#note").textContent = ""; mood(b.dataset.mood).then(function(ok){ if (!ok) return; set.picked = true; keep(); marks(); b.classList.add("go"); setTimeout(function(){ pick(false); }, calm.matches ? 0 : 400); }); }; });
$("#mood").onclick = $("#light").onclick = function(){ pick(true); };
document.querySelectorAll("[data-way]").forEach(function(b){ b.onclick = function(){ set.stills = b.dataset.way == "stills"; set.tap = b.dataset.way == "tap"; keep(); marks(); label(); }; });

/* ---- the files ---- */
function get(f){ return fetch("data/" + f).then(function(r){ if (!r.ok) throw new Error(f); return r; }); }
function json(f){ return get(f).then(function(r){ return r.json(); }); }
function packed(f){ return get(f).then(function(r){ return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }); }
function image(f){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ no(new Error(f)); }; i.src = "data/" + f; }); }
function moodFiles(m){ return moods[m] || (moods[m] = Promise.all([json(m + ".json"), json(m + "-mats.json"), image(m + "-sky.webp"), image(m + "-mirror.webp")]).then(function(q){ return {mood:m, numbers:q[0], mats:q[1], sky:q[2], mirror:q[3]}; }).catch(function(e){ delete moods[m]; throw e; })); }
function mood(m){ return moodFiles(m).then(function(f){ set.mood = m; keep(); draw.setMood(f); document.body.dataset.mood = m; marks(); paint(); return true; }).catch(function(){ $("#note").textContent = NAME[m] + " is not on your phone yet. Connect to the internet once."; return false; }); }
function plain(){ document.body.classList.add("plain"); $("#load").hidden = false; $("#load p").textContent = "This phone cannot show the drive. The lessons and practice work as always."; }
function begin(){
  if (!window.DecompressionStream) return plain();
  Promise.all([json("shared.json"), packed("street.bin.gz"), packed("live.bin.gz"), image("surfaces.webp")]).then(function(q){
    try { draw = window.KlaarDraw(canvas, {shared:q[0], street:q[1], live:q[2], surfaces:q[3]}); } catch(e){ console.error(e); }
    if (!draw) return plain(); shared = q[0];
    return mood(set.mood).then(function(ok){ if (!ok) throw new Error("mood"); restart(); return set.picked ? null : pick(true); }).then(function(){ $("#load").hidden = true; if (set.picked) $("#stage").inert = false; window.ready = true; });
  }).catch(function(e){ console.error(e); $("#load p").textContent = "The drive did not load. Connect to the internet once and try again."; });
}
canvas.addEventListener("webglcontextlost", function(e){ e.preventDefault(); location.reload(); });
addEventListener("resize", function(){ measure(); paint(); if (!$("#moods").hidden) strips(); }); calm.addEventListener("change", label);
/* for the tests and the pictures: jump to a moment */
window.KlaarDrive = {show:function(p, at, time, cam){ part = p; t = at < 0 ? PARTS[p].T : at; clock = time || 0; if (!cam) return paint(); size(); var f = frame(p, t); draw.draw(Object.assign(f.cam, {shift:0, side:0}, cam), f.things, clock); }, parts:PARTS, now:function(){ return {state:state, part:part, t:t, n:n, results:results.slice(), speed:speed, quality:quality}; }, frame:frame, pace:pace, limit:limit, manual:function(on){ byHand = on; }, go:press, roll:function(v){ speed = v; paint(); }, pixels:function(k){ quality = k; paint(); }, step:function(s){ for (var i = 0; i < s * 20; i++) advance(.05); paint(); said(); }, stats:function(){ return draw.stats(); }, street:function(){ return shared; }, late:function(v){ late = v; }, clock:function(v){ clock = v; }, paint:paint, gl:function(){ return draw.gl; }};
if ("serviceWorker" in navigator && !ask.has("nosw")) navigator.serviceWorker.register("sw.js").catch(function(){});
begin();
})();
