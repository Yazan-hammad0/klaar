/* A very small WebGL2 renderer for Klaar's town: flat poster colours, one hard sun, real shadows,
   lamp light in clear steps at night. World units are metres: x to the right, y up, z ahead. */
(function(){
"use strict";

/* ---- matrices, column by column ---- */
function ident(){ return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; }
function mul(a, b){
  var o = new Array(16);
  for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function move(x, y, z){ return [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]; }
function scale(x, y, z){ return [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]; }
/* heading in radians, clockwise seen from above: 0 looks ahead (+z), +90 degrees looks right (+x) */
function turn(a){ var c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; }
function pitch(a){ var c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; }
function roll(a){ var c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; }
function put(m, p){ return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14], m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]]; }
function sub(a, b){ return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function dot(a, b){ return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function cross(a, b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function norm(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }
function lerp(a, b, t){ return a + (b - a) * t; }

/* what a surface is made of; the shader draws the pattern */
var MAT = {plain:0, brick:1, asphalt:2, tiles:3, water:4, grass:5, clinker:6, glass:7, glow:8, paint:9, roof:10, lit:11, red:12, leaf:13, sign:14, cloud:15,
           lensR:16, lensA:17, lensG:18, check:19, indR:20, indL:21, brake:22, head:23, tail:24, glow2:25, fog:26, skin:27};

var hexes = {};
function rgb(h){
  if (Array.isArray(h)) return h;
  return hexes[h] || (hexes[h] = [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]);
}
function shade(h, k){ return rgb(h).map(function(v){ return Math.max(0, Math.min(255, Math.round(v * k))); }); }

/* ---- building shapes ---- */
function Mesh(){ this.p = []; this.c = []; this.m = ident(); this.stack = []; }
Mesh.prototype = {
  push:function(m){ this.stack.push(this.m); this.m = mul(this.m, m); return this; },
  pop:function(){ this.m = this.stack.pop(); return this; },
  vert:function(p, n, col, mat){
    var m = this.m, q = put(m, p), v = norm([m[0]*n[0]+m[4]*n[1]+m[8]*n[2], m[1]*n[0]+m[5]*n[1]+m[9]*n[2], m[2]*n[0]+m[6]*n[1]+m[10]*n[2]]);
    this.p.push(q[0], q[1], q[2], v[0], v[1], v[2]); this.c.push(col[0], col[1], col[2], mat);
  },
  /* a flat shape, fanned from its first point (or from `hub`); `out` says which side is outside */
  poly:function(pts, col, mat, out, hub){
    col = rgb(col); mat = mat || 0;
    var n = [0, 0, 0], k = pts.length;
    for (var i = 0; i < k; i++){ var c = cross(sub(pts[i], pts[0]), sub(pts[(i + 1) % k], pts[0])); n = [n[0]+c[0], n[1]+c[1], n[2]+c[2]]; }
    n = norm(n); if (out && dot(n, out) < 0) n = [-n[0], -n[1], -n[2]];
    var o = hub || pts[0];
    for (i = hub ? 0 : 1; i < (hub ? k : k - 1); i++){ this.vert(o, n, col, mat); this.vert(pts[i], n, col, mat); this.vert(pts[(i + 1) % k], n, col, mat); }
    return this;
  },
  box:function(x0, y0, z0, x1, y1, z1, col, mat, skip){
    skip = skip || "";
    if (skip.indexOf("u") < 0) this.poly([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], col, mat, [0,1,0]);
    if (skip.indexOf("s") < 0) this.poly([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]], col, mat, [0,0,-1]);
    if (skip.indexOf("n") < 0) this.poly([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]], col, mat, [0,0,1]);
    if (skip.indexOf("w") < 0) this.poly([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]], col, mat, [-1,0,0]);
    if (skip.indexOf("e") < 0) this.poly([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]], col, mat, [1,0,0]);
    return this;
  },
  /* flat on the ground */
  flat:function(x0, z0, x1, z1, y, col, mat){ return this.poly([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]], col, mat, [0,1,0]); },
  ground:function(pts, y, col, mat, hub){ return this.poly(pts.map(function(p){ return [p[0], y, p[1]]; }), col, mat, [0,1,0], hub && [hub[0], y, hub[1]]); },
  /* a round-sided tube or cone between two points */
  tube:function(a, b, r0, r1, col, seg, mat, caps){
    seg = seg || 8; col = rgb(col); mat = mat || 0; if (r1 == null) r1 = r0;
    var d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > .9 ? [1,0,0] : [0,1,0])), v = cross(d, u), me = this;
    function at(o, r, i){ var t = i / seg * 6.2831853, c = Math.cos(t), s = Math.sin(t), n = [u[0]*c+v[0]*s, u[1]*c+v[1]*s, u[2]*c+v[2]*s]; return [[o[0]+n[0]*r, o[1]+n[1]*r, o[2]+n[2]*r], n]; }
    var A = [], B = [];
    for (var i = 0; i < seg; i++){
      var p = at(a, r0, i), q = at(a, r0, i + 1), s = at(b, r1, i + 1), t = at(b, r1, i);
      [p, q, s, p, s, t].forEach(function(w){ me.vert(w[0], w[1], col, mat); });
      A.push(p[0]); B.push(t[0]);
    }
    if (caps !== 0){ if (r0 > .001) this.poly(A, col, mat, [-d[0], -d[1], -d[2]]); if (r1 > .001) this.poly(B, col, mat, d); }
    return this;
  },
  disc:function(o, n, r, col, mat, seg, r2){
    var u = norm(cross(n, Math.abs(n[1]) > .9 ? [1,0,0] : [0,1,0])), v = cross(n, u), pts = [], hole = [];
    seg = seg || 14;
    for (var i = 0; i < seg; i++){ var t = i / seg * 6.2831853, c = Math.cos(t), s = Math.sin(t);
      pts.push([0,1,2].map(function(k){ return o[k] + (u[k]*c + v[k]*s) * r; })); if (r2) hole.push([0,1,2].map(function(k){ return o[k] + (u[k]*c + v[k]*s) * r2; })); }
    if (!r2) return this.poly(pts, col, mat, n);
    for (i = 0; i < seg; i++){ var j = (i + 1) % seg; this.poly([pts[i], pts[j], hole[j], hole[i]], col, mat, n); }
    return this;
  },
  /* a ball, or with `rough` a bush: flat facets that differ a little */
  ball:function(o, rx, ry, rz, col, mat, seg, rough, seed){
    seg = seg || 10; var rings = Math.max(4, Math.round(seg * .6)), me = this, G = [];
    var R = random(seed || 7); col = rgb(col);
    for (var j = 0; j <= rings; j++){ var row = [], f = j / rings * Math.PI;
      for (var i = 0; i < seg; i++){ var t = (i + (j % 2) * .5) / seg * 6.2831853, k = 1 + (rough ? (R() - .5) * rough : 0);
        if (j === 0 || j === rings) k = 1;
        row.push([Math.sin(f) * Math.cos(t) * k, Math.cos(f) * k, Math.sin(f) * Math.sin(t) * k]); }
      G.push(row); }
    function P(a){ return [o[0] + a[0]*rx, o[1] + a[1]*ry, o[2] + a[2]*rz]; }
    function tri(a, b, c){
      if (rough){ var mid = [a[0]+b[0]+c[0], a[1]+b[1]+c[1], a[2]+b[2]+c[2]]; me.poly([P(a), P(b), P(c)], shade(col, .94 + R() * .12), mat, mid); }
      else [a, b, c].forEach(function(q){ me.vert(P(q), [q[0]/rx, q[1]/ry, q[2]/rz], col, mat || 0); });
    }
    for (j = 0; j < rings; j++) for (i = 0; i < seg; i++){ var n = (i + 1) % seg, a = G[j], b = G[j + 1];
      if (j % 2 === 0){ tri(a[i], a[n], b[i]); tri(a[n], b[n], b[i]); } else { tri(a[i], a[n], b[n]); tri(a[i], b[n], b[i]); } }
    return this;
  },
  ring:function(o, axis, R, r, col, seg, mat, from, to){
    seg = seg || 20; var u = norm(cross(axis, Math.abs(axis[1]) > .9 ? [1,0,0] : [0,1,0])), v = cross(axis, u), me = this; col = rgb(col);
    from = from || 0; to = to == null ? 6.2831853 : to;
    function at(i, j){ var t = from + (to - from) * i / seg, c = Math.cos(t), s = Math.sin(t), f = j / 5 * 6.2831853, cf = Math.cos(f), sf = Math.sin(f);
      var d = [u[0]*c+v[0]*s, u[1]*c+v[1]*s, u[2]*c+v[2]*s], n = [d[0]*cf+axis[0]*sf, d[1]*cf+axis[1]*sf, d[2]*cf+axis[2]*sf];
      return [[o[0]+d[0]*R+n[0]*r, o[1]+d[1]*R+n[1]*r, o[2]+d[2]*R+n[2]*r], n]; }
    for (var i = 0; i < seg; i++) for (var j = 0; j < 5; j++){ var a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      [a, b, c, a, c, d].forEach(function(w){ me.vert(w[0], w[1], col, mat || 0); }); }
    return this;
  },
  /* a side outline [[z, y]...] pulled across the width, with a chamfered edge */
  slab:function(out, w, bev, col, mat, hub){
    var me = this, n = out.length, cz = 0, cy = 0; out.forEach(function(p){ cz += p[0] / n; cy += p[1] / n; });
    if (hub){ cz = hub[0]; cy = hub[1]; }
    var inn = out.map(function(p){ var dz = p[0] - cz, dy = p[1] - cy, l = Math.hypot(dz, dy) || 1; return [p[0] - dz / l * bev, p[1] - dy / l * bev]; });
    for (var i = 0; i < n; i++){ var j = (i + 1) % n, a = out[i], b = out[j], o = [0, (a[1] + b[1]) / 2 - cy, (a[0] + b[0]) / 2 - cz];
      /* the outside is square to the edge, not simply away from the middle */
      var e = [b[0] - a[0], b[1] - a[1]], q = [0, -e[0], e[1]]; if (dot(q, o) < 0) q = [0, e[0], -e[1]];
      me.poly([[-w + bev, a[1], a[0]], [w - bev, a[1], a[0]], [w - bev, b[1], b[0]], [-w + bev, b[1], b[0]]], col, mat, q);
      [-1, 1].forEach(function(s){ me.poly([[s * (w - bev), a[1], a[0]], [s * (w - bev), b[1], b[0]], [s * w, inn[j][1], inn[j][0]], [s * w, inn[i][1], inn[i][0]]], col, mat, [s, q[1] * .7, q[2] * .7]); });
    }
    [-1, 1].forEach(function(s){ me.poly(inn.map(function(p){ return [s * w, p[1], p[0]]; }), col, mat, [s, 0, 0], [s * w, cy, cz]); });
    return this;
  }
};
function random(seed){ var s = seed >>> 0 || 1; return function(){ s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---- the renderer ---- */
var VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform mat4 uM, uVP, uSun; uniform float uT; uniform vec3 uTint;
out vec3 vW, vN, vC, vS; flat out int vMat;
void main(){
  vec4 w = uM * vec4(aP, 1.);
  vMat = int(aC.a * 255. + .5);
  if (vMat == 13) w.x += sin(uT * 1.1 + w.z * .4 + w.x * .3) * .035 * max(0., w.y - 1.5);
  vW = w.xyz; vN = mat3(uM) * aN; vC = aC.rgb * uTint;
  vec4 s = uSun * w; vS = s.xyz * .5 + .5;
  gl_Position = uVP * w;
}`;
var FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vW, vN, vC, vS; flat in int vMat; out vec4 o;
uniform sampler2DShadow uShadow;
uniform vec3 uDir, uShade, uLight, uSky, uEye, uLampK[10]; uniform float uNight, uT, uTexel; uniform vec2 uHaze;
uniform vec4 uLamp[10]; uniform int uLamps; uniform vec4 uHead, uFogA, uFogB; uniform float uSig[9];
float ray(vec3 p){ vec3 d = normalize(vW - uEye); return length(cross(p - uEye, d)); }
float hash(vec2 p){ p = fract(p * vec2(.1031, .11369)); p += dot(p, p.yx + 19.19); return fract(p.x * p.y * 95.43); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
/* bricks of size s: returns tone, 1 is the plain colour. Fades to plain when a brick gets smaller than the pixels */
float bricks(vec2 p, vec2 s, float joint, float vary){
  vec2 q = p / s; float row = floor(q.y); q.x += mod(row, 2.) * .5;
  vec2 w = fwidth(p / s), f = abs(fract(q) - .5) * 2.;
  float near = 1. - smoothstep(.18, .5, w.y);
  float j = max(smoothstep(1. - joint - w.x * 2., 1. - joint * .4, f.x), smoothstep(1. - joint * s.x / s.y - w.y * 2., 1. - joint * .4 * s.x / s.y, f.y));
  return 1. + near * ((hash(vec2(floor(q.x), row)) - .5) * vary - j * .16);
}
float edge(float a, float b, float x){ float w = max(fwidth(x), .0001); return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
void main(){
  vec3 n = normalize(vN), c = vC; int m = vMat; float glow = 0.;
  vec2 g = vW.xz, wall = vec2(abs(n.x) > abs(n.z) ? vW.z : vW.x, vW.y);
  if (m == 1) c *= bricks(wall, vec2(.44, .15), .07, .16);
  else if (m == 2 || m == 12) c *= 1. + (noise(g * 1.3) - .5) * .07 + (hash(floor(g * 26.)) - .5) * .09 * (1. - smoothstep(.2, .8, fwidth(g.x * 26.)));
  else if (m == 3) c *= bricks(g, vec2(.6, .6), .05, .09);
  else if (m == 6) c *= bricks(g.yx, vec2(.34, .16), .06, .15);
  else if (m == 5) { vec2 t = g * vec2(3.1, 2.4), q = floor(t), h = abs(fract(t) - vec2(.5, .42)); c *= .98 + .05 * step(.5, fract((g.x + g.y * .3) * .21)) - .13 * step(.86, hash(q)) * step(h.x, .1 + .05 * hash(q + 7.)) * step(h.y, .32); }
  else if (m == 10) c *= bricks(vec2(wall.x, vW.y), vec2(.42, .3), .06, .12);
  else if (m == 4){ float a = sin(g.x * .8 + sin(g.y * .5 + uT * .25) * 1.6 + uT * .3) * sin(g.y * 3.1 + sin(g.x * .35) + uT * .5); c *= 1. + .16 * step(.72, a) - .07 * step(a, -.6); }
  else if (m == 7 || m == 11){ float d = fract((wall.x + wall.y) * .23); c = mix(c, vec3(.82, .93, .96), .32 * (step(d, .22) + step(.32, d) * step(d, .4))); }
  if (m == 11 && uNight > .5){ c = vec3(1., .80, .45) * (.86 + .14 * step(.5, fract(wall.y * 1.1))); glow = 1.; }
  if (m >= 16 && m < 27){
    float s = uSig[m == 16 ? 0 : m == 17 ? 1 : (m == 18 || m == 19) ? 2 : m == 20 ? 3 : m == 21 ? 4 : m == 22 ? 5 : m == 23 ? 6 : m == 26 ? 8 : 7];
    if (m == 19) c = mix(vec3(.13, .22, .19), vec3(1.), s); else c = mix(vC * .30, min(vC * 1.12, 1.), s);
    if (m == 24) c = mix(vC, vec3(1., .22, .16), max(s, uNight * .55));
    if (m == 23) c = mix(vC, vec3(1., .97, .84), uNight);
    if (m == 20 || m == 21) { c = mix(vC, vec3(1., .56, .05), s); glow = max(glow, s); }
    glow = max(s, m >= 22 && m != 26 ? uNight : 0.);
  }
  if (m == 25){ c = vC; glow = 1.; }
  if (m == 8) glow = uNight;
  float ndl = dot(n, uDir);
  float sh = 1.;
  if (all(greaterThan(vS, vec3(0.))) && all(lessThan(vS, vec3(1.)))){
    float z = vS.z - .0012; sh = 0.;
    sh += texture(uShadow, vec3(vS.xy + vec2(-.4, -.4) * uTexel, z)); sh += texture(uShadow, vec3(vS.xy + vec2(.4, -.4) * uTexel, z));
    sh += texture(uShadow, vec3(vS.xy + vec2(-.4, .4) * uTexel, z)); sh += texture(uShadow, vec3(vS.xy + vec2(.4, .4) * uTexel, z)); sh *= .25;
  }
  float lit = smoothstep(.0, .06, ndl) * sh;
  vec3 col = mix(c * uShade * (.93 + .12 * n.y), c * uLight * (.80 + .20 * ndl), lit);
  if (uNight > .5){
    if (m == 9) col = mix(col, c * vec3(.62, .68, .80), .75);
    if (m == 14) col = mix(col, c * .85, .8);
    vec3 add = vec3(0.);
    for (int i = 0; i < uLamps; i++){ vec4 l = uLamp[i]; vec3 d = l.xyz - vW; float r = length(d * vec3(1., .45, 1.)) / l.w, f = dot(n, normalize(d));
      float k = 1. - smoothstep(.0, 1., r); add += uLampK[i] * 1.15 * k * smoothstep(-.05, .22, f); }
    if (m < 16){ vec3 lc = c * min(add, vec3(1.3)); col += mix(vec3(dot(lc, vec3(.35, .5, .15))) * vec3(1.12, 1., .8), lc, .62) * .92; }
    if (uHead.z != 0. || uHead.w != 0.){
      vec2 v = g - uHead.xy; float f = dot(v, uHead.zw), s = abs(dot(v, vec2(uHead.w, -uHead.z))), k = s / (.85 + max(f, 0.) * .32);
      float b = smoothstep(-.1, .5, f) * (1. - smoothstep(.45, 1.1, k)) * (1. - smoothstep(2., 14., f));
      col += c * vec3(1.05, .98, .78) * b * (n.y > .5 ? 1. : max(0., dot(n.xz, -uHead.zw))) * (1. - smoothstep(1., 2.2, vW.y));
    }
  }
  col = mix(col, c, glow);
  if (m == 27) col = c * mix(vec3(1.), vec3(.96, .92, .95), uNight) * (.92 + .08 * lit);   /* faces stay readable in any light */
  float far = smoothstep(uHaze.x, uHaze.y, distance(vW, uEye)); if (uHaze.y > 0.) col = mix(col, uSky, m == 15 ? 0. : far * (uHaze.y < 60. && m != 26 ? 1. : .8));
  /* fog lights up where a lamp shines into it: uFogA ahead of the headlights, uFogB around the red rear fog light. w is how much */
  if (uFogA.w > 0.){ float d = ray(uFogA.xyz), a = distance(uFogA.xyz, uEye); col = mix(col, vec3(.98, .95, .84), uFogA.w * exp(-d * d * .55) * smoothstep(a - 2.5, a + 1., distance(vW, uEye))); }
  if (uFogB.w > 0. && m != 26){ float d = ray(uFogB.xyz); col = mix(col, vec3(1., .20, .14), uFogB.w * exp(-d * d * 7.)); }
  o = vec4(col, 1.);
}`;
var DVS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 uM, uSun; void main(){ gl_Position = uSun * uM * vec4(aP, 1.); }`;
var DFS = `#version 300 es
precision mediump float; void main(){}`;

function Renderer(canvas){
  var gl = canvas.getContext("webgl2", {antialias:true, alpha:false, powerPreference:"high-performance", preserveDrawingBuffer:false});
  if (!gl) return null;
  function prog(v, f){
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(x){ var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++){ var a = gl.getActiveUniform(p, i), k = a.name.replace("[0]", ""); u[k] = gl.getUniformLocation(p, a.name); }
    return {p:p, u:u};
  }
  var main = prog(VS, FS), dep = prog(DVS, DFS), SIZE = 2048;
  var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SIZE, SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
   [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function(x){ gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
  var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.DEPTH_TEST);

  function upload(mesh){
    var n = mesh.p.length / 6, buf = new ArrayBuffer(n * 20), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf);
    for (var i = 0; i < n; i++){
      f[i * 5] = mesh.p[i * 6]; f[i * 5 + 1] = mesh.p[i * 6 + 1]; f[i * 5 + 2] = mesh.p[i * 6 + 2];
      for (var k = 0; k < 3; k++) b[i * 20 + 12 + k] = Math.round(mesh.p[i * 6 + 3 + k] * 127);
      for (k = 0; k < 4; k++) u[i * 20 + 16 + k] = mesh.c[i * 4 + k];
    }
    var vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    gl.bindVertexArray(null);
    mesh.p = mesh.c = null;
    return {vao:vao, n:n};
  }
  var I = ident(), WHITE = [1, 1, 1], ZERO = new Float32Array(9), triangles = 0;
  /* list: [{g:uploaded mesh, m:matrix, tint:[r,g,b], sig:Float32Array(9), flat:no shadow}] */
  function draw(list, vp, env){
    var L = env.dir, c = env.focus, h = env.span, u;
    /* the sun looks straight along its direction at the part of the town we see */
    var zc = norm(L), xc = norm(cross([0, 1, .001], zc)), yc = cross(zc, xc), D = 90, t = h * 2 / SIZE;
    var fx = Math.round(dot(c, xc) / t) * t, fy = Math.round(dot(c, yc) / t) * t;   /* whole texels, so shadow edges do not crawl */
    var sun = [xc[0]/h, yc[0]/h, -zc[0]/D, 0, xc[1]/h, yc[1]/h, -zc[1]/D, 0, xc[2]/h, yc[2]/h, -zc[2]/D, 0, -fx/h, -fy/h, dot(c, zc)/D, 1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SIZE, SIZE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    gl.useProgram(dep.p); gl.uniformMatrix4fv(dep.u.uSun, false, sun); triangles = 0;
    list.forEach(function(d){ if (d.flat) return; gl.uniformMatrix4fv(dep.u.uM, false, d.m || I); gl.bindVertexArray(d.g.vao); gl.drawArrays(gl.TRIANGLES, 0, d.g.n); triangles += d.g.n / 3; });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(env.sky[0], env.sky[1], env.sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(main.p); u = main.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uShadow, 0);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uSun, false, sun);
    gl.uniform3fv(u.uDir, zc); gl.uniform3fv(u.uShade, env.shade); gl.uniform3fv(u.uLight, env.light); gl.uniform3fv(u.uSky, env.sky); gl.uniform3fv(u.uEye, env.eye);
    gl.uniform1f(u.uNight, env.night ? 1 : 0); gl.uniform1f(u.uT, env.t); gl.uniform1f(u.uTexel, 1 / SIZE); gl.uniform2fv(u.uHaze, env.haze);
    var lamps = env.night ? env.lamps.slice(0, 10) : [], arr = new Float32Array(40), tone = new Float32Array(30); lamps.forEach(function(l, i){ arr.set(l.slice(0, 4), i * 4); tone.set(l[4] || env.lampC, i * 3); });
    gl.uniform4fv(u.uLamp, arr); gl.uniform3fv(u.uLampK, tone); gl.uniform1i(u.uLamps, lamps.length); gl.uniform4fv(u.uHead, env.head || [0, 0, 0, 0]); gl.uniform4fv(u.uFogA, env.fogA || [0, 0, 0, 0]); gl.uniform4fv(u.uFogB, env.fogB || [0, 0, 0, 0]);
    list.forEach(function(d){
      gl.uniformMatrix4fv(u.uM, false, d.m || I); gl.uniform3fv(u.uTint, d.tint || WHITE); gl.uniform1fv(u.uSig, d.sig || ZERO);
      gl.bindVertexArray(d.g.vao); gl.drawArrays(gl.TRIANGLES, 0, d.g.n); triangles += d.g.n / 3;
    });
    gl.bindVertexArray(null);
  }
  return {upload:upload, draw:draw, gl:gl, triangles:function(){ return triangles; }};
}

window.TownGL = {Mesh:Mesh, Renderer:Renderer, MAT:MAT, rgb:rgb, shade:shade, random:random, lerp:lerp,
  m4:{ident:ident, mul:mul, move:move, scale:scale, turn:turn, pitch:pitch, roll:roll, put:put, sub:sub, dot:dot, cross:cross, norm:norm}};
})();
