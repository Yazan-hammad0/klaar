/* Klaar's town: the places, who is in them, and what happens when you choose.
   Traffic drives on the right. x grows to the right, z grows ahead of you. Every position is a function of
   time, so a scene can be stepped, tested and shown as a still. */
(function(){
"use strict";
var G = window.TownGL, K = window.TownKit, Mesh = G.Mesh, MAT = G.MAT, m4 = G.m4, C = K.C, B = K.BRICKS, lerp = G.lerp;
var ROAD = 3.2, PATH0 = 5.0, PATH1 = 7.2, WALK = 9.4;   /* half road, cycle path from-to, house fronts */
var LANE = 1.6, BIKE = 6.1;                              /* middle of your lane, middle of the cycle path */

function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function ease(t){ t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function out3(t){ t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }

/* ---- paint and paving ---- */
function dashes(M, x, z0, z1, len, gap, w, y){ for (var z = z0; z < z1 - .01; z += len + gap) M.flat(x - w/2, z, x + w/2, Math.min(z + len, z1), y || .012, C.paint, MAT.paint); }
function dashesX(M, z, x0, x1, len, gap, w, y){ for (var x = x0; x < x1 - .01; x += len + gap) M.flat(x, z - w/2, Math.min(x + len, x1), z + w/2, y || .012, C.paint, MAT.paint); }
function slabs(M, x0, z0, x1, z1, h, col, mat){ M.box(x0, 0, z0, x1, h, z1, C.kerb, 0, "u"); M.flat(x0 + .12, z0 + .12, x1 - .12, z1 - .12, h, col, mat);
  [[x0,z0,x1,z0+.12],[x0,z1-.12,x1,z1],[x0,z0+.12,x0+.12,z1-.12],[x1-.12,z0+.12,x1,z1-.12]].forEach(function(k){ M.flat(k[0], k[1], k[2], k[3], h, C.kerb, 0); }); }
/* a raised area with any outline: [[x, z]...] seen from above, kerb all round */
function island(M, pts, h, col, mat, hub){
  var n = pts.length, cx = 0, cz = 0; pts.forEach(function(p){ cx += p[0] / n; cz += p[1] / n; }); if (hub){ cx = hub[0]; cz = hub[1]; }
  for (var i = 0; i < n; i++){ var a = pts[i], b = pts[(i + 1) % n]; M.poly([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],h,b[1]],[a[0],h,a[1]]], C.kerb, 0, [(a[0]+b[0])/2-cx, 0, (a[1]+b[1])/2-cz]); }
  M.ground(pts, h, C.kerb, 0, [cx, cz]);
  M.ground(pts.map(function(p){ var dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz) || 1, k = Math.max(0, 1 - .17 / l); return [cx + dx * k, cz + dz * k]; }), h + .006, col, mat, [cx, cz]);
}
function arc(cx, cz, rx, rz, a0, a1, n){ var p = []; for (var i = 0; i <= n; i++){ var a = lerp(a0, a1, i / n); p.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]); } return p; }
function front(M, x, z, dir, fn, o){ M.push(m4.mul(m4.move(x, 0, z), m4.turn(dir * Math.PI / 180))); fn(M, o); M.pop(); }
/* a closed row of old houses. `dir` is where the fronts look; the row grows along `step` */
var GABLES = ["step", "neck", "bell", "flat", "spout", "step", "flat", "bell"];
function row(M, x, z, dir, sx, sz, n, seed, o){
  var R = G.random(seed); o = o || {};
  for (var i = 0; i < n; i++){ var w = 4.7 + R() * 1.7; x += sx * w / 2; z += sz * w / 2;
    front(M, x, z, dir, K.townHouse, {w:w, d:9, floors:(o.floors || 3) + (R() < .35 ? 1 : 0), gable:GABLES[(i * 3 + seed) % 8], brick:B[(i * 7 + seed * 3) % B.length], seed:seed * 31 + i, shop:o.shop && (i % 3 === 0), awning:["#A8322B","#1F5C8C","#2F6E52"][i % 3], flip:R() < .5});
    x += sx * w / 2; z += sz * w / 2; }
}
function church(M, x, z){
  M.push(m4.move(x, 0, z)); var b = "#A35A42"; M.box(-3, 0, -3, 3, 21, 3, b, MAT.brick, "u"); [6, 12, 18].forEach(function(y){ M.box(-3.15, y, -3.15, 3.15, y + .35, 3.15, C.white); });
  M.box(-3.25, 21, -3.25, 3.25, 21.5, 3.25, C.white); [[0, -3.02, 0, -1]].forEach(function(){ M.disc([0, 16, -3.05], [0,0,-1], 1.35, C.ink, MAT.sign, 24); M.disc([0, 16, -3.07], [0,0,-1], 1.35, "#E9B53A", MAT.glow, 24, 1.2); M.poly([[-.07,16,-3.1],[.07,16,-3.1],[.07,17,-3.1],[-.07,17,-3.1]], "#E9B53A", MAT.glow, [0,0,-1]); M.poly([[0,15.93,-3.1],[0,16.07,-3.1],[.75,16.07,-3.1],[.75,15.93,-3.1]], "#E9B53A", MAT.glow, [0,0,-1]); });
  [-1.2, 1.2].forEach(function(k){ M.poly([[k-.6,7.4,-3.03],[k+.6,7.4,-3.03],[k+.6,10.4,-3.03],[k,11.2,-3.03],[k-.6,10.4,-3.03]], C.dark, 0, [0,0,-1]); });
  M.tube([0,21.5,0],[0,25.5,0],2.3,2.1,C.white,8); for (var i = 0; i < 8; i++){ var a = (i + .5) / 8 * 6.283; M.disc([Math.cos(a) * 2.13, 23.6, Math.sin(a) * 2.13], [Math.cos(a), 0, Math.sin(a)], .62, C.dark, MAT.lit, 10); }
  M.tube([0,25.5,0],[0,27.4,0],2.6,1.2,"#5B8374",8); M.tube([0,27.4,0],[0,33,0],1.1,.05,"#5B8374",8); M.ball([0,33.2,0],.28,.28,.28,"#E9B53A",0,8); M.box(-4.4, 0, 3, 4.4, 11, 18, b, MAT.brick, "u"); M.poly([[-4.8,10.8,3],[-4.8,10.8,18],[0,16,18],[0,16,3]], "#59616C", MAT.roof, [-1,1,0]); M.poly([[4.8,10.8,3],[4.8,10.8,18],[0,16,18],[0,16,3]], "#59616C", MAT.roof, [1,1,0]); M.pop();
}
/* clouds: a few round heaps on one straight bottom, as in a poster */
function clouds(M, list){ list.forEach(function(c){ [[-1.12,.46],[-.42,.86],[.42,.7],[1.12,.42]].forEach(function(l, k){ var p = [], r = l[1] * c[3] * .62, x = c[0] + l[0] * c[3] * .62; for (var i = 0; i <= 18; i++){ var a = i / 18 * Math.PI; p.push([x - Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + k * .1]); } M.poly(p, "#FFFFFF", MAT.cloud, [0, .3, -1]); }); }); }
function rails(M, z, x0, x1){ [-.72, .72].forEach(function(d){ M.flat(x0, z + d - .10, x1, z + d + .10, .013, "#3C424B", 0); M.flat(x0, z + d - .045, x1, z + d + .045, .018, "#C9CED2", MAT.paint); }); }

