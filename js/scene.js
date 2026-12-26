/* A question's flat map (js/map.js) set in the street, as one still picture.
   read(map, text) is the translator: it takes the map a question already has and puts the same road users, directions, lines and lights in a place
   that fits. It never bends a situation: when nothing fits it gives {why}, and the flat map stays. tests/scene.py compares every picture with its map.
   How: one table per place says which metre belongs to which line of the map (lane to lane, kerb to kerb, 0.15 m per unit outside the road).
   Everybody, and every arrow, goes through the same table. Local metres: u to the right of the map, v up the map. */
var KLAAR_SCENE = (function(){
"use strict";
var S = window.KLAAR_STREET, PI = Math.PI, W = 400, H = 300; window.KLAAR_PLACE.paths = {drive:"look/a2/drive/data/", places:"look/a2/places/"};
/* a table of [map units from the middle, metres], the same to both sides; after its end 0.15 m per unit */
function along(t){ return function(d){ var a = Math.abs(d), i = 0, g = d < 0 ? -1 : 1, n = t.length - 1; if (a >= t[n][0]) return g * (t[n][1] + (a - t[n][0]) * .15); while (a > t[i + 1][0]) i++; var p = t[i], q = t[i + 1]; return g * (p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0])); }; }
/* at: the middle in the place; turn: which way the top of the map looks (clockwise from +y); u, v: the tables. lane: the road has a cycle lane with a painted line */
var PLACES = {
  homes:{pack:"homes", at:[36, 0], turn:0, u:along([[0, 0], [15, 1.25], [30, 2.5]]), v:along([[0, 0], [15, 1.25], [30, 2.6]])},
  tram:{pack:"", lane:true, at:[S.XC, 0], turn:PI / 2, u:along([[0, 0], [15, 1.4], [30, 2.7], [36, 2.75], [48, 4.4]]), v:along([[0, 0], [15, 1.65], [30, 3.4]])},
  avenue:{pack:"", at:[0, 0], turn:0, u:along([[0, 0], [15, 1.6], [30, 3.2], [36, 5], [42, 6.1], [48, 9.15]]), v:along([[0, 0], [15, 1.35], [30, 4.4]])},
  side:{pack:"", at:[0, 0], turn:-PI / 2, u:along([[0, 0], [15, 1.35], [30, 4.4]]), v:along([[0, 0], [15, 1.6], [30, 3.2], [36, 5], [42, 6.1], [48, 9.15]])},   /* the same junction, out of the side street: the shark teeth are in front of you */
  shopside:{pack:"shops", at:[62, 0], turn:PI / 2, u:along([[0, 0], [15, 1.55], [30, 3.1], [48, 4.9]]), v:along([[0, 0], [15, 1.4], [30, 2.8]])},
  round:{pack:"roundabout", at:[0, 0], turn:PI / 2},
  shops:{pack:"shops", at:[0, 0], turn:PI / 2, u:along([[0, 0], [20, 1.5], [40, 3.1], [48, 4.45], [52, 4.2], [60, 6]]), v:function(d){ return d * .15; }}
};
var SPOT = 108;                       /* shopping street: here the parking places on both sides are free */
/* the roundabout: round the middle by angle, on the roads beside it straight, and smooth in between */
var RING = along([[0, 0], [18, 10], [32, 13], [46, 16], [66, 22.2]]), ACROSS = along([[0, 0], [15, 1.75], [30, 3.4]]);
function ringWarp(cycle){ var out = along(cycle ? [[0, 0], [32, 13], [46, 16], [48, 19.6], [50, 20.3], [66, 22.2]] : [[0, 0], [32, 13], [46, 16], [62, 17.1], [90, 23]]);
  return function(x, y, rides){ var r = Math.hypot(x, y) || 1, q = RING(r) / r, k = rides ? 0 : S.ease((r - 34) / 16), up = Math.abs(y) > Math.abs(x); return [S.mix(x * q, up ? ACROSS(x) : out(x), k), S.mix(y * q, up ? out(y) : ACROSS(y), k)]; }; }

