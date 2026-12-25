/* Everything that stands or moves in Klaar's town: houses, trees, cars, bikes with riders, trams, lights.
   All sizes in metres. A model looks ahead along +z; a house front looks along +z too. */
(function(){
"use strict";
var G = window.TownGL, Mesh = G.Mesh, MAT = G.MAT, m4 = G.m4, shade = G.shade, random = G.random;
var C = {
  asphalt:"#565C66", path:"#B9432F", pathEdge:"#C9604A", paint:"#F6F3EA", kerb:"#C6C3BB", tiles:"#B4AFA6", clinker:"#A2604A", grass:"#86AB57", water:"#3E8391",
  white:"#F7F2E6", ink:"#17212E", steel:"#8C949C", dark:"#2A3038", glass:"#35505F", glassLight:"#4A6B79", wood:"#8A6242", yellow:"#F4B81F", signBlue:"#0A4C97", green:"#19B35C"
};
var BRICKS = ["#B25B3F", "#8C4A3A", "#CE9362", "#744A3C", "#A9493A", "#DCC7A2", "#C17A4E", "#5D4A45", "#E7DBC2", "#46565A"];
var DOORS = ["#1F4E46", "#A8322B", "#24456B", "#D7A02C", "#2B2F36", "#5B7F6A"];

/* ---- houses ---- */
function windowAt(M, x, y, w, h, lit, plain){
  M.poly([[x-w/2-.09,y-.09,.03],[x+w/2+.09,y-.09,.03],[x+w/2+.09,y+h+.09,.03],[x-w/2-.09,y+h+.09,.03]], C.white, 0, [0,0,1]);
  M.poly([[x-w/2,y,.05],[x+w/2,y,.05],[x+w/2,y+h,.05],[x-w/2,y+h,.05]], lit ? C.glassLight : C.glass, lit ? MAT.lit : MAT.glass, [0,0,1]);
  if (!plain){
    M.poly([[x-w/2,y+h*.66,.07],[x+w/2,y+h*.66,.07],[x+w/2,y+h*.66+.07,.07],[x-w/2,y+h*.66+.07,.07]], C.white, 0, [0,0,1]);
    M.poly([[x-.035,y,.07],[x+.035,y,.07],[x+.035,y+h,.07],[x-.035,y+h,.07]], C.white, 0, [0,0,1]);
  }
  M.box(x-w/2-.16, y-.2, 0, x+w/2+.16, y-.09, .16, C.white, 0, "sn"); M.poly([[x-w/2-.16,y-.2,.16],[x+w/2+.16,y-.2,.16],[x+w/2+.16,y-.09,.16],[x-w/2-.16,y-.09,.16]], C.white, 0, [0,0,1]);
}
function gablePath(kind, w, H){
  var p = [], h = w / 2, i, t;
  if (kind === "step"){ var n = 4, s = (h - .55) / n; for (i = 0; i < n; i++){ p.push([-h + i * s, H + i * .72], [-h + i * s, H + (i + 1) * .72]); } p.push([-.55, H + n * .72], [-.55, H + n * .72 + .7]); }
  else if (kind === "neck"){ p.push([-h, H], [-h, H + .35]); for (i = 0; i <= 5; i++){ t = i / 5; p.push([-h + (h - w * .2) * Math.sin(t * 1.5708), H + .35 + 1.25 * (1 - Math.cos(t * 1.5708))]); } p.push([-w * .2, H + 3], [-w * .26, H + 3], [-w * .26, H + 3.2], [0, H + 3.8]); }
  else if (kind === "bell"){ p.push([-h, H], [-h, H + .3]); for (i = 0; i <= 8; i++){ t = i / 8; p.push([-h + (h - w * .17) * (t * t * (3 - 2 * t) * .75 + t * .25), H + .3 + 2.3 * t * t]); } for (i = 1; i < 5; i++){ t = i / 5 * 1.5708; p.push([-w * .17 * Math.cos(t), H + 2.6 + .7 * Math.sin(t)]); } p.push([0, H + 3.3]); }
  else if (kind === "spout"){ p.push([-h, H], [-.5, H + h * 1.02], [-.5, H + h * 1.02 + .9]); }
  else p.push([-h, H + .7]);
  var q = p.slice().reverse().filter(function(a){ return a[0] < 0; }).map(function(a){ return [-a[0], a[1]]; });
  return p.concat(q);
}
/* o: {w, d, floors, gable, brick, door, shop, lit:0..1, seed, roof, awning} */
function townHouse(M, o){
  var R = random(o.seed || 1), w = o.w || 5.4, d = o.d || 9, fl = o.floors || 3, H = 3.3 + (fl - 1) * 2.75 + .35, brick = o.brick, lit = o.lit == null ? .45 : o.lit;
  var pale = G.rgb(brick)[0] + G.rgb(brick)[1] + G.rgb(brick)[2] > 560, mat = pale ? 0 : MAT.brick, trim = pale ? "#FFFDF6" : C.white, roof = o.roof || (R() < .6 ? "#C2603C" : "#59616C");
  var path = gablePath(o.gable, w, H), T = path.reduce(function(a, p){ return Math.max(a, p[1]); }, 0), ridge = Math.max(H + .5, Math.min(T - .5, H + w * .52));
  M.box(-w/2, 0, -d, w/2, H, -.3, brick, mat, "u");
  M.poly([[-w/2,H,-d],[w/2,H,-d],[0,ridge,-d]], brick, mat, [0,0,-1]);
  M.poly([[-w/2-.1,H-.05,-d-.12],[-w/2-.1,H-.05,-.3],[0,ridge,-.3],[0,ridge,-d-.12]], roof, MAT.roof, [-1,1,0]);
  M.poly([[w/2+.1,H-.05,-d-.12],[w/2+.1,H-.05,-.3],[0,ridge,-.3],[0,ridge,-d-.12]], roof, MAT.roof, [1,1,0]);
  M.box(w*.22, H + .3, -d*.7, w*.22 + .6, ridge + .9, -d*.7 + .6, brick, mat); M.box(w*.22 - .06, ridge + .9, -d*.7 - .06, w*.22 + .66, ridge + 1.02, -d*.7 + .66, shade(roof, .8), 0);
  /* the front, a wall with its own outline */
  var face = [[-w/2, 0]].concat(path, [[w/2, 0]]);
  [[0, 1], [-.3, -1]].forEach(function(z){ M.poly(face.map(function(p){ return [p[0], p[1], z[0]]; }), brick, mat, [0,0,z[1]], [0, H * .5, z[0]]); });
  for (var i = 0; i < face.length - 1; i++){ var a = face[i], b = face[i + 1]; M.poly([[a[0],a[1],-.3],[b[0],b[1],-.3],[b[0],b[1],0],[a[0],a[1],0]], i === 0 || i === face.length - 2 ? brick : trim, i === 0 || i === face.length - 2 ? mat : 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - H * .6, 0]); }
  /* white capping along the top line */
  if (path.length > 2) for (i = 0; i < path.length - 1; i++){
    a = path[i]; b = path[i + 1]; var ax = a[0] * .0, k = .17, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < .01) continue;
    var nx = dy / l, ny = -dx / l; M.poly([[a[0], a[1], .05],[b[0], b[1], .05],[b[0] + nx * k, b[1] + ny * k, .05],[a[0] + nx * k, a[1] + ny * k, .05]], trim, 0, [0,0,1]);
  }
  if (o.gable === "flat" || !o.gable){ M.box(-w/2 - .12, H + .28, -.3, w/2 + .12, H + .7, .32, trim); for (i = 0; i < 6; i++) M.box(-w/2 + .2 + i * (w - .55) / 5, H, 0, -w/2 + .35 + i * (w - .55) / 5, H + .28, .24, trim); }
  /* windows */
  var cols = w > 5.8 ? 3 : w > 4.4 ? 3 : 2, gap = w / cols;
  for (var f = 1; f < fl; f++) for (var c = 0; c < cols; c++) windowAt(M, -w/2 + gap * (c + .5), 3.3 + (f - 1) * 2.75 + .72, Math.min(1.05, gap - .55), f === fl - 1 ? 1.45 : 1.75, R() < lit);
  if (o.gable && o.gable !== "flat"){ windowAt(M, 0, H + .55, .8, 1.15, R() < lit); M.box(-.09, T - .75, -.2, .09, T - .55, 1.0, C.dark); M.tube([0, T - .75, .85], [0, T - 1.05, .85], .03, .03, C.steel, 5); }
  /* ground floor */
  M.box(-w/2 - .02, 0, -.3, w/2 + .02, .45, .06, shade(brick, .55));
  var dx0 = o.flip ? -w/2 + .85 : w/2 - .85, door = o.door || DOORS[Math.floor(R() * DOORS.length)];
  M.poly([[dx0-.58,.1,.07],[dx0+.58,.1,.07],[dx0+.58,2.95,.07],[dx0-.58,2.95,.07]], C.white, 0, [0,0,1]);
  M.poly([[dx0-.45,.1,.09],[dx0+.45,.1,.09],[dx0+.45,2.2,.09],[dx0-.45,2.2,.09]], door, 0, [0,0,1]);
  M.poly([[dx0-.45,2.32,.09],[dx0+.45,2.32,.09],[dx0+.45,2.82,.09],[dx0-.45,2.82,.09]], C.glassLight, MAT.lit, [0,0,1]);
  M.poly([[dx0-.25,1.2,.1],[dx0+.25,1.2,.1],[dx0+.25,1.95,.1],[dx0-.25,1.95,.1]], shade(door, .72), 0, [0,0,1]);
  M.box(dx0 - .7, 0, 0, dx0 + .7, .16, .55, C.kerb);
  var sw = w - 2.0, sx = o.flip ? .7 : -.7;
  if (o.shop){
    windowAt(M, sx, .75, sw, 1.95, true, true); M.poly([[sx-.04,.75,.07],[sx+.04,.75,.07],[sx+.04,2.7,.07],[sx-.04,2.7,.07]], C.white, 0, [0,0,1]);
    var n = 8, aw = sw + .5; for (i = 0; i < n; i++){ var x0 = sx - aw/2 + i * aw / n, x1 = x0 + aw / n, col = i % 2 ? C.white : o.awning || "#A8322B";
      M.poly([[x0,3.25,.08],[x1,3.25,.08],[x1,2.62,1.35],[x0,2.62,1.35]], col, 0, [0,1,.5]); M.poly([[x0,2.62,1.35],[x1,2.62,1.35],[x1,2.36,1.35],[(x0+x1)/2,2.28,1.35],[x0,2.36,1.35]], shade(col, .95), 0, [0,0,1]); }
  } else { windowAt(M, sx - sw * .26, .95, sw * .42, 1.8, R() < lit + .2); windowAt(M, sx + sw * .26, .95, sw * .42, 1.8, R() < lit + .2); }
}
/* a post-war terrace: long roof along the street, big front windows, a hedge */
function terrace(M, o){
  var R = random(o.seed || 1), n = o.n || 4, w = 5.6, L = n * w, d = 8, H = 5.6, brick = o.brick || "#B9684A", roof = o.roof || "#B5533A", lit = o.lit == null ? .5 : o.lit;
  M.box(-L/2, 0, -d, L/2, H, 0, brick, MAT.brick, "u");
  [-1, 1].forEach(function(s){ M.poly([[s*L/2,H,-d],[s*L/2,H,0],[s*L/2,H+3.1,-d/2]], brick, MAT.brick, [s,0,0]); });
  M.poly([[-L/2-.2,H-.25,.4],[L/2+.2,H-.25,.4],[L/2+.2,H+3.1,-d/2],[-L/2-.2,H+3.1,-d/2]], roof, MAT.roof, [0,1,1]);
  M.poly([[-L/2-.2,H-.25,-d-.4],[L/2+.2,H-.25,-d-.4],[L/2+.2,H+3.1,-d/2],[-L/2-.2,H+3.1,-d/2]], roof, MAT.roof, [0,1,-1]);
  M.box(-L/2-.2, H-.34, .28, L/2+.2, H-.14, .46, C.white);
  for (var i = 0; i < n; i++){ var x = -L/2 + w * (i + .5), f = i % 2 ? 1 : -1, door = DOORS[Math.floor(R() * DOORS.length)];
    windowAt(M, x + f * .75, .7, 2.7, 1.75, R() < lit + .2); windowAt(M, x - f * 1.2, 3.35, 1.5, 1.45, R() < lit); windowAt(M, x + f * 1.2, 3.35, 1.7, 1.45, R() < lit);
    var dx = x - f * 1.75; M.poly([[dx-.5,.05,.03],[dx+.5,.05,.03],[dx+.5,2.45,.03],[dx-.5,2.45,.03]], C.white, 0, [0,0,1]); M.poly([[dx-.42,.05,.05],[dx+.42,.05,.05],[dx+.42,2.35,.05],[dx-.42,2.35,.05]], door, 0, [0,0,1]);
    M.box(dx-.75, 2.6, 0, dx+.75, 2.72, .8, C.white);
    if (i % 2 === 0) M.box(x + w/2 - .45, H + 2.2, -d/2 - .4, x + w/2 + .45, H + 3.9, -d/2 + .4, brick, MAT.brick);
    if (R() < .5){ M.box(x-.9, H+.9, -1.9, x+.9, H+2.15, -.75, C.white, 0, "n"); M.poly([[x-.9,H+.9,-.75],[x+.9,H+.9,-.75],[x+.9,H+2.15,-.75],[x-.9,H+2.15,-.75]], C.white, 0, [0,0,1]); M.poly([[x-.7,H+1.1,-.73],[x+.7,H+1.1,-.73],[x+.7,H+2,-.73],[x-.7,H+2,-.73]], C.glassLight, R() < lit ? MAT.lit : MAT.glass, [0,0,1]); }
    M.box(x - w/2 + .1, 0, 2.6, x + w/2 - 1.1, .8, 3.1, "#4E7B45", MAT.grass);
  }
}