/* ---- place 1: the lights on the tram street. Today, and the result ---- */
function buildLights(){
  var M = new Mesh(), S = -9, z, R = G.random(4);
  M.flat(-70, -70, 70, 14, -.02, C.asphalt, MAT.asphalt); M.flat(-WALK, 14, WALK, 90, -.021, C.asphalt, MAT.asphalt); M.flat(-70, 27, 70, 100, -.03, C.tiles, MAT.tiles);
  /* the tram street: clinkers, two tracks. Trams keep right: the near track runs to the right */
  M.flat(-70, -4.2, 70, 4.2, .004, C.clinker, MAT.clinker); rails(M, -1.9, -70, 70); rails(M, 1.9, -70, 70);
  /* your road: cycle paths, verges and pavements on both sides, before and after the tram street */
  [[-70, -5.4], [5.4, 13]].forEach(function(r){ [-1, 1].forEach(function(s){
    var a = Math.min(s * PATH0, s * PATH1), b = Math.max(s * PATH0, s * PATH1); M.flat(a, r[0], b, r[1], .006, C.path, MAT.red);
    slabs(M, Math.min(s * ROAD, s * PATH0), r[0], Math.max(s * ROAD, s * PATH0), r[1], .12, C.clinker, MAT.clinker);
    slabs(M, Math.min(s * PATH1, s * 70), r[0], Math.max(s * PATH1, s * 70), r[1], .12, C.tiles, MAT.tiles); }); });
  /* the red path goes on over the crossing between white blocks */
  [-1, 1].forEach(function(s){ M.flat(Math.min(s * PATH0, s * PATH1), -5.4, Math.max(s * PATH0, s * PATH1), 5.4, .008, C.path, MAT.red); [PATH0, PATH1].forEach(function(x){ dashes(M, s * x, -5.2, 5.3, .5, .5, .22, .016); }); });
  [-1, 1].forEach(function(s){ rails(M, s * 1.9, -PATH1, -PATH0); rails(M, s * 1.9, PATH0, PATH1); });
  /* stop lines for you and for the bike; the centre line stops at them */
  M.flat(.12, S, ROAD - .05, S + .45, .014, C.paint, MAT.paint); M.flat(PATH0 + .1, S, PATH1 - .1, S + .3, .014, C.paint, MAT.paint);
  M.flat(-ROAD + .05, 7.6, -.12, 8.05, .014, C.paint, MAT.paint); M.flat(-PATH1 + .1, 7.6, -PATH0 - .1, 7.9, .014, C.paint, MAT.paint);
  M.flat(-.07, S - 13, .07, S + .45, .012, "#737880", 0); dashes(M, 0, -58, S - 14, 3, 3, .12); M.flat(-.07, 7.6, .07, 14, .012, C.paint, MAT.paint);
  /* canal with a hump bridge */
  M.flat(-70, 14, 70, 27, -1.5, C.water, MAT.water); [[-70, -WALK], [WALK, 70]].forEach(function(k){ M.poly([[k[0],-1.6,27],[k[1],-1.6,27],[k[1],.12,27],[k[0],.12,27]], "#8A5A48", MAT.brick, [0,0,-1]); M.box(k[0], .0, 26.8, k[1], .2, 27.2, C.kerb); M.box(k[0], .0, 13, k[1], .2, 13.4, C.kerb); });
  var n = 12, h = function(t){ return 1.0 * Math.sin(t * Math.PI); };
  for (var i = 0; i < n; i++){ var t0 = i / n, t1 = (i + 1) / n, za = 12 + 17 * t0, zb = 12 + 17 * t1, ya = h(t0), yb = h(t1);
    function strip(x0, x1, col, mat, e){ M.poly([[x0,ya+e,za],[x1,ya+e,za],[x1,yb+e,zb],[x0,yb+e,zb]], col, mat, [0,1,0]); }
    strip(-ROAD, ROAD, C.asphalt, MAT.asphalt, .01); strip(-.07, .07, C.paint, MAT.paint, .02);
    [-1, 1].forEach(function(s){ function o(a, b, c, m, e){ strip(Math.min(s*a, s*b), Math.max(s*a, s*b), c, m, e); } o(ROAD, PATH0, C.clinker, MAT.clinker, .1); o(PATH0, PATH1, C.path, MAT.red, .015); o(PATH1, WALK, C.tiles, MAT.tiles, .12);
      M.poly([[s*WALK,-1.5 + (t0 > .2 && t0 < .8 ? 1.0 + .5 * Math.sin((t0 - .2) / .6 * Math.PI) : 0),za],[s*WALK,-1.5 + (t1 > .2 && t1 < .8 ? 1.0 + .5 * Math.sin((t1 - .2) / .6 * Math.PI) : 0),zb],[s*WALK,yb+.3,zb],[s*WALK,ya+.3,za]], "#A06650", MAT.brick, [s,0,0]);
      if (i % 2 === 0) M.tube([s*(WALK-.12), ya, za], [s*(WALK-.12), ya + 1.05, za], .045, .045, "#2F5E50", 5); M.tube([s*(WALK-.12), ya + 1.05, za], [s*(WALK-.12), yb + 1.05, zb], .05, .05, "#2F5E50", 5, 0, 0); M.tube([s*(WALK-.12), ya + .55, za], [s*(WALK-.12), yb + .55, zb], .025, .025, "#2F5E50", 4, 0, 0); }); }
  K.boat(M, -16, 17.2, 90, "#1F5C8C"); K.boat(M, 15, 24.4, -90, "#A8322B"); K.boat(M, 27, 17, 90, "#2F6E52"); K.boat(M, -29, 24.5, -90, "#E9E3D2");
  /* behind the canal the old fronts look at you; the road slips between them to the church */
  row(M, WALK + .3, 32, 180, 1, 0, 8, 5); row(M, -WALK - .3, 32, 180, -1, 0, 8, 9);
  row(M, WALK + 6, 41, -90, 0, 1, 6, 3); row(M, -WALK - 6, 41, 90, 0, 1, 6, 7); church(M, 9.5, 78);
  [60, 66, 72].forEach(function(z, i){ [-6.4, 8.6].forEach(function(x, j){ K.tree(M, x + j * i * .3, z, 1.1, 200 + i * 2 + j); }); }); [-26, -19, 13, 21, 30].forEach(function(x, i){ K.tree(M, x, 29.2, .82, 20 + i); }); [-34, -24.5, -14, 14.5, 25, 36].forEach(function(x, i){ K.tree(M, x, 11.4, .8, 40 + i); });
  /* this side: a corner shop left and right, more behind you */
  row(M, -WALK, -12.5, 90, 0, -1, 7, 2, {shop:true}); row(M, WALK, -12.5, -90, 0, -1, 7, 6, {shop:true});
  row(M, -WALK - 9.4, -12.5, 0, -1, 0, 4, 8, {shop:true}); row(M, WALK + 9.4, -12.5, 0, 1, 0, 4, 4, {shop:true});
  K.rack(M, 8.5, -11.4, 3, Math.PI / 2); K.flowers(M, -8.6, -10.6, 3); K.flowers(M, -8.6, 9.2, 5); K.bench(M, 12.4, 11.5, 0); [6.6, 8, 9.4].forEach(function(z){ K.bollard(M, 7.7, z); K.bollard(M, -7.7, z); });
  K.lamp(M, 7.7, -13.5, -1, 0); K.lamp(M, -7.7, -16, 1, 0); K.lamp(M, 4.1, 8.6, -1, 0); K.lamp(M, -4.1, 10.4, 1, 0);
  /* tram wire */
  [-1.9, 1.9].forEach(function(z){ M.tube([-70,5.45,z],[70,5.45,z],.018,.018,C.dark,3,0,0); }); [-22, 22].forEach(function(x){ M.tube([x,0,-5.0],[x,7,-5.0],.12,.08,"#39434C",7); M.tube([x,6.2,-5.0],[x,6.4,2.4],.04,.04,"#39434C",5); });
  /* poles for the light you wait at, on your right just past the stop line, and its twin on an arm */
  M.tube([4.15,0,S + 1.1],[4.15,4.6,S + 1.1],.085,.075,C.steel,8); M.tube([4.15,0,S+1.1],[4.15,1,S+1.1],.13,.13,C.steel,8);
  M.tube([-4.15,0,7],[-4.15,4.2,7],.085,.075,C.steel,8);
  clouds(M, [[-17, 30, 120, 9], [15, 30, 130, 10], [40, 48, 140, 11]]);
  return M;
}