/* ---- which place fits, or why none does ---- */
var ARM = {S:[115, 162, 0], E:[162, 85, -90], N:[85, 38, 180], W:[38, 115, 90]}, LONG = {car:14, bus:24, tram:34};
var GO = {straight:"M0 -20V-118", left:"M0 -20V-50Q0 -77 -27 -77H-82", right:"M0 -20V-33Q0 -47 14 -47H52", uturn:"M0 -20V-46Q0 -62 -20 -62Q-40 -62 -40 -42V0"};   /* the arrows of js/map.js */
var NONE = {motor:"no motorway yet", exit:"no motorway yet", lanes:"no road with two lanes in your direction yet"}, FROM = {drive:"no petrol station yet", unpaved:"no unpaved road yet", woonerf:"no woonerf yet", exit:"no side street behind a raised kerb yet"};
var KNOWN = {cross:["cycle", "rails", "lights", "teeth", "signs"], round:["cycle", "teeth", "signs", "tline"], road:["zebra", "stop", "park"]};
function choose(m, text){
  var no = function(w){ return {why:w}; }, it = m.items || [], t = text || "", bare = /no signs or (road )?markings/i.test(t), out = /^Outside/.test(m.note || "");
  if (NONE[m.g]) return no(NONE[m.g]); if (m.g === "tee") return no(FROM[m.from] || "no such side road yet"); if (!KNOWN[m.g]) return no("no such road yet");
  if (it.some(function(i){ return i.k === "blind"; })) return no("nobody with a white cane yet"); if (it.some(function(i){ return i.lbl === "Moped"; })) return no("no moped yet");
  var odd = it.filter(function(i){ return ["car", "bus", "tram", "bike", "ped"].indexOf(i.k || "car") < 0 || i.tow || i.rope || i.hazard || i.kid; }); if (odd.length) return no("no " + (odd[0].k || "car like this") + " yet");
  if (!it.some(function(i){ return i.you; })) return no(m.rails ? "no zebra crossing over tram rails yet" : "you are not in this picture");
  if (m.plights) return no("no light for pedestrians yet"); if (out) return no("no " + (m.g === "round" ? "roundabout" : "road") + " outside a built-up area yet");
  if (m.g === "cross" && (m.lights || []).some(function(l){ return l[1] === "blink" || l[2] === "blink"; })) return no("no junction with flashing amber lights yet");
  if (m.g === "cross" && m.teeth && !m.signs) return no("our shark teeth always stand with a sign, here there is none");
  if (m.g === "road" && m.rails) return no("no tram stop without a platform yet");
  var more = Object.keys(m).filter(function(k){ return ["g", "items", "note"].indexOf(k) < 0 && KNOWN[m.g].indexOf(k) < 0; }); if (more.length || (m.spots && m.spots.length)) return no("not there yet: " + more.join(", "));
  if (m.g === "cross"){
    if (it.some(function(i){ return i.k === "bus"; })) return no("no junction without markings that is wide enough for a bus");
    if (m.lights && (m.lights.length > 1 || m.lights[0][0] !== "S")) return no("no junction with these lights yet");
    if (m.teeth){   /* the three junctions with shark teeth and a give-way sign: which road has them says which one it is */
      var arm = m.teeth.join(), arms = it.map(function(i){ return i.at || ""; }).join(""), turns = it.map(function(i){ return i.go; });
      if (m.signs.length !== 1 || m.signs[0].join() !== arm + ",give-way" || m.rails || m.lights) return no("no junction with these signs yet");
      if (arm === "S" && !/N/.test(arms)) return {place:"side"}; if (arm === "E" && !/W/.test(arms)) return {place:"avenue"}; if (arm === "W" && !/E/.test(arms) && !m.cycle && turns[0] !== "right") return {place:"shopside"};
      return no("no crossroads with shark teeth yet");
    }
    if (m.cycle && /cycle path/.test(t)) return it.some(function(i){ return i.at && i.at !== "S"; }) ? no("no crossroads with a cycle path yet") : {place:"avenue"};
    if (m.rails || m.cycle || m.lights) return bare ? no("our tram junction has cycle lanes with painted lines, the question says there are no markings") : {place:"tram"};
    return {place:"homes"};
  }
  if (m.g === "round"){
    if (!m.cycle && !m.tline && m.teeth && m.teeth.join() === "S" && m.signs && m.signs.length === 1 && m.signs[0].join() === "S,give-way") return {place:"round"};
    if (m.cycle && !m.teeth && !m.signs && m.tline && m.tline.length === 1 && m.tline[0].join() === "73,150,98,150,-1") return {place:"round"};
    return no("our roundabout always has signs and shark teeth, here there are none");
  }
  /* the shopping street: which metre is the middle of the map */
  if (m.zebra) return m.zebra.length === 1 && !m.stop && !m.park ? {place:"shops", x:-(100 - m.zebra[0] - 8) * .15} : no("no such crossing yet");
  if (m.stop) return m.stop === 1 && !m.park ? {place:"shops", x:33 - (100 - 91) * .15} : no("no such bus stop yet");
  var y = it.filter(function(i){ return i.you; })[0], bay = y.x > 140 ? y.y : m.park ? 142 : 100; return {place:"shops", x:SPOT + (bay === 142 ? 2 : 0) - (100 - bay) * .15};
}

