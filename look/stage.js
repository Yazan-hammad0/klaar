/* The camera, the light and the people of Klaar's town. The rest of the app only says where to stand and what happens. */
(function(){
"use strict";
var G = window.TownGL, K = window.TownKit, T = window.Town, m4 = G.m4, lerp = G.lerp, ease = T.ease, clamp = T.clamp, D = T.dims;
var DAY = {night:false, sky:[.74, .88, .92], shade:[.60, .65, .80], light:[1.05, 1.01, .93], lampC:[0, 0, 0]};
var NIGHT = {night:true, sky:[.066, .118, .215], shade:[.21, .27, .43], light:[.29, .37, .56], lampC:[.98, .74, .40]};

function rgb01(h){ return G.rgb(h).map(function(v){ return v / 255; }); }

function Stage(canvas){
  var R = G.Renderer(canvas); if (!R) return null;
  var tintYou = null, up = {}, M = {}, W = 390, H = 844, dpr = 1, col = 390, view = {vp:m4.ident(), eye:[0,0,0]}, places = {};
  function mesh(k, f){ return up[k] || (up[k] = R.upload(f())); }
  function place(name){
    if (places[name]) return places[name];
    var b = name === "lights" ? T.buildLights() : name === "turn" ? T.buildTurn() : window.TownRoad.build(), parts = b.parts || [b];
    return (places[name] = {parts:parts.map(function(p){ return {g:R.upload(p), z0:p.z0, z1:p.z1}; }), lamps:b.lamps || [], info:b.info});
  }
  function parts(){
    M.you = mesh("you", function(){ return K.car("#F6B719", true); }); M.blue = mesh("blue", function(){ return K.car("#3E7CA8"); }); M.redcar = mesh("redcar", function(){ return K.car("#B8443A"); }); M.white = mesh("white", function(){ return K.car("#E9E6DC"); });
    M.wheel = mesh("wheel", K.wheelModel); M.limb = mesh("limb", K.limb); M.joint = mesh("joint", K.joint); M.shoe = mesh("shoe", K.shoe);
    M.bikeA = mesh("bikeA", function(){ return K.bikeModel("#20303C", "#8A6242", "#2F6E62"); }); M.bikeB = mesh("bikeB", function(){ return K.bikeModel("#A8322B", null, "#E0A32E"); });
    M.coatA = mesh("coatA", function(){ return K.torso("#2A6F97", "#F2C230"); }); M.coatB = mesh("coatB", function(){ return K.torso("#D9D2C0", "#A8322B"); }); M.coatC = mesh("coatC", function(){ return K.torso("#2F6E52"); });
    M.headA = mesh("headA", function(){ return K.headModel("#E2AE88", "#5B3422", true); }); M.headHappy = mesh("headHappy", function(){ return K.headModel("#E2AE88", "#5B3422", true, null, 1); }); M.headCross = mesh("headCross", function(){ return K.headModel("#E2AE88", "#5B3422", true, null, -1); }); M.headB = mesh("headB", function(){ return K.headModel("#8A5A3E", "#1D1A1C", false, "#C2503A"); }); M.headC = mesh("headC", function(){ return K.headModel("#F0C6A2", "#C9A25A", false); });
    M.tram = mesh("tram", function(){ return K.tram("#1E6B66"); });
    M.lights = mesh("lights", function(){ var m = new G.Mesh(); m.push(m4.move(4.15, 4.35, -7.9)); K.lightHead(m, 1.75); m.box(-1.36, -1.72, -.16, -.86, 1.72, .1, "#202A38"); m.box(-1.40, -1.76, -.1, -.82, 1.76, .06, K.C.white, G.MAT.paint); m.pop(); return m; });
    /* eight small lamps beside it: one for every right answer you need. Borrowed from the waiting lights on Dutch cycle crossings */
    M.dotOn = mesh("dotOn", function(){ var m = new G.Mesh(); m.disc([0, 0, 0], [0,0,-1], .155, "#FFE9A8", G.MAT.glow2, 18); return m; }); M.dotOff = mesh("dotOff", function(){ var m = new G.Mesh(); m.disc([0, 0, 0], [0,0,-1], .155, "#3B4757", 0, 18); return m; });
    M.ring = mesh("ring", function(){ var m = new G.Mesh(), n = 48; for (var i = 0; i < n; i++){ if (i % 4 === 3) continue; var a = i / n * 6.2832, b = (i + 1) / n * 6.2832; m.ground([[Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)], [Math.cos(b) * .88, Math.sin(b) * .88], [Math.cos(a) * .88, Math.sin(a) * .88]], .035, K.C.paint, G.MAT.paint); } return m; });
    M.farlight = mesh("farlight", function(){ var m = new G.Mesh(); m.push(m4.mul(m4.move(-4.15, 4.1, 7), m4.turn(Math.PI))); K.lightHead(m, 1.1); m.pop(); return m; });
    M.blade = mesh("blade", function(){ var m = new G.Mesh(); m.poly([[-.12,.3,0],[.42,1.6,0],[.10,7.4,0],[-.06,7.4,0]], "#F1EFE8", 0, [0,0,-1]); m.poly([[-.12,.3,.1],[.42,1.6,.1],[.10,7.4,.1],[-.06,7.4,.1]], "#F1EFE8", 0, [0,0,1]); return m; });
    M.line = mesh("line", function(){ var m = new G.Mesh(); m.flat(-.08, 0, .08, 1, .018, K.C.paint, G.MAT.paint); return m; });
    M.skid = mesh("skid", function(){ var m = new G.Mesh(); m.flat(-.03, 0, .03, 1, .02, "#5E221B", 0); return m; });
  }
  var PEOPLE = {
    anna:{bike:"bikeA", coat:"coatA", head:"headA", arm:"#2A6F97", leg:"#27303E", shoe:"#F2EDE2", skin:"#E2AE88"},
    sam:{bike:"bikeB", coat:"coatB", head:"headB", arm:"#D9D2C0", leg:"#4A5A6B", shoe:"#2B2320", skin:"#8A5A3E"},
    kees:{bike:"bikeB", coat:"coatC", head:"headC", arm:"#2F6E52", leg:"#6B5B4A", shoe:"#2B2320", skin:"#F0C6A2"}
  };
  function limbs(out, base, p, q){ q.forEach(function(l){ out.push({g:M.limb, m:m4.mul(base, K.bar(l[0], l[1], l[2])), tint:rgb01(l[3])}); }); }
  /* someone on a bike. s: far (metres ridden), stand 0..1 (a foot on the ground), brake 0..1.
     Hands stay on the bars, unless: up 0..1 (one hand straight up: thanks), huh 0..1 (both hands in the air: what was that?). Never one arm out to the side: that is a turn signal */
  function rider(out, who, x, z, dir, s, y){
    var p = PEOPLE[who], st = s.stand || 0, br = s.brake || 0, a = (s.far || 0) / .95, base = m4.mul(m4.mul(m4.move(x, y || 0, z), m4.turn(dir)), m4.roll(.10 * st + (s.lean || 0)));
    if (st > .3) a = lerp(a, 1.2, 0);
    var spin = (s.far || 0) / .35, wm = function(k){ return m4.mul(m4.mul(base, m4.move(0, .35, k)), m4.pitch(spin)); };
    out.push({g:M[p.bike], m:base}, {g:M.wheel, m:wm(.53)}, {g:M.wheel, m:wm(-.53)});
    var hip = [-.03 * st, lerp(1.13, .98, st), lerp(-.22 - .07 * br, .10, st)], tilt = lerp(.16 - .30 * br, .06, st), sh = [hip[0], hip[1] + .47 * Math.cos(tilt), hip[2] + .47 * Math.sin(tilt)];
    var body = m4.mul(m4.mul(base, m4.move(hip[0], hip[1], hip[2])), m4.pitch(-tilt)); out.push({g:M[p.coat], m:m4.mul(m4.mul(base, m4.move(hip[0], hip[1], hip[2])), m4.pitch(tilt))});
    var look = (s.look || 0); var big = who === "anna" ? 1.22 : 1; out.push({g:M[who === "anna" && s.mood ? s.mood > 0 ? "headHappy" : "headCross" : p.head], m:m4.mul(m4.mul(m4.mul(base, m4.move(sh[0], sh[1] + .10, sh[2] + .02)), m4.turn(look)), m4.scale(big, big, big))});
    [-1, 1].forEach(function(k){
      var ang = a + (k < 0 ? Math.PI : 0), foot = [k * .13, .30 - Math.cos(ang) * .17 + .04, -.12 + Math.sin(ang) * .17], down = [k * .34, .03, .06], f = k < 0 ? [0,1,2].map(function(i){ return lerp(foot[i], down[i], st); }) : foot;
      var h = [hip[0] + k * .10, hip[1] - .08, hip[2]], ank = [f[0], f[1] + .07, f[2] - .02], kn = K.knee(h, ank, .47, .47, [k * .15, .15, 1]);
      limbs(out, base, p, [[h, kn, .085, p.leg], [kn, ank, .062, p.leg]]); out.push({g:M.joint, m:m4.mul(base, m4.mul(m4.move(kn[0], kn[1], kn[2]), m4.scale(.072, .072, .072))), tint:rgb01(p.leg)});
      out.push({g:M.shoe, m:m4.mul(base, m4.move(f[0], f[1], f[2])), tint:rgb01(p.shoe)});
      var s0 = [sh[0] + k * .19, sh[1] - .06, sh[2]], grip = [k * .27, 1.13, .14], beat = .05 * Math.sin((s.t || 0) * 9), huh = [k * .40, sh[1] + .47 + beat, sh[2] + .06 + k * .32], up = [k * .21, sh[1] + .50, sh[2] + .03 + beat], hand = [0,1,2].map(function(i){ return lerp(lerp(grip[i], huh[i], s.huh || 0), up[i], k > 0 ? s.up || 0 : 0); });
      var el = K.knee(s0, hand, .30, .30, [k * .8, -1, -.35]); limbs(out, base, p, [[s0, el, .058, p.arm], [el, hand, .046, p.arm]]);
      out.push({g:M.joint, m:m4.mul(base, m4.mul(m4.move(hand[0], hand[1], hand[2]), m4.scale(.055, .055, .055))), tint:rgb01(p.skin)}, {g:M.joint, m:m4.mul(base, m4.mul(m4.move(s0[0], s0[1], s0[2]), m4.scale(.075, .075, .075))), tint:rgb01(p.arm)});
    });
  }
  function walker(out, who, x, z, dir, t, still){
    var p = PEOPLE[who], a = still ? 0 : t * 5.2, bob = still ? 0 : Math.abs(Math.cos(a)) * .03, base = m4.mul(m4.move(x, .12, z), m4.turn(dir)), hip = [0, .92 + bob, 0];
    out.push({g:M[p.coat], m:m4.mul(base, m4.move(0, hip[1] + .02, 0))}, {g:M[p.head], m:m4.mul(base, m4.move(0, hip[1] + .58, .02))});
    [-1, 1].forEach(function(k){ var sw = still ? 0 : Math.sin(a + (k < 0 ? Math.PI : 0)), lift = still ? 0 : Math.max(0, Math.cos(a + (k < 0 ? Math.PI : 0))) * .10, f = [k * .09, lift, sw * .30], h = [k * .09, hip[1] - .08, 0], ank = [f[0], f[1] + .07, f[2] - .03], kn = K.knee(h, ank, .43, .43, [0, 0, 1]);
      limbs(out, base, p, [[h, kn, .085, p.leg], [kn, ank, .062, p.leg]]); out.push({g:M.shoe, m:m4.mul(base, m4.move(f[0], f[1], f[2] - .04)), tint:rgb01(p.shoe)});
      var s0 = [k * .19, hip[1] + .42, 0], hand = [k * .25, hip[1] - .08, -sw * .24 + .06], el = K.knee(s0, hand, .29, .29, [k * .5, 0, -1]); limbs(out, base, p, [[s0, el, .058, p.arm], [el, hand, .046, p.arm]]); out.push({g:M.joint, m:m4.mul(base, m4.mul(m4.move(hand[0], hand[1], hand[2]), m4.scale(.05, .05, .05))), tint:rgb01(p.skin)}); });
  }
  function carItem(g, c, extra){ var sig = new Float32Array(9), mine = g === M.you && tintYou; if (extra) Object.keys(extra).forEach(function(k){ sig[+k] = extra[k]; }); if (c.brake) sig[5] = 1;
    return {g:g, m:m4.mul(m4.mul(m4.move(c.x, c.y || 0, c.z), m4.turn(c.dir)), m4.pitch(c.nose || 0)), sig:sig, tint:mine ? tintYou : null}; }

  /* ---- camera ---- */
  function lookAt(c){
    var f = m4.norm(m4.sub(c.at, c.eye)), r = m4.norm(m4.cross([0, 1, 0], f)), u = m4.cross(f, r), F = c.zoom * col, A = 2 * F / W, B = 2 * F / H, ox = 2 * c.cx / W - 1, oy = 1 - 2 * c.cy / H, n = .6, z = 420, q = (z + n) / (z - n), w = -2 * z * n / (z - n), e = c.eye;
    var V = [r[0],u[0],f[0],0, r[1],u[1],f[1],0, r[2],u[2],f[2],0, -m4.dot(r, e), -m4.dot(u, e), -m4.dot(f, e), 1];
    return m4.mul([A,0,0,0, 0,B,0,0, ox,oy,q,1, 0,0,w,0], V);
  }
  /* the Learn road: a drawn map seen from above and a little from the side. Ground keeps its shape, heights lean left and up */
  function mapView(c){
    var s = c.scale, k = .80, a = .15, b = .30, A = 2 * s / W, B = 2 * s / H, d = 1 / 220;
    return [A, 0, -a * d, 0,  -A * a, B * b, -d, 0,  0, B * k, b / k * d, 0,
            (2 * c.cx / W - 1) - A * c.at[0], (1 - 2 * c.cy / H) - B * k * c.at[2], d * (a * c.at[0] - b / k * c.at[2]), 1];
  }
  function project(p){ var q = m4.put(view.vp, p); return {x:(q[0] / q[3] + 1) / 2 * W, y:(1 - q[1] / q[3]) / 2 * H, ahead:q[3] > 0}; }
  /* the CSS matrix that lays a w by h element flat on the street: its top-left corner at (x, z), `m` metres wide, `deep` metres long */
  function onRoad(w, h, x, z, m, deep, y){
    var P = m4.mul([W/2,0,0,0, 0,-H/2,0,0, 0,0,1,0, W/2,H/2,0,1], view.vp), L = [m / w,0,0,0, 0,0,-deep / h,0, 0,1,0,0, x, y || .03, z, 1], q = m4.mul(P, L);
    q[2] = q[6] = q[14] = 0; q[10] = 1; q[8] = q[9] = q[11] = 0; return "matrix3d(" + q.map(function(v){ return +v.toFixed(7); }).join(",") + ")";
  }

  /* ---- one frame ----
     s: {place, t, w, kind, night, light:"red"|"green", since: seconds since green, cam} */
  function frame(s){
    if (!M.you) parts();
    var P = place(s.place), list = [], c = s.cam, env = Object.assign({}, s.night ? NIGHT : DAY), t = s.t || 0;
    P.parts.forEach(function(p){ if (p.z0 == null || (p.z1 > c.at[2] - (c.back || 30) && p.z0 < c.at[2] + (c.front || 90))) list.push({g:p.g}); });
    env.t = t; env.head = null; tintYou = s.night ? c.map ? [2.3, 1.7, 1.2] : [1.65, 1.12, 1.0] : null; if (s.night && c.map){ env.shade = env.shade.map(function(v){ return v * 1.3; }); env.light = env.light.map(function(v){ return v * 1.3; }); }
    if (s.place === "lights") lights(list, s, env); else if (s.place === "turn") (s.behind ? behind : junction)(list, s, env); else s.mills = P.lamps.mills, window.TownRoad.life(list, s, env, {M:M, rider:rider, walker:walker, carItem:carItem});
    if (s.fog && !c.map){ var fg = s.night ? [.40, .44, .50] : [.82, .85, .86]; env.sky = env.sky.map(function(v, i){ return lerp(v, fg[i], s.fog); }); }
    view.vp = c.map ? mapView(c) : lookAt(c); view.eye = c.eye || [c.at[0], 60, c.at[2] - 40];
    env.eye = view.eye; env.haze = c.map ? [0, 0] : s.fog ? [lerp(60, 7, s.fog), lerp(200, 48, Math.pow(s.fog, .4))] : c.haze || [45, 170]; env.focus = c.focus || c.at; env.span = c.span || 34;
    env.dir = s.night ? [.45, .8, -.35] : c.sun || [-.62, .78, -.42];
    env.lamps = P.lamps.slice().sort(function(a, b){ return Math.hypot(a[0] - env.focus[0], a[2] - env.focus[2]) - Math.hypot(b[0] - env.focus[0], b[2] - env.focus[2]); });
    if (env.pools) env.lamps = env.pools.concat(env.lamps);
    if (s.place === "lights") env.lamps.unshift([1.7, 5, -12.5, 6.5], [4.15, s.light === "green" ? 3.3 : 5.3, -9.2, 4.6, s.light === "green" ? [.12, .95, .48] : [.95, .20, .14]]);
    R.draw(list, view.vp, env);
  }
  function hump(z){ return z > 12 && z < 29 ? Math.sin((z - 12) / 17 * Math.PI) : 0; }
  function lights(out, s, env){
    var t = s.t, g = s.light === "green", since = g ? s.since : -1, sig = new Float32Array(9); sig[0] = g ? 0 : 1; sig[2] = g ? 1 : 0;
    out.push({g:M.lights, sig:sig}, {g:M.farlight, sig:sig}); for (var d = 0; d < 8; d++) out.push({g:d < (s.lamps || 0) ? M.dotOn : M.dotOff, flat:true, m:m4.move(4.15 - 1.11, 4.35 - 1.47 + d * .42, -8.08)});
    out.push({g:M.line, flat:true, m:m4.mul(m4.move(0, 0, -20.6), m4.scale(1, 1, 12.05))});
    /* you drive off, over the bridge */
    var far = since > 1.0 ? T.gone([[0,0],[2.6,6],[20,6]], since - 1.0) : 0, z = -11.25 + far;
    if (s.gone) { far = 14.4; z = -11.25 + far; }
    var y = hump(z), nose = Math.atan2(hump(z - 1.2) - hump(z + 1.2), 2.4);
    out.push(carItem(M.you, {x:D.LANE, z:z, y:y, dir:0, nose:nose, brake:!g || since < .8 && !s.gone})); env.head = [D.LANE, z + 2, 0, 1];
    var bz = -10.0, thanks = g ? s.gone ? 1 : ease((since - .7) / .4) : 0; rider(out, "anna", D.BIKE, bz, 0, {far:0, stand:1, t:t, up:thanks, mood:g ? 1 : 0, look:g ? lerp(0, -2.15, s.gone ? 1 : ease((since - .3) / .5)) : .5 * Math.sin(t * .4)});
    env.pools = [[D.BIKE - .8, 5, bz - 1.5, 6.5], [D.LANE, 4, z - 4, 8]];
    /* trams run while you wait: near track to the right, far track to the left */
    if (!g || since < 3){ var a = (t * 7.5 + (s.tram == null ? 30 : s.tram)) % 170 - 70, b = (t * 7 + 95) % 230 - 85; out.push({g:M.tram, m:m4.mul(m4.move(a, 0, -1.9), m4.turn(Math.PI / 2))}); if (Math.abs(b) < 74) out.push({g:M.tram, m:m4.mul(m4.move(-b, 0, 1.9), m4.turn(-Math.PI / 2))}); }
    walker(out, "sam", 10.6, 9.5, Math.PI * .9, t, true); walker(out, "kees", -8.3, -18 + (t * 1.25) % 9, 0, t);
    /* the people across the junction get green too */
    if (!s.gone){ var d1 = since > 1.3 ? T.gone([[0,0],[1.8,4]], since - 1.3) : 0, d2 = since > 1.8 ? T.gone([[0,0],[2.8,6]], since - 1.8) : 0;
      if (d1 < 40) rider(out, "kees", -D.BIKE, 8.6 - d1, Math.PI, {stand:1 - ease(d1 / .8), far:d1, t:t}, 0); if (d2 < 46) out.push(carItem(M.blue, {x:-D.LANE, z:10.4 - d2, dir:Math.PI, brake:d2 ? 0 : 1})); }
  }
  /* right behind your own car on the main road: for questions about the car itself */
  function behind(out, s, env){
    var z = -38, f = s.fog || 0; out.push(carItem(M.you, {x:D.LANE, z:z, dir:0}, {7:f, 8:f > .55 ? 1 : 0})); env.head = [D.LANE, z + 2, 0, 1];
    env.pools = [[D.LANE, 3.6, z - 5, 8.5]]; if (f > 0){ env.fogA = [D.LANE, .8, z + 5, f * (s.night ? .8 : .7)]; env.fogB = [D.LANE - .61, .43, z - 2.1, f > .55 ? .75 : 0]; }
  }
  function junction(out, s, env){
    var q = T.turnState(s.kind, s.w), sig = new Float32Array(9), on = s.blink, you = q.you;
    out.push(carItem(M.you, you, {3:you.blink ? on ? 1 : .35 : 0})); env.head = [you.x + Math.sin(you.dir) * 2, you.z + Math.cos(you.dir) * 2, Math.sin(you.dir), Math.cos(you.dir)];
    q.bike.t = s.t; q.bike.look = s.kind === "wrong" ? .7 * ease((s.w - 1.2) / .4) - 2.35 * ease((s.w - 2.1) / .4) : 0; q.bike.mood = s.kind === "wrong" && s.w > .5 ? -1 : s.kind === "right" && s.w > 3.4 ? 1 : 0; rider(out, "anna", q.bike.x, q.bike.z, 0, q.bike);
    if (q.bike.skid > .05) out.push({g:M.skid, flat:true, m:m4.mul(m4.move(q.bike.x, 0, q.bike.z - .53 - q.bike.skid), m4.scale(1, 1, q.bike.skid))});
    if (s.rings) out.push({g:M.ring, flat:true, m:m4.mul(m4.move(you.x, 0, you.z), m4.scale(1.75 * s.rings, 1, 2.75 * s.rings))}, {g:M.ring, flat:true, m:m4.mul(m4.move(q.bike.x, 0, q.bike.z), m4.scale(1.0 * s.rings, 1, 1.5 * s.rings))});
    env.pools = s.close ? [[q.bike.x - 2.5, 5, q.bike.z + 1, 6], [you.x - 5, 4, you.z - 1, 8]] : [[q.bike.x - .6, 5, q.bike.z - .8, 6], [you.x - 2, 3.6, you.z - 3, 7.5]];
    walker(out, "kees", 21 + (s.t * 1.1) % 16, -4.4, Math.PI / 2, s.t);
    /* the other way: traffic on the left half, coming towards you */
    if (!s.close) {     var z = 75 - ((s.t * 7.5 + 20) % 150); out.push(carItem(M.white, {x:-D.LANE, z:z, dir:Math.PI})); }
  }
  function size(w, h, ratio, column){ W = w; H = h; dpr = ratio; col = column; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  return {frame:frame, size:size, project:project, onRoad:onRoad, place:place, R:R, size2:function(){ return [W, H]; }};
}
window.Stage = Stage;
})();