/* ---- place 2: the junction of the question. A canal on your left, one side street on your right ---- */
var SIDE = 3.0;
function buildTurn(){
  var M = new Mesh(), i;
  M.flat(-ROAD, -70, 90, 120, -.02, C.asphalt, MAT.asphalt);
  /* right-hand side, south of the side street: verge, red path, pavement and a small square, all with a rounded corner */
  island(M, [[ROAD,-70],[ROAD,-6.9]].concat(arc(PATH0, -6.9, 1.8, 3.6, Math.PI, Math.PI / 2, 8).slice(1), [[PATH0,-70]]), .12, C.grass, MAT.grass, [4.3, -20]);
  M.flat(PATH0, -70, PATH1, 100, .006, C.path, MAT.red);
  slabs(M, PATH1, -70, 90, -SIDE - .02, .12, C.tiles, MAT.tiles);
  /* north of it */
  island(M, [[ROAD,100],[ROAD,6.0]].concat(arc(PATH0, 6.0, 1.8, 2.7, Math.PI, Math.PI * 1.5, 8).slice(1), [[PATH0,100]]), .12, C.grass, MAT.grass, [4.3, 40]);
  slabs(M, PATH1, SIDE + .02, 90, 100, .12, C.tiles, MAT.tiles);
  /* paint: centre lines, white blocks along the path where it crosses the side street, shark teeth for whoever comes out of it */
  dashes(M, 0, -61, -5, 3, 3, .13); dashes(M, 0, 5, 95, 3, 3, .13); dashesX(M, 0, 9.6, 85, 1.5, 1.5, .12);
  [PATH0 + .02, PATH1 - .02].forEach(function(x){ dashes(M, x, -SIDE + .25, SIDE - .1, .5, .5, .24, .016); });
  for (i = 0; i < 5; i++){ var z = .22 + i * .55; M.ground([[7.85, z],[7.85, z + .44],[8.55, z + .22]], .014, C.paint, MAT.paint); }
  K.giveWay(M, 9.5, 3.55, Math.PI / 2);
  /* left: quay, canal, the old fronts on the far side */
  M.flat(-6.4, -70, -ROAD, 120, .10, C.clinker, MAT.clinker); M.box(-ROAD - .16, 0, -70, -ROAD, .13, 120, C.kerb); M.box(-6.7, -1.6, -70, -6.35, .24, 120, "#8A5A48", MAT.brick, "u"); M.flat(-6.75, -70, -6.3, 120, .24, C.kerb, 0);
  M.flat(-18, -70, -6.6, 120, -1.5, C.water, MAT.water); M.box(-18.4, -1.6, -70, -18, .16, 120, "#8A5A48", MAT.brick); M.flat(-24, -70, -18, 120, .1, C.clinker, MAT.clinker);
  row(M, -23, -24, 90, 0, 1, 15, 12); [-14, -3, 8, 20, 33].forEach(function(z, i){ K.tree(M, -20.3, z, .8, 60 + i); });
  [4, 14.5, 26, 39].forEach(function(z, i){ K.tree(M, -5.1, z, .86, 70 + i); }); K.boat(M, -8.4, -1.5, 0, "#1F5C8C"); K.boat(M, -16, 9, 180, "#A8322B"); K.boat(M, -8.4, 11, 0, "#E9E3D2"); K.boat(M, -8.3, -12, 0, "#2F6E52");
  [-7.5, -4.6, -1.7, 1.2].forEach(function(z){ K.bollard(M, -5.9, z); }); K.bench(M, -4.6, 8.8, Math.PI / 2 * 3);
  /* north of the side street: a bakery on the corner, then a row */
  M.push(m4.move(9.5, 0, 5.4)); cornerShop(M); M.pop();
  row(M, WALK, 14.4, -90, 0, 1, 9, 11, {shop:true}); row(M, 21, 5.4, 180, 1, 0, 8, 14); 
  /* south: an open corner, so you can see into the street. Houses stand back */
  row(M, 24, -5.4, 0, 1, 0, 7, 15); row(M, 24, -14.6, -90, 0, -1, 3, 18);
  /* windows in the end wall you see behind her when she stops */
  [1.1, 4.3, 7.5].forEach(function(y, i){ [-7.6, -11.2].forEach(function(z){ M.box(23.90, y - .1, z - .72, 24, y + 1.95, z + .72, C.white); M.box(23.86, y, z - .6, 23.95, y + 1.85, z + .6, "#35505E", i === 1 || z > -8 ? MAT.window || MAT.glass : MAT.glass); M.box(23.83, y + .9, z - .6, 23.9, y + .98, z + .6, C.white); M.box(23.8, y - .2, z - .85, 24, y - .1, z + .85, C.kerb); }); });
  K.rack(M, 12.3, -9.6, 7, Math.PI / 2);
  K.flowers(M, 9.2, -4.6, 3); K.flowers(M, 9.2, -8.6, 8); K.tree(M, 17.6, -6.6, .8, 91); K.tree(M, 14.8, -12.5, .85, 92); K.bench(M, 13.6, -10.2, -Math.PI / 2); [11.2, 15, 19].forEach(function(x){ K.bollard(M, x, -3.7); });
  [18, 31, 45].forEach(function(z, i){ K.tree(M, 4.1, z, .8, 80 + i); }); K.tree(M, 4.1, -31, .8, 88);
  K.lamp(M, 4.1, 9.6, -1, 0); K.lamp(M, -4.3, -4.2, 1, 0); K.lamp(M, 21, 4.1, 0, -1, 5.4); K.lamp(M, 33, -3.9, 0, 1, 5.4); K.lamp(M, 8.3, -21, -1, 0, 5.4);
  church(M, -2, 108);
  return M;
}
/* the bakery: fronts on two streets, striped awnings */
function cornerShop(M){
  M.push(m4.mul(m4.move(0, 0, 4.5), m4.turn(-Math.PI / 2))); K.townHouse(M, {w:8.9, d:11.4, floors:3, gable:"flat", brick:"#C17A4E", shop:true, awning:"#A8322B", seed:77, roof:"#59616C", lit:.6}); M.pop();
  M.push(m4.mul(m4.move(5.6, 0, -.02), m4.turn(Math.PI)));
  [-3.6, 0, 3.6].forEach(function(x){ K.windowAt(M, x, 4.0, 1.2, 1.75, x === 0); K.windowAt(M, x, 6.75, 1.2, 1.45, x !== 0); });
  K.windowAt(M, 3.2, .8, 3.2, 1.9, true, true); K.windowAt(M, -.6, .8, 2.6, 1.9, true, true);
  for (var i = 0; i < 14; i++){ var x0 = -2.2 + i * .5, col = i % 2 ? C.white : "#A8322B"; M.poly([[x0,3.2,.05],[x0+.5,3.2,.05],[x0+.5,2.6,1.2],[x0,2.6,1.2]], col, 0, [0,1,.5]); M.poly([[x0,2.6,1.2],[x0+.5,2.6,1.2],[x0+.5,2.34,1.2],[x0+.25,2.27,1.2],[x0,2.34,1.2]], G.shade(col, .95), 0, [0,0,1]); }
  M.box(-5.7, 9.0, 0, 5.7, 9.5, .3, C.white); M.pop();
}