/* ---- green ---- */
function tree(M, x, z, s, seed, col){
  var R = random(seed || 3), a = R() * 6; s = s || 1; col = col || ["#4F8A4C", "#6BA14D", "#3F7D55"][Math.floor(R() * 3)];
  M.tube([x, 0, z], [x + .08, 2.6 * s, z], .17 * s, .11 * s, "#6E5644", 7); M.tube([x, 2 * s, z], [x + Math.cos(a) * .8 * s, 3.3 * s, z + Math.sin(a) * .8 * s], .08 * s, .05 * s, "#6E5644", 5);
  M.ball([x, 3.95 * s, z], 1.55 * s, 1.45 * s, 1.55 * s, col, MAT.leaf, 11, .22, seed);
  M.ball([x + Math.cos(a) * .9 * s, 3.35 * s, z + Math.sin(a) * .9 * s], .95 * s, .85 * s, .95 * s, shade(col, .93), MAT.leaf, 9, .22, seed + 1);
  M.ball([x - Math.cos(a) * .7 * s, 4.75 * s, z - Math.sin(a) * .7 * s], .95 * s, .85 * s, .95 * s, shade(col, 1.08), MAT.leaf, 9, .22, seed + 2);
}
/* the pollard willow of every Dutch ditch */
function willow(M, x, z, seed){
  var R = random(seed || 5); M.tube([x, 0, z], [x, 1.7, z], .3, .38, "#7A6550", 8); M.ball([x, 1.85, z], .5, .4, .5, "#6E5A48", 0, 8, .2, seed);
  for (var i = 0; i < 16; i++){ var a = i / 16 * 6.28 + R() * .3, l = 1.3 + R() * .7, t = .35 + R() * .6; M.tube([x + Math.cos(a) * .3, 2, z + Math.sin(a) * .3], [x + Math.cos(a) * (.3 + l * t), 2 + l, z + Math.sin(a) * (.3 + l * t)], .1, .02, i % 2 ? "#86A85A" : "#9DB968", 4, 0, 0); }
}
function hedge(M, x0, z0, x1, z1, h){ M.box(x0, 0, z0, x1, h || .9, z1, "#4E7B45", MAT.grass); }

