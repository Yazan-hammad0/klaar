/* The brush. Paints Delft-blue pictures on a canvas: tapering lines, washes with streaks and pooled edges,
   hatching and grain. Everything is drawn once and then only moved, so it stays smooth on an old phone.
   Paths are SVG-like strings (M L H V C Q Z), plus R: a smooth line through every point that follows. */
(function(){
"use strict";
function rng(seed){ var s = (seed || 1) * 16807 % 2147483647; return function(){ s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }

/* tone 0 is the lightest a thing can be, 1 the darkest. Night is its own painting: slip on deep cobalt, lit by a lamp */
var MODES = {
  day:{ink:"#15277A", paper:"#F0F1EA", ramp:[[0, 246, 247, 241], [.15, 212, 222, 238], [.3, 172, 189, 224], [.5, 112, 137, 199], [.75, 52, 77, 163], [1, 20, 38, 118]],
    red:[[0, 226, 150, 128], [.4, 196, 78, 54], [.7, 168, 52, 36], [1, 110, 28, 24]], yellow:"#F0B429", green:"#138A4A", white:"#FBFBF6", window:null, grain:.2},
  night:{ink:"#F7F6EC", paper:"#172E7A", ramp:[[0, 232, 236, 240], [.15, 134, 160, 214], [.3, 66, 94, 168], [.5, 38, 60, 128], [.75, 18, 34, 86], [1, 8, 18, 56]],
    red:[[0, 236, 130, 104], [.2, 150, 66, 60], [.52, 214, 66, 46], [.7, 150, 44, 38], [1, 66, 20, 28]], yellow:"#FFC95C", green:"#35D07F", white:"#E9F0FF", window:"#FFC95C", grain:.12}
};
function ramp(stops, t, a){
  t = Math.max(0, Math.min(1, t));
  for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]){
    var p = stops[i - 1], q = stops[i], f = (t - p[0]) / (q[0] - p[0]);
    return "rgba(" + [1, 2, 3].map(function(k){ return Math.round(p[k] + (q[k] - p[k]) * f); }).join(",") + "," + (a == null ? 1 : a) + ")";
  }
}

/* ---- paths to points ---- */
var cache = {};
function parse(d){
  if (cache[d]) return cache[d];
  var tok = d.match(/[MLHVCQZR]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0, subs = [], cur = null;
  function n(){ return parseFloat(tok[i++]); }
  function isNum(){ return i < tok.length && !/[A-Z]/.test(tok[i]); }
  function add(px, py){ cur.p.push([px, py]); x = px; y = py; }
  function curve(f, len){ var k = Math.max(4, Math.min(48, Math.ceil(len / 2.5))), x0 = x, y0 = y; for (var j = 1; j <= k; j++){ var q = f(j / k, x0, y0); cur.p.push(q); } x = cur.p[cur.p.length - 1][0]; y = cur.p[cur.p.length - 1][1]; }
  while (i < tok.length){
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === "M"){ x = n(); y = n(); sx = x; sy = y; cur = {p:[[x, y]], z:false}; subs.push(cur); cmd = "L"; }
    else if (cmd === "L") add(n(), n());
    else if (cmd === "H") add(n(), y);
    else if (cmd === "V") add(x, n());
    else if (cmd === "Z"){ cur.z = true; x = sx; y = sy; if (isNum()) i++; }
    else if (cmd === "Q"){ var a = n(), b = n(), c = n(), e = n();
      curve(function(t, x0, y0){ var u = 1 - t; return [u * u * x0 + 2 * u * t * a + t * t * c, u * u * y0 + 2 * u * t * b + t * t * e]; }, Math.hypot(a - x, b - y) + Math.hypot(c - a, e - b)); }
    else if (cmd === "C"){ var c1 = n(), c2 = n(), c3 = n(), c4 = n(), c5 = n(), c6 = n();
      curve(function(t, x0, y0){ var u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * c1 + 3 * u * t * t * c3 + t * t * t * c5, u * u * u * y0 + 3 * u * u * t * c2 + 3 * u * t * t * c4 + t * t * t * c6]; }, Math.hypot(c1 - x, c2 - y) + Math.hypot(c3 - c1, c4 - c2) + Math.hypot(c5 - c3, c6 - c4)); }
    else if (cmd === "R"){
      var pts = [[x, y]]; while (isNum()) pts.push([n(), n()]);
      var closed = tok[i] === "Z", m = pts.length;
      if (closed && Math.hypot(pts[0][0] - pts[m - 1][0], pts[0][1] - pts[m - 1][1]) < .01){ pts.pop(); m--; }
      var last = closed ? m : m - 1;
      for (var s = 0; s < last; s++){
        var g = function(k){ return closed ? pts[(k + m) % m] : pts[Math.max(0, Math.min(m - 1, k))]; };
        var p0 = g(s - 1), p1 = g(s), p2 = g(s + 1), p3 = g(s + 2), kk = Math.max(4, Math.min(24, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2.5)));
        for (var j = 1; j <= kk; j++){ var t = j / kk, t2 = t * t, t3 = t2 * t;
          cur.p.push([0, 1].map(function(q){ return .5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t3); })); }
      }
      x = cur.p[cur.p.length - 1][0]; y = cur.p[cur.p.length - 1][1];
    } else i++;
  }
  return (cache[d] = subs);
}
/* helpers that return path strings */
function el(cx, cy, rx, ry, rot, a0, a1){
  var s = "", c = Math.cos(rot || 0), q = Math.sin(rot || 0), n = Math.max(12, Math.min(40, Math.round((rx + ry) * 1.6))), full = a0 == null, A = full ? 0 : a0, B = full ? Math.PI * 2 : a1;
  for (var i = 0; i <= (full ? n - 1 : n); i++){ var t = A + (B - A) * i / n, x = Math.cos(t) * rx, y = Math.sin(t) * ry; s += (i ? "L" : "M") + (cx + x * c - y * q).toFixed(2) + " " + (cy + x * q + y * c).toFixed(2); }
  return s + (full ? "Z" : "");
}
function poly(pts, r){
  if (!r) return "M" + pts.map(function(p){ return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L") + "Z";
  var n = pts.length, s = "";
  for (var i = 0; i < n; i++){
    var a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    var la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, ra = Math.min(r, la * .45), rc = Math.min(r, lc * .45);
    s += (i ? "L" : "M") + (b[0] + (a[0] - b[0]) * ra / la).toFixed(2) + " " + (b[1] + (a[1] - b[1]) * ra / la).toFixed(2) +
      "Q" + b[0].toFixed(2) + " " + b[1].toFixed(2) + " " + (b[0] + (c[0] - b[0]) * rc / lc).toFixed(2) + " " + (b[1] + (c[1] - b[1]) * rc / lc).toFixed(2);
  }
  return s + "Z";
}

var grainTile = {};
function grain(mode){
  if (grainTile[mode]) return grainTile[mode];
  var c = document.createElement("canvas"); c.width = c.height = 128;
  var x = c.getContext("2d"), r = rng(77), im = x.createImageData(128, 128), col = mode === "day" ? [240, 241, 234] : [23, 46, 122];
  for (var i = 0; i < 128 * 128; i++){ var v = Math.pow(r(), 3); im.data[i * 4] = col[0]; im.data[i * 4 + 1] = col[1]; im.data[i * 4 + 2] = col[2]; im.data[i * 4 + 3] = v * 255; }
  x.putImageData(im, 0, 0);
  return (grainTile[mode] = c);
}

function Brush(canvas, w, h, mode, seed){
  this.dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * this.dpr); canvas.height = Math.round(h * this.dpr);
  canvas.style.width = w + "px"; canvas.style.height = h + "px";
  this.c = canvas.getContext("2d"); this.c.scale(this.dpr, this.dpr);
  this.w = w; this.h = h; this.mode = mode; this.m = MODES[mode]; this.r = rng(seed || 5); this.t = [1, 0, 0, 1, 0, 0]; this.ws = 1;
}
Brush.prototype = {
  /* draw fn with its own origin, size and turn; sx < 0 mirrors */
  at:function(x, y, s, fn, rot, flip){
    var o = this.t, ow = this.ws, c = Math.cos(rot || 0) * s, q = Math.sin(rot || 0) * s, f = flip ? -1 : 1, a = c * f, b = q * f, cc = -q, d = c;
    this.t = [o[0] * a + o[2] * b, o[1] * a + o[3] * b, o[0] * cc + o[2] * d, o[1] * cc + o[3] * d, o[0] * x + o[2] * y + o[4], o[1] * x + o[3] * y + o[5]];
    this.ws = ow * Math.pow(s, .8); fn(this); this.t = o; this.ws = ow; return this;
  },
  tr:function(p){ var t = this.t; return [t[0] * p[0] + t[2] * p[1] + t[4], t[1] * p[0] + t[3] * p[1] + t[5]]; },
  subs:function(d){ var me = this; return (typeof d === "string" ? parse(d) : d).map(function(s){ return {p:s.p.map(function(p){ return me.tr(p); }), z:s.z}; }); },
  tone:function(t, a, o){ return o && o.red ? ramp(this.m.red, t, a) : ramp(this.m.ramp, t, a); },
  trace:function(subs){ var c = this.c; c.beginPath(); subs.forEach(function(s){ s.p.forEach(function(p, i){ i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); if (s.z) c.closePath(); }); },
  /* one loaded brush line: it swells in the middle, wobbles a little, and leaves more pigment on one side */
  line:function(d, w, o){
    o = o || {}; w = (w || 1.4) * (o.px ? 1 : this.ws); var c = this.c, me = this, col = o.color || (o.tone != null ? this.tone(o.tone, 1, o) : this.m.ink);
    this.subs(d).forEach(function(s){
      var P = s.p.slice(); if (s.z) P.push(P[0]);
      var L = [0], i; for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      var len = L[L.length - 1]; if (len < .2) return;
      var step = Math.max(1.1, Math.min(2.4, len / 6)), n = Math.max(3, Math.ceil(len / step)), pts = [], k = 0;
      for (i = 0; i <= n; i++){ var want = len * i / n; while (k < P.length - 2 && L[k + 1] < want) k++; var f = (want - L[k]) / ((L[k + 1] - L[k]) || 1); pts.push([P[k][0] + (P[k + 1][0] - P[k][0]) * f, P[k][1] + (P[k + 1][1] - P[k][1]) * f]); }
      var ph = me.r() * 9, ph2 = me.r() * 9, wob = o.wob == null ? .32 : o.wob, A = [], B = [], C = [], tap = o.taper == null ? (s.z ? 0 : 1) : o.taper;
      for (i = 0; i <= n; i++){
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, t = i / n, u = len * t;
        var env = tap ? 1 - tap * (.72 * Math.pow(Math.abs(2 * t - .86) / 1.14, 2.6)) : 1;
        var hw = w / 2 * env * (1 + .2 * Math.sin(u / 9 + ph) + .1 * Math.sin(u / 3.7 + ph2)), off = wob * (Math.sin(u / 11 + ph2) + .5 * Math.sin(u / 5 + ph)) * Math.min(1, w);
        var x = pts[i][0] + nx * off, y = pts[i][1] + ny * off;
        A.push([x + nx * hw, y + ny * hw]); B.push([x - nx * hw, y - ny * hw]); C.push([x + nx * hw * .15, y + ny * hw * .15]);
      }
      function fill(X, Y, al){ c.globalAlpha = al; c.fillStyle = col; c.beginPath(); X.forEach(function(p, j){ j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); for (var j = Y.length - 1; j >= 0; j--) c.lineTo(Y[j][0], Y[j][1]); c.closePath(); c.fill(); }
      fill(A, B, (o.a || 1) * .82); if (w > 1) fill(A, C, (o.a || 1) * .5);
      if (tap && w > 1.3){ c.globalAlpha = (o.a || 1) * .5; c.beginPath(); c.arc(pts[1][0], pts[1][1], w * .3, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    });
    return this;
  },
  /* a filled shape: flat pigment, brush streaks one way, darker where it pooled at the edge */
  wash:function(d, tone, o){
    o = o || {}; var c = this.c, subs = this.subs(d), me = this, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    subs.forEach(function(s){ s.p.forEach(function(p){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
    c.save(); c.globalAlpha = o.a == null ? 1 : o.a; c.fillStyle = o.color || this.tone(tone, 1, o); this.trace(subs); c.fill(o.rule || "nonzero");
    if (o.flat){ c.restore(); return this; }
    c.clip(o.rule || "nonzero");
    var W = x1 - x0, H = y1 - y0, R = Math.hypot(W, H) / 2 + 4, ang = o.dir == null ? .5 : o.dir, bw = o.bw || Math.max(2.5, Math.min(9, R / 4)), al = o.streak == null ? .3 : o.streak;
    c.translate((x0 + x1) / 2, (y0 + y1) / 2); c.rotate(ang);
    for (var y = -R; y < R; y += bw * (.7 + me.r() * .9)){
      var dark = me.r() < .6, t = tone + (dark ? .1 + me.r() * .13 : -.08 - me.r() * .1), a = R * (me.r() * .5 - 1.05), b = R * (1.05 - me.r() * .5), th = bw * (.35 + me.r() * .8);
      c.globalAlpha = al * (.4 + me.r() * .6); c.fillStyle = this.tone(t, 1, o); c.beginPath(); c.moveTo(a, y); c.quadraticCurveTo(0, y - th * .8 + me.r() * 2, b, y + me.r() * 2 - 1); c.quadraticCurveTo(0, y + th, a, y); c.fill();
    }
    c.restore(); c.save(); this.trace(subs); c.clip(o.rule || "nonzero");
    c.globalAlpha = (o.pool == null ? .34 : o.pool); c.strokeStyle = this.tone(tone + .28, 1, o); c.lineWidth = Math.min(4, Math.max(1.2, R / 7)); this.trace(subs); c.stroke();
    c.restore(); return this;
  },
  /* paper first, so nothing shines through a moving figure */
  body:function(d, tone, w, o){ this.wash(d, tone, o); if (w) this.line(d, w, Object.assign({}, o, {tone:null, red:0, color:o && o.ink})); return this; },
  hatch:function(d, ang, gap, w, o){
    var c = this.c, subs = this.subs(d), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, me = this, ot = this.t, ow = this.ws;
    subs.forEach(function(s){ s.p.forEach(function(p){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    c.save(); this.trace(subs); c.clip(); this.t = [1, 0, 0, 1, 0, 0]; this.ws = 1;
    for (var k = -R; k < R; k += gap * (.8 + me.r() * .4)){ var a = -R * (1 - me.r() * .3), b = R * (1 - me.r() * .3); this.line("M" + (cx + ca * a - sa * k) + " " + (cy + sa * a + ca * k) + "L" + (cx + ca * b - sa * k) + " " + (cy + sa * b + ca * k), w || .8, o); }
    this.t = ot; this.ws = ow; c.restore(); return this;
  },
  dots:function(d, gap, r, o){ /* pounced charcoal: the dotted underdrawing a tile painter works from */
    var c = this.c, me = this; c.fillStyle = (o && o.color) || this.m.ink;
    this.subs(d).forEach(function(s){ var P = s.z ? s.p.concat([s.p[0]]) : s.p, acc = 0; for (var i = 1; i < P.length; i++){ var dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dy); for (var u = gap - acc; u <= l; u += gap){ c.globalAlpha = .45 + me.r() * .4; c.beginPath(); c.arc(P[i - 1][0] + dx * u / l + (me.r() - .5) * .5, P[i - 1][1] + dy * u / l + (me.r() - .5) * .5, r * (.7 + me.r() * .6), 0, 7); c.fill(); } acc = (acc + l) % gap; } });
    c.globalAlpha = 1; return this;
  },
  grain:function(){ var c = this.c; c.save(); c.setTransform(this.dpr * .75, 0, 0, this.dpr * .75, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = this.m.grain; c.fillStyle = c.createPattern(grain(this.mode), "repeat"); c.fillRect(0, 0, this.w * 2, this.h * 2); c.restore(); return this; }
};
/* the same drawing as an underdrawing: every line becomes dots, every wash is left out */
function Pounce(canvas, w, h, mode, seed, color){ Brush.call(this, canvas, w, h, mode, seed); this.color = color; }
Pounce.prototype = Object.create(Brush.prototype);
Pounce.prototype.line = function(d, w, o){ if (o && (o.tone != null && o.tone < .5)) return this; return this.dots(d, this.gap || 3.6, w && w * this.ws > 1.5 ? 1 : .75, {color:this.color}); };
Pounce.prototype.wash = Pounce.prototype.hatch = Pounce.prototype.grain = function(){ return this; };
Pounce.prototype.body = function(d, t, w){ if (w){ var c = this.c, s = this.subs(d); c.save(); c.globalCompositeOperation = "destination-out"; this.trace(s); c.fill(); c.restore(); this.dots(d, this.gap || 3.6, .8, {color:this.color}); } return this; };

/* pressed into raw clay: outlines only, dark in the groove, light on its lower edge */
function Press(canvas, w, h, mode, seed, color){ Brush.call(this, canvas, w, h, mode, seed); this.color = color; }
Press.prototype = Object.create(Brush.prototype);
Press.prototype.line = function(d, w, o){ if (o && o.tone != null && o.tone < .5) return this; var me = this, t = this.t, k = Math.min(1.5, Math.max(1, (w || 1) * .8)); this.t = t.slice(0, 5).concat(t[5] + 1.1); Brush.prototype.line.call(this, d, k, {color:this.mode === "day" ? "#FFF3E2" : "#0B0605", a:.6, wob:0, px:1}); this.t = t; Brush.prototype.line.call(this, d, k, {color:this.color, a:.75, wob:0, px:1}); return me; };
Press.prototype.wash = Press.prototype.hatch = Press.prototype.grain = function(){ return this; };
Press.prototype.body = function(d, t, w){ if (w){ var c = this.c; c.save(); c.globalCompositeOperation = "destination-out"; this.trace(this.subs(d)); c.fill(); c.restore(); this.line(d, w); } return this; };

window.PAINT = {Press:Press, Brush:Brush, Pounce:Pounce, MODES:MODES, el:el, poly:poly, rng:rng};
})();