/* ---- the picture: who stands where, and the arrows ---- */
var probe = null;
/* the points of an arrow, on the map */
function trace(d, p){ probe = probe || document.createElementNS("http://www.w3.org/2000/svg", "path"); probe.setAttribute("d", d); var L = probe.getTotalLength(), n = Math.max(2, Math.ceil(L / 2.5)), l = [], a = p ? p[2] * PI / 180 : 0, i, q; for (i = 0; i <= n; i++){ q = probe.getPointAtLength(L * i / n); l.push(p ? [p[0] + q.x * Math.cos(a) - q.y * Math.sin(a), p[1] + q.x * Math.sin(a) + q.y * Math.cos(a)] : [q.x, q.y]); } return l; }
function ribbon(l, wide, head){ var o = [], n = l.length - 1, tip = l[n], len = 0, i; for (i = n; i > 0 && len < head; i--) len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
  var side = function(k){ var a = l[Math.max(0, k - 1)], b = l[Math.min(n, k + 1)], x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1; return [y / h, -x / h]; }, put = function(a, b, c){ [a, b, c].forEach(function(q){ o.push(q[0], q[1], .03); }); }, off = function(p, s, d){ return [p[0] + s[0] * d, p[1] + s[1] * d]; };
  for (var k = 0; k < i; k++){ var a = l[k], b = l[k + 1], s = side(k), t = side(k + 1); put(off(a, s, wide), off(b, t, wide), off(b, t, -wide)); put(off(a, s, wide), off(b, t, -wide), off(a, s, -wide)); }
  var e = side(i); return {o:o, put:put, base:l[i], s:e, tip:tip, off:off}; }