/* ---- street things ---- */
function lamp(M, x, z, dx, dz, h){
  h = h || 6.4; (M.lamps = M.lamps || []).push([x + dx * 1.45, h + .1, z + dz * 1.45, h * .92]); M.tube([x, 0, z], [x, h, z], .1, .055, "#39434C", 8); M.tube([x, 0, z], [x, .9, z], .14, .13, "#39434C", 8);
  M.tube([x, h - .05, z], [x + dx * 1.2, h + .22, z + dz * 1.2], .05, .045, "#39434C", 6);
  M.push(m4.mul(m4.move(x + dx * 1.45, h + .18, z + dz * 1.45), m4.turn(Math.atan2(dx, dz)))); M.box(-.17, 0, -.42, .17, .12, .42, "#39434C"); M.box(-.12, -.05, -.32, .12, 0, .32, "#FFF3CF", MAT.glow); M.pop();
}
function bollard(M, x, z){ M.tube([x, 0, z], [x, .82, z], .1, .075, "#7C2F2A", 8); M.ball([x, .84, z], .085, .06, .085, "#7C2F2A", 0, 8); M.tube([x, .58, z], [x, .68, z], .092, .088, C.white, 8, MAT.paint, 0); }
function rack(M, x, z, n, dir){ for (var i = 0; i < n; i++){ M.push(m4.mul(m4.move(x, 0, z + i * .62), m4.turn(dir))); bikeFrame(M, ["#2B3440", "#A8322B", "#2F6E62", "#8C949C", "#D7A02C"][(i * 3 + n) % 5]); wheel(M, .53); wheel(M, -.53); M.pop(); } }
function bench(M, x, z, dir){ M.push(m4.mul(m4.move(x, 0, z), m4.turn(dir))); [-.7, .7].forEach(function(s){ M.box(s-.04, 0, -.2, s+.04, .45, .25, C.dark); M.box(s-.04, .45, -.25, s+.04, .95, -.18, C.dark); }); [-.12, .04, .2].forEach(function(k){ M.box(-.9, .43, k - .06, .9, .48, k + .06, C.wood); }); M.box(-.9, .62, -.2, .9, .74, -.15, C.wood); M.box(-.9, .8, -.2, .9, .92, -.15, C.wood); M.pop(); }
function flowers(M, x, z, seed){ var R = random(seed || 2), cols = ["#E8503A", "#F4B81F", "#F7F2E6", "#E98AA6"]; M.box(x-.55, 0, z-.3, x+.55, .5, z+.3, "#5E6A72"); for (var i = 0; i < 14; i++){ var a = x - .45 + R() * .9, b = z - .22 + R() * .44, h = .62 + R() * .22; M.tube([a, .5, b], [a, h, b], .02, .02, "#4E7B45", 3, 0, 0); M.ball([a, h, b], .07, .09, .07, cols[i % 4], 0, 5); } }
/* a real sign plate on a pole: M points at the driver who has to read it */
function giveWay(M, x, z, dir){   /* B6: white triangle, red rim, point down */
  M.push(m4.mul(m4.move(x, 0, z), m4.turn(dir))); M.tube([0, 0, -.03], [0, 2.9, -.03], .035, .035, C.steel, 6);
  function tri(r, z0, col){ M.poly([[-r * .866, 2.55 + r * .5, z0], [r * .866, 2.55 + r * .5, z0], [0, 2.55 - r, z0]], col, MAT.sign, [0,0,1]); } tri(.52, .01, "#D2232A"); tri(.33, .02, C.white);
  M.poly([[-.45, 2.81, 0], [.45, 2.81, 0], [0, 2.03, 0]], C.steel, 0, [0,0,-1]); M.pop();
}
function boat(M, x, z, dir, col){
  M.push(m4.mul(m4.move(x, -.55, z), m4.turn(dir)));
  var top = [[-.85,-2.4],[-1,-.5],[-.85,1.3],[0,2.7],[.85,1.3],[1,-.5],[.85,-2.4]], bot = top.map(function(p){ return [p[0] * .72, p[1] * .88]; });
  for (var i = 0; i < 7; i++){ var a = top[i], b = top[(i + 1) % 7], c = bot[(i + 1) % 7], d = bot[i]; M.poly([[a[0],.55,a[1]],[b[0],.55,b[1]],[c[0],-.2,c[1]],[d[0],-.2,d[1]]], col, 0, [(a[0]+b[0])/2, .2, (a[1]+b[1])/2]); }
  M.poly(top.map(function(p){ return [p[0], .5, p[1]]; }), "#D8B98C", 0, [0,1,0], [0, .5, 0]); M.poly(top.map(function(p){ return [p[0] * .78, .52, p[1] * .82]; }), "#9C7449", 0, [0,1,0], [0, .52, 0]);
  [-1.2, .2].forEach(function(k){ M.box(-.72, .55, k, .72, .68, k + .35, "#D8B98C"); }); M.box(-.16, .5, -2.55, .16, 1.05, -2.2, C.dark); M.pop();
}
/* the traffic light: three lenses, white-edged backboard. `s` makes it bigger. It looks at the driver along -z */
function lightHead(M, s, check){
  var w = .30 * s, h = .92 * s, k = [0, 1, 2], r = .185 * s;
  function rr(hw, hh, z, col, mat){ var c = .1 * s; M.poly([[-hw+c,-hh,z],[hw-c,-hh,z],[hw,-hh+c,z],[hw,hh-c,z],[hw-c,hh,z],[-hw+c,hh,z],[-hw,hh-c,z],[-hw,-hh+c,z]], col, mat || 0, [0,0,-1]); }
  rr(w + .11 * s, h + .11 * s, 0, C.white, MAT.paint); rr(w + .055 * s, h + .055 * s, -.012 * s, C.ink); 
  M.poly([[-w,-h-.1*s,.02],[w,-h-.1*s,.02],[w+.1*s,-h,.02],[w+.1*s,h,.02],[w,h+.1*s,.02],[-w,h+.1*s,.02],[-w-.1*s,h,.02],[-w-.1*s,-h,.02]], C.dark, 0, [0,0,1]);
  M.box(-w * .86, -h * .97, -.13 * s, w * .86, h * .97, -.012 * s, "#202A38"); M.box(-w * .7, -h * .9, .02, w * .7, h * .9, .22 * s, C.dark);
  k.forEach(function(i){ var y = (.585 - i * .585) * s, col = ["#E8372C", "#F5A61D", "#19B35C"][i];
    M.disc([0, y, -.135 * s], [0,0,-1], r * 1.12, "#0E1620", 0, 24); M.disc([0, y, -.15 * s], [0,0,-1], r, col, 16 + i, 28);
    /* visor: an open half tube above the lens */
    var n = 12; for (var j = 0; j < n; j++){ var a = -.25 + j / n * 3.64, b = -.25 + (j + 1) / n * 3.64, R = r * 1.14, d = .30 * s;
      function q(t, z){ return [Math.cos(t) * R, y + Math.sin(t) * R, z]; } var da = d * (.35 + .65 * Math.max(0, Math.sin(a))), db = d * (.35 + .65 * Math.max(0, Math.sin(b)));
      M.poly([q(a, -.13 * s), q(b, -.13 * s), q(b, -.13 * s - db), q(a, -.13 * s - da)], "#141C27", 0, [Math.cos(a), Math.sin(a), 0]); }
    if (i === 2 && check !== false){ var t = .032 * s, P = [[-.088, .0], [-.022, -.066], [.095, .068]].map(function(p){ return [-p[0] * s, y + p[1] * s]; }); /* seen from the front, so x is flipped */
      P = P.map(function(p){ return [-p[0], p[1]]; });
      [[0, 1], [1, 2]].forEach(function(e){ var a = P[e[0]], b = P[e[1]], dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx, dy), nx = -dy/l*t/2*1.15, ny = dx/l*t/2*1.15; M.poly([[a[0]+nx,a[1]+ny,-.16*s],[b[0]+nx,b[1]+ny,-.16*s],[b[0]-nx,b[1]-ny,-.16*s],[a[0]-nx,a[1]-ny,-.16*s]], C.white, MAT.check, [0,0,-1]); });
      P.forEach(function(p){ M.disc([p[0], p[1], -.16 * s], [0,0,-1], t/2*1.15, C.white, MAT.check, 10); }); }
  });
}

