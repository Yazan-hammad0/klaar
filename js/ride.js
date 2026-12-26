/* The rides of a guided lesson: which moments they go past, and who is where at every second. js/guide.js is the screen.
   A moment is a flat map (js/map.js), set in the street by the translator (js/scene.js). Here everybody in it starts to move:
   they follow the arrow of the map, one after the other in the order of the rules, and never closer to each other than ROOM.
   Times are worked out, not written down, so a new moment needs only its map, the order and one line why. tests/ride.py follows every second. */
var KLAAR_RIDE = (function(){
"use strict";
var S = window.KLAAR_STREET, C = window.KLAAR_SCENE, PI = Math.PI;
var RVV = "https://www.government.nl/site/binaries/site-content/collections/documents/2024/02/09/road-traffic-signs-and-regulations-in-the-netherlands/Road+Traffic+Signs+and+Regulations+in+the+Netherlands.pdf#page=", RIGHT = RVV + 25, TURN = RVV + 26, SIGN = RVV + 43;

/* ---- the moments. order: who goes after whom, by id. Everybody before "you" goes first; everybody after "you" waits for you.
   from: the question of the app it comes from. review: a new variation, written from src, that a person who knows the rules still has to read ---- */
function you(go, o){ return Object.assign({at:"S", you:1, id:"you", go:go}, o); }
function car(id, at, go, o){ return Object.assign({at:at, id:id, go:go}, o); }
function bike(id, at, go, o){ return Object.assign({at:at, k:"bike", id:id, go:go}, o); }
function tram(at){ return Object.assign({at:at, k:"tram", id:"tram", go:"straight"}, at === "W" ? {x:30} : {x:170}); }
var BESIDE = {at:undefined, x:142, y:178, r:0};
function cross(items, o){ return Object.assign({g:"cross", items:items}, o); }
function teeth(at, o){ return Object.assign({teeth:[at], signs:[[at, "give-way"]]}, o); }
var RING_IN = {g:"round", teeth:["S"], signs:[["S", "give-way"]], items:[
  {at:"S", you:1, id:"you", x:115, y:176, r:0, path:"M115 154V138Q118 128 128 118", run:"M115 176V140Q117 128 129 118Q138 112 156 114L190 115"},
  {id:"a", x:77, y:123, r:135, path:"M88 131A32 32 0 0 0 128 116", pre:"M100 67A33 33 0 0 0 77 123", run:"M77 123A33 33 0 0 0 133 100A33 33 0 0 0 100 67A33 33 0 0 0 67 100"}]};
var RING_OUT = {g:"round", cycle:1, note:"Built-up area", tline:[[73, 150, 98, 150, -1]], items:[
  {at:"S", you:1, id:"you", x:85, y:134, r:180, path:"M85 152V190", pre:"M112 69A33 33 0 0 0 67 100Q67 114 77 122Q85 128 85 134"},
  {k:"bike", id:"a", x:58, y:152, r:125, path:"M66 158A66 66 0 0 0 112 165", pre:"M39 75A66 66 0 0 0 58 152", run:"M58 152A66 66 0 0 0 100 166A66 66 0 0 0 166 100"}]};

/* WATCH: the six rules, one moment each. The rule and the why are the step of the lesson with this name (js/lessons.js) */
var WATCH = [
  {rule:"rightFirst", from:"x-d-xwqpd4", src:RIGHT, map:cross([you("straight"), car("a", "E", "straight")]), order:["a", "you"], points:{a:"A car from your right"}, good:"It drives on first. You wait, then you go."},
  {rule:"bikeFirst", src:RIGHT, map:cross([you("straight"), bike("a", "E", "straight")]), order:["a", "you"], points:{a:"A cyclist from your right"}, good:"The cyclist rides on first. You wait, then you go."},
  {rule:"tramFirst", src:RIGHT, map:cross([you("straight"), tram("W")], {rails:1}), order:["tram", "you"], points:{tram:"A tram from your left"}, good:"The tram goes first, although it comes from your left. Then you go."},
  {rule:"signsWin", src:SIGN, map:cross([you("straight"), car("a", "E", "right")], teeth("E")), order:["you", "a"], points:{a:"Shark teeth: this car waits"}, good:"You drive on. The car waits behind the shark teeth until you have passed."},
  {rule:"turnStraight", from:"d21", src:TURN, text:"cycle path", map:cross([you("right"), bike("a", undefined, "straight", {x:142, y:165})], {cycle:1}), order:["a", "you"], under:["a"], points:{a:"Goes straight on"}, good:"She rides straight on first. Then you turn."},
  {rule:"leftWaits", from:"x-d-85nudc", src:TURN, map:cross([you("left"), car("a", "N", "right")]), order:["a", "you"], points:{a:"It turns right, into the same street"}, good:"The oncoming car turns right first. Then you turn left."}
];
/* nothing is asked here: you drive on, and there is traffic */
var FREE = {
  homes:{quiet:true, map:cross([you("straight"), car("a", "N", "straight")]), order:["a", "you"]},
  avenue:{quiet:true, map:cross([you("straight"), car("a", "E", "right")], teeth("E")), order:["you", "a"]},
  shops:{quiet:true, map:cross([you("straight"), car("a", "N", "straight"), car("b", "W", "right")], teeth("W")), order:["a", "you", "b"]},
  tram:{quiet:true, map:cross([you("straight"), car("a", "N", "straight")], {rails:1}), order:["a", "you"]}
};
/* TRY: another order, other sides, and often two others at once. why: one line, said after a wrong choice, about everybody you could choose.
   also: other rules that the street needs; the hint names all of them */
var TRY = [
  {id:"t-both", rule:"bikeFirst", from:"d14", src:RIGHT, map:cross([you("straight"), car("a", "W", "straight"), bike("b", "E", "straight")]), order:["b", "you", "a"], also:["rightFirst"], why:"The cyclist comes from your right. The car comes from your left, so it waits."},
  FREE.shops,
  {id:"t-tram", rule:"tramFirst", from:"x-d-18lczxv", src:RIGHT, map:cross([you("straight"), tram("W"), car("a", "N", "left")], {rails:1}), order:["tram", "you", "a"], also:["turnStraight"], why:"A tram goes first from any side. The car turns left, so it waits for you."},
  {id:"t-left", rule:"rightFirst", review:true, src:RIGHT, map:cross([you("straight"), bike("b", "W", "straight"), car("a", "E", "straight")]), order:["a", "you", "b"], also:["bikeFirst"], why:"The car comes from your right. The cyclist comes from your left, so that one waits."},
  {id:"t-teeth", rule:"signsWin", review:true, src:SIGN, map:cross([you("right"), car("a", "W", "straight"), bike("b", undefined, "straight", {x:52, y:142, r:90})], teeth("S", {cycle:1})), order:["b", "a", "you"], why:"The shark teeth are yours, so the cyclist and the car both go first."},
  FREE.homes,
  {id:"t-opp", rule:"turnStraight", review:true, src:TURN, map:cross([you("left"), car("a", "N", "straight"), car("b", "W", "left")], teeth("W")), order:["a", "you", "b"], under:["b"], also:["signsWin"], why:"The oncoming car goes straight on. The other car has the shark teeth, so it waits."},
  {id:"t-turns", rule:"leftWaits", review:true, src:TURN, map:cross([you("right"), car("a", "N", "left")]), order:["you", "a"], why:"You turn into the same street, and the one who turns left waits."},
  FREE.avenue,
  {id:"t-beside", rule:"turnStraight", from:"x-d-17ziao7", src:TURN, map:cross([you("right"), bike("b", undefined, "straight", BESIDE), car("a", "W", "straight")], {cycle:1}), order:["b", "you", "a"], also:["rightFirst"], why:"The cyclist goes straight on. The car comes from your left, so it waits."},
  {id:"t-ring", rule:"signsWin", from:"x-d-1srv5k", src:SIGN, map:RING_IN, order:["a", "you"], why:"The shark teeth are yours, so the car on the roundabout goes first."},
  {id:"t-three", rule:"rightFirst", from:"x-d-1u561sj", src:TURN, map:cross([you("left"), car("a", "N", "straight"), car("b", "E", "straight")]), order:["a", "b", "you"], also:["turnStraight"], why:"You turn left past the oncoming car, and the other car comes from your right."}
];
/* TEST: ten moments, none of them the same as in TRY */
var TEST = [
  {id:"e-right", rule:"rightFirst", review:true, src:RIGHT, map:cross([you("straight"), car("a", "W", "straight"), car("b", "E", "straight")]), order:["b", "you", "a"], why:"One car comes from your right. The other has you on its right, so it waits."},
  {id:"e-walk", rule:"turnStraight", from:"d22", review:true, src:TURN, map:cross([you("right"), {k:"ped", id:"b", x:152, y:126, path:"M152 120V80"}, car("a", "N", "left")]), order:["b", "you", "a"], why:"The pedestrian crosses the street you turn into. The car turns left, so it waits."},
  FREE.tram,
  {id:"e-tram", rule:"tramFirst", review:true, src:RIGHT, map:cross([you("straight"), tram("E"), car("a", "W", "straight")], {rails:1}), order:["tram", "you", "a"], why:"A tram goes first from any side. The car comes from your left, so it waits."},
  {id:"e-ring", rule:"signsWin", from:"x-d-bi92gc", src:SIGN, slow:true, map:RING_OUT, order:["a", "you"], why:"The shark teeth on your road are before the cycle path."},
  {id:"e-lefts", rule:"leftWaits", from:"x-d-1lkbsxo", src:TURN, map:cross([you("left"), car("a", "N", "right"), car("b", "E", "straight")]), order:["a", "b", "you"], why:"You turn left, so you wait for the oncoming car, and for the one from your right."},
  {id:"e-bikes", rule:"bikeFirst", review:true, src:RIGHT, map:cross([you("straight"), bike("b", "W", "straight"), car("a", "N", "left")]), order:["you", "b", "a"], why:"The cyclist comes from your left, and the car turns left. Both wait for you."},
  FREE.shops,
  {id:"e-avenue", rule:"signsWin", review:true, src:SIGN, map:cross([you("straight"), car("a", "E", "right"), car("b", "N", "left")], teeth("E")), order:["you", "b", "a"], why:"One car stands behind shark teeth, the other turns left. Both wait for you."},
  {id:"e-lane", rule:"turnStraight", from:"x-d-daoxca", review:true, src:TURN, map:cross([you("right"), bike("b", undefined, "straight", BESIDE), car("a", "N", "left")], {cycle:1}), order:["b", "you", "a"], why:"The cyclist beside you goes straight on. The car turns left, so it waits."},
  {id:"e-many", rule:"bikeFirst", from:"x-d-1doaich", review:true, src:TURN, map:cross([you("left"), car("a", "N", "straight"), bike("b", "E", "straight"), car("c", "W", "right")], {cycle:1}), order:["a", "b", "c", "you"], free:["c"], why:"You turn left past the oncoming car, and the cyclist comes from your right."},
  {id:"e-both", rule:"tramFirst", review:true, src:RIGHT, map:cross([you("straight"), tram("W"), car("a", "E", "straight")], {rails:1}), order:["tram", "a", "you"], why:"A tram goes first from any side, and the car comes from your right."}
];
/* who you have to let go first: before you in the order, and not somebody who does not cross your way */
function before(m){ var i = m.order.indexOf("you"); return m.order.slice(0, i).filter(function(x){ return (m.free || []).indexOf(x) < 0; }); }

/* ---- movement ---- */
/* metres gone after t seconds, from pieces of [seconds, speed at the end]; then it keeps the last speed */
function mv(v0, list){
  function each(t, f){ var v = v0; for (var i = 0; i < list.length; i++){ var d = list[i][0], a = (list[i][1] - v) / d, u = Math.min(t, d); if (f(v, a, u, t <= d)) return; t -= d; v = list[i][1]; } f(v, 0, t, true); }
  return {at:function(t){ var s = 0; if (t <= 0) return v0 * t; each(t, function(v, a, u, last){ s += v * u + a * u * u / 2; return last; }); return s; },
    slow:function(t){ var b = false; if (t <= 0) return v0 < .1; each(t, function(v, a, u, last){ if (last) b = a < -.5 || v + a * u < .1; return last; }); return b; }};
}
/* a line of points, walked by the metre; before its start and after its end it goes straight on */
function line(l){
  var d = [0], i, n; l = l.filter(function(p, k){ return !k || Math.hypot(p[0] - l[k - 1][0], p[1] - l[k - 1][1]) > .001; }); n = l.length - 1; for (i = 1; i <= n; i++) d.push(d[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  var at = function(s){ var k = 0; if (s >= d[n]) k = n - 1; else if (s > 0){ var a = 0, b = n; while (b - a > 1){ var c = a + b >> 1; if (d[c] <= s) a = c; else b = c; } k = a; } var p = l[k], q = l[k + 1], u = (s - d[k]) / (d[k + 1] - d[k]); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; };
  return {long:d[n], at:at, pose:function(s, half){ var a = at(s - half), b = at(s + half), p = at(s); return [half > 1 ? (a[0] + b[0]) / 2 : p[0], half > 1 ? (a[1] + b[1]) / 2 : p[1], Math.atan2(b[0] - a[0], b[1] - a[1])]; }};
}
var BEND = {right:4.6, left:6.4};
/* the way somebody goes: 0 is where they stand when the world stops. A turn is a real bend between the two lanes */
function way(u, map){
  var q = u.thing, dir = [Math.sin(q.turn), Math.cos(q.turn)], me = [q.x, q.y], back = u.pre ? u.pre.slice() : [[me[0] - dir[0] * 60, me[1] - dir[1] * 60]], l = u.fwd, zero;
  if (u.kind === "tram" && q.front < 0) dir = [-dir[0], -dir[1]], back = [[me[0] - dir[0] * 60, me[1] - dir[1] * 60]];
  if (!u.pre) back.push(me); zero = line(back).long;
  var go = [];
  if (!l) go = [[me[0] + dir[0] * 90, me[1] + dir[1] * 90]];
  else if (map.g === "cross" && (u.item.go === "left" || u.item.go === "right")){
    var e = l[l.length - 1], f = l[l.length - 4], h = Math.hypot(e[0] - f[0], e[1] - f[1]), o = [(e[0] - f[0]) / h, (e[1] - f[1]) / h], to = (e[0] - me[0]) * dir[0] + (e[1] - me[1]) * dir[1], R = Math.min(u.kind === "bike" ? 3 : BEND[u.item.go], to - .05), c = [me[0] + dir[0] * to, me[1] + dir[1] * to], n = 14;
    for (var i = 0; i <= n; i++){ var a = i / n * PI / 2; go.push([c[0] - dir[0] * R * (1 - Math.sin(a)) + o[0] * R * (1 - Math.cos(a)), c[1] - dir[1] * R * (1 - Math.sin(a)) + o[1] * R * (1 - Math.cos(a))]); }
    go.push([c[0] + o[0] * 90, c[1] + o[1] * 90]);
  } else if (u.item.run || map.g !== "cross"){ go = l.filter(function(p){ return (p[0] - me[0]) * dir[0] + (p[1] - me[1]) * dir[1] > .3 || Math.hypot(p[0] - me[0], p[1] - me[1]) > 6; }); for (var k = 0; k < 40; k++) go = go.map(function(p, j){ return j && j < go.length - 1 ? [(go[j - 1][0] + 2 * p[0] + go[j + 1][0]) / 4, (go[j - 1][1] + 2 * p[1] + go[j + 1][1]) / 4] : p; }); }
  else if (u.kind === "ped"){ var z = l[l.length - 1], w = Math.hypot(z[0] - me[0], z[1] - me[1]); go = [[me[0] + (z[0] - me[0]) / w * (w + 30), me[1] + (z[1] - me[1]) / w * (w + 30)]]; }
  else go = [[me[0] + dir[0] * 90, me[1] + dir[1] * 90]];
  var L = line(back.concat(go)); return function(d){ return L.pose(zero + d, {car:1.3, tram:1, bike:.4, ped:.1, bus:3}[u.kind]); };
}

/* room between two people or cars, seen from above */
function corners(q){ var s = Math.sin(q.turn), c = Math.cos(q.turn); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function(k){ return [q.x + k[0] * q.half * c + k[1] * q.len * s, q.y - k[0] * q.half * s + k[1] * q.len * c]; }); }
function reach(p, a, b){ var x = b[0] - a[0], y = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return Math.hypot(p[0] - a[0] - k * x, p[1] - a[1] - k * y); }
function within(p, B){ var n = 0; for (var i = 0; i < 4; i++){ var a = B[i], b = B[(i + 1) % 4]; n += (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0 ? 1 : -1; } return Math.abs(n) === 4; }
function gap(p, q){ if (Math.hypot(p.x - q.x, p.y - q.y) > p.len + q.len + p.half + q.half + 2) return 9; var A = corners(p), B = corners(q), m = 9; [[A, B], [B, A]].forEach(function(x){ x[0].forEach(function(c){ if (within(c, x[1])) m = 0; for (var i = 0; i < 4; i++) m = Math.min(m, reach(c, x[1][i], x[1][(i + 1) % 4])); }); }); return m; }

var PRE = 6.4, ROOM = .8, SPEED = {car:6, tram:6, bike:4.2, ped:1.35}, ROLL = {car:1.2, tram:1.2, bike:1.2, ped:.5}, COME = {car:6.4, tram:6, bike:4.2, ped:1.2};
var made = {};
/* a moment, ready to drive: at(how, t) says where everybody is. how: good (as the rules say), idle (you waited for somebody who waited for you), bad (you drove on) */
function build(m){
  var key = JSON.stringify([m.map, m.order, !!m.quiet]); if (made[key]) return made[key];
  var f = C.read(m.map, m.text || ""); if (f.why) throw new Error("ride: " + f.why);
  var after = 8.3, far = m.map.g === "round", U = {}, ids = []; f.users.forEach(function(u){ var id = u.item.id; ids.push(id); U[id] = {id:id, u:u, kind:u.kind, way:way(u, m.map), turns:u.item.go === "left" || u.item.go === "right" || (m.map.g === "round" && id === "you")}; });
  var fast = m.slow ? 6 : 8.3, rolls = 5, YOU = m.quiet ? mv(fast, [[2.4, fast], [PRE - 2.4, rolls]]) : mv(fast, [[2.6, fast], [PRE - 2.6, 0]]);
  /* a car comes slowly to the junction, whoever goes first: the way they come does not give the answer away */
  function come(k, t){ return k.id === "you" ? YOU.at(PRE + t) - YOU.at(PRE) : -mv(ROLL[k.kind], [[2.6, COME[k.kind]]]).at(-t); }
  function start(k, s){ var v = SPEED[k.kind] * (k.turns ? .72 : 1), r = ROLL[k.kind]; if (k.id === "you") return m.quiet ? mv(rolls, [[2.5, fast]]) : mv(0, [[s, 0], [v / 2, v], [3, after]]); var full = SPEED[k.kind]; if (s < .3) return mv(r, [[(v - r) / 1.8, v], [2, v], [1.5, full]]); var stop = Math.min(.5, s); return mv(r, [[stop, 0], [Math.max(.01, s - stop), 0], [v / 1.8, v], [2, v], [1.5, full]]); }
  function pose(k, d){ var p = k.way(d), q = k.u.thing; return {x:p[0], y:p[1], turn:p[2], half:q.half, len:q.len}; }
  var REST = 60, first = before(m);
  /* how much room p needs: more behind somebody you let go first, less beside somebody who passes in the other lane */
  function room(id, p, d, o, q, gone){ if (Math.cos(p.turn - q.turn) < -.98) return .6; if (!gone || d < .3) return .55; if (Math.cos(p.turn - q.turn) > .98 && Math.abs((p.x - q.x) * Math.cos(p.turn) - (p.y - q.y) * Math.sin(p.turn)) > 1.2) return .5; return id === "you" && d > .8 && first.indexOf(o) >= 0 && (U[o].kind === "bike" || U[o].kind === "ped") ? 2 : ROOM; }
  /* behind a cyclist you do not go faster than they do */
  first.forEach(function(id){ if (U[id].kind !== "bike") return; var p = pose(U.you, 30), q = pose(U[id], 30); if (Math.cos(p.turn - q.turn) > .98 && Math.abs((p.x - q.x) * Math.cos(p.turn) - (p.y - q.y) * Math.sin(p.turn)) < 2) after = SPEED.bike; });
  /* one after the other: each starts as soon as it stays clear of everybody who goes before, and of who still waits */
  function plan(late){
    var go = {}, done = []; m.order.forEach(function(id){ var k = U[id], s = id === "you" ? (late || 0) + (first.length ? 1.2 : .3) : !m.quiet && done.indexOf("you") >= 0 && (m.free || []).indexOf(id) < 0 ? go.you.from + .5 : 0, end = 18;
      if (id === "you" && m.quiet){ go[id] = start(k, 0); done.push(id); return; }
      for (; s < end; s += .25){ var g = start(k, s), ok = true; for (var t = 0; t < 18 && ok; t += .15){ var d = g.at(t); if (d > (id === "you" ? 26 : 36)) break; var p = pose(k, d); ok = ids.every(function(o){ if (o === id) return true; var w = done.indexOf(o) >= 0, q = pose(U[o], w ? go[o].at(t) : start(U[o], REST).at(t)); return gap(p, q) >= room(id, p, d, o, q, w); }); } if (ok){ go[id] = g; go[id].from = s; break; } }
      if (!go[id]) throw new Error("ride: " + id + " never finds room in " + (m.id || m.rule || "a quiet moment")); done.push(id); });
    ids.forEach(function(id){ if (!go[id]) throw new Error("ride: " + id + " has no place in the order"); }); return go;
  }
  var good = plan(0), runs = {good:{go:good}}, clear = 0; while (clear < 20 && U.you && good.you.at(clear) < (m.map.g === "round" ? 26 : 24)) clear += .1; runs.good.T = clear;
  if (!m.quiet){ var late = plan(good.you.from + 2.4); clear = 0; while (clear < 24 && late.you.at(clear) < 24) clear += .1; runs.idle = {go:late, T:clear}; }
  /* a mistake: you drive on and somebody brakes for you. Both come as far as they can without touching */
  function wrong(id){
    var name = "bad-" + id; if (runs[name]) return name; var a = U.you, b = U[id], best = null, x, y, slowly = b.kind === "ped" ? .5 : 1;
    for (x = far ? 9 : 5.6; x >= .8; x -= .3) for (y = (far ? 13 : 4.4) * slowly; y >= .5 * slowly; y -= .3 * slowly){ if (best && x + y / slowly <= best[2]) continue; var p = dash(x, .25), q = nudge(b, y), ok = true;
      for (var t = 0; t < 5.5 && ok; t += .1){ var P = pose(a, p.at(t)); ok = ids.every(function(o){ return o === "you" || gap(P, pose(U[o], o === id ? q.at(t) : start(U[o], REST).at(t))) >= .8; }); } if (ok) best = [p, q, x + y / slowly]; }
    if (!best) throw new Error("ride: no safe mistake with " + id + " in " + m.id); var go = {}; ids.forEach(function(o){ go[o] = o === "you" ? best[0] : o === id ? best[1] : start(U[o], REST); }); runs[name] = {go:go, T:far ? 5.6 : 4}; return name;
  }
  function dash(d, wait){ var v = Math.min(4, Math.sqrt(2.6 * d)), up = v / 2.6, down = v / 5; var flat = Math.max(.01, (d - v * up / 2 - v * down / 2) / v); return mv(0, [[wait, 0], [up, v], [flat, v], [down, 0]]); }
  function nudge(k, d){ var r = ROLL[k.kind], v = Math.max(r, Math.min(SPEED[k.kind] * .7, Math.sqrt(3 * d))), up = Math.max(.01, (v - r) / 2.4), down = v / 5, left = d - (r + v) / 2 * up - v * down / 2; return left < 0 ? mv(r, [[2 * d / r, 0]]) : mv(r, [[up, v], [Math.max(.01, left / v), v], [down, 0]]); }
  function at(how, t, clock){
    var R = runs[how]; return ids.map(function(id){ var k = U[id], q = k.u.thing, g = R.go[id], d = t <= 0 ? come(k, t) : g.at(t), p = pose(k, d), o = Object.assign({}, q, p, {id:id}), slow = t <= 0 ? id === "you" && YOU.slow(PRE + t) : g.slow(t);
      if (id === "you"){ o = Object.assign(S.you(p.x, p.y, p.turn, {brake:slow}), {id:id}); if (k.turns && t < (g.from || 0) + 5) o.blink = q.blink; }
      else if (k.kind === "bike"){ var b = S.bike(p.x, p.y, p.turn, d + 50, 0); o = Object.assign(b, {coat:q.coat, id:id}); }
      else if (k.kind === "tram"){ o.turn = 0; o.x = p.x; o.y = p.y; }
      else if (k.kind === "ped") o.step = .001 + (d + 20) * 3.4;
      else if (t > (g.from || 0) + 5){ o.blink = 0; o.sig = ""; }
      return o; });
  }
  return made[key] = {m:m, f:f, pack:f.pack, place:f.place, users:f.users, ids:ids, U:U, first:first, runs:runs, wrong:wrong, at:at, pre:PRE};
}
/* what a choice makes happen (somebody who does not cross your way counts neither way): you did not let somebody go (bad), or you waited for somebody who waited for you (idle) */
function answer(b, picked){ var miss = b.first.filter(function(id){ return picked.indexOf(id) < 0; }), extra = picked.filter(function(id){ return b.first.indexOf(id) < 0 && (b.m.free || []).indexOf(id) < 0; }); return miss.length ? {ok:false, who:miss[0], how:b.wrong(miss[0])} : extra.length ? {ok:false, who:extra[0], how:"idle"} : {ok:true, how:"good"}; }
/* names you can check in the picture: by colour, never by side. side(): the same person for somebody who cannot see the picture */
var COLOUR = ["White", "Red", "Blue", "White"];
function name(b, id){ var i = b.m.map.items.findIndex(function(x){ return x.id === id; }), k = b.U[id].kind; return k === "bike" ? "Cyclist" : k === "tram" ? "Tram" : k === "ped" ? "Pedestrian" : COLOUR[i % 4] + " car"; }
function side(b, id){ var i = b.U[id].u.item, a = i.at, w = i.go === "left" ? ", turns left" : i.go === "right" ? ", turns right" : ", goes straight on"; if (b.m.map.g === "round") return i.k === "bike" ? "on the cycle path across your exit" : "on the roundabout, from your left"; if (i.k === "ped") return "walks across the street you turn into"; return (a === "W" ? "from your left" : a === "E" ? "from your right" : a === "N" ? "coming towards you" : i.r === 90 ? "on the cycle path, from your left" : "beside you on the right") + w; }
/* what the junction looks like, in words, for the same reason */
function scene(b){ var m = b.m.map, y = b.U.you.u.item, w = m.g === "round" ? (m.cycle ? "You leave a roundabout. Shark teeth are on your road, before a cycle path." : "You come to a roundabout. Shark teeth and a give-way sign are in front of you.") : (m.teeth ? (m.teeth[0] === "S" ? "Shark teeth and a give-way sign are in front of you." : "Shark teeth and a give-way sign on the street to your " + (m.teeth[0] === "E" ? "right." : "left.")) : "No signs and no shark teeth.") + (m.rails ? " Tram rails cross your road." : "") + (y.go === "left" ? " You turn left." : y.go === "right" ? " You turn right." : " You go straight on."); return w; }

return {WATCH:WATCH, TRY:TRY, TEST:TEST, FREE:FREE, build:build, before:before, answer:answer, name:name, side:side, scene:scene, gap:gap, mv:mv, PRE:PRE};
})();
window.KLAAR_RIDE = KLAAR_RIDE;