/* ---- your way through the turn, as a table: the front wheels steer, the back wheels follow ---- */
var AX = 1.24;   /* axles sit this far from the middle of the car */
function route(pts){   /* pts: front axle line as a dense list */
  var tab = [], s = 0, r = [pts[0][0], pts[0][1] - 2 * AX]; if (pts[1][0] !== pts[0][0]) r = [pts[0][0] - 2 * AX * Math.sign(pts[1][0] - pts[0][0]), pts[0][1]];
  for (var i = 0; i < pts.length; i++){ if (i) s += Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]);
    var dx = pts[i][0] - r[0], dz = pts[i][1] - r[1], l = Math.hypot(dx, dz); r = [pts[i][0] - dx / l * 2 * AX, pts[i][1] - dz / l * 2 * AX];
    tab.push([s, (pts[i][0] + r[0]) / 2, (pts[i][1] + r[1]) / 2, Math.atan2(dx, dz)]); }
  return function(d){ d = clamp(d, 0, tab[tab.length - 1][0]); var a = 0, b = tab.length - 1; while (b - a > 1){ var m = (a + b) >> 1; if (tab[m][0] <= d) a = m; else b = m; }
    var t = (d - tab[a][0]) / (tab[b][0] - tab[a][0] || 1), p = tab[a], q = tab[b]; return {x:lerp(p[1], q[1], t), z:lerp(p[2], q[2], t), dir:lerp(p[3], q[3], t)}; };
}
function line(list){ var p = []; list.forEach(function(k){ if (k.length === 2) p.push(k); else for (var i = 0; i <= 40; i++){ var a = lerp(k[3], k[4], i / 40); p.push([k[0] + Math.cos(a) * k[2], k[1] + Math.sin(a) * k[2]]); } });
  var o = [p[0]]; for (var i = 1; i < p.length; i++){ var a = p[i-1], b = p[i], l = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.ceil(l / .12); for (var j = 1; j <= n; j++) o.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); } return o; }