/* ---- the car: a small square hatchback, nobody's brand ---- */
function wheelCar(M, x, z){ var s = x < 0 ? -1 : 1; M.tube([x - s * .16, .31, z], [x + s * .09, .31, z], .31, .31, "#1C2128", 26); M.disc([x + s * .095, .31, z], [s,0,0], .19, "#D8DCDD", 0, 14); M.disc([x + s * .1, .31, z], [s,0,0], .07, "#8C949C", 0, 8); }
function car(col, you){
  var M = new Mesh(), low = shade(col, .82), i;
  var body = [[-1.93,.34],[-2.0,.52],[-1.97,.86],[-1.84,.97],[.92,.95],[1.78,.82],[1.96,.66],[1.99,.5],[1.9,.32]];
  M.slab(body, .83, .07, col, 0, [0, .6]);
  /* glasshouse */
  var B = [[-1.80,.95],[.98,.95]], T = [[-1.42,1.46],[.22,1.46]], wb = .75, wt = .60;
  function P(s, u, v){ var z0 = G.lerp(B[0][0], T[0][0], v), z1 = G.lerp(B[1][0], T[1][0], v); return [s * G.lerp(wb, wt, v), G.lerp(.95, 1.46, v), G.lerp(z0, z1, u)]; }
  [-1, 1].forEach(function(s){ M.poly([P(s,0,0), P(s,1,0), P(s,1,1), P(s,0,1)], col, 0, [s,.3,0]);
    function off(p){ return [p[0] + s * .012, p[1] + .004, p[2]]; }
    [[.07,.33],[.37,.62],[.655,.93]].forEach(function(w){ M.poly([P(s,w[0],.12), P(s,w[1],.12), P(s,Math.min(w[1], .95),.88), P(s,Math.max(w[0], .06),.88)].map(off), C.glass, MAT.glass, [s,.3,0]); });
    M.box(s > 0 ? .83 : -.845, .5, -1.6, s > 0 ? .845 : -.83, .58, 1.6, C.dark);   /* rubbing strip */
    M.box(s * .80, .74, .72, s * 1.0, .93, .9, C.dark);                              /* mirror */
    [-1.24, 1.24].forEach(function(z){ (function(){ var a = [], i; for (i = 0; i <= 16; i++){ var t = i / 16 * Math.PI; a.push([s * .832, .33 + Math.sin(t) * .39, z + Math.cos(t) * .39]); } M.poly(a, "#20262E", 0, [s,0,0]); })(); wheelCar(M, s * .76, z); });
    M.box(s * .55, .60, -2.012, s * .80, .84, -1.9, "#C2281F", MAT.tail); M.box(s * .43, .54, -2.018, s * .87, .90, -1.80, C.dark); M.box(s * .46, .57, -2.03, s * .64, .87, -2.0, "#C2281F", MAT.tail); M.box(s * .665, .57, -2.03, s * .85, .87, -2.0, "#A8541A", s > 0 ? MAT.indR : MAT.indL); M.box(s * .86, .57, -1.98, s * .882, .87, -1.83, "#A8541A", s > 0 ? MAT.indR : MAT.indL);
    M.box(s * .66, .60, -2.02, s * .80, .70, -1.99, "#C2281F", MAT.brake);
    M.disc([s * .60, .66, 1.985], [0,0,1], .125, "#FFF3D2", MAT.head, 14); M.box(s * .74, .55, 1.80, s * .87, .77, 1.99, "#A8541A", s > 0 ? MAT.indR : MAT.indL);
    M.box(s > 0 ? .825 : -.86, .70, 1.0, s > 0 ? .86 : -.825, .80, 1.24, "#A8541A", s > 0 ? MAT.indR : MAT.indL);
  });
  M.poly([P(-1,1,0), P(1,1,0), P(1,1,1), P(-1,1,1)], col, 0, [0,.4,1]); M.poly([P(-1,0,0), P(1,0,0), P(1,0,1), P(-1,0,1)], col, 0, [0,.4,-1]);
  M.poly([[-.62,1.0,.955],[.62,1.0,.955],[.52,1.42,.33],[-.52,1.42,.33]].map(function(p){ return [p[0], p[1], p[2] + .02]; }), C.glass, MAT.glass, [0,.4,1]);
  M.poly([[-.60,1.03,-1.76],[.60,1.03,-1.76],[.50,1.40,-1.48],[-.50,1.40,-1.48]].map(function(p){ return [p[0], p[1], p[2] - .015]; }), C.glass, MAT.glass, [0,.4,-1]);
  M.box(-.60, 1.46, -1.42, .60, 1.495, .22, shade(col, 1.06));
  M.box(-.84, .34, -2.07, .84, .52, -1.9, C.dark); M.box(-.84, .32, 1.86, .84, .5, 2.05, C.dark); M.box(-.4, .58, 1.95, .4, .74, 2.0, C.dark);
  M.box(-.80, .36, -2.10, -.42, .50, -2.0, C.dark); M.box(-.78, .375, -2.115, -.44, .485, -2.0, "#C2281F", MAT.fog);   /* the rear fog light, left, as on most cars here */
  M.poly([[-.80,.024,-1.98],[.80,.024,-1.98],[.88,.024,-1.5],[.88,.024,1.6],[.75,.024,1.95],[-.75,.024,1.95],[-.88,.024,1.6],[-.88,.024,-1.5]], "#101216", 0, [0,1,0]);   /* the dark under the car: it stands on the road */
  /* yellow Dutch plate with its blue strip */
  M.poly([[-.27,.57,-2.03],[.27,.57,-2.03],[.27,.70,-2.03],[-.27,.70,-2.03]], "#F7C325", MAT.sign, [0,0,-1]); M.poly([[-.27,.57,-2.035],[-.225,.57,-2.035],[-.225,.70,-2.035],[-.27,.70,-2.035]], "#1E4FA0", 0, [0,0,-1]);
  for (i = 0; i < 6; i++){ var px = -.17 + i * .068 + Math.floor(i / 2) * .026; M.poly([[px,.595,-2.035],[px+.044,.595,-2.035],[px+.044,.675,-2.035],[px,.675,-2.035]], C.ink, 0, [0,0,-1]); }
  M.poly([[-.27,.37,2.055],[.27,.37,2.055],[.27,.47,2.055],[-.27,.47,2.055]], "#F7C325", MAT.sign, [0,0,1]);
  if (you){ /* the blue L of a learner, on the roof */
    M.box(-.24, 1.5, -.62, .24, 1.56, -.5, C.dark); M.box(-.25, 1.56, -.6, .25, 1.98, -.52, C.signBlue, MAT.sign);
    [[-.607, -1], [-.513, 1]].forEach(function(f){ var k = f[1]; M.poly([[-.12*-k,1.64,f[0]],[-.05*-k,1.64,f[0]],[-.05*-k,1.91,f[0]],[-.12*-k,1.91,f[0]]].map(function(p){ return p; }), C.white, MAT.sign, [0,0,k]); M.poly([[-.12*-k,1.64,f[0]],[.12*-k,1.64,f[0]],[.12*-k,1.71,f[0]],[-.12*-k,1.71,f[0]]], C.white, MAT.sign, [0,0,k]); });
  }
  return M;
}

