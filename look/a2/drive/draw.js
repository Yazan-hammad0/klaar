/* Draws the drive: a street whose light was worked out in advance, with a car, a cyclist and a tram that are lit live.
   Our own small WebGL2 renderer, no library. Metres: x right, y ahead, z up. What the files hold: ../../studio/bake.py */
(function(){
"use strict";
var MAXBLOB = 6;

var COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform vec3 eye, sunDir, sun, hazeCol, tintLo, tintHi; uniform vec3 par; /* exposure, haze reach, haze amount */
uniform vec2 screen; uniform float night, top; uniform mat4 shadowM; uniform sampler2D ground, mats, sky; uniform sampler2DArray skins, mirror; uniform sampler2DShadow shade;
uniform float groundK, shadowOn; uniform vec4 blob[${MAXBLOB}]; uniform vec4 blob2[${MAXBLOB}]; uniform vec4 beam[2];
uniform vec3 cube[6]; uniform vec4 bulbs[8];
vec4 mat(int m, int k){ return texelFetch(mats, ivec2(k, m), 0); }
vec3 dec(vec3 c, float k){ return c * c * k; }
vec3 film(vec3 x){ x = max(x * .6, 0.); return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 finish(vec3 c, float d){
  float f = (1. - exp(-max(d - 14., 0.) / par.y)); c = mix(c, hazeCol * par.z, f) * par.x;
  vec2 q = gl_FragCoord.xy / screen - .5; c *= 1. - .32 * pow(clamp(length(q * vec2(1., 1.1)) - .30, 0., 1.), 1.3);
  c = film(c); c = pow(c, vec3(1. / 2.2)); float l = dot(c, vec3(1. / 3.)); return c * mix(tintLo, tintHi, l);
}
vec2 ball(vec3 d){ return vec2(atan(d.x, d.y) / 6.2831853, acos(clamp(d.z, -1., 1.)) / 3.14159265); }
vec3 skyAt(vec3 d){ vec2 u = ball(d); u.y = min(u.y * 1024. / 560., .998); return dec(textureLod(sky, u, 0.).rgb, top); }
vec3 mirrorAt(vec3 d, vec2 p, float r){
  float i = p.x < 9. ? clamp((p.y + 90.) / 10., 0., 8.8) : 10. + clamp((p.x - 12.) / 10., 0., 20.); float a = floor(i); vec2 u = ball(d); float l = r * 5.;
  vec3 A = textureLod(mirror, vec3(u, a), l).rgb, B = textureLod(mirror, vec3(u, min(a + 1., 30.)), l).rgb; return dec(mix(A, B, i - a), top);
}
vec3 lightAt(vec2 p){ vec2 u;
  if (p.x > 14.) { if (p.y > 24. && p.x > 138. && p.x < 162.) u = vec2(1700. + clamp((p.y - 24.) / .15, .5, 439.5), 360. + clamp((p.x - 138.) / .15, .5, 159.5)); else u = vec2(clamp((p.x - 14.) / .1, .5, 2219.5), clamp((p.y + 12.) / .1, .5, 359.5)); }
  else u = vec2(clamp((p.y + 100.) / .1, .5, 1699.5), 360. + clamp((p.x + 16.) / .1, .5, 299.5));
  return dec(textureLod(ground, u / vec2(2220., 660.), 0.).rgb, groundK); }
float inSun(vec3 w){ if (sun.r <= 0.) return 0.; vec2 p = w.xy - sunDir.xy / sunDir.z * max(w.z - .13, 0.); vec3 e = lightAt(p); return smoothstep(.25, .8, (e.r - .16) / (sun.r * sunDir.z)); }
float castAt(vec3 w){ if (shadowOn < .5) return 1.; vec4 q = shadowM * vec4(w, 1.); vec3 p = q.xyz * .5 + .5; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) return 1.; float s = 0., k = 1. / float(textureSize(shade, 0).x);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(shade, vec3(p.xy + vec2(i, j) * k * 1.3, p.z - .0022)); return s / 9.; }
float under(vec2 p){ float a = 1.; for (int i = 0; i < ${MAXBLOB}; i++) { vec4 b = blob[i]; if (b.w <= 0.) continue; vec2 d = p - b.xy, h = vec2(sin(b.z), cos(b.z)); vec2 q = abs(vec2(d.x * h.y - d.y * h.x, dot(d, h))) - vec2(blob2[i].x, b.w); float s = length(max(q, 0.)) + min(max(q.x, q.y), 0.); a *= 1. - blob2[i].y * exp(-max(s + .10, 0.) * 3.2); } return a; }
vec3 lamps(vec3 w, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { vec4 b = beam[i]; if (b.w <= 0.) continue; vec2 h = vec2(sin(b.z), cos(b.z)), d = w.xy - b.xy; float f = dot(d, h), s = abs(d.x * h.y - d.y * h.x); if (f < .2) continue; float k = smoothstep(.62, .1, s / (f + 1.2)) * smoothstep(0., 2.5, f) / (1. + f * f * .018) * b.w; c += vec3(1., .88, .70) * k * (n.z > .5 ? 1. : .5); } return c; }
vec3 cubeAt(vec3 n){ vec3 q = n * n; return q.x * cube[n.x > 0. ? 0 : 1] + q.y * cube[n.y > 0. ? 2 : 3] + q.z * cube[n.z > 0. ? 4 : 5]; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 live(vec3 w, vec3 n){ vec3 e = cubeAt(n) + sun * max(dot(n, sunDir), 0.) * castAt(w + n * .03); if (night > .5) for (int i = 0; i < 8; i++) { vec3 d = bulbs[i].xyz - w; float r = dot(d, d); d = normalize(d); e += vec3(1., .72, .42) * bulbs[i].w * max(dot(n, d), 0.) * smoothstep(.3, .75, d.z) / r; } return e; }
`;

var V_STREET = `#version 300 es
precision highp float; in vec3 pos; in vec2 uv; in vec3 lit; in float m; uniform mat4 vp; uniform vec3 lo, span; uniform float litK; out vec3 w, e; out vec2 t; flat out int id;
void main(){ w = lo + pos * span; e = lit * lit * litK; t = uv / 128.; id = int(m + .5); gl_Position = vp * vec4(w, 1.); }`;

var F_STREET = COMMON + `in vec3 w, e; in vec2 t; flat in int id; out vec4 o;
void main(){
  if (w.z > 2.4 && distance(w, eye) < 7.5) discard;                 /* a branch right in front of the camera would hide the road */
  vec4 a = mat(id, 0), b = mat(id, 1), c = mat(id, 2), f = mat(id, 3); vec3 view = w - eye; float d = length(view); view /= d;
  vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (dot(n, view) > 0.) n = -n;
  vec3 col = a.rgb; float rough = a.w; int layer = int(b.z + (b.z < 0. ? -.5 : .5)); bool flat_ = f.w > .5;
  vec3 E;
#ifdef LIVE
  E = live(w, n);
#else
  E = e;
  if (flat_) { E = lightAt(w.xy); if (shadowOn > .5) { float s = castAt(vec3(w.xy, w.z)); E -= sun * sunDir.z * (1. - s) * inSun(vec3(w.xy, .13)); E = max(E, vec3(.01)); } }
  else if (shadowOn > .5) E *= mix(.45, 1., castAt(w + n * .05));
#endif
  if (flat_) E *= under(w.xy);
  E += lamps(w, n);
  if (layer >= 0) { vec3 s = texture(skins, vec3(t / 1., float(layer))).rgb; col *= s; }
  vec3 own = vec3(b.w, c.xy); float kind = f.z;
  if (kind > .5 && kind < 1.5) {                       /* a far front: the windows are drawn here */
    vec2 q = fract(t), i = floor(t), g = fwidth(t) * .75 + .004; vec2 h = vec2(c.z, c.w) * .5, mid = vec2(.5, f.x + c.w * .5);
    vec2 s = smoothstep(h + g, h - g, abs(q - mid)); float win = s.x * s.y; float blur = clamp(max(g.x, g.y) * 2.2 - .5, 0., 1.); win = mix(win, c.z * c.w, blur); float on = mix(step(hash(i), f.y), f.y, blur);
    vec3 r = reflect(view, n); vec3 glass = skyAt(vec3(r.xy, abs(r.z) + .05)) * .16 * (.4 + E / (E + .3)) + vec3(.004); col = mix(a.rgb * E, mix(glass, own * (.6 + .5 * hash(i + 7.)), on), win); o = vec4(finish(col, d), 1.); return;
  }
  if (flat_ && night > .5 && layer < 5) rough = min(rough, .16);          /* rain on the street */
  vec3 L = col * E;
  if (kind > 1.5) {                                    /* a lit room behind the window */
    vec2 i = floor(t / vec2(1.1, 3.)); float back = .55 + .45 * smoothstep(0., 2.6, fract(t.y / 3.) * 3.); float thing = step(.55, hash(i + 3.)) * step(fract(t.y / 3.), .25 + .35 * hash(i)); own *= back * (1. - .55 * thing); }
  if (rough < .32) {                      /* glass, and a wet street */
    vec3 k = n; if (flat_) { vec2 z = vec2(texture(skins, vec3(w.xy / 3.1, 0.)).g, texture(skins, vec3(w.yx / 2.3, 0.)).g) - .06; k = normalize(vec3(z * .35, 1.)); }
    vec3 r = reflect(view, k); r.z = abs(r.z) + (flat_ ? .02 : 0.); float fr = .04 + .96 * pow(1. - max(dot(-view, k), 0.), 5.); L = L * (1. - fr) + mirrorAt(r, w.xy, flat_ ? rough * 2.2 : .05) * fr * (flat_ ? under(w.xy) * (1. - .62 * night) : 1.);
  }
  o = vec4(finish(L + own, d), 1.);
}`;

var V_LIVE = `#version 300 es
precision highp float; in vec3 pos; in vec3 nor; in float m; uniform mat4 vp, model; uniform float size; out vec3 w, n, p; flat out int id;
void main(){ p = pos * size; w = (model * vec4(p, 1.)).xyz; n = mat3(model) * nor; id = int(m + .5); gl_Position = vp * vec4(w, 1.); }`;

var F_LIVE = COMMON + `in vec3 w, n, p; flat in int id; out vec4 o; uniform vec3 coat; uniform vec4 lampOn; uniform ivec4 lampId; uniform int coatId;
void main(){
  vec4 a = mat(id, 0), b = mat(id, 1), c = mat(id, 2); vec3 view = w - eye; float d = length(view); view /= d; vec3 N = normalize(n); if (dot(N, view) > .15) N = -N;
  vec3 col = id == coatId ? coat : a.rgb; float rough = a.w, metal = b.x; int layer = int(b.z + (b.z < 0. ? -.5 : .5)); if (layer == 7) col = texture(skins, vec3((p.x / 1.06 + .26) / .52, (p.z / .97 - .657) / .11, 7.)).rgb;
  float s = max(dot(N, sunDir), 0.); float lit = s > 0. && sun.r > 0. ? castAt(w + N * .05) : 1.;
#ifndef LIVE
  if (sun.r > 0.) lit *= inSun(w);
#endif
  vec3 E = cubeAt(N) * mix(.35, 1., clamp(w.z * 1.6 + N.z * .4, 0., 1.)) + sun * s * lit; if (night > .5) E += vec3(.02);
  vec3 L = col * E * (1. - metal); vec3 r = reflect(view, N); float f5 = pow(1. - max(dot(-view, N), 0.), 5.); vec3 F0 = mix(vec3(.04), col, metal);
  L += mirrorAt(r, w.xy, rough) * (F0 + (1. - F0) * f5 * (1. - rough)) * mix(.4, 1., clamp(w.z * 2., 0., 1.)); if (b.y > .1) { L *= 1. - .04 - .5 * f5; L += mirrorAt(r, w.xy, .04) * (.045 + .9 * f5) * b.y; L += sun * 20. * pow(max(dot(r, sunDir), 0.), 900.) * lit; }
  vec3 own = vec3(b.w, c.xy); if (id == lampId.x) own = own * lampOn.x + vec3(0.); else if (id == lampId.y) own *= lampOn.y;
  o = vec4(finish(L + own, d), 1.);
}`;

var V_SHADE = `#version 300 es
precision highp float; in vec3 pos; uniform mat4 vp, model; uniform vec3 lo, span; void main(){ gl_Position = vp * model * vec4(lo + pos * span, 1.); }`;
var F_SHADE = `#version 300 es
precision mediump float; void main(){}`;
var V_SKY = `#version 300 es
in vec2 pos; uniform mat4 inv; out vec3 d; void main(){ vec4 a = inv * vec4(pos, 1., 1.), b = inv * vec4(pos, -1., 1.); d = a.xyz / a.w - b.xyz / b.w; gl_Position = vec4(pos, .99999, 1.); }`;
var F_SKY = COMMON + `in vec3 d; out vec4 o; void main(){ vec3 v = normalize(d); float h = clamp(1. - abs(v.z) / .22, 0., 1.); vec3 c = mix(skyAt(vec3(v.xy, max(v.z, .004))), hazeCol * par.z, .55 * h * h); o = vec4(finish(c, 0.), 1.); }`;
/* glow round lamps, and rain */
var V_DOT = `#version 300 es
precision highp float; in vec4 pos; in vec4 col; uniform mat4 vp; uniform float px; out vec4 c; void main(){ gl_Position = vp * vec4(pos.xyz, 1.); gl_PointSize = clamp(pos.w * px / gl_Position.w, 1., 220.); c = col; }`;
var F_DOT = `#version 300 es
precision mediump float; in vec4 c; out vec4 o; void main(){ float r = length(gl_PointCoord - .5) * 2.; float k = pow(clamp(1. - r, 0., 1.), 2.6); o = vec4(c.rgb * k * c.a, 0.); }`;
var V_RAIN = `#version 300 es
precision highp float; in vec3 pos; uniform float t, aspect; out float a; void main(){ float tail = mod(float(gl_VertexID), 2.), z = pos.z, len = .035 + .07 * z; float y = 1.1 - mod(pos.y + t * (1.3 + 1.5 * z), 2.3); gl_Position = vec4(pos.x * 1.15 - .12 * (y + tail * len), y + tail * len, 0., 1.); a = (.05 + .10 * z) * (1. - tail * .8); }`;
var F_RAIN = `#version 300 es
precision mediump float; in float a; out vec4 o; void main(){ o = vec4(vec3(.72, .76, .85) * a, 0.); }`;

function mul(a, b){ var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
function sub(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b){ return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function lookAt(e, at, up){ var z = norm(sub(e, at)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
function invert(m){ var r = new Float32Array(16), a = []; for (var i = 0; i < 4; i++){ a.push([m[i], m[4 + i], m[8 + i], m[12 + i], +(i == 0), +(i == 1), +(i == 2), +(i == 3)]); }
  for (i = 0; i < 4; i++){ var p = i; for (var j = i; j < 4; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; var t = a[i]; a[i] = a[p]; a[p] = t; var k = a[i][i]; for (j = 0; j < 8; j++) a[i][j] /= k; for (var q = 0; q < 4; q++) if (q != i){ var f = a[q][i]; for (j = 0; j < 8; j++) a[q][j] -= f * a[i][j]; } }
  for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) r[j * 4 + i] = a[i][4 + j]; return r; }
function place(x, y, z, turn){ var c = Math.cos(turn), s = Math.sin(turn); return new Float32Array([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }   /* turn: clockwise seen from above, 0 looks along +y */

/* the files hold differences between neighbours, one byte place at a time: that packs best */
function reader(buf){ var u = new Uint8Array(buf), at = 0; return {
  planes:function(n, per, size, out){ for (var i = 0; i < per; i++){ var v = 0, mask = size == 4 ? 0xffffffff : (1 << (8 * size)) - 1; for (var k = 0; k < n; k++){ var d = 0; for (var b = 0; b < size; b++) d |= u[at + b * n + k] << (8 * b); v = (v + d) & mask; out[k * per + i] = v; } at += n * size; } return out; },
  bytes:function(n){ at += n; return u.subarray(at - n, at); } }; }

window.KlaarDraw = function(canvas, files, opt){
  var gl = canvas.getContext("webgl2", {antialias:true, alpha:false, powerPreference:"high-performance"}); if (!gl) return null;
  opt = opt || {}; var info = files.shared, tri = 0, calls = 0;
  function program(v, f, def){ var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(q){ var s = gl.createShader(q[0]); gl.shaderSource(s, def ? q[1].replace("#version 300 es", "#version 300 es\n#define " + def) : q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    ["pos", "uv", "lit", "m", "nor", "col"].forEach(function(n, i){ gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++){ var a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); } return {p:p, u:u}; }
  var L = opt.live ? "LIVE" : "", P = {street:program(V_STREET, F_STREET, L), live:program(V_LIVE, F_LIVE, L), shade:program(V_SHADE, F_SHADE), sky:program(V_SKY, F_SKY), dot:program(V_DOT, F_DOT), rain:program(V_RAIN, F_RAIN)};
  function buf(d, t){ var b = gl.createBuffer(); t = t || gl.ARRAY_BUFFER; gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }
  function attr(i, n, ty, no){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, ty, no, 0, 0); }

  /* the street */
  var n = info.corners, R = reader(files.street), street = gl.createVertexArray(); gl.bindVertexArray(street);
  buf(R.planes(n, 3, 2, new Uint16Array(n * 3))); attr(0, 3, gl.UNSIGNED_SHORT, true); buf(R.planes(n, 2, 2, new Int16Array(n * 2))); attr(1, 2, gl.SHORT, false); buf(new Uint8Array(R.bytes(n))); attr(3, 1, gl.UNSIGNED_BYTE, false); buf(R.planes(info.index, 1, 4, new Uint32Array(info.index)), gl.ELEMENT_ARRAY_BUFFER);
  var litBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, litBuf); gl.bufferData(gl.ARRAY_BUFFER, n * 3, gl.STATIC_DRAW); attr(2, 3, gl.UNSIGNED_BYTE, true);
  /* cars and people */
  var movers = {}; R = reader(files.live); Object.keys(info.live).forEach(function(k){ var q = info.live[k], va = gl.createVertexArray(); gl.bindVertexArray(va); buf(R.planes(q.v, 3, 2, new Int16Array(q.v * 3))); attr(0, 3, gl.SHORT, true); buf(R.planes(q.v, 3, 1, new Int8Array(q.v * 3))); attr(4, 3, gl.BYTE, true); buf(new Uint8Array(R.bytes(q.v))); attr(3, 1, gl.UNSIGNED_BYTE, false); buf(R.planes(q.i, 1, 4, new Uint32Array(q.i)), gl.ELEMENT_ARRAY_BUFFER); movers[k] = {va:va, n:q.i, s:q.s}; });
  var full = gl.createVertexArray(); gl.bindVertexArray(full); buf(new Float32Array([-1, -1, 3, -1, -1, 3])); attr(0, 2, gl.FLOAT, false);
  var dots = gl.createVertexArray(), dotBuf = gl.createBuffer(); gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, 16);
  var rain = gl.createVertexArray(), rd = [], seed = 7; function rnd(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; } for (var i = 0; i < 420; i++){ var a = [rnd() * 2 - 1, rnd() * 2.3, Math.pow(rnd(), 3)]; rd.push(a[0], a[1], a[2], a[0], a[1], a[2]); } gl.bindVertexArray(rain); buf(new Float32Array(rd)); attr(0, 3, gl.FLOAT, false);

  function texture(unit, target, set){ var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); set(); return t; }
  function smooth(t, mip, wrap){ gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_WRAP_T, wrap == gl.REPEAT && !mip ? gl.CLAMP_TO_EDGE : wrap || gl.CLAMP_TO_EDGE); if (mip) gl.generateMipmap(t); }
  function pixels(img, w, h){ var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d", {willReadFrequently:true}); x.drawImage(img, 0, 0); return new Uint8Array(x.getImageData(0, 0, w, h).data.buffer); }
  var A = gl.TEXTURE_2D_ARRAY, D2 = gl.TEXTURE_2D, any = gl.getExtension("EXT_texture_filter_anisotropic"), held = [];
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  texture(0, A, function(){ gl.texImage3D(A, 0, gl.SRGB8_ALPHA8, 512, 512, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels(files.surfaces, 512, 4096)); smooth(A, true, gl.REPEAT); if (any) gl.texParameterf(A, any.TEXTURE_MAX_ANISOTROPY_EXT, 8); });
  var mood = null, M = null;
  function setMood(f){ held.forEach(function(t){ gl.deleteTexture(t); }); held = []; M = f.numbers; mood = f.mood;
    if (f.light) { var b = new Uint8Array(f.light), o = new Uint8Array(n * 3); for (var c = 0; c < 3; c++){ var v = 0; for (var k = 0; k < n; k++){ v = (v + b[c * n + k]) & 255; o[k * 3 + c] = v; } } gl.bindBuffer(gl.ARRAY_BUFFER, litBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o); }                                /* only for the mix: light worked out in advance */
    held.push(texture(1, D2, function(){ gl.texImage2D(D2, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f.ground || new ImageData(1, 1)); smooth(D2, false); }), texture(2, D2, function(){ gl.texImage2D(D2, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f.sky); smooth(D2, false, gl.REPEAT); }),
      texture(3, A, function(){ gl.texImage3D(A, 0, gl.RGBA8, 128, 64, 31, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels(f.mirror, 128, 1984)); smooth(A, true, gl.CLAMP_TO_EDGE); gl.texParameteri(A, gl.TEXTURE_WRAP_S, gl.REPEAT); }),
      texture(4, D2, function(){ var q = new Float32Array(f.mats.length * 16); f.mats.forEach(function(r, i){ q.set(r, i * 16); }); gl.texImage2D(D2, 0, gl.RGBA32F, 4, f.mats.length, 0, gl.RGBA, gl.FLOAT, q); gl.texParameteri(D2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(D2, gl.TEXTURE_MAG_FILTER, gl.NEAREST); })); }
  var SH = opt.live ? 2048 : 1024, shadeTex = texture(5, D2, function(){ gl.texImage2D(D2, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); smooth(D2, false); gl.texParameteri(D2, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(D2, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, D2, shadeTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.DEPTH_TEST);

  var BULBS = [[5.9, 16.5], [5.9, -29], [5.9, -52], [5.9, -76], [-2.1, -14], [-2.1, 4], [-2.1, -40], [-2.1, -64]]; [24, 50, 76, 102, 128, 172, 198].forEach(function(x){ BULBS.push([x, -3.3]); }); [37, 63, 89, 115, 160, 185].forEach(function(x){ BULBS.push([x, 3.3]); });
  function cubes(x, y){ var i = x < 9 ? Math.max(0, Math.min(8.99, (y + 90) / 10)) : 10 + Math.max(0, Math.min(20, (x - 12) / 10)), a = Math.floor(i), b = Math.min(a + 1, 30), o = new Float32Array(18); for (var k = 0; k < 18; k++) o[k] = M.cubes[a][k / 3 | 0][k % 3] * (1 - i + a) + M.cubes[b][k / 3 | 0][k % 3] * (i - a); return o; }

  /* like an eye: a street in the shade gets a little more light. Measured against the avenue where the drive starts */
  function bright(x, y){ var c = cubes(x, y), s = 0; for (var i = 0; i < 18; i++) s += c[i] / 18; return s; }
  function eyeGain(cam){ return Math.max(.75, Math.min(2.2, Math.pow(bright(1.6, -60) / Math.max(.001, bright(cam.at[0], cam.at[1])), .6))); }

  return {setMood:setMood, gl:gl, stats:function(){ return {triangles:tri, calls:calls}; }, mats:info.mats,
    /* cam: {eye, at, fov (degrees, whole height), shift (part of the height, up)}; things: [{mesh, x, y, z, turn, half, len, coat, brake, blink, beam}] */
    draw:function(cam, things, time){
      var W = canvas.width, H = canvas.height, f = 1 / Math.tan(cam.fov * Math.PI / 360), near = .3, far = 1600; tri = calls = 0;
      var pr = new Float32Array([f * H / W, 0, 0, 0, 0, f, 0, 0, 0, -2 * cam.shift, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]), view = lookAt(cam.eye, cam.at, [0, 0, 1]), vp = mul(pr, view), S = M.sunDir, hasSun = M.sun[0] > .01, sm = null;
      things.forEach(function(q){ q.M = place(q.x, q.y, q.z || 0, q.turn); });
      if (hasSun){
        var c = opt.live ? [cam.at[0], cam.at[1], 0] : [things[0].x, things[0].y, 0], r = opt.live ? 55 : 13, X0 = norm(cross([0, 0, 1], S)), Y0 = cross(S, X0), step = 2 * r / SH, stepY = 2 * (opt.live ? 30 : 8) / SH, da = Math.round(dot(X0, c) / step) * step - dot(X0, c), db = Math.round(dot(Y0, c) / stepY) * stepY - dot(Y0, c); c = [c[0] + X0[0] * da + Y0[0] * db, c[1] + X0[1] * da + Y0[1] * db, Y0[2] * db];   /* whole steps, or the edges of shadows crawl while you drive */
        var V = lookAt([c[0] + S[0] * 90, c[1] + S[1] * 90, c[2] + S[2] * 90], c, [0, 0, 1]), O = new Float32Array([1 / r, 0, 0, 0, 0, 1 / (opt.live ? 30 : 8), 0, 0, 0, 0, -1 / 90, 0, 0, 0, -1, 1]); sm = mul(O, V);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.shade.p); gl.uniformMatrix4fv(P.shade.u.vp, false, sm); var Z = [0, 0, 0];
        things.forEach(function(q){ var m = movers[q.mesh]; gl.uniformMatrix4fv(P.shade.u.model, false, q.M); gl.uniform3fv(P.shade.u.lo, Z); gl.uniform3f(P.shade.u.span, m.s, m.s, m.s); gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); calls++; tri += m.n / 3; });
        if (opt.live){ var b = info.box; gl.uniformMatrix4fv(P.shade.u.model, false, place(0, 0, 0, 0)); gl.uniform3fv(P.shade.u.lo, b[0]); gl.uniform3fv(P.shade.u.span, sub(b[1], b[0])); gl.bindVertexArray(street);
          info.parts.forEach(function(q){                                            /* only what can throw a shadow into this square */
            var x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (var k = 0; k < 8; k++){ var x = k & 1 ? q[5] : q[2], y = k & 2 ? q[6] : q[3], z = k & 4 ? q[7] : q[4], u = sm[0] * x + sm[4] * y + sm[8] * z + sm[12], v = sm[1] * x + sm[5] * y + sm[9] * z + sm[13]; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
            if (x0 > 1 || x1 < -1 || y0 > 1 || y1 < -1) return; gl.drawElements(gl.TRIANGLES, q[1], gl.UNSIGNED_INT, q[0] * 4); calls++; tri += q[1] / 3; }); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT);
      function common(p){ var u = p.u; gl.useProgram(p.p); gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.sunDir, S); gl.uniform1f(u.top, M.top || 6); gl.uniform3fv(u.sun, M.sun); gl.uniform3fv(u.hazeCol, M.haze[0]); gl.uniform3f(u.par, M.ev * eyeGain(cam) * (mood == "night" ? 1.7 : 1), M.haze[1], M.haze[2]); gl.uniform3fv(u.tintLo, M.tint[1]); gl.uniform3fv(u.tintHi, M.tint[0]); gl.uniform2f(u.screen, W, H); gl.uniform1f(u.groundK, M.ground); gl.uniform1f(u.night, mood == "night" ? 1 : 0);
        gl.uniform1i(u.skins, 0); gl.uniform1i(u.ground, 1); gl.uniform1i(u.sky, 2); gl.uniform1i(u.mirror, 3); gl.uniform1i(u.mats, 4); gl.uniform1i(u.shade, 5); gl.uniform1f(u.shadowOn, hasSun ? 1 : 0); if (sm) gl.uniformMatrix4fv(u.shadowM, false, sm);
        var bl = new Float32Array(4 * MAXBLOB), b2 = new Float32Array(4 * MAXBLOB), bm = new Float32Array(8), k = 0; things.forEach(function(q, i){ if (i < MAXBLOB){ bl.set([q.x, q.y, q.turn, q.len], i * 4); b2.set([q.half, q.dark || .8], i * 4); } if (q.beam && k < 2){ bm.set([q.x + Math.sin(q.turn) * q.len, q.y + Math.cos(q.turn) * q.len, q.turn, q.beam], 4 * k++); } }); gl.uniform4fv(u.blob, bl); gl.uniform4fv(u.blob2, b2); gl.uniform4fv(u.beam, bm);
        if (u.bulbs){ var near8 = BULBS.slice().sort(function(a, b){ return Math.hypot(a[0] - cam.at[0], a[1] - cam.at[1]) - Math.hypot(b[0] - cam.at[0], b[1] - cam.at[1]); }).slice(0, 8), z = new Float32Array(32); near8.forEach(function(q, i){ z.set([q[0], q[1], 7.3, 7], i * 4); }); gl.uniform4fv(u.bulbs, z); }
        if (u.cube) gl.uniform3fv(u.cube, cubes(cam.at[0], cam.at[1])); return u; }
      var u = common(P.live); gl.uniformMatrix4fv(u.vp, false, vp); var id = function(s){ return info.mats.indexOf(s); };
      things.forEach(function(q){ var m = movers[q.mesh], isCar = q.mesh == "car"; gl.uniformMatrix4fv(u.model, false, q.M); gl.uniform1f(u.size, m.s); gl.uniform3fv(u.cube, cubes(q.x, q.y)); gl.uniform1i(u.coatId, q.coat ? id(isCar ? "car.paint" : "bike.coat") : -1); gl.uniform3fv(u.coat, q.coat || [0, 0, 0]); gl.uniform4i(u.lampId, id("car.tail"), id("car.blinkR"), 0, 0); gl.uniform4f(u.lampOn, q.brake ? 1.5 : .35, q.blink ? 1 : 0, 0, 0); gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); calls++; tri += m.n / 3; });
      u = common(P.street); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.lo, info.box[0]); gl.uniform3fv(u.span, sub(info.box[1], info.box[0])); gl.uniform1f(u.litK, M.light); gl.bindVertexArray(street);
      info.parts.forEach(function(q){ for (var a = 0; a < 5; a++){ var out = true; for (var c = 0; c < 8 && out; c++){ var x = c & 1 ? q[5] : q[2], y = c & 2 ? q[6] : q[3], z = c & 4 ? q[7] : q[4], cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if ([cx > -cw, cx < cw, cy > -cw, cy < cw, cw > 0][a]) out = false; } if (out) return; } gl.drawElements(gl.TRIANGLES, q[1], gl.UNSIGNED_INT, q[0] * 4); calls++; tri += q[1] / 3; });
      gl.depthFunc(gl.LEQUAL); u = common(P.sky); gl.uniformMatrix4fv(u.inv, false, invert(vp)); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); calls++;
      /* glow */
      var g = [], nt = mood == "night"; if (nt) BULBS.forEach(function(q){ g.push(q[0], q[1], 7.28, 3.2, 1, .80, .52, .5); });
      things.forEach(function(q){ var s = Math.sin(q.turn), c = Math.cos(q.turn); function at(x, y, z, r, col, k){ g.push(q.x + x * c + y * s, q.y - x * s + y * c, z, r, col[0], col[1], col[2], k); }
        if (q.mesh == "car"){ if (q.blink) at(.98, -2.12, .84, 1.3, [1, .55, .08], nt ? .8 : .5); if (nt || q.brake) [-.75, .75].forEach(function(x){ at(x, -2.12, .84, q.brake ? 1.2 : .8, [1, .08, .04], nt ? .7 : .35); }); if (nt) [-.7, .7].forEach(function(x){ at(x, 2.05, .68, 1.6, [1, .92, .78], .6); }); }
        else if (q.mesh == "tram"){ [-.72, .72].forEach(function(x){ at(x, q.front * 12.1, .96, 2.2, [1, .95, .85], nt ? .9 : .5); }); } else if (nt) at(0, -1, .75, .5, [1, .1, .05], .8); });
      if (g.length){ gl.useProgram(P.dot.p); gl.uniformMatrix4fv(P.dot.u.vp, false, vp); gl.uniform1f(P.dot.u.px, f * H / 2); gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, g.length / 8); calls++;
        if (nt && opt.rain !== false){ gl.useProgram(P.rain.p); gl.uniform1f(P.rain.u.t, time); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(rain); gl.drawArrays(gl.LINES, 0, 840); gl.enable(gl.DEPTH_TEST); calls++; } gl.depthMask(true); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null);
    }}; };
window.KlaarDraw.project = null;
})();