/* you: straight ahead in your own lane, a tight right turn, into the near half of the side street */
var TR = 3.8, mine = route(line([[LANE, -40], [LANE + TR, -1.42 - TR, TR, Math.PI, Math.PI / 2], [80, -1.42]]));
var S0 = 40 - 8.4 + AX;           /* where your front wheels are while the town waits for your answer */

/* how far something has gone after t seconds, from a list of [until, speed at that moment] (speeds join in straight lines) */
function gone(prof, t){ var d = 0, t0 = 0, v0 = prof[0][1]; if (t < 0) return v0 * t;
  for (var i = 1; i < prof.length; i++){ var t1 = prof[i][0], v1 = prof[i][1], u = Math.min(t, t1) - t0; if (u > 0) d += v0 * u + (v1 - v0) / (t1 - t0) * u * u / 2; if (t <= t1) return d; t0 = t1; v0 = v1; } return d + v0 * (t - t0); }
function speed(prof, t){ if (t < 0) return prof[0][1]; for (var i = 1; i < prof.length; i++) if (t <= prof[i][0]) return lerp(prof[i-1][1], prof[i][1], (t - prof[i-1][0]) / (prof[i][0] - prof[i-1][0])); return prof[prof.length-1][1]; }
var PLAN = {
  /* wait: roll up to the corner, let her pass, then turn */
  right:{you:[[0,4],[.9,0],[1.95,0],[2.9,4.4],[4.6,5],[8,9]], bike:[[0,4.4],[9,4.4]], end:9, show:4.1, still:1.9},
  /* turn now: she sees you come across and brakes hard, well short of you */
  wrong:{you:[[0,4],[.5,4.2],[2.4,5],[3.5,0]], bike:[[0,4.4],[.5,4.4],[1.25,0]], end:4.2, show:4.2, still:4.2}
};
/* everything that matters at the junction, w seconds after you answered (below 0: before) */
function turnState(kind, w){
  var p = PLAN[kind] || PLAN.right, y = mine(S0 + gone(p.you, w)), v = speed(p.you, w), v2 = speed(p.you, w + .12), b = gone(p.bike, w), wrong = kind === "wrong";
  return {you:{x:y.x, z:y.z, dir:y.dir, brake:w > 0 && (v < .05 || v2 < v - .15) ? 1 : 0, blink:!(y.dir > 1.4 && v > 3)},
    bike:{x:BIKE, z:-9.5 + b, dir:0, far:b, stand:wrong ? ease((w - 1.1) / .45) : 0, brake:wrong ? ease((w - .47) / .2) * (1 - ease((w - 1.25) / .35)) : 0, huh:wrong ? ease((w - 1.45) / .35) : 0, up:wrong ? 0 : ease((w - 3.45) / .35) * (1 - ease((w - 5.4) / .4)), skid:wrong ? clamp((gone(p.bike, w) - gone(p.bike, .57)), 0, 9) : 0}};
}