/* ---- the bike ---- */
function wheel(M, z){ M.ring([0,.35,z], [1,0,0], .325, .022, "#1C2128", 22); M.ring([0,.35,z], [1,0,0], .30, .010, "#C9CED1", 22); for (var i = 0; i < 8; i++){ var a = i / 8 * 3.14159; M.tube([0,.35 - Math.cos(a) * .3, z - Math.sin(a) * .3], [0,.35 + Math.cos(a) * .3, z + Math.sin(a) * .3], .004, .004, "#C9CED1", 3, 0, 0); } M.tube([-.05,.35,z],[.05,.35,z],.03,.03,C.steel,6); }
function bikeFrame(M, col, crate){
  function t(a, b, r, c){ M.tube([0, a[1], a[0]], [0, b[1], b[0]], r || .022, r || .022, c || col, 6); }
  t([-.12,.30],[-.22,.80]); t([-.12,.30],[.34,.70]); t([-.20,.66],[.34,.82]); t([.34,.68],[.37,.95]);         /* seat tube, down tube, top tube, head */
  [-.05, .05].forEach(function(x){ M.tube([x,.35,-.53],[x*.6,.30,-.12],.014,.014,col,5); M.tube([x,.35,-.53],[x*.5,.70,-.21],.012,.012,col,5); M.tube([x,.35,.53],[x*.8,.72,.35],.017,.017,col,5); });
  M.box(-.03, .26, -.52, .05, .40, -.05, col);                                                                   /* chain case */
  M.ring([0,.35,-.53], [1,0,0], .365, .02, col, 12, 0, 0.2, 3.0); M.ring([0,.35,.53], [1,0,0], .365, .02, col, 10, 0, .5, 2.6);
  t([-.22,.80],[-.24,.95], .016, C.steel); M.slab([[-.40,.97],[-.36,1.03],[-.05,1.0],[-.02,.965]], .09, .03, "#5A3B28");
  M.tube([0,.95,.37],[0,1.10,.33],.016,.016,C.steel,6); M.tube([-.27,1.10,.18],[-.1,1.12,.33],.014,.014,C.steel,5); M.tube([.27,1.10,.18],[.1,1.12,.33],.014,.014,C.steel,5); M.tube([-.1,1.12,.33],[.1,1.12,.33],.014,.014,C.steel,5);
  [-1, 1].forEach(function(s){ M.tube([s*.27,1.10,.08],[s*.27,1.10,.19],.02,.02,C.dark,6); });
  M.box(-.07, .73, -.82, .07, .76, -.3, C.dark); M.box(-.035, .60, -.94, .035, .68, -.9, "#D2281F", MAT.tail); M.disc([0,.86,.47],[0,0,1],.05,"#FFF3D2",MAT.head,8); M.tube([0,.86,.40],[0,.86,.47],.05,.05,C.dark,8);
  if (crate){ M.box(-.2, .92, .42, .2, .95, .76, crate); [[-.2,.42,.2,.45],[-.2,.73,.2,.76],[-.2,.42,-.17,.76],[.17,.42,.2,.76]].forEach(function(b){ M.box(b[0], .95, b[1], b[2], 1.17, b[3], crate); }); M.ball([-.07,1.18,.58],.1,.1,.1,"#5E9A4B",0,6,.2,4); M.ball([.08,1.16,.62],.08,.08,.08,"#E8503A",0,6); M.tube([.05,1.1,.52],[.12,1.45,.5],.03,.02,"#E3D3A0",5); }
}
function bikeModel(col, crate, bags){ var M = new Mesh(); bikeFrame(M, col, crate); if (bags) [-1, 1].forEach(function(s){ M.box(s > 0 ? .08 : -.22, .42, -.8, s > 0 ? .22 : -.08, .76, -.42, bags); M.box(s > 0 ? .07 : -.235, .66, -.82, s > 0 ? .235 : -.07, .78, -.4, shade(bags, .8)); }); return M; }
function wheelModel(){ var M = new Mesh(); M.push(m4.move(0, -.35, 0)); wheel(M, 0); M.pop(); return M; }
/* the parts of a person that do not bend. Hips at the origin */
function torso(coat, scarf){ var M = new Mesh(); M.push(m4.pitch(0));
  M.tube([0,-.16,0],[0,.16,.0],.20,.165,coat,10); M.tube([0,.16,0],[0,.44,.0],.165,.19,coat,10,0,0); M.tube([0,.44,0],[0,.53,0],.19,.08,coat,10); M.ball([0,-.1,-.01],.205,.16,.2,shade(coat,.95),0,10);
  if (scarf){ M.ring([0,.55,.0],[0,1,0],.085,.05,scarf,12); M.poly([[-.05,.55,-.1],[.05,.55,-.1],[.09,.42,-.45],[-.01,.40,-.47]], scarf, 0, [0,1,-.5]); }
  M.pop(); return M; }