/* a smooth line; aside: metres to the right at its end, so that arrows into the same lane run beside each other */
function smooth(l, aside){ var i, k, n = l.length - 1; for (k = 0; k < 4; k++) l = l.map(function(p, i){ return i && i < n ? [(l[i - 1][0] + p[0] * 2 + l[i + 1][0]) / 4, (l[i - 1][1] + p[1] * 2 + l[i + 1][1]) / 4] : p; });
  return !aside ? l : l.map(function(p, i){ var a = l[Math.max(0, i - 1)], b = l[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1, d = aside * S.ease((i / n - .1) / .5); return [p[0] + y / h * d, p[1] - x / h * d]; }); }
var COATS = [[.62, .62, .60], [.50, .05, .04], [.14, .30, .62], [.66, .66, .64]];   /* light enough to see at night. Yellow is only you */
var AMBER = [1, .784, .271], CREAM = [1, .973, .918], INK = [.055, .078, .106];
function arrow(l, rgb, k){ var out = []; [[INK, .13, .22], [rgb, 0, 0]].forEach(function(c){ var r = ribbon(l, .2 * k + c[1], 1.25 * k), b = r.base, d = [r.tip[0] - b[0], r.tip[1] - b[1]], h = Math.hypot(d[0], d[1]) || 1, u = [d[0] / h, d[1] / h]; r.put(r.off(r.off(b, r.s, .62 * k + c[2]), u, -c[1]), r.off(r.tip, u, c[2] * 1.5), r.off(r.off(b, r.s, -.62 * k - c[2]), u, -c[1])); out.push({rgb:c[0], tri:r.o}); }); return out; }
function read(m, text){
  if (!m) return {why:"no map"}; var c = choose(m, text); if (c.why) return c;
  var P = PLACES[c.place], mid = [P.at[0] + (c.x || 0), P.at[1]], s = Math.sin(P.turn), k = Math.cos(P.turn), ring = c.place === "round" ? ringWarp(m.cycle) : null;
  var warp = function(p, rides){ var q = ring ? ring(p[0] - 100, 100 - p[1], rides) : [P.u(p[0] - 100), P.v(100 - p[1])]; return [mid[0] + q[1] * s + q[0] * k, mid[1] + q[1] * k - q[0] * s]; };
  var things = [], marks = [], users = [], light = null, mine = [];
  (m.items || []).forEach(function(i, n){
    var kind = i.k || "car", a = ARM[i.at] || [], p = [i.x != null ? i.x : a[0], i.y != null ? i.y : a[1], i.r != null ? i.r : a[2] || 0], rides = kind === "bike", r = p[2] * PI / 180;
    var path = i.path ? trace(i.path) : i.go ? trace(GO[i.go], p) : null; if (kind === "ped" && path){ var z = path[path.length - 1]; r = Math.atan2(z[0] - path[0][0], path[0][1] - z[1]); } else if (kind === "ped") r = p[0] > 100 ? -PI / 2 : PI / 2;
    var dir = [Math.sin(r), -Math.cos(r)], turn = P.turn + r, bent = ring && (rides || Math.hypot(p[0] - 100, p[1] - 100) < 34), len = {car:2, bus:6, tram:11.8, bike:.8, ped:.12}[kind], at;
    if (bent){ var w0 = warp([p[0] - dir[0], p[1] - dir[1]], rides), w1 = warp([p[0] + dir[0], p[1] + dir[1]], rides); turn = Math.atan2(w1[0] - w0[0], w1[1] - w0[1]); at = warp(p, rides); }
    else if (LONG[kind] && m.g !== "road"){ var nose = LONG[kind]; if (i.you && m.lights) nose -= 14; at = warp([p[0] + dir[0] * nose, p[1] + dir[1] * nose]); at = [at[0] - Math.sin(turn) * len, at[1] - Math.cos(turn) * len]; }   /* the front of a long vehicle stands where the map has it: before the junction */
    else at = warp(p, rides);
    var go = i.go === "left" ? -1 : i.go === "right" ? 1 : 0, b = i.blink === "left" ? -1 : i.blink === "right" ? 1 : go, q;
    if (kind === "car") q = i.you ? S.you(at[0], at[1], turn, {blink:b, brake:m.g !== "round" || !m.cycle}) : S.car(at[0], at[1], turn, 0, {coat:COATS[n % 4], blink:b, sig:b ? (b < 0 ? "L" : "R") : ""});
    else if (kind === "bike"){ q = S.bike(at[0], at[1], turn, n, 0); q.coat = [.72, .70, .64]; }
    else if (kind === "bus") q = {mesh:"bus", x:at[0], y:at[1], z:0, turn:turn, half:1.29, len:6, dark:.84, coat:[.78, .70, .50], blink:b};
    else if (kind === "tram"){ q = S.tram(at[0], at[1], Math.cos(turn) < 0 ? -1 : 1); }
    else q = {mesh:"who", x:at[0], y:at[1], z:m.zebra ? .12 : .01, turn:turn, half:.16, len:.12, dark:.45, coat:[.60, .16, .08], high:1, look:1 + 8 * 2 + 64, extra:0, long:1, step:path ? 1.2 : .001};
    things.push(q); var u = {item:i, thing:q, kind:kind, fwd:path && (i.run ? trace(i.run) : path).map(function(w){ return warp(w, rides); }), pre:i.pre && trace(i.pre).map(function(w){ return warp(w, rides); }), high:{car:1.5, bus:3.1, tram:3.4, bike:1.75, ped:1.75}[kind]}; users.push(u);
    if (path){ var l = smooth(path.map(function(w){ return warp(w, rides); }), i.go === "left" ? -.7 : i.go === "right" ? .7 : 0), f = [Math.sin(turn), Math.cos(turn)], first = l.findIndex(function(w){ return Math.hypot(w[0] - at[0], w[1] - at[1]) > len + (kind === "ped" ? .5 : .7); });
      l = l.slice(Math.max(0, first)); if (l.length > 2){ u.arrow = l; l = arrow(l, i.you ? AMBER : CREAM, kind === "ped" ? .7 : 1); if (i.you) mine = l; else marks = marks.concat(l); } }
  });
  if (m.lights){ light = {x:mid[0] - 6.9, y:mid[1] - 4.85, z:.12, turn:P.turn, on:m.lights[0][1]}; }
  var f = {place:c.place, pack:P.pack, turn:P.turn, mid:mid, things:things, marks:marks.concat(mine), users:users, clock:0, glows:glows(things)}; if (light) f.light = light; f.cam = camera(f); return f;
}
/* indicators on the front, for who comes towards you (the shape itself has them at the back) */
function glows(l){ var g = []; l.forEach(function(q){ if (!q.sig) return; var s = Math.sin(q.turn), c = Math.cos(q.turn), x = q.sig === "L" ? -.94 : .94; [[x, 2.02, .72], [x, -2.12, .84]].forEach(function(p){ g.push([q.x + p[0] * c + p[1] * s, q.y - p[0] * s + p[1] * c, p[2], 1.3, 1, .55, .08, .6]); }); }); return g; }

/* ---- the camera: behind the yellow car, and only as high as it takes to see everybody ---- */
function box(q, high){ var s = Math.sin(q.turn), c = Math.cos(q.turn), o = []; [-1, 1].forEach(function(a){ [-1, 1].forEach(function(b){ [0, high].forEach(function(z){ o.push([q.x + a * q.half * c + b * q.len * s, q.y - a * q.half * s + b * q.len * c, (q.z || 0) + z]); }); }); }); return o; }
function on(M, p){ var w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w, w]; }
/* does the line from the eye to p go through this vehicle? */
function blocks(eye, p, q, high){ var s = Math.sin(q.turn), c = Math.cos(q.turn); for (var i = 1; i < 60; i++){ var k = i / 60, x = eye[0] + (p[0] - eye[0]) * k - q.x, y = eye[1] + (p[1] - eye[1]) * k - q.y, z = eye[2] + (p[2] - eye[2]) * k; if (z < high && Math.abs(x * c - y * s) < q.half && Math.abs(x * s + y * c) < q.len) return true; } return false; }
var STEPS = [[11, 4.4], [11.5, 5.4], [12, 6.6], [12.5, 8], [13, 9.6], [13.5, 11.5], [14, 13.5], [14.5, 16], [15, 19]];
/* o: for a drive, where the picture is as tall as the phone: {k: height / width of the part you see, steps: how far back and how high to try, fov: the widest} */
function camera(f, o){
  o = o || {k:H / W, steps:STEPS, fov:66};
  var y = f.users.filter(function(u){ return u.item.you; })[0].thing, d = [Math.sin(y.turn), Math.cos(y.turn)], pts = [], rear = 0, best = null, side = f.place === "shops" && f.users.some(function(u){ return u.item.you && u.item.x > 140; }) ? -7 : .5;   /* from a parking place: seen from above the road, not through the trees */
  f.users.forEach(function(u){ pts = pts.concat(box(u.thing, u.high)); var b = (u.thing.x - y.x) * d[0] + (u.thing.y - y.y) * d[1]; if (u.thing !== y) rear = Math.min(rear, b - u.thing.len); if (u.arrow) u.arrow.forEach(function(p, i){ if (i % 3 === 0 && i < u.arrow.length * .8 || i === u.arrow.length - 1) pts.push([p[0], p[1], 0]); }); });
  if (f.light) pts.push([f.light.x, f.light.y, 3.5]);
  for (var i = o.steps !== STEPS ? 0 : f.place === "shops" ? 1 : 3; i < o.steps.length; i++){   /* at a junction the arrows across are hard to read from lower */
    var back = Math.max(o.steps[i][0], rear < -4 ? 7 - rear : 0), eye = [y.x - d[0] * back + d[1] * side, y.y - d[1] * back - d[0] * side, o.steps[i][1]], at = [y.x + d[0] * 9, y.y + d[1] * 9, .8], cam = {eye:eye, at:at, fov:50, shift:0}, r;
    for (var n = 0; n < 6; n++){ var M = S.matrix(cam, o.k), x0 = 9, x1 = -9, y0 = 9, y1 = -9; pts.forEach(function(p){ var q = on(M, p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      var k = Math.tan(cam.fov * PI / 360), a = Math.atan2(cam.at[0] - eye[0], cam.at[1] - eye[1]) + Math.atan((x0 + x1) / 2 * k / o.k), far = Math.hypot(cam.at[0] - eye[0], cam.at[1] - eye[1]), e = Math.atan2(cam.at[2] - eye[2], far) + Math.atan((y0 + y1) / 2 * k);
      cam.at = [eye[0] + Math.sin(a) * 20, eye[1] + Math.cos(a) * 20, eye[2] + Math.tan(e) * 20]; r = Math.max((x1 - x0) / 2, (y1 - y0) / 2); cam.fov = Math.max(Math.min(34, o.fov), Math.min(o.fov, 2 * Math.atan(k * r / .88) * 180 / PI)); }
    var seen = f.users.every(function(u){ return u.thing === y || [.3, .6, .95].filter(function(z){ return f.users.every(function(o){ return o === u || !blocks(eye, [u.thing.x, u.thing.y, u.high * z], o.thing, o.high); }); }).length >= 2; });
    var shown = f.users.every(function(u){ if (!u.arrow) return true; var n = u.arrow.filter(function(p){ return !f.users.some(function(o){ return blocks(eye, [p[0], p[1], .03], o.thing, o.high); }); }).length; return n > u.arrow.length * .7; });
    best = cam; if (seen && shown && r <= 1) break;
  }
  return best;
}

/* ---- drawing: once per question and light, when it is asked for. The drive's own street is used as it is, another place gets a canvas that goes away again ---- */
var made = {}, order = [], held = null, timer = null, queue = Promise.resolve();
function drop(){ clearTimeout(timer); timer = null; if (held && held.gl){ var x = held.gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } held = null; }
function place(name){
  clearTimeout(timer); timer = setTimeout(drop, 20000);   /* nobody asks for a picture any more: give the memory back */
  if (held && held.name === name) return Promise.resolve(held);
  return window.KLAAR_PLACE.load(name).then(function(q){ drop(); var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var d = window.KlaarDraw(cv, q); if (!d) throw new Error("no WebGL"); var h = held = {name:name, cv:cv, draw:d, gl:d.gl, mood:""}; h.extra = S.Extra(d.gl, cv, function(){ return h.numbers; }); timer = setTimeout(drop, 20000); return h; });
}
function shot(f, scale){
  var w = Math.round(W * scale), h = Math.round(H * scale);
  if (!f.pack) return new Promise(function(ok, no){ S.load(); S.whenReady(function(){ var c = S.snap(f, w, h); if (c) ok(c); else no(new Error("no street")); }); });
  return place(f.pack).then(function(p){ var m = S.mood(); return (p.mood === m ? Promise.resolve() : window.KLAAR_PLACE.mood(f.pack, m).then(function(q){ p.draw.setMood(q); p.numbers = q.numbers; p.mood = m; })).then(function(){ return S.shoot(p.draw, p.extra, p.cv, f, w, h, p.numbers); }); });
}
/* one after the other, so two questions never draw on the same canvas */
function picture(m, text){
  var key = S.mood() + JSON.stringify(m) + (text || ""); if (made[key]) return Promise.resolve(made[key]);
  var job = queue.then(function(){ return shot(read(m, text), 2); }).then(function(c){ var u = c.toDataURL("image/jpeg", .86); if (!made[key]){ made[key] = u; order.push(key); if (order.length > 16) delete made[order.shift()]; } return u; });
  queue = job.catch(function(){}); return job;
}
function fits(q){ return !!(q && q.map && /^Priority/.test(q.topic || "") && S.capable() && S.state() !== "still" && !read(q.map, q.q).why); }
var N = 0;
/* the picture for a question, or "" when the flat map stays. The numbers of an order question lie on top, as on the flat map */
function html(q){
  if (!fits(q)) return ""; var f = read(q.map, q.q), M = S.matrix(f.cam, H / W), id = "st" + (++N);
  var slots = f.users.filter(function(u){ return u.item.id; }).map(function(u){ var p = on(M, [u.thing.x, u.thing.y, u.high * .55]), t = on(M, [u.thing.x, u.thing.y, u.high]), x = (1 + p[0]) * W / 2, y = (1 - p[1]) * H / 2, up = Math.max(18, (1 - t[1]) * H / 2 - 16);
    return '<g class="mp-slot" data-id="' + u.item.id + '"><circle class="mp-hit" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="27"/><g class="mp-bdg"><circle r="14" cx="' + x.toFixed(1) + '" cy="' + up.toFixed(1) + '"/><text x="' + x.toFixed(1) + '" y="' + (up + 5.5).toFixed(1) + '"></text></g></g>'; }).join("");
  setTimeout(function(){ var el = document.getElementById(id); if (!el) return; var late = setTimeout(flat, 9000);
    function flat(){ var b = el.parentNode; if (!b || !el.isConnected) return; b.classList.remove("stv"); b.innerHTML = window.KLAAR_MAP(q.map); var card = b.closest(".qcard"); b.querySelectorAll(".mp-slot").forEach(function(g){ var o = card && card.querySelector('.ord-b[data-id="' + g.getAttribute("data-id") + '"]'); if (o){ g.setAttribute("class", "mp-slot " + o.className.replace("ord-b", "").trim()); g.querySelector("text").textContent = o.querySelector(".ord-n").textContent; g.addEventListener("click", function(){ o.click(); }); } }); }
    picture(q.map, q.q).then(function(u){ clearTimeout(late); if (el.isConnected){ el.querySelector("image").setAttribute("href", u); el.classList.add("on"); } }, function(e){ clearTimeout(late); console.warn("picture: " + (e && e.message)); flat(); }); }, 0);
  return '<div class="visual mpv stv"><svg id="' + id + '" class="mp st" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="The situation of this question, seen from behind your yellow car"><rect class="st-bg" width="' + W + '" height="' + H + '"/><image width="' + W + '" height="' + H + '"/>' + slots + "</svg></div>";
}
return {camera:camera, glows:glows, read:read, html:html, fits:fits, picture:picture, shot:shot, drop:drop, W:W, H:H};
})();
window.KLAAR_SCENE = KLAAR_SCENE;