/* room between two road users at a moment, in metres, and whether you stay on the asphalt you belong on. Used by tests/look.py */
function box(c, half, wide){ var s = Math.sin(c.dir), k = Math.cos(c.dir), p = []; for (var i = -4; i <= 4; i++) for (var j = -1; j <= 1; j++) if (Math.abs(i) === 4 || j) p.push([c.x + s * half * i / 4 + k * wide * j, c.z + k * half * i / 4 - s * wide * j]); return p; }
function room(a, b){ var m = 99; a.forEach(function(p){ b.forEach(function(q){ m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])); }); }); return m; }
function check(kind){
  var o = {bike:99, over:-9, kerb:0, centre:0}, end = PLAN[kind].end + 1;
  for (var w = -1.7; w <= end; w += .04){ var q = turnState(kind, w), y = box(q.you, 2.03, .85), b = box(q.bike, .9, .3);
    o.bike = Math.min(o.bike, room(y, b));
    y.forEach(function(p){ var x = p[0], z = p[1], corner = Math.abs(z), e = (x - PATH0) / 1.8, f = (corner - 6.9) / 3.6; if (x < 0) o.centre++; if (x > 6.8) o.over = Math.max(o.over, z);
      if (corner > SIDE && (x > PATH0 || x > ROAD && !(corner < 6.9 && e * e + f * f > 1))) o.kerb++; }); }
  o.bikeEnd = turnState(kind, end).bike.z; return o;
}
window.Town = {check:check, buildLights:buildLights, buildTurn:buildTurn, turnState:turnState, PLAN:PLAN, clamp:clamp, ease:ease, out3:out3, gone:gone, dashes:dashes, dashesX:dashesX, slabs:slabs, island:island, arc:arc, front:front, row:row, church:church, rails:rails, clouds:clouds,
  dims:{ROAD:ROAD, PATH0:PATH0, PATH1:PATH1, WALK:WALK, LANE:LANE, BIKE:BIKE, SIDE:SIDE}};
})();