/* mood: 0 calm, 1 happy, -1 not amused */
function headModel(skin, hair, bun, hat, mood){ var M = new Mesh(); M.tube([0,-.02,0],[0,.08,.01],.05,.05,skin,8,0,0); M.ball([0,.18,.015],.098,.125,.112,skin,MAT.skin,12); M.ball([0,.215,-.018],.108,.115,.118,hair,0,12); if (bun) M.ball([0,.30,-.11],.06,.06,.06,hair,0,8); M.ball([0,.17,.125],.016,.022,.02,skin,MAT.skin,5);
  [-1, 1].forEach(function(k){ M.ball([k*.042,.188,.112],.014,mood > 0 ? .012 : .019,.012,"#1B1A20",0,6); var i = .018, o = .066, a = mood < 0 ? .207 : mood > 0 ? .246 : .222, b = mood < 0 ? .238 : mood > 0 ? .232 : .220; M.tube([k*i,a,.122],[k*o,b,.105],.0075,.0075,hair,4); });
  var U = mood > 0 ? [[-.040,.116],[-.018,.106],[.018,.110],[.046,.134]] : mood < 0 ? [[-.034,.098],[-.014,.116],[.014,.116],[.034,.098]] : [[-.026,.113],[0,.110],[.026,.113]]; for (var i = 1; i < U.length; i++) M.tube([U[i-1][0],U[i-1][1],.108],[U[i][0],U[i][1],.108],.0085,.0085,"#8E2F2A",4);
  if (hat){ M.tube([0,.235,0],[0,.30,0],.118,.112,hat,12); M.ball([0,.30,0],.113,.07,.113,hat,0,12); } return M; }
