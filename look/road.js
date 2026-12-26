/* The Learn road: one drive from a quiet street to the motorway, in the real lesson order.
   Seen like an old bird's-eye map. `places` ties every lesson to a spot along the road. */
(function(){
"use strict";
var G = window.TownGL, K = window.TownKit, T = window.Town, Mesh = G.Mesh, MAT = G.MAT, m4 = G.m4, C = K.C, B = K.BRICKS;
var STEP = 13.4, HEAD = 9;
/* how many lessons each place holds, in LESSON_ORDER */
var PLACES = [
  {id:"quiet", name:"Quiet street", n:1}, {id:"round", name:"Roundabout", n:1, head:27, at:14}, {id:"zone", name:"30 zone", n:2}, {id:"tram", name:"Tram street", n:2, head:17, at:4.5}, {id:"town", name:"Town junctions", n:3},
  {id:"canal", name:"Canal and bridge", n:1, head:26, at:4.5}, {id:"ring", name:"Ring road", n:6, up:5.6}, {id:"rail", name:"Railway crossing", n:1, head:20, at:4.5}, {id:"motor", name:"Motorway", n:10, up:5.6}
];
var spots = [], heads = [], z = 0;
PLACES.forEach(function(p){ p.z0 = z; p.zh = z + (p.at || 4.5); heads.push({name:p.name, z:p.zh, up:p.up || 0, x:p.id === "round" ? 11.6 : p.id === "town" ? 9.6 : p.id === "rail" ? 5.4 : p.id === "ring" || p.id === "motor" ? 8.6 : 4.6}); z += p.head || HEAD; p.zl = z; for (var i = 0; i < p.n; i++){ spots.push({z:z + STEP / 2, place:p.id}); z += STEP; } p.z1 = z; });
/* the roundabout lesson stands before the roundabout: `stop` is where you wait, just short of the shark teeth */
spots[1].z = PLACES[1].z0 + 5.8; spots[1].stop = PLACES[1].zh - 10.4 - 2.6;
heads.push({name:"The exam", z:z + 4.5, up:5.6, x:8.6}); var END = z, by = {}; PLACES.forEach(function(p){ by[p.id] = p; });

function build(){
  var parts = [], lamps = [], cur = null, R = G.random(12);
  function part(z0, z1){ cur = new Mesh(); cur.z0 = z0 - 14; cur.z1 = z1 + 14; cur.lamps = lamps; parts.push(cur); return cur; }
  function asphalt(M, z0, z1, a, b, c, d){ M.ground([[a, z0],[b, z0],[d == null ? b : d, z1],[c == null ? a : c, z1]], .0, C.asphalt, MAT.asphalt); }
  function sideStreet(M, zc, x0, teeth, mat){ M.flat(x0, zc - 3, 60, zc + 3, .004, C.asphalt, MAT.asphalt); if (teeth) for (var i = 0; i < 5; i++){ var q = zc + .2 + i * .56; M.ground([[x0 + .3, q],[x0 + .3, q + .44],[x0 + 1, q + .22]], .014, C.paint, MAT.paint); } }
  /* pavement beside the road, open where the side street comes in */
  function walk(M, s, x0, x1, z0, z1, gap, col, mat){ var a = Math.min(s * x0, s * x1), b = Math.max(s * x0, s * x1); if (gap == null) return T.slabs(M, a, z0, b, z1, .12, col || C.tiles, mat || MAT.tiles); T.slabs(M, a, z0, b, gap - 3, .12, col || C.tiles, mat || MAT.tiles); T.slabs(M, a, gap + 3, b, z1, .12, col || C.tiles, mat || MAT.tiles); }
  function red(M, s, x0, x1, z0, z1){ M.flat(Math.min(s * x0, s * x1), z0, Math.max(s * x0, s * x1), z1, .01, C.path, MAT.red); }
  function grass(M, z0, z1, x0, x1){ M.flat(x0 == null ? -60 : x0, z0, x1 == null ? 60 : x1, z1, -.05, C.grass, MAT.grass); }
  function garden(M, x, z0, i){ T.front(M, x, z0, -90, K.terrace, {n:1, seed:i + 60, brick:B[(i * 5) % 6], roof:i % 2 ? "#B5533A" : "#59616C"}); }
  function cow(M, x, z, d){ M.push(m4.mul(m4.move(x, 0, z), m4.turn(d))); M.slab([[-.8,.6],[-.85,1.2],[-.6,1.4],[.6,1.42],[.8,1.2],[.7,.65]], .33, .1, C.white); M.box(-.34, .9, -.5, .34, 1.35, .05, C.dark); M.box(-.18, 1.1, .75, .18, 1.5, 1.25, C.dark); [[-.2,-.6],[.2,-.6],[-.2,.5],[.2,.5]].forEach(function(k){ M.box(k[0]-.07, 0, k[1]-.07, k[0]+.07, .7, k[1]+.07, C.white); }); M.pop(); }
  function ditch(M, x, z0, z1){ M.flat(x - .9, z0, x + .9, z1, -.03, C.water, MAT.water); }
  /* the speed limit, painted long because drivers read it from low down */
  function digits(M, str, xc, z0){ var seg = {"3":"abgcd", "0":"abcdef"}, w = .62, h = 2.3, t = .15; str.split("").forEach(function(ch, i){ var x = xc - .78 + i * .92, S = {a:[0,h-t*1.8,w,h], g:[0,h/2-t*.9,w,h/2+t*.9], d:[0,0,w,t*1.8], b:[w-t,h/2,w,h], c:[w-t,0,w,h/2], f:[0,h/2,t,h], e:[0,0,t,h/2]}; seg[ch].split("").forEach(function(k){ var b = S[k]; M.flat(x + b[0], z0 + b[1], x + b[2], z0 + b[3], .015, C.paint, MAT.paint); }); }); }
  function viaduct(M, p, half){ var zc = p.zh, y = p.up; M.box(-60, y - .9, zc - 4.2, 60, y, zc + 4.2, "#B9B5AB", 0); M.flat(-60, zc - 3.4, 60, zc + 3.4, y + .01, C.asphalt, MAT.asphalt); [-3.8, 3.8].forEach(function(k){ M.box(-60, y, zc + k - .4, 60, y + .06, zc + k + .4, "#CFCBC1"); M.tube([-60, y + .95, zc + k], [60, y + .95, zc + k], .05, .05, "#8C949C", 4, 0, 0); for (var x = -59; x < 60; x += 2) M.tube([x, y, zc + k], [x, y + .95, zc + k], .04, .04, "#8C949C", 4, 0, 0); });
    [-1, 1].forEach(function(s){ M.box(s > 0 ? half : -half - 1.1, 0, zc - 3.6, s > 0 ? half + 1.1 : -half, y - .9, zc + 3.6, "#A5A198"); }); }
  /* bulb fields: straight strips of colour, the way they really lie */
  function tulips(M, x0, x1, z0, z1, k){ var cols = ["#D8432F", "#F2C230", "#E58AA0", "#F3EBDC", "#8C3B6B", "#EE8A2C"]; for (var x = x0, i = k || 0; x < x1 - .4; x += 1.5, i++) M.box(x, 0, z0, x + 1.05, .28, z1, cols[Math.floor(i / 2) % 6]); }
  function turbine(M, x, z){ M.tube([x, 0, z], [x, 15, z], .42, .22, "#F1EFE8", 9); M.box(x - .35, 14.6, z - .5, x + .35, 15.4, z + 1.1, "#F1EFE8"); (M.lamps.mills = M.lamps.mills || []).push([x, 15, z - .7]); }
  function field(M, x0, z0, x1, z1, col){ M.flat(x0, z0, x1, z1, -.035, col, MAT.grass); for (var x = x0 + .6; x < x1; x += 1.2) M.flat(x, z0 + .3, x + .3, z1 - .3, -.025, G.shade(col, .88), 0); }
  function rail(M, x, z0, z1){ M.box(x - .1, .45, z0, x + .1, .75, z1, "#C9CED1"); for (var q = z0 + 1; q < z1; q += 4) M.box(x - .06, 0, q, x + .06, .5, q + .12, "#8C949C"); }

  /* ---- quiet street: bricks for a road, no lines, everybody equal ---- */
  var p = by.quiet, M = part(-60, p.z1); grass(M, -60, p.z1); M.flat(-2.7, -60, 2.7, p.z1, .0, "#A86A52", MAT.clinker); M.flat(2.7, p.zh - 2.7, 60, p.zh + 2.7, 0, C.asphalt, MAT.asphalt);
  walk(M, -1, 2.7, 5.2, -60, p.z1); walk(M, 1, 2.7, 4.9, -60, p.z1, p.zh);
  T.front(M, -8.6, -34, 90, K.terrace, {n:5, seed:3, brick:"#C0704E"}); T.front(M, -8.6, -5, 90, K.terrace, {n:4, seed:4, brick:"#B25B3F", roof:"#59616C"}); T.front(M, -8.6, 18, 90, K.terrace, {n:2, seed:9, brick:"#CE9362"});
  [-22, -11, 14].forEach(function(q, i){ K.tree(M, 5.9, q, .72, 100 + i); }); K.hedge(M, 6.6, -40, 7.2, p.zh - 3.2, .9); K.hedge(M, 6.6, p.zh + 3.2, 7.2, p.z1 - 1, .9);
  garden(M, 11, -14, 1); M.flat(11, 11.5, 19, 21, -.02, "#E2CF9C", 0); M.tube([13,0,13],[13,2.2,13],.09,.09,"#A8322B",6); M.tube([17,0,13],[17,2.2,13],.09,.09,"#A8322B",6); M.tube([13,2.2,13],[17,2.2,13],.09,.09,"#A8322B",6); [14, 16].forEach(function(x){ M.box(x - .3, .5, 12.85, x + .3, .58, 13.15, "#1F5C8C"); }); K.lamp(M, 3.2, -4, -1, 0, 4.6); K.lamp(M, -3.2, 14, 1, 0, 4.6); K.rack(M, -4.5, 20, 4, 1.57);

  /* ---- roundabout: teeth on every arm, you go round to the right ---- */
  p = by.round; M = part(p.z0, p.z1); grass(M, p.z0, p.z1); var c = p.zh, RO = 9.6, RI = 4.6;
  asphalt(M, p.z0, c - 6, -2.7, 2.7, -3.2, 3.2); asphalt(M, c + 6, p.z1, -3.2, 3.2, -2.7, 2.7); M.flat(6, c - 3, 60, c + 3, .001, C.asphalt, MAT.asphalt); M.flat(-60, c - 3, -6, c + 3, .001, C.asphalt, MAT.asphalt);
  M.disc([0, .008, c], [0,1,0], RO, C.asphalt, MAT.asphalt, 40); M.disc([0, .02, c], [0,1,0], RI + .9, "#A2604A", MAT.clinker, 32); M.tube([0, 0, c], [0, .3, c], RI, RI, C.kerb, 28); M.disc([0, .31, c], [0,1,0], RI - .2, C.grass, MAT.grass, 28);
  K.tree(M, 0, c, 1.05, 131); [0, 1, 2, 3, 4, 5].forEach(function(i){ var a = i / 6 * 6.28; M.ball([Math.cos(a) * 3, .5, c + Math.sin(a) * 3], .5, .4, .5, ["#E8503A", "#F4B81F", "#F7F2E6"][i % 3], 0, 7, .2, i); });
  /* shark teeth point at whoever has to wait: the driver coming in */
  for (var i = 0; i < 5; i++){ var q = .28 + i * .54, r = RO + .1; [[1,0,0,-1],[-1,0,0,1]].forEach(function(v){ var s = v[0]; M.ground([[s * q, c - s * r],[s * (q + .42), c - s * r],[s * (q + .21), c - s * (r + .7)]], .015, C.paint, MAT.paint); M.ground([[s * r, c + s * q],[s * r, c + s * (q + .42)],[s * (r + .7), c + s * (q + .21)]], .015, C.paint, MAT.paint); }); }
  K.lamp(M, 4.4, c - 11.6, -1, 0, 5.4); K.lamp(M, -4.4, c + 11.6, 1, 0, 5.4); [[-9, -9], [9, -9.5], [-9.4, 9.6], [9.5, 10]].forEach(function(k, i){ K.tree(M, k[0], c + k[1], .75, 140 + i); });
  T.front(M, -9.4, p.zl + 7, 90, K.terrace, {n:2, seed:14, brick:"#D9C3A0"}); walk(M, 1, 2.75, 4.9, c + 12.4, p.z1); walk(M, -1, 2.75, 4.9, c + 12.4, p.z1); garden(M, 13, p.z0 + 1.2, 2); K.tree(M, 7.6, p.z1 - 3, .7, 146); K.willow(M, 19, p.zl + 2, 9);

  /* ---- 30 zone: brick road, humps, a zebra by the school ---- */
  p = by.zone; M = part(p.z0, p.z1); grass(M, p.z0, p.z1); M.flat(-2.7, p.z0, 2.7, p.z1, 0, "#A86A52", MAT.clinker); M.flat(2.7, p.zh - 3, 60, p.zh + 3, 0, C.asphalt, MAT.asphalt); walk(M, -1, 2.7, 6.4, p.z0, p.z1); walk(M, 1, 2.7, 5.4, p.z0, p.z1, p.zh);
  T.row(M, -6.4, p.z0 - 2, 90, 0, 1, 7, 21, {shop:true, floors:2}); q = p.zl + STEP * 1.05; for (i = 0; i < 6; i++) M.flat(-2.5 + i * .9, q, -2.5 + i * .9 + .5, q + 3, .014, C.paint, MAT.paint);
  M.flat(-2.7, p.zl + 3, 2.7, p.zl + 5.2, .05, "#C7543C", MAT.clinker); digits(M, "30", 1.35, p.zl + 7.5);
  field(M, 11, p.zl + 1, 25, p.zl + 9, "#6E8E47"); field(M, 11, p.zl + 17.5, 25, p.zl + 26, "#A4B45C");
  /* a school with a yard */
  M.box(12, 0, p.zl + 10.5, 24, 4.2, p.zl + 15.5, "#C98A5A", MAT.brick, "u"); M.flat(11.7, p.zl + 10.2, 24.3, p.zl + 15.8, 4.22, "#8C949C"); [7, 9, 14].forEach(function(k, i){ K.tree(M, 7.4, p.zl + k * 2.1 - 8, .72, 150 + i); }); K.flowers(M, 4.7, p.zl + 13, 4); K.lamp(M, 3.3, q - 2, -1, 0, 4.8); K.bollard(M, 3.4, q + 3.6); K.bollard(M, -3.4, q + 3.6); 

  /* ---- tram street: the rails cross your road ---- */
  p = by.tram; M = part(p.z0, p.z1); grass(M, p.z0, p.z1); c = p.z0 + 12.4; asphalt(M, p.z0, p.z1, -3.2, 3.2); sideStreet(M, p.zh, 3.2, false);
  M.flat(-60, c - 3.6, 60, c + 3.6, .005, C.clinker, MAT.clinker); T.rails(M, c - 1.75, -60, 60); T.rails(M, c + 1.75, -60, 60);
  walk(M, -1, 3.2, 7, p.z0, c - 3.8); walk(M, -1, 3.2, 7, c + 3.8, p.z1); walk(M, 1, 3.2, 5.6, p.z0, p.zh - 3.02); walk(M, 1, 3.2, 5.6, c + 3.8, p.z1); T.dashes(M, 0, c + 6, p.z1, 3, 3, .14); M.flat(.1, c - 5, 3.1, c - 4.55, .014, C.paint, MAT.paint); M.flat(-3.1, c + 4.55, -.1, c + 5, .014, C.paint, MAT.paint);
  T.row(M, -7, c + 5, 90, 0, 1, 4, 25, {shop:true}); [-1.75, 1.75].forEach(function(k){ M.tube([-60, 5.4, c + k], [60, 5.4, c + k], .03, .03, C.dark, 3, 0, 0); });
  [c + 8, c + 17, c + 27].forEach(function(k, i){ K.tree(M, 6.8, k, .75, 160 + i); }); T.row(M, 13, c + 14.6, 180, 1, 0, 3, 27, {floors:2}); K.lamp(M, 4, c + 12, -1, 0); K.lamp(M, -4, c + 24, 1, 0);
  M.push(m4.move(0, 0, c - 5.6)); M.tube([3.9, 0, 0], [3.9, 3.4, 0], .07, .07, C.steel, 6); M.push(m4.move(3.9, 3.1, 0)); K.lightHead(M, 1.1, false); M.pop(); M.pop();

  /* ---- town junctions: red cycle paths, lights, tall fronts ---- */
  p = by.town; M = part(p.z0, p.z1); grass(M, p.z0, p.z1); asphalt(M, p.z0, p.z1, -3.2, 3.2); sideStreet(M, p.zh, 7.4, true);
  [-1, 1].forEach(function(s){ red(M, s, 4.6, 6.4, p.z0 + .5, p.z1); }); M.flat(3.2, p.zh - 3, 7.5, p.zh + 3, .002, C.asphalt, MAT.asphalt); M.flat(4.6, p.zh - 3, 6.4, p.zh + 3, .011, C.path, MAT.red); [4.6, 6.4].forEach(function(x){ T.dashes(M, x, p.zh - 2.8, p.zh + 3, .5, .5, .22, .016); });
  T.slabs(M, 8.6, p.zh + 3.2, 30, p.z1 - 1, .12, C.tiles, MAT.tiles); [0, 1, 2].forEach(function(k){ K.bench(M, 13, p.zl + 1.4 + k * STEP, 3.14); K.flowers(M, 10.6, p.zl + 11 + k * STEP, k + 3); K.rack(M, 23, p.zl + 2 + k * STEP, 4, 1.57); });
  T.slabs(M, -4.6, p.z0, -3.2, p.z1, .12, C.grass, MAT.grass); walk(M, 1, 3.2, 4.6, p.z0, p.z1, p.zh, C.grass, MAT.grass); walk(M, -1, 6.4, 8.2, p.z0, p.z1); walk(M, 1, 6.4, 8.4, p.z0, p.z1, p.zh);
  T.dashes(M, 0, p.zh + 5, p.z1, 3, 3, .14); T.row(M, -8.2, p.z0, 90, 0, 1, 9, 31, {shop:true, floors:3}); [0, 1, 2].forEach(function(k){ if (k < 2) T.row(M, 17, p.zl + 10.4 + k * STEP, -90, 0, 1, 1, 33 + k); K.tree(M, 9.6, p.zl + 3 + k * STEP, .8, 170 + k); K.lamp(M, 3.9, p.zl + 6 + k * STEP, -1, 0); });

  /* ---- canal: a white drawbridge ---- */
  p = by.canal; M = part(p.z0, p.z1); var w0 = p.z0 + 11, w1 = p.z0 + 23; grass(M, p.z0, w0); grass(M, w1, p.z1); asphalt(M, p.z0, p.z1, -3.2, 3.2); sideStreet(M, p.zh, 3.2, false); M.flat(-60, w0, 60, w1, -1.3, C.water, MAT.water);
  [[w0, .3], [w1 - .3, .3]].forEach(function(k){ [[-60, -3.6], [3.6, 60]].forEach(function(r){ M.box(r[0], -1.4, k[0], r[1], .16, k[0] + k[1], "#8A5A48", MAT.brick, "u"); M.flat(r[0], k[0], r[1], k[0] + k[1], .16, C.kerb); }); });
  M.box(-3.6, -.3, w0, 3.6, -.01, w1, "#8A6242"); M.flat(-3.2, w0 + 1.5, 3.2, w1 - 1.5, .02, "#7A5A44", 0); for (q = w0 + 1.6; q < w1 - 1.6; q += .55) M.flat(-3.2, q, 3.2, q + .06, .026, "#5E4433");
  [-3.4, 3.4].forEach(function(x){ var g = w1 - 2.6; M.box(x - .17, 0, g - .17, x + .17, 6, g + .17, C.white); M.box(x - .13, 6, g - 7.2, x + .13, 6.35, g + 3.4, C.white); M.tube([x, 6.1, g - 6.9], [x, .3, g - 6.9], .04, .04, C.dark, 4); [0, 1, 2, 3, 4].forEach(function(k){ M.box(x - .05, 0, w0 + .3 + k * 1.8, x + .05, .95, w0 + .4 + k * 1.8, C.white); }); M.box(x - .05, .9, w0 + .2, x + .05, 1, w0 + 7.8, C.white); });
  q = w1 - 2.6; M.box(-3.5, 5.7, q - .15, 3.5, 6.05, q + .15, C.white); M.box(-3.5, 5.95, q + 2.6, 3.5, 6.5, q + 3.5, C.white); K.boat(M, 9, w0 + 3.6, 90, "#A8322B"); K.boat(M, 17, w0 + 8, -90, "#1F5C8C"); K.boat(M, -10, w0 + 7.4, -90, "#E9E3D2");
  T.row(M, -6.2, w1 + 1.5, 90, 0, 1, 2, 41, {floors:2}); walk(M, -1, 3.2, 6.2, w1, p.z1); walk(M, 1, 3.2, 5.2, w1, p.z1); K.willow(M, 6.6, w0 - 1.2, 3); K.willow(M, 12, w1 + 1.6, 5); K.willow(M, -7, w0 - 1.6, 8); K.tree(M, 8, w1 + 8, .8, 180); T.dashes(M, 0, w1 + 1, p.z1, 3, 3, .14); K.lamp(M, 4, w1 + 5, -1, 0);

  /* ---- ring road: two lanes each way, polder on both sides ---- */
  p = by.ring; var n, half = 6.9;
  for (n = 0; n < 4; n++){ var a = p.z0 + (p.z1 - p.z0) * n / 4, b = p.z0 + (p.z1 - p.z0) * (n + 1) / 4; M = part(a, b); grass(M, a, b);
    var s0 = n === 0 ? a + 2 : a, s1 = n === 3 ? b - 12 : b; asphalt(M, s0, s1, -half, half); if (n === 0) asphalt(M, a - 3, a + 2, -3.2, 3.2, -half, half); if (n === 3) asphalt(M, s1, b, -half, half, -3.2, 3.2);
    M.box(-.55, 0, n === 0 ? s0 + 8 : s0, .55, .16, n === 3 ? s1 - 4 : s1, C.kerb, 0, "u"); M.flat(-.45, n === 0 ? s0 + 8 : s0, .45, n === 3 ? s1 - 4 : s1, .17, C.grass, MAT.grass); [-1, 1].forEach(function(s){ T.dashes(M, s * 3.75, s0 + 1.5, s1 - 1, 3, 3, .14); M.flat(s * 6.65 - .07, s0, s * 6.65 + .07, s1, .012, C.paint, MAT.paint); M.flat(s * .85 - .06, s0 + 2, s * .85 + .06, s1 - 2, .012, C.paint, MAT.paint); });
    if (n === 0) viaduct(M, p, 7.4); if (n === 3) viaduct(M, {zh:b - 15, up:5.6}, 7.4); ditch(M, -10.4, a, b); ditch(M, 24, a, b); if (n < 3){ tulips(M, 11.4, 22.6, a + (n ? 1 : 11), b - 1.2, n * 2); } if (n % 2 === 0) turbine(M, 28, a + 14); turbine(M, -17, a + 6);
    for (q = a + 9; q < b - 2; q += 11){ K.willow(M, -12.6, q, Math.round(q)); if (R() < .8 && q < b - 16) cow(M, -15.5 - R() * 4, q + 4, R() * 6);  K.lamp(M, 0, q + 1, 1, 0, 7); } }
  /* ---- railway ---- */
  p = by.rail; M = part(p.z0, p.z1); grass(M, p.z0, p.z1); c = p.z0 + 13.5; asphalt(M, p.z0, p.z1, -3.2, 3.2); sideStreet(M, p.zh, 3.2, true); M.flat(-60, c - 1.9, -3.2, c + 1.9, .01, "#8F8578", MAT.asphalt); M.flat(3.2, c - 1.9, 60, c + 1.9, .01, "#8F8578", MAT.asphalt); for (q = -59; q < 60; q += .8) if (Math.abs(q) > 3.6) M.flat(q, c - 1.3, q + .3, c + 1.3, .02, "#5F554B");
  T.rails(M, c, -60, 60); M.flat(-3.2, c - 1.9, 3.2, c + 1.9, .006, "#6E757E", 0); M.flat(.1, c - 4, 3.1, c - 3.55, .014, C.paint, MAT.paint); M.flat(-3.1, c + 3.55, -.1, c + 4, .014, C.paint, MAT.paint); M.flat(-.07, c - 9, .07, c - 3.6, .013, C.paint, MAT.paint); M.flat(-.07, c + 3.6, .07, c + 10, .013, C.paint, MAT.paint);
  [[3.9, c - 3.2, 0], [-3.9, c + 3.2, Math.PI]].forEach(function(k){ M.push(m4.mul(m4.move(k[0], 0, k[1]), m4.turn(k[2]))); M.tube([0,0,0],[0,3.1,0],.08,.08,C.steel,7); [1, -1].forEach(function(d){ M.push(m4.mul(m4.move(0, 2.7, -.08), m4.roll(d * .62))); M.box(-.75, -.09, -.02, .75, .09, .02, C.white, MAT.sign); [-.75, .5].forEach(function(e){ M.box(e, -.092, -.026, e + .25, .092, .0, "#D2232A", MAT.sign); }); M.pop(); }); M.box(-.35, 1.7, -.12, .35, 2.1, .05, C.dark); M.disc([-.17, 1.9, -.14], [0,0,-1], .12, "#5C1F1C", 0, 12); M.disc([.17, 1.9, -.14], [0,0,-1], .12, "#5C1F1C", 0, 12); M.pop(); });
  K.willow(M, 8, c + 6, 31); K.willow(M, -9, c - 5, 33); K.tree(M, 9.4, p.z1 - 6, .8, 190); T.front(M, -11, p.z1 - 8, 90, K.terrace, {n:1, seed:44, brick:"#A9493A"}); cow(M, -8, c + 8, 1); cow(M, 13, c + 9, 2.4); T.dashes(M, 0, c + 11, p.z1, 3, 3, .14);
  /* ---- motorway: hard shoulders, crash barrier, a service area ---- */
  p = by.motor; half = 9.1;
  for (n = 0; n < 6; n++){ a = p.z0 + (p.z1 - p.z0) * n / 6; b = p.z0 + (p.z1 - p.z0) * (n + 1) / 6; M = part(a, b); grass(M, a, b); s0 = n === 0 ? a + 2 : a; asphalt(M, s0, b, -half, half); if (n === 0) asphalt(M, a - 6, a + 2, -3.2, 3.2, -half, half);
    [-1, 1].forEach(function(s){ T.dashes(M, s * 4.0, s0 + 1, b, 3, 6, .16); M.flat(s * 7.0 - .1, s0, s * 7.0 + .1, b, .012, C.paint, MAT.paint); M.flat(s * .95 - .08, s0, s * .95 + .08, b, .012, C.paint, MAT.paint); }); M.flat(-.7, s0, .7, b, .01, "#6F7F56", MAT.grass); rail(M, 0, s0 + 1, b);
    ditch(M, 24.5, a, b); if (n !== 1 && n !== 2) for (q = a + (n ? 2 : 12); q < b - 4; q += 9){ cow(M, 13 + R() * 9, q, R() * 6); } if (n > 2) { tulips(M, 26, 36, a, b - 1, n); turbine(M, 21.5, a + 10); }
    if (n === 0) viaduct(M, p, 9.4); if (n !== 0 && n < 5) for (q = a + 4; q < b; q += 12) K.lamp(M, 9.9, q, -1, 0, 7.5);
    for (q = a + 3; q < b; q += 7.5) K.tree(M, -12.4 - (Math.round(q) % 3), q, .85, Math.round(q)); }
  /* the service area: a canopy, pumps, parked cars are drawn as part of the ground */
  q = p.zl + STEP * 2.2; M.flat(9.1, q - 14, 30, q + 24, .003, C.asphalt, MAT.asphalt); M.box(12, 4.4, q, 21, 5, q + 8, "#F7F2E6"); M.box(11.9, 4.5, q - .1, 21.1, 4.75, q + 8.1, "#E8503A", 0, "u"); [[13.5, q + 2], [19.5, q + 2], [13.5, q + 6], [19.5, q + 6]].forEach(function(k){ M.box(k[0] - .15, 0, k[1] - .15, k[0] + .15, 4.4, k[1] + .15, C.steel); M.box(k[0] - .3, 0, k[1] + .4, k[0] + .3, 1.6, k[1] + 1, "#2F6E52"); });
  [0, 1, 2, 3, 4].forEach(function(k){ M.flat(11 + k * 2.6, q + 13, 11.1 + k * 2.6, q + 18, .012, C.paint, MAT.paint); });
  /* wind turbines stand in the polder; their blades turn in life() */
  /* ---- the end of the road: the exam centre, and grass beyond ---- */
  M = part(END, END + 60); grass(M, END, END + 110); viaduct(M, {zh:END + 4.5, up:5.6}, 9.4); asphalt(M, END, END + 10, -half, half, -3.2, 3.2); M.flat(-3.2, END + 10, 3.2, END + 34, 0, C.asphalt, MAT.asphalt); M.flat(-12, END + 26, 16, END + 34, .002, C.asphalt, MAT.asphalt);
  M.box(-14, 0, END + 36, 16, 7, END + 48, "#D9D2C0", 0, "u"); M.flat(-14.3, END + 35.7, 16.3, END + 48.3, 7.02, "#8C949C"); T.front(M, 1, END + 35.95, 180, function(M){ for (var i = 0; i < 9; i++){ K.windowAt(M, -13 + i * 3.2, 1, 2.6, 2, true, true); K.windowAt(M, -13 + i * 3.2, 4.2, 2.6, 1.9, i % 2 === 0, true); } });
  /* the light you have been driving to, painted on the roof */
  M.flat(-5.2, END + 38, 13.2, END + 46, 7.05, C.white, MAT.paint); M.flat(-4.8, END + 38.4, 12.8, END + 45.6, 7.07, C.ink);
  [["#E8372C", -1.9], ["#F5A61D", 4], ["#19B35C", 9.9]].forEach(function(k){ M.disc([k[1], 7.1, END + 42], [0, 1, 0], 2.35, k[0], 0, 32); });
  (function(){ function bar(a, b){ var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * .32, nz = dx / l * .32; M.poly([[a[0]+nx,7.14,a[1]+nz],[b[0]+nx,7.14,b[1]+nz],[b[0]-nx,7.14,b[1]-nz],[a[0]-nx,7.14,a[1]-nz]], C.white, MAT.paint, [0, 1, 0]); } var y = END + 42; bar([8.75, y], [9.6, y - .95]); bar([9.45, y - .95], [11.15, y + 1.05]); })();
  for (var bay = 0; bay < 5; bay++) M.flat(4.2 + bay * 2.9, END + 26.2, 4.32 + bay * 2.9, END + 30.6, .014, C.paint, MAT.paint);
  [[19, 29, 1.2], [21.5, 36, 1.4], [20, 43, 1.1], [8, 20, 1], [12.5, 18, 1.2], [-6, 19, 1.1]].forEach(function(k, i){ K.tree(M, k[0], END + k[1], k[2], 300 + i); }); K.rack(M, 17.8, END + 34, 4, 1.57);
  M.flat(.1, END + 24.5, 3.1, END + 24.95, .014, C.paint, MAT.paint); M.flat(-.07, END + 11, .07, END + 24.9, .012, C.paint, MAT.paint);
  parts.lamps = lamps;
  return {parts:parts, lamps:lamps};
}

/* what moves on the Learn road. Cars only drive between two viaducts, so nobody pops up in the open */
function life(out, s, env, X){
  var M = X.M, t = s.t, z0 = s.cam.at[2] - 40, z1 = s.cam.at[2] + 120;
  function near(z){ return z > z0 && z < z1; }
  function one(g, x, z, dir, sig){ if (near(z)) out.push(X.carItem(M[g], {x:x, z:z, dir:dir}, sig)); }
  if (s.you != null) out.push(X.carItem(M.you, {x:s.youX || 1.45, z:s.you, dir:0}));
  var p = by.tram, c = p.z0 + 12.4, a = (t * 6) % 130 - 65; if (near(c)) out.push({g:M.tram, m:m4.mul(m4.move(a, 0, c - 1.75), m4.turn(Math.PI / 2))});
  (s.mills || []).forEach(function(m, i){ if (near(m[2])) for (var k = 0; k < 3; k++) out.push({g:M.blade, m:m4.mul(m4.move(m[0], m[1], m[2]), m4.roll(t * .7 + i + k * 2.0944))}); });
  p = by.zone; X.walker(out, "sam", -4.8, p.zl + 24 - (t * 1.1) % 22, Math.PI, t); X.walker(out, "anna", 4.2, p.zl + 2 + (t * 1.2) % 22, 0, t);
  p = by.town; X.rider(out, "anna", 5.5, p.z0 + 2 + (t * 4) % (p.z1 - p.z0 - 4), 0, {far:t * 4}, 0); X.rider(out, "sam", -5.5, p.z1 - 2 - (t * 3.6 + 20) % (p.z1 - p.z0 - 4), Math.PI, {far:t * 3.6}, 0);
  /* parked along the quiet street and at the service area */
  one("blue", 1.75, -15, 0); one("white", -1.75, 21, Math.PI); var q = by.motor.zl + STEP * 2.2; one("redcar", 12.3, q + 15.5, 0); one("white", 17.5, q + 15.5, 0); one("blue", 15.6, q + 4.6, 0); one("white", 5.8, END + 28.4, Math.PI); one("redcar", 11.5, END + 28.4, Math.PI);
  function flow(z0, z1, xs, v, list){ var L = z1 - z0; list.forEach(function(k, i){ var up = k[1] > 0, x = xs[Math.abs(k[1]) - 1], d = (t * (v + (Math.abs(k[1]) === 1 ? 2.2 : 0)) + k[2] * L) % L; one(k[0], up ? x : -x, up ? z0 + d : z1 - d, up ? 0 : Math.PI); }); }
  flow(by.ring.zh, by.ring.z1 - 15, [2.3, 5.2], 8, [["redcar", 2, .1], ["white", 2, .55], ["blue", 1, .8], ["white", -2, .3], ["redcar", -2, .75], ["blue", -1, .1]]);
  flow(by.motor.zh, END + 4.5, [2.5, 5.5], 13, [["white", 2, .05], ["redcar", 2, .33], ["blue", 1, .5], ["blue", 2, .72], ["white", 1, .9], ["redcar", -2, .2], ["white", -2, .55], ["blue", -1, .4], ["blue", -2, .8]]);
}
window.TownRoad = {build:build, life:life, spots:spots, heads:heads, places:PLACES, END:END, STEP:STEP, by:by};
})();
