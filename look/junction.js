/* The junction tableau: one projection for ground, houses and everything that drives, so the traffic is exactly right.
   Ground units are metres. x to the right, y the way you drive, z up. You drive up the picture, on the right.
     lanes      x -3..0 (oncoming)  0..3 (yours)
     cycle path x 3.8..5.8, one way, same direction as you; its twin on the far side runs the other way
     side street on the right, y N..F (-1.6..7): its near half, N..M (3.25), is the lane you turn into */
(function(){
"use strict";
var P = window.PAINT, el = P.el, poly = P.poly;
var A = 10 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), N = -1.6, F = 7, M = 3.25, S = 21, K = .68, KZ = .74, X0 = 116, Y0 = 306;
function pr(x, y, z){ return [X0 + S * (x * ca + y * sa), Y0 + S * (K * (x * sa - y * ca) - KZ * (z || 0))]; }
function g(list, r){ return poly(list.map(function(p){ return pr(p[0], p[1], p[2]); }), r); }
function ln(){ var a = [].slice.call(arguments); return "M" + a.map(function(p){ p = pr(p[0], p[1], p[2]); return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L"); }
function arc(cx, cy, r, a0, a1){ var o = []; for (var i = 0; i <= 10; i++){ var a = (a0 + (a1 - a0) * i / 10) * Math.PI / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }

/* ---- houses: painted straight on, like the fronts on a tile ---- */
/* o: {x, y, w, h, type, tone, seed, red} in metres; the front faces you */
function house(b, o){
  var x = o.x, y = o.y, w = o.w, h = o.h, t = o.tone, q = function(u, z){ return pr(x + u * w, y, z); }, G = o.g || 1.6, T = o.type;
  function f(list, r){ return poly(list.map(function(p){ return q(p[0], p[1]); }), r); }
  var top = T === "step" ? [[0, h], [.14, h], [.14, h + G * .3], [.27, h + G * .3], [.27, h + G * .6], [.4, h + G * .6], [.4, h + G], [.6, h + G], [.6, h + G * .6], [.73, h + G * .6], [.73, h + G * .3], [.86, h + G * .3], [.86, h], [1, h]] :
    T === "neck" ? [[0, h], [.12, h + .1], [.26, h + G * .3], [.3, h + G * .85], [.36, h + G], [.5, h + G * 1.22], [.64, h + G], [.7, h + G * .85], [.74, h + G * .3], [.88, h + .1], [1, h]] :
    T === "bell" ? [[0, h], [.14, h + G * .12], [.26, h + G * .45], [.34, h + G * .9], [.5, h + G * 1.1], [.66, h + G * .9], [.74, h + G * .45], [.86, h + G * .12], [1, h]] :
    T === "flat" ? [[0, h + .25], [1, h + .25]] : [[0, h], [.5, h + G], [1, h]];
  var front = f([[0, 0]].concat(top, [[1, 0]]));
  b.body(front, t, 1.3, {dir:1.35, red:o.red ? 1 : 0, streak:.22});
  if (o.red == null && t > .3) b.hatch(front, 0, 3.4, .5, {tone:t > .5 ? .2 : .8, a:.25});
  if (T !== "flat"){ b.line("M" + q(.5, h + G * .8).join(" ") + "L" + [q(.5, h + G * .8)[0], q(.5, h + G * .8)[1] - 1].join(" "), 2); }
  /* windows: tall below, smaller above */
  var fl = o.fl || 3, cols = o.cols || 3, lit = o.lit || [], i, j;
  for (j = 0; j < fl; j++) for (i = 0; i < cols; i++){
    if (j === 0 && i === (o.door || 0)) continue;
    var fh = (h - .3) / fl, z0 = .35 + j * fh + (j ? .15 : 0), z1 = z0 + fh * (j === fl - 1 ? .56 : .68), u0 = (i + .2) / cols, u1 = (i + .8) / cols, on = lit.indexOf(j * cols + i) >= 0 && b.m.window;
    var wd = f([[u0, z0], [u1, z0], [u1, z1], [u0, z1]]);
    b.wash(wd, t > .4 ? .02 : .72, on ? {color:b.m.window, pool:0, streak:0} : {streak:.35, bw:2});
    var um = (u0 + u1) / 2, zm = z0 + (z1 - z0) * .55, bar = t > .4 && !on ? .7 : 0;
    b.line("M" + q(um, z0).join(" ") + "L" + q(um, z1).join(" ") + "M" + q(u0, zm).join(" ") + "L" + q(u1, zm).join(" "), .7, {tone:on ? 1 : bar, taper:0, wob:.1});
    b.line(wd, .7, {taper:0, wob:.15});
  }
  var d = (o.door || 0) / cols, dr = f([[d + .22 / cols, 0], [d + .8 / cols, 0], [d + .8 / cols, 1.55], [d + .51 / cols, 1.8], [d + .22 / cols, 1.55]]);
  b.body(dr, o.doorRed ? .5 : .85, .8, {red:o.doorRed, streak:.2});
  if (T !== "flat" && w > 2.2){ var a = q(.5, h + G * .18), rr = Math.min(3, w); b.body(el(a[0], a[1], rr, rr * 1.15), t > .4 ? .02 : .7, .7); }
}
function tree(b, x, y, s, seed){
  var p = pr(x, y), r = P.rng(seed);
  b.at(p[0], p[1], s, function(){
    b.wash("M-9 1Q2 -3 20 1Q10 6 -4 4Z", .4, {a:.5, streak:.1});
    b.body("M-2.4 2Q-1.2 -14 -2 -26L2 -26Q1.4 -12 3 2Z", .55, 1);
    b.line("M0 -22R-5 -31 -10 -36M0 -24R5 -32 11 -36M0 -20L0 -36", 1.6);
    /* foliage: loose dabs in three tones, light top left, dark below */
    var blobs = [[-11, -38, 9], [10, -39, 10], [0, -34, 9], [-5, -49, 11], [8, -51, 10], [1, -60, 9]];
    blobs.forEach(function(q){ var d = "M"; for (var i = 0; i < 9; i++){ var a = i / 9 * 6.283, rr = q[2] * (.86 + r() * .3); d += (i === 1 ? "R" : i ? " " : "") + (q[0] + Math.cos(a) * rr).toFixed(1) + " " + (q[1] + Math.sin(a) * rr * .85).toFixed(1); } b.wash(d + "Z", .3, {streak:.3}); });
    for (var i = 0; i < 74; i++){ var q = blobs[Math.floor(r() * 6)], a = r() * 6.283, rr = Math.sqrt(r()) * q[2] * 1.06, X = q[0] + Math.cos(a) * rr, Y = q[1] + Math.sin(a) * rr * .85, low = (Y + 60) / 34 + (X + 14) / 60;
      b.line("M" + X + " " + Y + "Q" + (X + 1.6) + " " + (Y - 2.2) + " " + (X + 3.6) + " " + (Y - .6), 1.7, {tone:low > .95 ? .95 : low > .5 ? .62 : .12, wob:0}); }
  });
}
function heron(b, x, y, s, flip){
  b.at(x, y, s, function(){
    b.wash("M-7 1Q4 -2 16 1Q6 4 -5 3Z", .45, {a:.5});
    b.line("M-.5 0L-1 -13M3 0L2.4 -8L1.6 -13", 1);
    b.body("M-9 -13R-3 -22 3 -25 6 -21 4 -14 -2 -11Z", .45, 1, {dir:-.6});
    b.line("M-8 -13R-2 -17 3 -16M-5 -15.5R0 -20 4 -20", .9, {tone:.9});
    b.body("M1 -22R3 -28 6 -31 4 -35 5 -39 9 -39.5 10 -37 8 -34 9.5 -30 7 -24Z", .04, .9);
    b.body("M8.6 -39.4L20 -36.4L9.4 -36.2Z", .75, .7);
    b.line("M9 -39.4R4 -40 -2 -37.6", 1.3); b.line(el(8.4, -38, .5, .5), .8, {color:b.m.ink});
  }, 0, flip);
}

function ground(b0, o){
  /* at night the ground goes darker than the things standing on it */
  var n = b0.mode === "night", b = Object.create(b0); b.wash = function(d, t, q){ return b0.wash.call(b0, d, n && !(q && (q.red || q.color)) ? .2 + t * .85 : t, q); };
  var r = P.rng(31), i;
  /* far bank and the canal. The road and both cycle paths cross it on the bridge and simply go on, out of the picture */
  var hs = [
    {x:-13.4, w:2.9, h:4.4, type:"neck", tone:.62, cols:2, lit:[3]}, {x:-10.4, w:3, h:3.9, type:"step", tone:.12, cols:2, door:1, lit:[4]},
    {x:7.5, w:2.8, h:4.2, type:"step", tone:.6, cols:2, door:1, lit:[2]}, {x:10.4, w:3.1, h:3.9, type:"bell", tone:.1, cols:3, lit:[4, 8]}, {x:13.6, w:2.6, h:4.6, type:"neck", tone:.5, cols:2}
  ];
  b.wash(g([[-24, 13], [24, 13], [24, 44], [-24, 44]]), .07, {dir:.12});
  hs.forEach(function(h){ h.y = 15; h.g = 1.5; house(b0, h); });
  var water = g([[-14, 9.6], [18, 9.6], [18, 13], [-14, 13]]);
  b.wash(water, .46, {dir:.12, bw:4, streak:.45});
  b.c.save(); b.trace(b.subs(water)); b.c.clip();
  for (i = 0; i < 44; i++){ var wx = -13 + r() * 30, wy = 9.8 + r() * 3, p = pr(wx, wy), l = 5 + r() * 13; b.line("M" + p[0] + " " + p[1] + "Q" + (p[0] + l / 2) + " " + (p[1] - 1.6 + l * .12) + " " + (p[0] + l) + " " + (p[1] + l * .12), 1.1, {tone:r() < .5 ? .05 : .92, a:.8}); }
  b.c.restore();
  b.line(ln([-14, 13], [18, 13]), 1.6); b.line(ln([-14, 13.25], [18, 13.25]), .7, {tone:.6});
  /* street: pavement, verge, road */
  b.wash(g([[-7.3, -16], [-5.8, -16], [-5.8, 9.6], [-7.3, 9.6]]), .05, {dir:1.4, streak:.2});
  b.wash(g([[-22, -16], [-7.3, -16], [-7.3, 9.6], [-22, 9.6]]), .1, {dir:.2, streak:.3});
  b.wash(g([[5.8, 9.6], [20, 9.6], [20, F], [6, F], [5.8, F + .1]]), .05, {dir:.2, streak:.2});
  b.wash(g([[5.8, -16], [7.3, -16], [7.3, N - 1.5], [20, N - 1.5], [20, N], [6, N], [5.8, N - .1]]), .05, {dir:1.4, streak:.2});
  b.wash(g([[-7.3, 9.6], [7.3, 9.6], [7.3, 40], [-7.3, 40]]), .06, {dir:.2, streak:.2});
  /* asphalt: straight road over the bridge, mouth with rounded kerbs, side street */
  var road = [[-3, -16], [3, -16], [3, N - 3]].concat(arc(6, N - 3, 3, 180, 90), [[20, N], [20, F]], arc(5.6, F + 2.6, 2.6, 270, 180), [[3, 40], [-3, 40]]);
  b.wash(g(road), .24, {dir:1.35, bw:9, streak:.22, pool:.25});
  b.wash(g([[-3.8, -16], [-3, -16], [-3, 9.6], [-3.8, 9.6]]), .3, {dir:.3});
  b.wash(g([[3, -16], [3.8, -16]].concat(arc(6, N - 3, 3, 137, 180))), .3, {dir:.3}); b.wash(g(arc(5.6, F + 2.6, 2.6, 180, 226).concat([[3.8, 9.6], [3, 9.6]])), .3, {dir:.3});
  [[-3.8, -3, -16, 9.6], [3, 3.8, -16, N - 2.6], [3, 3.8, F + 2.3, 9.6]].forEach(function(v){ for (var y = v[2]; y < v[3]; y += .42){ var p = pr(v[0] + r() * .6, y), h = 3 + r() * 3; b.line("M" + p[0] + " " + p[1] + "Q" + (p[0] + 1) + " " + (p[1] - h) + " " + (p[0] + 3) + " " + (p[1] - h - 1), .9, {tone:r() < .4 ? .55 : .88, wob:0}); } });
  /* the red of the cycle path, both ways round */
  [[3.8, 5.8], [-5.8, -3.8]].forEach(function(c){ b.wash(g([[c[0], -16], [c[1], -16], [c[1], 40], [c[0], 40]]), .2, {red:1, dir:1.35, bw:7, streak:.34, pool:.3}); });
  /* kerbs */
  b.line(ln([-3, -16], [-3, 40]), 1.1); b.line(ln.apply(null, [[3, -16], [3, N - 3]].concat(arc(6, N - 3, 3, 180, 138))), 1.1); b.line(ln.apply(null, arc(6, N - 3, 3, 94, 90).concat([[20, N]])), 1.1);
  b.line(ln.apply(null, [[20, F]].concat([[5.8, F]])), 1.1); b.line(ln.apply(null, arc(5.6, F + 2.6, 2.6, 225, 180).concat([[3, 40]])), 1.1);
  [-5.8, -3.8].forEach(function(x){ b.line(ln([x, -16], [x, 40]), 1); });
  b.line(ln([3.8, -16], [3.8, N - 1]), 1); b.line(ln([5.8, -16], [5.8, N - .1]), 1); b.line(ln([3.8, F + 1], [3.8, 40]), 1); b.line(ln([5.8, F + .1], [5.8, 40]), 1);
  /* bricks on the pavement */
  function bricks(x0, x1, y0, y1){ for (var y = y0; y < y1; y += .55) for (var x = x0 + .1; x < x1 - .25; x += .5){ if (r() < .5) continue; b.line(ln([x, y], [x + .34, y]), .7, {tone:.5, a:.8, wob:0}); } }
  bricks(-7.3, -5.8, -14, 9.5); bricks(5.8, 7.3, -14, N - .2); bricks(7.3, 13, N - 1.4, N - .2); bricks(7, 13, F + .2, F + 1.3); bricks(6, 7.2, F + 1.5, 9.5);
  /* white paint: centre line of the road and of the side street */
  function dash(a, z, y0, y1, flip){ for (var y = y0; y < y1; y += 2.1) b.wash(flip ? g([[y, a], [y + 1.15, a], [y + 1.15, z], [y, z]], 1) : g([[a, y], [z, y], [z, y + 1.15], [a, y + 1.15]], 1), 0, {flat:1, color:n ? "#C9D8F6" : "#FDFDF8"}); }
  dash(-.08, .08, -14.4, -2.8); dash(-.08, .08, 7.4, 38); dash(M - .09, M + .09, 6.9, 16, true);
  /* white paint: arrows would tell too much, a painted bicycle tells you whose path it is */
  var bk = pr(4.8, -12.4); b.at(bk[0], bk[1], .62, function(){ b.line(el(-6, 0, 5, 3.6) + el(7, -1.6, 5, 3.6) + "M-6 0L0 -7L7 -1.6M0 -7L-2 -10M5 -8L7 -1.6", 1.7, {color:n ? "#C9D8F6" : "#FDFDF8", taper:0}); });
  /* railings */
  [-7.3, 7.3].forEach(function(x){ for (var y = 9.6; y <= 13; y += .85) b.line(ln([x, y], [x, y, 1]), 1.1); b.line(ln([x, 9.6, 1], [x, 13, 1]), 1.5); b.line(ln([x, 9.6, .5], [x, 13, .5]), .8); });
  /* quay edge */
  b.line(ln([-14, 9.6], [-7.3, 9.6]), 1.8); b.line(ln([7.3, 9.6], [18, 9.6]), 1.8);
  for (i = 0; i < 9; i++) b.line(ln([-13 + i * .8, 9.6, 0], [-13 + i * .8, 9.6, -.5]), .8);
  boat(b0, -9.6, 11);
  /* the corner house, a pub */
  house(b0, {x:7.8, y:7, w:5.6, h:4.4, g:2, type:"step", tone:.07, cols:3, fl:2, door:1, doorRed:1, lit:[0, 2, 4]});
  /* near corner: grass, a hedge, a heron */
  b.wash(g([[7.3, -16], [20, -16], [20, N - 1.5], [7.3, N - 1.5]]), .13, {dir:-.4, bw:10, streak:.4});
  for (i = 0; i < 90; i++){ var gx = 7.6 + r() * 6, gy = -13 + r() * 9.4, q = pr(gx, gy); b.line("M" + q[0] + " " + q[1] + "Q" + (q[0] + .6) + " " + (q[1] - 4) + " " + (q[0] + 2.4) + " " + (q[1] - 5.5), .9, {tone:r() < .5 ? .45 : .75, a:.8, wob:0}); }
  b.line(ln([7.3, -16], [7.3, N - 1.5], [20, N - 1.5]), 1.1);
  for (i = 0; i < 40; i++){ var hx = -12 + r() * 4.4, hy = -13 + r() * 21, u = pr(hx, hy); b.line("M" + u[0] + " " + u[1] + "Q" + (u[0] + .6) + " " + (u[1] - 4) + " " + (u[0] + 2.4) + " " + (u[1] - 5), .9, {tone:.6, a:.8, wob:0}); }
  tree(b0, -7.6, 6.5, .8, 5); tree(b0, -6.9, -9.5, 1.1, 9); tree(b0, 12.9, -7, 1.25, 4);
  /* cast-iron bollards along the pavement */
  [-12, -9, -6, .5, 3.5, 7].forEach(function(y){ var p = pr(-6.3, y); b.at(p[0], p[1], .85, function(){ b.body("M-1.8 0L-1.4 -10Q0 -13 1.4 -10L1.8 0Z", .9, .6); b.line("M-1.6 -7.5H1.6", .9, {tone:0}); }); });
}
function boat(b, x, y){ var p = pr(x, y); b.at(p[0], p[1], 1, function(){
  b.wash("M-22 7Q4 13 34 8Q20 4 -18 4Z", .8, {a:.5});
  b.body("M-24 -4R-14 3 6 7 26 5 34 -4Q10 1 -24 -4Z", .85, 1.1, {dir:.1}); b.body("M-10 -1L-9 -9L12 -7L13 2Z", .06, 1, {}); b.wash("M-6 -6.6L-1 -6.1L-1 -2.4L-6 -3ZM3 -5.8L8 -5.3L8 -1.4L3 -2Z", .75);
  b.line("M-24 -4Q8 2 34 -4", 1.6); b.line("M-11 -9.4L13 -7.2", 1.8); }); }

/* ---- the car: a small hatchback, every side worked out in 3D ---- */
var Z = 1.12;
function car(b, cx, cy, h, o){
  /* h: heading in degrees, 0 is up the road, 90 is into the side street */
  var a = h * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), t0 = o.tone;
  function q(u, v, z){ u *= Z; v *= Z; var x = u * c + v * s, y = -u * s + v * c, p = pr(0, 0, 0), e = pr(x, y, z * Z); return [cx + e[0] - p[0], cy + e[1] - p[1]]; }
  function face(l){ return l.map(function(p){ return q(p[0], p[1], p[2]); }); }
  function area(p){ var k = 0; for (var i = 0; i < p.length; i++){ var m = p[(i + 1) % p.length]; k += p[i][0] * m[1] - m[0] * p[i][1]; } return k; }
  /* outward faces run anticlockwise seen from outside, so on screen (y down) they come out negative */
  function show(l, tone, w, r, more){ var p = face(l); if (area(p) > -2) return false; b.body(poly(p, r == null ? 2.4 : r), tone, w == null ? 1 : w, Object.assign({dir:.3, bw:4}, more || {})); return true; }
  var sun = function(nu, nv){ var x = nu * c + nv * s, y = -nu * s + nv * c; return t0 + .16 - .16 * (-x * .8 - y * .4); };
  /* shadow: hatched, on the right */
  if (o.part !== "figure") b.wash(poly(face([[-.95, -2.1, 0], [1.25, -2.1, 0], [1.25, 1.95, 0], [-.95, 1.95, 0]]), 5), .85, {a:.42, streak:.3, pool:0});
  if (o.part === "shadow") return;
  var W = .9, prof = [[-2.02, .3], [-2.1, .72], [-1.98, 1.02], [.7, 1.02], [1.75, .86], [2.05, .62], [2.03, .3]], i;
  /* hull: sides, nose, tail */
  var L = prof.map(function(p){ return [-W, p[0], p[1]]; }), R = prof.map(function(p){ return [W, p[0], p[1]]; }).reverse();
  function wheel(u, v){ var pts = []; for (var i = 0; i < 18; i++){ var k = i / 18 * 6.283 * (u < 0 ? 1 : -1); pts.push([u, v + Math.cos(k) * .36, .36 + Math.sin(k) * .36]); } return pts; }
  /* quads across the profile, from the far end round to the near one */
  var quads = []; for (i = 0; i < prof.length - 1; i++){ var p = prof[i], n = prof[i + 1]; quads.push([[W, p[0], p[1]], [-W, p[0], p[1]], [-W, n[0], n[1]], [W, n[0], n[1]]]); }
  var shade = [sun(0, -1) + .05, sun(0, -1), t0 - .22, t0 - .2, t0 - .02, sun(0, 1)];
  [0, 1, 2, 3, 4, 5].forEach(function(i){ var f = quads[i].slice().reverse(); show(f, shade[i], .8, 1.4); });
  [[L, -1], [R, 1]].forEach(function(x){
    var pts = face(x[0]), seen = facing(x[1]);
    if (!seen) return;
    b.body(poly(pts, 2.6), sun(x[1], 0) - .02, 1.1, {dir:.3, bw:4});
    [-1.3, 1.25].forEach(function(v){ var w = poly(face(wheel(x[1] * (W + .01), v))); b.wash(w, 1, {flat:1}); b.line(w, .8, {tone:b.mode === "night" ? .1 : 1}); b.wash(poly(face(wheel(x[1] * (W + .02), v).map(function(p){ return [p[0], v + (p[1] - v) * .48, .36 + (p[2] - .36) * .48]; }))), .08, {flat:1}); });
    b.line("M" + q(x[1] * W, -1.7, .82).join(" ") + "L" + q(x[1] * W, 1.7, .72).join(" "), .8, {tone:b.mode === "night" ? .1 : t0 > .5 ? .25 : .8});
    b.line("M" + q(x[1] * W, -.35, .95).join(" ") + "L" + q(x[1] * W, -.35, .42).join(" "), .7, {tone:b.mode === "night" ? .1 : t0 > .5 ? .3 : .8});
  });
  /* is the left (-1) or right (1) flank turned to us? */
  function facing(side){ var nx = side * c, ny = -side * s; return (nx * -sa + ny * -ca) > .02; }
  /* cabin */
  var lo = 1.0, hi = 1.5, W2 = .86, W3 = .68, cab = [[-1.9, lo], [-1.55, hi], [-.05, hi + .03], [.75, lo]];
  function cq(i, j, inset){ var p = cab[i], n = cab[j], k = inset || 0, f = function(u, m){ var wd = m === 1 || m === 2 ? W3 : W2; return u * wd; };
    var a1 = [f(-1, i), p[0], p[1]], a2 = [f(1, i), p[0], p[1]], a3 = [f(1, j), n[0], n[1]], a4 = [f(-1, j), n[0], n[1]], m = [0, 1, 2].map(function(d){ return (a1[d] + a2[d] + a3[d] + a4[d]) / 4; });
    return [a1, a4, a3, a2].map(function(p){ return p.map(function(v, d){ return v + (m[d] - v) * k; }); }); }
  function pane(f, tone, red){ var p = face(f); return b.wash(poly(p, 1.6), tone, {streak:.25, bw:3, pool:.2, color:red}); }
  var glass = o.glass == null ? (t0 > .5 ? .06 : .72) : o.glass, back = facingV(-1, .9), front = facingV(1, .5);
  function facingV(d, up){ var nx = d * s, ny = d * c; return (nx * -sa + ny * -ca) * K + up * KZ > .02; }
  if (front){ b.body(poly(face(cq(2, 3)), 1.6), t0, .8); pane(cq(2, 3, .16), glass); }
  if (back){ b.body(poly(face(cq(0, 1)), 1.6), t0, .8); pane(cq(0, 1, .16), glass);
    /* the driver's hat, seen through the back window */
    if (o.hat && c > .2){ var hd = q(-.34, -.6, 1.3); b.wash(el(hd[0], hd[1] + 2.5, 5, 1.5) + "M" + (hd[0] - 2.4) + " " + (hd[1] + 2) + "L" + (hd[0] - 1.8) + " " + (hd[1] - 1.4) + "L" + (hd[0] + 1.8) + " " + (hd[1] - 1.4) + "L" + (hd[0] + 2.4) + " " + (hd[1] + 2) + "Z", .95, {flat:1}); } }
  [-1, 1].forEach(function(d){ if (!facing(d)) return;
    var sd = [[d * W2, -1.9, lo], [d * W3, -1.55, hi], [d * W3, -.05, hi + .03], [d * W2, .75, lo]];
    b.body(poly(face(sd), 1.6), sun(d, 0), .8);
    [[-1.66, -1.4, -.72, -.68], [-.56, -.52, -.12, .44]].forEach(function(w){ b.wash(poly(face([[d * W2 * .99, w[0], lo + .07], [d * W3, w[1], hi - .06], [d * W3, w[2], hi - .05], [d * W2 * .99, w[3], lo + .07]]), 1.4), glass, {streak:.2, bw:3}); }); });
  b.body(poly(face(cq(1, 2)), 2.6), t0 - .22, 1, {dir:1.3});
  var hl = face([[-W3 * .7, -1.3, hi], [-W3 * .5, -.3, hi]]); b.line("M" + hl[0].join(" ") + "L" + hl[1].join(" "), 1.6, {tone:.05, a:.7});
  /* lights and the yellow plate */
  if (facingV(-1, 0)){
    [-1, 1].forEach(function(d){ b.wash(poly(face([[d * .86, -2.1, .64], [d * .6, -2.1, .64], [d * .6, -2.05, .9], [d * .86, -2.05, .9]]), 1), .45, {red:1, streak:0, color:b.mode === "night" ? "#E2503C" : null}); });
    var pl = poly(face([[-.36, -2.12, .5], [.36, -2.12, .5], [.36, -2.12, .72], [-.36, -2.12, .72]]), .6); b.wash(pl, 0, {color:b.m.yellow, streak:0, pool:0}); b.line(pl, .6, {taper:0});
  }
  if (facingV(1, 0)) [-1, 1].forEach(function(d){ var p = q(d * .62, 2.05, .68); b.body(el(p[0], p[1], 3, 2.2), 0, .7, {color:b.m.window || "#FDFDF8"}); });
  return {rear:q(.76, -2.1, .8), front:q(.86, 1.75, .72)};
}

/* ---- the cyclist: a Golden Age burgher on a city bike ---- */
var ZB = 1.85;
function bike(b, cx, cy, ph, o){
  /* rides up the road; ph is the pedal angle; brake: standing still, left foot down */
  function q(u, v, z){ u *= ZB; v *= ZB; z *= ZB; var e = pr(u, v, z), p = pr(0, 0, 0); return [cx + e[0] - p[0], cy + e[1] - p[1]]; }
  function L(){ return "M" + [].map.call(arguments, function(p){ p = q(p[0], p[1], p[2]); return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L"); }
  function ring(cv, r, u){ var d = []; for (var i = 0; i < 20; i++){ var a = i / 20 * 6.283; d.push(q(u || 0, cv + Math.cos(a) * r, r + Math.sin(a) * r)); } return poly(d); }
  var br = o.brake, lean = br ? -.1 : 0, dark = {tone:b.mode === "night" ? 0 : 1};
  if (o.part !== "figure") b.wash(poly([q(-.05, -1.15, 0), q(.6, -1.0, 0), q(.65, .9, 0), q(.05, 1.1, 0)], 4), .95, {a:.4, streak:.3, pool:0});
  if (o.part === "shadow") return;
  /* far leg first */
  function leg(side, pa){
    var hip = [side * .12 + lean, -.22, 1.02], foot = br && side < 0 ? [-.48, -.02, .04] : [side * .14, .02 + Math.cos(pa) * .16, .36 + Math.sin(pa) * .16], knee = br && side < 0 ? [-.34, .05, .56] : [side * .15 + lean / 2, .24 + Math.cos(pa) * .08, .78 + Math.sin(pa) * .1];
    b.line("M" + q.apply(0, hip).join(" ") + "R" + q.apply(0, knee).join(" ") + " " + q.apply(0, [foot[0], foot[1], foot[2] + .1]).join(" "), 5.4, {tone:.98, px:1, taper:0});
    b.line("M" + q.apply(0, knee).join(" ") + "L" + q.apply(0, [foot[0], foot[1], foot[2] + .1]).join(" "), 3.6, {tone:.02, px:1, taper:0});
    b.line("M" + q(foot[0], foot[1] - .06, foot[2]).join(" ") + "L" + q(foot[0], foot[1] + .2, foot[2]).join(" "), 3.6, {tone:1, px:1});
  }
  leg(1, ph + Math.PI);
  b.line(ring(.72, .4), 2.2, dark); b.line(ring(-.78, .4), 2.4, dark); b.line(ring(-.78, .1), 1, dark);
  b.wash(poly([q(0, -1.1, .55), q(0, -.78, .84), q(0, -.5, .55), q(0, -.78, .4)], 3), .3, {flat:1});
  b.line(L([0, .72, .4], [0, .42, .98]), 1.8, dark); b.line(L([0, .44, .85], [0, -.04, .34], [0, -.26, .92]), 1.8, dark); b.line(L([0, -.78, .4], [0, -.04, .34]), 1.4, dark);
  b.line(L([0, -.26, .8], [0, -.78, .4]), 1.3, dark); b.line(L([0, -.3, .74], [0, -1.1, .86]), 2, dark);
  /* a crate on the back, for the tulips he did not buy */
  b.body(poly([q(-.2, -1.12, .86), q(.2, -1.12, .86), q(.2, -1.12, 1.08), q(-.2, -1.12, 1.08)], 1), .28, 1); b.line(L([-.2, -1.12, .97], [.2, -1.12, .97]), .8);
  b.body(poly([q(-.2, -1.12, 1.08), q(.2, -1.12, 1.08), q(.2, -.66, 1.08), q(-.2, -.66, 1.08)], 1), .7, .8);
  b.wash(poly([q(-.05, -1.16, .6), q(.05, -1.16, .6), q(.05, -1.16, .74), q(-.05, -1.16, .74)]), .5, {red:1, flat:1, color:b.mode === "night" ? "#FF6A50" : null});
  leg(-1, ph);
  /* arms and handlebar. He shakes a fist when he had to brake, and takes his hat off to a driver who waited */
  var tip = o.tip;
  b.line(L([-.46 + lean, .2, 1.12], [-.2 + lean, .4, 1.1], [0, .42, 1.04], [.2, .4, 1.1], [.46, .2, 1.12]), 1.8, dark);
  function arm(s, el1, hand){ b.line("M" + q(s * .22 + lean, -.1, 1.46).join(" ") + "R" + q.apply(0, el1).join(" ") + " " + q.apply(0, hand).join(" "), 5, {tone:.85, px:1, taper:0}); }
  if (!br) arm(-1, [-.42 + lean, -.04, 1.22], [-.42 + lean, .2, 1.13]);
  if (!tip) arm(1, [.42 + lean, -.04, 1.22], [.42 + lean, .2, 1.13]);
  /* the red cape, ruff, hat */
  var cl = poly([q(-.25 + lean, -.16, 1.52), q(.25 + lean, -.16, 1.52), q(.4, -.44, .98), q(.2, -.56, .9), q(-.02, -.5, .95), q(-.2, -.58, .9), q(-.42, -.42, 1)], 3.4);
  b.body(cl, .52, 1.4, {dir:1.5, bw:3, red:1}); b.line("M" + q(-.07 + lean, -.2, 1.44).join(" ") + "L" + q(-.16, -.5, 1).join(" ") + "M" + q(.1 + lean, -.2, 1.44).join(" ") + "L" + q(.17, -.5, 1).join(" "), 1.2, {tone:1, red:1});
  if (br){ arm(-1, [-.5 + lean, 0, 1.5], [-.46 + lean, .1, 1.86]); var fs = q(-.46 + lean, .1, 1.92); b.body(el(fs[0], fs[1], 3.4, 3.2), .02, 1); }
  var rf = q(lean, -.12, 1.56), hd = q(lean, -.1, 1.72), ht = q(lean, -.1, 1.8), X = hd[0], Y = hd[1];
  if (br || tip){ var f = tip ? -1 : -1; /* head turned to you: nose, moustache, one opinion */
    b.body("M" + (X + 3.6) + " " + (Y + 4) + "R" + (X + 4) + " " + (Y - 3) + " " + (X + 1) + " " + (Y - 5.4) + " " + (X - 3.6) + " " + (Y - 4.6) + " " + (X - 4) + " " + (Y - 1.4) + " " + (X - 7) + " " + (Y + .4) + " " + (X - 4) + " " + (Y + 1.6) + " " + (X - 3.4) + " " + (Y + 4.6) + " " + X + " " + (Y + 5.6) + "Z", .02, 1);
    b.line("M" + (X - 6.4) + " " + (Y + 2.6) + "L" + (X - 1) + " " + (Y + 2.2), 1.7); b.line(br ? "M" + (X - 5.4) + " " + (Y - 1.6) + "L" + (X - .6) + " " + (Y - 3.8) : "M" + (X - 4.6) + " " + (Y - 3.6) + "Q" + (X - 2.6) + " " + (Y - 5) + " " + (X - .6) + " " + (Y - 3.4), 1.5); b.wash(el(X - 2.8, Y - 1.2, .9, .9), 1, {flat:1});
    b.wash("M" + (X + 4.4) + " " + (Y + 4) + "R" + (X + 5) + " " + (Y - 3) + " " + (X + 1) + " " + (Y - 6) + " " + (X + .6) + " " + (Y - 1) + " " + (X + 1.6) + " " + (Y + 4) + "Z", .75, {flat:1});
    if (tip) b.wash("M" + (X - 3.6) + " " + (Y - 4) + "R" + (X - 1) + " " + (Y - 8) + " " + (X + 4) + " " + (Y - 5) + " " + (X + 2) + " " + (Y - 3) + "Z", .75, {flat:1});
  } else b.body(el(X, Y, 3.8, 4.4), .3, .8);
  b.body(el(rf[0], rf[1], 8.6, 3.8), 0, 1); for (var i = 0; i < 9; i++){ var a = i / 9 * 6.283; b.line("M" + (rf[0] + Math.cos(a) * 3.4) + " " + (rf[1] + Math.sin(a) * 1.4) + "L" + (rf[0] + Math.cos(a) * 7.4) + " " + (rf[1] + Math.sin(a) * 3.2), .6, {tone:.55, wob:0}); }
  function hat(x, y, rot, feather){ b.at(x, y, 1, function(){
    b.body(el(0, 0, 11.4, 4.7, -.06), .92, 1.1, {}); b.body("M-5.2 -.6L-4.4 -8.2Q0 -10.8 4.4 -8.2L5.2 -.6Q0 1.8 -5.2 -.6Z", .84, 1);
    b.line("M-5 -1.8Q0 .6 5 -1.8", 1.8, {tone:0});
    if (feather) b.body("M3.6 -3R9 -10 14 -8 11 -5 5 -1.6Z", .04, .9); else b.line("M4 -3L7 -6.4", 1.2, {tone:0}); }, rot); }
  if (tip){ arm(1, [.56 + lean, 0, 1.6], [.4 + lean, .05, 2.02]); var hh = q(.38 + lean, .05, 2.08); hat(hh[0] - 1, hh[1] - 3, .34, true); b.body(el(hh[0] + 1, hh[1], 3, 2.8), .02, .9); }
  else hat(ht[0], ht[1], br ? -.12 : 0, !br);
}
function feather(b, x, y){ b.at(x, y, 1, function(){ b.body("M-10 3R-4 -5 6 -6 11 -2 5 2 -3 4Z", .02, 1); b.line("M-12 4.4Q-2 0 9 -2.6M-4 1L-3 -3M1 0L3 -4", .9); }); }
/* someone on foot, seen from behind like everyone who goes straight on: a maid in full stride. ph 0..3 is the step */
function walker(b, cx, cy, ph, part){
  b.at(cx, cy, .95, function(){ var d = [1, .4, -1, -.4][ph], up = ph % 2 ? 1.2 : 0, w = b.mode === "night";
    if (part !== "figure") b.wash("M-7 1Q8 -4 24 1Q10 6 -5 4Z", .9, {a:.4, streak:.2, pool:0});
    if (part === "shadow") return;
    /* one foot lands ahead, further up the picture, the other still pushes off with its heel in the air */
    function leg(s, f){ var x = s * 3.4, y = -f * 6.4; b.line("M" + x + " -14L" + (x + f * .6) + " " + (y - 1.5), 3.6, {tone:w ? .5 : .2, taper:0}); if (f < 0) b.body("M" + (x - 2.4) + " " + (y - 4) + "R" + x + " " + (y - 6) + " " + (x + 2.4) + " " + (y - 4) + " " + (x + 2) + " " + (y + 1.6) + " " + (x - 2) + " " + (y + 1.6) + "Z", 1, .8); else b.body(el(x + .5, y - .6, 3, 1.9), 1, .8); }
    leg(1, d); leg(-1, -d);
    b.at(0, -up, 1, function(){ var k = d * 1.6;
      b.body("M-5 -31R" + (-8 - k * .4) + " -21 " + (-10.5 - k) + " -9 " + (-5 - k) + " -7.4 " + (k * .8) + " -9 " + (5 - k) + " -7 " + (10.5 - k) + " -9 " + (8 - k * .4) + " -21 5 -31Z", .62, 1.2, {dir:1.4});
      b.line("M-3 -28R-4 -18 " + (-5 - k) + " -10M3 -28R4 -18 " + (4 - k) + " -10M0 -27L" + (-k) + " -12", .9, {tone:w ? .1 : .95});
      /* the arm on the far side swings forward, the near one back, with the red bag */
      b.line("M-6 -39R-9.6 -33 " + (-9 - d * .6) + " " + (-26 + d * 2.4), 3.6, {tone:.9, taper:0});
      b.body("M-6.2 -40.5R-7 -35 -5 -30 5 -30 7 -35 6.2 -40.5 0 -42.4Z", .88, 1.1);
      /* apron strings, tied behind */
      b.wash("M-5.4 -31.8L5.4 -31.8L5.2 -29.4L-5.2 -29.4Z", 0, {flat:1}); b.body("M0 -30.6R-5 -34 -6 -30 -4 -28 0 -30.6Z", 0, .7); b.body("M0 -30.6R5 -34 6 -30 4 -28 0 -30.6Z", 0, .7); b.line("M-.6 -30R-3 -24 -3.4 -19M.6 -30R2.6 -24 3.4 -20", 1.7, {tone:0});
      var hx = 11 + d * .8, hy = -25 - d * 2.4; b.line("M6 -39R10.6 -34 " + hx + " " + hy, 3.6, {tone:.9, taper:0}); b.line("M" + (hx - 3) + " " + (hy + 5) + "Q" + hx + " " + (hy - 1.6) + " " + (hx + 3) + " " + (hy + 5), .9); b.body("M" + (hx - 4) + " " + (hy + 4.6) + "L" + (hx + 4) + " " + (hy + 4.6) + "L" + (hx + 5) + " " + (hy + 14) + "L" + (hx - 4.6) + " " + (hy + 14) + "Z", .5, .9, {red:1});
      b.body(el(0, -42, 3, 2.4), .04, .7);
      b.body("M-5 -45R-5.6 -41 -2.6 -39.6 0 -39.2 2.6 -39.6 5.6 -41 5 -45Z", .92, .8);
      /* the cap from behind: a round crown, gathered, with two short wings */
      b.body("M-5 -45R-9.4 -44 -9 -41 -5.6 -41.6 0 -42.6 5.6 -41.6 9 -41 9.4 -44 5 -45Z", 0, .9); b.body("M-6 -44.4R-7 -50 -4 -54.4 0 -55.4 4 -54.4 7 -50 6 -44.4 0 -43.4Z", .1, 1.1); b.line("M-4.6 -46R-3.6 -51 -.6 -54M4.6 -46R3.6 -51 .6 -54M-1.8 -45.4L-.4 -53M1.8 -45.4L.4 -53", .8, {tone:.6}); b.body(el(0, -42.8, 4.6, 3), .95, .9); b.line("M-2.6 -43.4Q0 -41.4 2.6 -43.4", .8, {tone:.2});
    }); });
}
window.JUNCTION = {ground:ground, car:car, bike:bike, walker:walker, feather:feather, heron:heron, tree:tree, house:house, pr:pr, N:N, M:M, F:F, S:S, W:390, H:487.5};
})();