function limb(){ var M = new Mesh(); M.tube([0,0,0],[0,1,0],1,.82,"#FFFFFF",8); M.ball([0,0,0],1.0,.001,1.0,"#FFFFFF",0,6); return M; }
function joint(){ var M = new Mesh(); M.ball([0,0,0],1,1,1,"#FFFFFF",0,8); return M; }
function shoe(){ var M = new Mesh(); M.slab([[-.07,0],[-.08,.07],[.02,.09],[.15,.045],[.17,0]], .042, .012, "#FFFFFF"); return M; }

/* a straight bar between two points, for arms and legs */
function bar(a, b, r){ var d = m4.sub(b, a), l = Math.hypot(d[0], d[1], d[2]) || .001, y = [d[0]/l, d[1]/l, d[2]/l], x = m4.norm(m4.cross(y, Math.abs(y[2]) > .95 ? [1,0,0] : [0,0,1])), z = m4.cross(x, y);
  return [x[0]*r, x[1]*r, x[2]*r, 0, d[0], d[1], d[2], 0, z[0]*r, z[1]*r, z[2]*r, 0, a[0], a[1], a[2], 1]; }
function knee(h, f, l1, l2, fwd){ var d = m4.sub(f, h), l = Math.min(Math.hypot(d[0], d[1], d[2]), l1 + l2 - .002), a = (l1*l1 - l2*l2 + l*l) / (2*l), k = Math.sqrt(Math.max(0, l1*l1 - a*a)), n = m4.norm(d), s = m4.dot(fwd, n), p = m4.norm([fwd[0]-n[0]*s, fwd[1]-n[1]*s, fwd[2]-n[2]*s]);
  return [h[0]+n[0]*a+p[0]*k, h[1]+n[1]*a+p[1]*k, h[2]+n[2]*a+p[2]*k]; }

/* ---- a long, low city tram. Three parts that run in one line ---- */
function tram(col){
  var M = new Mesh(), W = 1.2, segs = [[-13.2,-4.7],[-4.3,4.3],[4.7,13.2]];
  segs.forEach(function(s, k){ var a = s[0], b = s[1], nose = k === 0 ? -1 : k === 2 ? 1 : 0;
    var low = [[-W,.32],[W,.32],[W+.02,1.05],[W,2.75],[W-.28,3.2],[-W+.28,3.2],[-W,2.75],[-W-.02,1.05]];
    var z0 = nose < 0 ? a + 1.3 : a, z1 = nose > 0 ? b - 1.3 : b;
    for (var i = 0; i < 8; i++){ var p = low[i], q = low[(i + 1) % 8], c = i === 0 ? C.dark : i === 1 || i === 7 ? col : i === 3 || i === 5 || i === 4 ? "#EDEBE3" : "#EDEBE3";
      M.poly([[p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1],[p[0],p[1],z1]], c, 0, [(p[0]+q[0])/2, (p[1]+q[1])/2 - 1.6, 0]); }
    [[z0, -1], [z1, 1]].forEach(function(e){ if (nose !== e[1]) M.poly(low.map(function(p){ return [p[0]*.98, p[1], e[0]]; }), C.dark, 0, [0,0,e[1]], [0,1.6,e[0]]); });
    if (nose){ var zz = nose > 0 ? z1 : z0, tip = low.map(function(p){ var up = (p[1] - .32) / 2.88; return [p[0] * .74, p[1] - (p[1] > 3 ? .12 : 0), zz + nose * (1.3 - up * up * .75)]; });
      for (i = 0; i < 8; i++){ var j = (i + 1) % 8, m = i === 0 ? C.dark : i === 1 || i === 7 ? col : "#EDEBE3"; M.poly([[low[i][0],low[i][1],zz],[low[j][0],low[j][1],zz],tip[j],tip[i]], m, 0, [(low[i][0]+low[j][0])/2, (low[i][1]+low[j][1])/2-1.6, nose*.4]); }
      M.poly(tip, col, 0, [0,0,nose], [0,1.4,zz + nose * 1.1]);
      M.poly([[-.8,1.35,zz+nose*1.22],[.8,1.35,zz+nose*1.22],[.74,2.72,zz+nose*.86],[-.74,2.72,zz+nose*.86]], C.glass, MAT.glass, [0,.3,nose]);
      [-1, 1].forEach(function(s){ M.disc([s*.6,.82,zz+nose*1.29],[0,0,nose],.1, nose > 0 ? "#FFF3D2" : "#C2281F", nose > 0 ? MAT.head : MAT.tail, 10); }); }
    [-1, 1].forEach(function(s){ var x = s * (W + .035), n = Math.floor((z1 - z0) / 1.55), step = (z1 - z0) / n;
      M.poly([[x,1.12,z0+.1],[x,1.12,z1-.1],[x-s*.015,2.62,z1-.1],[x-s*.015,2.62,z0+.1]], C.dark, 0, [s,0,0]);
      for (var i = 0; i < n; i++){ var zc = z0 + step * (i + .5), door = i === 1 || i === n - 2; M.poly([[x+s*.015,door ? .5 : 1.2,zc-step/2+.09],[x+s*.015,door ? .5 : 1.2,zc+step/2-.09],[x+s*.005,2.54,zc+step/2-.09],[x+s*.005,2.54,zc-step/2+.09]], C.glassLight, MAT.lit, [s,0,0]); if (door) M.poly([[x+s*.03,.5,zc-.03],[x+s*.03,.5,zc+.03],[x+s*.02,2.54,zc+.03],[x+s*.02,2.54,zc-.03]], C.dark, 0, [s,0,0]); } });
    M.box(-.8, 3.2, (a+b)/2 - 1.6, .8, 3.45, (a+b)/2 + 1.6, "#C9CCC8");
    if (k === 1){ M.tube([0,3.4,-.6],[0,4.3,.5],.035,.03,C.dark,5); M.tube([0,4.3,.5],[0,5.35,-.5],.03,.025,C.dark,5); M.tube([-.7,5.35,-.5],[.7,5.35,-.5],.035,.035,C.dark,5); }
  });
  [[-4.7,-4.3],[4.3,4.7]].forEach(function(g){ M.box(-1.08,.4,g[0],1.08,3.05,g[1],"#3A424B"); });
  return M;
}

window.TownKit = {C:C, BRICKS:BRICKS, townHouse:townHouse, terrace:terrace, tree:tree, willow:willow, hedge:hedge, lamp:lamp, bollard:bollard, rack:rack, bench:bench, flowers:flowers, giveWay:giveWay, boat:boat, lightHead:lightHead, windowAt:windowAt,
  car:car, bikeModel:bikeModel, wheelModel:wheelModel, torso:torso, headModel:headModel, limb:limb, joint:joint, shoe:shoe, bar:bar, knee:knee, tram:tram};
})();
