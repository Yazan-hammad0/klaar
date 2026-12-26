/* Draws the drive: the street, the cars and the people, lit by one sun with shadows, the sky and the lamps. Only the mirror pictures are made in advance.
   Our own small WebGL2 renderer, no library. Metres: x right, y ahead, z up. What the files hold: ../../studio/bake.py */
(function(){
"use strict";

var COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform vec3 eye, sunDir, sun, hazeCol, tintLo, tintHi; uniform vec3 par; /* exposure, haze reach, haze amount */
uniform vec2 screen; uniform float night, top; uniform mat4 shadowM; uniform sampler2D mats, sky; uniform sampler2DArray skins, mirror; uniform sampler2DShadow shade;
uniform float shadowOn; uniform vec4 beam[2];
uniform vec3 cube[6]; uniform vec4 bulbs[8];
uniform float lined; uniform vec4 lineA[2]; uniform vec3 lineB[2];              /* a place: two lines of mirror probes. A: where it starts and which way, B: step, count, first probe */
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
  float i = p.x < 9. ? clamp((p.y + 170.) / 20., 0., 8.8) : 10. + clamp((p.x - 12.) / 10., 0., 20.), last = 30.;
  if (lined > .5) { float best = 1e9; for (int k = 0; k < 2; k++) { vec4 L = lineA[k]; vec3 M = lineB[k]; vec2 q = p - L.xy; float s = dot(q, L.zw), c = clamp(s, 0., (M.y - 1.) * M.x), far = abs(q.x * L.w - q.y * L.z) + abs(s - c); if (far < best) { best = far; i = M.z + c / M.x; last = M.z + M.y - 1.; } } }
  float a = floor(i); vec2 u = ball(d); float l = r * 5.;
  vec3 A = textureLod(mirror, vec3(u, a), l).rgb, B = textureLod(mirror, vec3(u, min(a + 1., last)), l).rgb; return dec(mix(A, B, i - a), top);
}
float castAt(vec3 w){ if (shadowOn < .5) return 1.; vec4 q = shadowM * vec4(w, 1.); vec3 p = q.xyz * .5 + .5; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) return 1.; float s = 0., k = 1. / float(textureSize(shade, 0).x);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(shade, vec3(p.xy + vec2(i, j) * k * 1.3, p.z - .0022)); return s / 9.; }
vec3 lamps(vec3 w, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { vec4 b = beam[i]; if (b.w <= 0.) continue; vec2 h = vec2(sin(b.z), cos(b.z)), d = w.xy - b.xy; float f = dot(d, h), s = abs(d.x * h.y - d.y * h.x); if (f < .2) continue; float k = smoothstep(.62, .1, s / (f + 1.2)) * smoothstep(0., 2.5, f) / (1. + f * f * .018) * b.w; c += vec3(1., .88, .70) * k * (n.z > .5 ? 1. : .5); } return c; }
vec3 cubeAt(vec3 n){ vec3 q = n * n; return q.x * cube[n.x > 0. ? 0 : 1] + q.y * cube[n.y > 0. ? 2 : 3] + q.z * cube[n.z > 0. ? 4 : 5]; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 live(vec3 w, vec3 n){ vec3 e = cubeAt(n) + sun * max(dot(n, sunDir), 0.) * castAt(w + n * .03); if (night > .5) for (int i = 0; i < 8; i++) { vec3 d = bulbs[i].xyz - w; float r = dot(d, d); d = normalize(d); e += vec3(1., .72, .42) * bulbs[i].w * max(dot(n, d), 0.) * smoothstep(.3, .75, d.z) / r; } return e; }
`;

var V_STREET = `#version 300 es
precision highp float; in vec3 pos; in vec2 uv; in float m; uniform mat4 vp; uniform vec3 lo, span; out vec3 w; out vec2 t; flat out int id;
void main(){ w = lo + pos * span; t = uv / 128.; id = int(m + .5); gl_Position = vp * vec4(w, 1.); }`;

var F_STREET = COMMON + `in vec3 w; in vec2 t; flat in int id; out vec4 o;
void main(){
  vec4 a = mat(id, 0), b = mat(id, 1), c = mat(id, 2), f = mat(id, 3); vec3 view = w - eye; float d = length(view); view /= d;
  vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (dot(n, view) > 0.) n = -n;
  vec3 col = a.rgb; float rough = a.w; int layer = int(b.z + (b.z < 0. ? -.5 : .5)); bool flat_ = f.w > .5;
  vec3 E = live(w, n);
  E += lamps(w, n);
  if (layer >= 0) { vec3 s = texture(skins, vec3(t / 1., float(layer))).rgb; col *= s; }
  vec3 own = vec3(b.w, c.xy); float kind = f.z;
  if (kind > .5 && kind < 1.5) {                       /* a far front: the windows are drawn here */
    vec2 q = fract(t), i = floor(t), g = fwidth(t) * .75 + .004; vec2 h = vec2(c.z, c.w) * .5, mid = vec2(.5, f.x + c.w * .5);
    vec2 s = smoothstep(h + g, h - g, abs(q - mid)); float win = s.x * s.y; float blur = clamp(max(g.x, g.y) * 2.2 - .5, 0., 1.); win = mix(win, c.z * c.w, blur); float on = mix(step(hash(i), f.y), f.y, blur);
    vec3 r = reflect(view, n); vec3 glass = skyAt(vec3(r.xy, abs(r.z) + .05)) * .16 * (.4 + E / (E + .3)) + vec3(.004); col = mix(a.rgb * E, mix(glass, own * (.6 + .5 * hash(i + 7.)), on), win); o = vec4(finish(col, d), 1.); return;
  }
  if (flat_ && night > .5 && layer != 6) rough = min(rough, .16);          /* rain on the street */
  vec3 L = col * E;
  if (kind > 1.5) {                                    /* a lit room behind the window */
    vec2 i = floor(t / vec2(1.1, 3.)); float back = .55 + .45 * smoothstep(0., 2.6, fract(t.y / 3.) * 3.); float thing = step(.55, hash(i + 3.)) * step(fract(t.y / 3.), .25 + .35 * hash(i)); own *= back * (1. - .55 * thing); }
  if (rough < .32) {                      /* glass, and a wet street */
    vec3 k = n; if (flat_) { vec2 z = vec2(texture(skins, vec3(w.xy / 3.1, 0.)).g, texture(skins, vec3(w.yx / 2.3, 0.)).g) - .06; k = normalize(vec3(z * .35, 1.)); }
    vec3 r = reflect(view, k); r.z = abs(r.z) + (flat_ ? .02 : 0.); float fr = .04 + .96 * pow(1. - max(dot(-view, k), 0.), 5.); L = L * (1. - fr) + mirrorAt(r, w.xy, flat_ ? rough * 2.2 : .05) * fr * (flat_ ? 1. - .62 * night : 1.);
  }
  o = vec4(finish(L + own, d), 1.);
}`;

/* Everything that moves or stands there many times: one shape, drawn at many places at once. a: place and turn. b: colour and height. c: brake light, indicator, steps, length. e: the light at that place */
/* People share their shapes. folk: 1 a person or a cyclist, 2 a dog. Then c.x is the look (skin + 8 hair + 64 trousers, below zero: as made) and c.y says which extras, as bits:
   1 headscarf, 2 long hair, 4 long coat, 8 backpack, 16 beard, 32 beanie, 64 bun, 128 child, 256 older, 512 cargo bike, 1024 hands forward. kin: skin, hair, trousers, shoes. ids.x: coat */
var KIN = `uniform int folk; uniform int part[7]; uniform ivec4 ids, kin;`;
var MANY = KIN + `layout(location=3) in float m; layout(location=6) in vec4 a; layout(location=7) in vec4 b; layout(location=8) in vec4 c; uniform float size, wide;
vec3 body(vec3 p){
  int k = int(m + .5), x = 0, bits = folk == 1 ? int(max(c.y, 0.) + .5) : 0; for (int i = 0; i < 7; i++) if (k == part[i]) x = 1 << i;
  if (x > 0 && (bits & x) == 0 || folk == 1 && k == kin.y && (bits & 1) != 0) return vec3(0.);                 /* not this person's: folded away to nothing */
  if (folk == 2 && c.z != 0. && p.z < .26) p.y += sin(c.z + (p.x * p.y > 0. ? 0. : 3.14159)) * .07 * (1. - p.z / .26);
  if ((bits & 512) != 0 && x == 0 && p.y > .235 && p.z < .74 && k != kin.z && k != kin.w && k != ids.x) p = vec3(0., .235, .45);       /* no ordinary front wheel on a cargo bike */
  if (folk != 2 && c.z != 0. && p.z < 1.42) { float leg = clamp(.93 - p.z, 0., .93) * ((bits & 256) != 0 ? .65 : 1.);
    if (x == 4) { float q = clamp(p.x / .11, -1., 1.), go = sin(c.z) * leg * .36; p.y += mix(sign(p.y) * abs(go), go * sign(q), abs(q)); }       /* a long coat stays round both legs */
    else if (x == 0) { float arm = k == kin.z ? 0. : smoothstep(.160, .182, abs(p.x)) * step(.78, p.z), s = clamp(p.x / .045, -1., 1.) * sin(c.z), by = leg * .43 * (1. - arm); p.y += s * (by - ((bits & 1024) != 0 ? 0. : arm * (1.42 - p.z) * .42)); p.z += max(0., -s * cos(c.z)) * leg * .1 * (1. - arm); } }
  if ((bits & 1024) != 0 && x == 0 && k != kin.z && p.z > .78 && p.z < 1.42) p.y += (1.42 - p.z) * .55 * smoothstep(.160, .182, abs(p.x));
  if ((bits & 128) != 0) p = mix(p, vec3(0., 0., 1.47) + (p - vec3(0., 0., 1.47)) * 1.24, smoothstep(1.43, 1.51, p.z));
  if ((bits & 256) != 0 && p.z > .95) p.y += .26 * (p.z - .95) * (p.z - .95);
  p.xy *= vec2(wide > .5 ? c.w : 1., c.w); p.z *= b.w; return p; }
vec3 spin(vec3 v){ float k = cos(a.w), s = sin(a.w); return vec3(k * v.x + s * v.y, -s * v.x + k * v.y, v.z); }`;
var V_LIVE = `#version 300 es
precision highp float; in vec3 pos; in vec3 nor; ${MANY} layout(location=9) in vec3 e0; layout(location=10) in vec3 e1; layout(location=11) in vec3 e2; layout(location=12) in vec3 e3; layout(location=13) in vec3 e4; layout(location=14) in vec3 e5; uniform mat4 vp; out vec3 w, n, p, amb; flat out vec3 tint; flat out vec2 on; flat out int id; uniform vec3 eye; flat out float away;
void main(){ away = distance(a.xy, eye.xy); p = body(pos * size); w = a.xyz + spin(p); n = spin(nor); vec3 q = n * n; amb = q.x * (n.x > 0. ? e0 : e1) + q.y * (n.y > 0. ? e2 : e3) + q.z * (n.z > 0. ? e4 : e5); tint = b.rgb; on = c.xy; id = int(m + .5); gl_Position = vp * vec4(w, 1.); }`;

var F_LIVE = COMMON + `in vec3 w, n, p, amb; flat in vec3 tint; flat in vec2 on; flat in int id; flat in float away; out vec4 o; uniform int leaf; ` + KIN + ` /* ids: paint or coat, tail lamp, indicator */
const vec3 SKIN[6] = vec3[6](vec3(.84,.66,.55), vec3(.78,.58,.45), vec3(.70,.50,.37), vec3(.60,.41,.29), vec3(.47,.31,.22), vec3(.34,.22,.16));
const vec3 HAIR[6] = vec3[6](vec3(.09,.08,.07), vec3(.19,.13,.10), vec3(.34,.23,.15), vec3(.66,.53,.34), vec3(.55,.53,.51), vec3(.42,.21,.12));
const vec3 LEGS[6] = vec3[6](vec3(.19,.25,.35), vec3(.11,.12,.14), vec3(.33,.34,.36), vec3(.60,.54,.43), vec3(.32,.33,.23), vec3(.35,.16,.17));
const vec3 CLOTH[6] = vec3[6](vec3(.19,.37,.39), vec3(.47,.22,.30), vec3(.74,.69,.61), vec3(.18,.24,.36), vec3(.40,.46,.30), vec3(.63,.37,.25));
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float lump(vec3 q){ vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); vec2 k = i.xy + i.z * vec2(37., 17.), l = k + vec2(37., 17.); return mix(mix(mix(hash(k), hash(k + vec2(1., 0.)), f.x), mix(hash(k + vec2(0., 1.)), hash(k + 1.), f.x), f.y), mix(mix(hash(l), hash(l + vec2(1., 0.)), f.x), mix(hash(l + vec2(0., 1.)), hash(l + 1.), f.x), f.y), f.z); }
void main(){
  vec4 a = mat(id, 0), b = mat(id, 1), c = mat(id, 2); vec3 view = w - eye; float d = length(view); view /= d; vec3 N = normalize(n); if (dot(N, view) > .15) N = -N; float kind = mat(id, 3).z;
  if ((kind > 4.5 || id == leaf) && fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))) > smoothstep(6.5, 10., away)) discard;                 /* a tree right beside the camera would hide the road: it fades out as a whole, its loose leaves too */
  vec3 col = id == ids.x && tint.r >= 0. ? tint : a.rgb;
  if (folk > 0 && id == part[2] && tint.r >= 0.) col = tint * .62;
  if (folk > 0 && on.x > -.5) { int L = int(on.x + .5), skin = L & 7, hair = (L >> 3) & 7, legs = (L >> 6) & 7;
    if (id == kin.x) col = lin(SKIN[skin]); else if (id == kin.y || id == part[1] || id == part[6]) col = lin(HAIR[hair]); else if (id == part[4]) col = lin(mix(HAIR[hair], SKIN[skin], .2)); else if (id == kin.z) col = lin(LEGS[legs]);
    else if (id == part[0] || id == part[5]) col = lin(CLOTH[(hair + skin) % 6]); else if (id == part[3]) col = lin(CLOTH[(legs + 3) % 6]) * .55; }
  if (kind > 4.5) { float k = lump(p * vec3(9., 9., 4.5)) + .35 * lump(p * vec3(23., 23., 11.)); col = mix(vec3(.13, .115, .075), vec3(.46, .42, .29), smoothstep(.62, .74, k)); col = mix(col, vec3(.24, .21, .14), smoothstep(.30, .24, k)); }          /* a plane tree drops its bark in patches */
  float rough = a.w, metal = b.x; int layer = int(b.z + (b.z < 0. ? -.5 : .5)); if (layer == 7) col = texture(skins, vec3((p.x / 1.06 + .26) / .52, (p.z / .97 - .657) / .11, 7.)).rgb;
  float s = max(dot(N, sunDir), 0.); float lit = s > 0. && sun.r > 0. ? castAt(w + N * .05) : 1.;
  vec3 E = amb * mix(.35, 1., clamp(w.z * 1.6 + N.z * .4, 0., 1.)) + sun * s * lit; if (night > .5) E += vec3(.02);
  vec3 L = col * E * (1. - metal); vec3 r = reflect(view, N); float f5 = pow(1. - max(dot(-view, N), 0.), 5.); vec3 F0 = mix(vec3(.04), col, metal);
  if (rough < .85) L += mirrorAt(r, w.xy, rough) * (F0 + (1. - F0) * f5 * (1. - rough)) * mix(.4, 1., clamp(w.z * 2., 0., 1.)); if (b.y > .1) { L *= 1. - .04 - .5 * f5; L += mirrorAt(r, w.xy, .04) * (.045 + .9 * f5) * b.y; L += sun * 20. * pow(max(dot(r, sunDir), 0.), 900.) * lit; }
  vec3 own = vec3(b.w, c.xy); if (id == ids.y) own *= on.x; else if (id == ids.z) own *= max(on.y, 0.); else if (id == ids.w) own *= max(-on.y, 0.);
  if (kind > 3.5 && kind < 4.5) {                             /* the tram's windows: a lit inside with seats and a few people */
    float i = floor(p.y / .82), h = hash(vec2(i, 3.)), y = fract(p.y / .82) - .5, seat = step(p.z, 1.42) * step(abs(y), .36), head = step(length(vec2(y * .82 + .1 - h * .2, (p.z - 1.62) * .85)), .13), body = step(p.z, 1.52) * step(abs(y * .82 + .1 - h * .2), .2); own *= mix(1.25, .7, smoothstep(2.5, 1.2, p.z)) * (1. - .55 * seat) * (1. - .7 * max(head, body) * step(.5, h)); }
  o = vec4(finish(L + own, d), 1.);
}`;

var V_SHADE = `#version 300 es
precision highp float; in vec3 pos; uniform mat4 vp; uniform vec3 lo, span; void main(){ gl_Position = vp * vec4(lo + pos * span, 1.); }`;
var V_SHADES = `#version 300 es
precision highp float; in vec3 pos; ${MANY} uniform mat4 vp; void main(){ gl_Position = vp * vec4(a.xyz + spin(body(pos * size)), 1.); }`;
var F_SHADE = `#version 300 es
precision mediump float; void main(){}`;
var V_SKY = `#version 300 es
in vec2 pos; uniform mat4 inv; out vec3 d; void main(){ vec4 a = inv * vec4(pos, 1., 1.), b = inv * vec4(pos, -1., 1.); d = a.xyz / a.w - b.xyz / b.w; gl_Position = vec4(pos, .99999, 1.); }`;
var F_SKY = COMMON + `in vec3 d; out vec4 o; void main(){ vec3 v = normalize(d); float h = clamp(1. - abs(v.z) / .22, 0., 1.); vec3 c = mix(skyAt(vec3(v.xy, max(v.z, .004))), hazeCol * par.z, .55 * h * h); o = vec4(finish(c, 0.), 1.); }`;
/* what lies on the ground under and before things: the dark under a car, the light from a shop window. It multiplies what is there. a: place and turn, b: half width, half length, how dark (or how light, below zero) */
var V_BLOT = `#version 300 es
precision highp float; in vec2 pos; layout(location=6) in vec4 a; layout(location=7) in vec4 b; uniform mat4 vp; out vec2 q; flat out vec3 k; out float far;
void main(){ float grow = b.z > 0. ? 1. : 1.6; q = pos * (b.xy + grow); k = b.xyz; float c = cos(a.w), s = sin(a.w); vec4 g = vp * vec4(a.x + c * q.x + s * q.y, a.y - s * q.x + c * q.y, a.z, 1.); far = smoothstep(90., 55., g.w); gl_Position = g; }`;
var F_BLOT = `#version 300 es
precision mediump float; in vec2 q; flat in vec3 k; in float far; out vec4 o;
void main(){ vec2 e = abs(q) - k.xy; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
  if (k.z > 0.) o = vec4(vec3(.5 * pow(1. - k.z * far * exp(-max(d + .10, 0.) * 3.2) * smoothstep(1., .6, d), .45)), 1.); else { float g = far * -k.z * smoothstep(1.6, -.4, d); o = vec4(.5 + .5 * g * vec3(1., .74, .42), 1.); } }`;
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

/* the files hold differences between neighbours, one byte place at a time: that packs best */
function reader(buf){ var u = new Uint8Array(buf), at = 0; return {
  planes:function(n, per, size, out){ for (var i = 0; i < per; i++){ var v = 0, mask = size == 4 ? 0xffffffff : (1 << (8 * size)) - 1; for (var k = 0; k < n; k++){ var d = 0; for (var b = 0; b < size; b++) d |= u[at + b * n + k] << (8 * b); v = (v + d) & mask; out[k * per + i] = v; } at += n * size; } return out; },
  bytes:function(n){ at += n; return u.subarray(at - n, at); } }; }

window.KlaarDraw = function(canvas, files){
  var gl = canvas.getContext("webgl2", {antialias:true, alpha:false, powerPreference:"high-performance"}); if (!gl) return null;
  var info = files.shared, tri = 0, calls = 0;
  function program(v, f){ var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(q){ var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    ["pos", "uv", "lit", "m", "nor", "col"].forEach(function(n, i){ gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++){ var a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); } return {p:p, u:u}; }
  var P = {street:program(V_STREET, F_STREET), live:program(V_LIVE, F_LIVE), shade:program(V_SHADE, F_SHADE), shades:program(V_SHADES, F_SHADE), blot:program(V_BLOT, F_BLOT), sky:program(V_SKY, F_SKY), dot:program(V_DOT, F_DOT), rain:program(V_RAIN, F_RAIN)};
  function buf(d, t){ var b = gl.createBuffer(); t = t || gl.ARRAY_BUFFER; gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }
  function attr(i, n, ty, no){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, ty, no, 0, 0); }

  /* the street */
  var n = info.corners, R = reader(files.street), street = gl.createVertexArray(); gl.bindVertexArray(street);
  buf(R.planes(n, 3, 2, new Uint16Array(n * 3))); attr(0, 3, gl.UNSIGNED_SHORT, true); buf(R.planes(n, 2, 2, new Int16Array(n * 2))); attr(1, 2, gl.SHORT, false); buf(new Uint8Array(R.bytes(n))); attr(3, 1, gl.UNSIGNED_BYTE, false); buf(R.planes(info.index, 1, 4, new Uint32Array(info.index)), gl.ELEMENT_ARRAY_BUFFER);
  /* cars and people */
  var movers = {}; function shapes(list, data){ var R = reader(data); Object.keys(list).forEach(function(k){ var q = list[k], va = gl.createVertexArray(); gl.bindVertexArray(va); buf(R.planes(q.v, 3, 2, new Int16Array(q.v * 3))); attr(0, 3, gl.SHORT, true); buf(R.planes(q.v, 3, 1, new Int8Array(q.v * 3))); attr(4, 3, gl.BYTE, true); buf(new Uint8Array(R.bytes(q.v))); attr(3, 1, gl.UNSIGNED_BYTE, false); buf(R.planes(q.i, 1, 4, new Uint32Array(q.i)), gl.ELEMENT_ARRAY_BUFFER); movers[k] = {va:va, n:q.i, s:q.s}; }); }
  shapes(info.live, files.live); if (files.more) shapes(info.more, files.more);                  /* a place may bring vehicles of its own */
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
  function setMood(f){ props.forEach(function(q){ q.cube = null; }); held.forEach(function(t){ gl.deleteTexture(t); }); held = []; M = f.numbers; mood = f.mood;
    held.push(texture(2, D2, function(){ gl.texImage2D(D2, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f.sky); smooth(D2, false, gl.REPEAT); }),
      texture(3, A, function(){ gl.texImage3D(A, 0, gl.RGBA8, 128, 64, 31, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels(f.mirror, 128, 1984)); smooth(A, true, gl.CLAMP_TO_EDGE); gl.texParameteri(A, gl.TEXTURE_WRAP_S, gl.REPEAT); }),
      texture(4, D2, function(){ var q = new Float32Array(f.mats.length * 16); f.mats.forEach(function(r, i){ q.set(r, i * 16); }); gl.texImage2D(D2, 0, gl.RGBA32F, 4, f.mats.length, 0, gl.RGBA, gl.FLOAT, q); gl.texParameteri(D2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(D2, gl.TEXTURE_MAG_FILTER, gl.NEAREST); })); }
  var SH = 2048, shadeTex = texture(5, D2, function(){ gl.texImage2D(D2, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); smooth(D2, false); gl.texParameteri(D2, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(D2, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, D2, shadeTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.DEPTH_TEST);

  /* one buffer for everybody's place; every shape points into it where its own part starts */
  var crowd = gl.createBuffer(), PER = 30, quad = gl.createVertexArray(); gl.bindVertexArray(quad); buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attr(0, 2, gl.FLOAT, false);
  function many(va, at, per, spec){ gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, crowd); spec.forEach(function(q){ gl.enableVertexAttribArray(q[0]); gl.vertexAttribPointer(q[0], q[1], gl.FLOAT, false, per * 4, (at * per + q[2]) * 4); gl.vertexAttribDivisor(q[0], 1); }); }
  var ALL = [[6, 4, 0], [7, 4, 4], [8, 4, 8], [9, 3, 12], [10, 3, 15], [11, 3, 18], [12, 3, 21], [13, 3, 24], [14, 3, 27]];
  /* near: the full shape. Further than this many metres: the simple one */
  var FAR = {other:15, who:20, whou:20, pbike:17, tree0:23, tree1:23}, SIZES = {tree0:[7, 12], tree1:[7, 12], other:[2.4, 1.6], van:[3, 2.2], pbike:[1, 1.2], who:[1, 1.9]};
  var BULBS = info.lamps, props = []; Object.keys(info.props).forEach(function(k){ info.props[k].forEach(function(q){ var m = k == "car" ? "other" : k == "stands" ? "who" : k; props.push({mesh:m, x:q[0], y:q[1], z:q[2], turn:q[3], long:q[4], high:q[5], coat:q[6], look:q[7], extra:q[8], fix:true, half:{other:.92, van:.97, who:.16, pbike:.16}[m] || .25, len:{other:2, van:2.6, who:.12, pbike:.8}[m] || .25, dark:m == "other" || m == "van" ? .8 : .45}); }); });
  /* neighbours in the file go to the graphics card in one go */
  var from = -1, till = 0; function part(q){ if (q && q[0] == till && from >= 0) till += q[1]; else { if (from >= 0){ gl.drawElements(gl.TRIANGLES, till - from, gl.UNSIGNED_INT, from * 4); calls++; tri += (till - from) / 3; } from = q ? q[0] : -1; till = q ? q[0] + q[1] : 0; } }
  /* which probes are nearest, as a number between two of them, and the last one of that line */
  function probe(x, y){ if (!info.lines) return [x < 9 ? Math.max(0, Math.min(8.99, (y + 170) / 20)) : 10 + Math.max(0, Math.min(20, (x - 12) / 10)), 30];
    var best = 1e9, base = 0, at = [0, 0]; info.lines.forEach(function(L){ var s = (x - L[0]) * L[2] + (y - L[1]) * L[3], c = Math.max(0, Math.min((L[5] - 1) * L[4], s)), far = Math.abs((x - L[0]) * L[3] - (y - L[1]) * L[2]) + Math.abs(s - c); if (far < best){ best = far; at = [base + c / L[4], base + L[5] - 1]; } base += L[5]; }); return at; }
  function cubes(x, y){ var p = probe(x, y), i = p[0], a = Math.floor(i), b = Math.min(a + 1, p[1]), o = new Float32Array(18); for (var k = 0; k < 18; k++) o[k] = M.cubes[a][k / 3 | 0][k % 3] * (1 - i + a) + M.cubes[b][k / 3 | 0][k % 3] * (i - a); return o; }

  /* like an eye: a street in the shade gets a little more light. Measured against the avenue where the drive starts */
  function bright(x, y){ var c = cubes(x, y), s = 0; for (var i = 0; i < 18; i++) s += c[i] / 18; return s; }
  function eyeGain(cam){ var ref = info.ref || [1.6, -60]; return Math.max(.75, Math.min(2.2, Math.pow(bright(ref[0], ref[1]) / Math.max(.001, bright(cam.at[0], cam.at[1])), .6))); }

  return {setMood:setMood, gl:gl, walks:info.walks, stats:function(){ return {triangles:tri, calls:calls}; }, mats:info.mats,
    /* cam: {eye, at, fov (degrees, whole height), shift (part of the height, up)}; things: [{mesh, x, y, z, turn (clockwise from above, 0 looks along +y), half, len, coat, brake, blink, beam, step}] */
    draw:function(cam, things, time){
      var W = canvas.width, H = canvas.height, f = 1 / Math.tan(cam.fov * Math.PI / 360), near = .3, far = 1600; tri = calls = 0;
      var pr = new Float32Array([f * H / W, 0, 0, 0, 0, f, 0, 0, 2 * (cam.side || 0), -2 * cam.shift, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]), view = lookAt(cam.eye, cam.at, [0, 0, 1]), vp = mul(pr, view), S = M.sunDir, hasSun = M.sun[0] > .01, sm = null;
      /* who is there, and in which version */
      function inside(m, q, r){ var x = m[0] * q.x + m[4] * q.y + m[8] * (q.z + r[1] * .5) + m[12], y = m[1] * q.x + m[5] * q.y + m[9] * (q.z + r[1] * .5) + m[13], w = m[3] * q.x + m[7] * q.y + m[11] * (q.z + r[1] * .5) + m[15], a = w + r[0] * f * H / W * 1.2, b = w + r[0] * f * 1.2; return w > -r[0] && Math.abs(x) < a && Math.abs(y) < b && w < 190; }
      function shaded(q){ return Math.abs(sm[0] * q.x + sm[4] * q.y + sm[12]) < 1.15 && Math.abs(sm[1] * q.x + sm[5] * q.y + sm[13]) < 1.3; }          /* in the square that gets shadows */
      function crowdOf(list, shadow){ var by = {}, n = 0, at = 0; list.forEach(function(q){
          if (/^(who|bike|chil|bakf|cour|roll|dog)/.test(q.mesh) && !q.fix && !(shadow ? shaded(q) : inside(vp, q, [2, 2]))) return;       /* people you cannot see, and their shadows, are left out */
          var d = Math.hypot(q.x - cam.eye[0], q.y - cam.eye[1]), k = q.mesh; var folk = /^(who|bike|chil|bakf|cour|roll|dog)/.test(k); if (k == "who" && mood == "night" && !q.dry) k = "whou"; if (shadow && k == "car") k = "other"; if (FAR[k] && (shadow && q.mesh != "car" || d > FAR[k])) k += "far"; if (shadow && /^(chil|cour|roll)/.test(k)) return;                  /* too small or thin to need a shadow of its own */
        (by[k] = by[k] || []).push(q); q.folk = folk; n++; });
        var a = new Float32Array(Math.max(1, n) * PER), out = []; Object.keys(by).forEach(function(k){ out.push([k, at, by[k].length]); by[k].forEach(function(q){ var c = q.coat || [-1, 0, 0]; a.set([q.x, q.y, q.z || 0, q.turn, c[0], c[1], c[2], q.high || 1, q.folk ? (q.look >= 0 ? q.look : -1) : q.fix ? 0 : q.brake ? 1.5 : .35, q.folk ? q.extra || 0 : q.blink || 0, q.step || 0, q.long || 1], at * PER); if (!shadow) a.set(q.cube && q.fix ? q.cube : q.cube = cubes(q.x, q.y), at * PER + 12); at++; }); });
        gl.bindBuffer(gl.ARRAY_BUFFER, crowd); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); return out; }
      function crowdDraw(p, list){ list.forEach(function(q){ var m = movers[q[0]]; many(m.va, q[1], PER, ALL); gl.uniform1f(p.u.size, m.s); var h = q[0].slice(0, 4), id = function(s){ return info.mats.indexOf(s); }, folk = h == "dog" ? 2 : /^(who|bike|chil|bakf|cour|roll)/.test(q[0]) ? 1 : 0, of = h == "bike" ? "bike." : "w."; gl.uniform1f(p.u.wide, h == "tree" || h.slice(0, 3) == "who" ? 1 : 0);
        gl.uniform1i(p.u.folk, folk); gl.uniform1i(p.u.leaf, id("leaf")); gl.uniform1iv(p.u.part, ["xscarf", "xlong", "xskirt", "xpack", "xbeard", "xhat", "xbun"].map(function(n){ return folk ? id(of + n) : -1; })); gl.uniform4i(p.u.kin, id(of + "skin"), id(of + "hair"), id(of + "trousers"), id(of + "shoes"));
        gl.uniform4i(p.u.ids, h == "bike" ? id("bike.coat") : h == "pbik" ? id("pb.frame") : folk ? id("w.coat") : id("car.paint"), id("car.tail"), id("car.blinkR"), id("car.blinkL")); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, q[2]); calls++; tri += m.n / 3 * q[2]; }); }
      if (hasSun){
        var c = [cam.at[0], cam.at[1], 0], r = 55, X0 = norm(cross([0, 0, 1], S)), Y0 = cross(S, X0), step = 2 * r / SH, stepY = 2 * 30 / SH, da = Math.round(dot(X0, c) / step) * step - dot(X0, c), db = Math.round(dot(Y0, c) / stepY) * stepY - dot(Y0, c); c = [c[0] + X0[0] * da + Y0[0] * db, c[1] + X0[1] * da + Y0[1] * db, Y0[2] * db];   /* whole steps, or the edges of shadows crawl while you drive */
        var V = lookAt([c[0] + S[0] * 90, c[1] + S[1] * 90, c[2] + S[2] * 90], c, [0, 0, 1]), O = new Float32Array([1 / r, 0, 0, 0, 0, 1 / 30, 0, 0, 0, 0, -1 / 90, 0, 0, 0, -1, 1]); sm = mul(O, V);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.shades.p); gl.uniformMatrix4fv(P.shades.u.vp, false, sm);
        crowdDraw(P.shades, crowdOf(things.concat(props.filter(function(q){ var u = sm[0] * q.x + sm[4] * q.y + sm[12], v = sm[1] * q.x + sm[5] * q.y + sm[13]; return Math.abs(u) < 1.15 && Math.abs(v) < 1.3 && q.mesh != "pbike"; })), true)); gl.useProgram(P.shade.p); gl.uniformMatrix4fv(P.shade.u.vp, false, sm);
        { var b = info.box; gl.uniform3fv(P.shade.u.lo, b[0]); gl.uniform3fv(P.shade.u.span, sub(b[1], b[0])); gl.bindVertexArray(street);
          info.parts.forEach(function(q){                                            /* only what can throw a shadow into this square */
            var x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (var k = 0; k < 8; k++){ var x = k & 1 ? q[5] : q[2], y = k & 2 ? q[6] : q[3], z = k & 4 ? q[7] : q[4], u = sm[0] * x + sm[4] * y + sm[8] * z + sm[12], v = sm[1] * x + sm[5] * y + sm[9] * z + sm[13]; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
            if (x0 > 1 || x1 < -1 || y0 > 1 || y1 < -1) return; part(q); }); part(); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT);
      function common(p){ var u = p.u; gl.useProgram(p.p); gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.sunDir, S); gl.uniform1f(u.top, M.top || 6); gl.uniform3fv(u.sun, M.sun); gl.uniform3fv(u.hazeCol, M.haze[0]); gl.uniform3f(u.par, M.ev * eyeGain(cam) * (mood == "night" ? 1.7 : 1), M.haze[1], M.haze[2]); gl.uniform3fv(u.tintLo, M.tint[1]); gl.uniform3fv(u.tintHi, M.tint[0]); gl.uniform2f(u.screen, W, H); gl.uniform1f(u.night, mood == "night" ? 1 : 0);
        gl.uniform1i(u.skins, 0); gl.uniform1i(u.sky, 2); gl.uniform1i(u.mirror, 3); gl.uniform1i(u.mats, 4); gl.uniform1i(u.shade, 5); gl.uniform1f(u.shadowOn, hasSun ? 1 : 0); if (sm) gl.uniformMatrix4fv(u.shadowM, false, sm);
        var bm = new Float32Array(8), k = 0; things.forEach(function(q, i){ if (q.beam && k < 2){ bm.set([q.x + Math.sin(q.turn) * q.len, q.y + Math.cos(q.turn) * q.len, q.turn, q.beam], 4 * k++); } }); gl.uniform4fv(u.beam, bm);
        if (u.bulbs){ var near8 = BULBS.slice().sort(function(a, b){ return Math.hypot(a[0] - cam.at[0], a[1] - cam.at[1]) - Math.hypot(b[0] - cam.at[0], b[1] - cam.at[1]); }).slice(0, 8), z = new Float32Array(32); near8.forEach(function(q, i){ z.set([q[0], q[1], 7.3, 17], i * 4); }); gl.uniform4fv(u.bulbs, z); }
        if (info.lines && u.lined){ var base = 0, la = [], lb = []; info.lines.forEach(function(L){ la.push(L[0], L[1], L[2], L[3]); lb.push(L[4], L[5], base); base += L[5]; }); gl.uniform1f(u.lined, 1); gl.uniform4fv(u.lineA, la); gl.uniform3fv(u.lineB, lb); }
        if (u.cube) gl.uniform3fv(u.cube, cubes(cam.at[0], cam.at[1])); return u; }
      var seen = props.filter(function(q){ return inside(vp, q, SIZES[q.mesh] || [2, 2]); }), u = common(P.live); gl.uniformMatrix4fv(u.vp, false, vp); crowdDraw(P.live, crowdOf(things.concat(seen), false));
      u = common(P.street); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.lo, info.box[0]); gl.uniform3fv(u.span, sub(info.box[1], info.box[0])); gl.bindVertexArray(street);
      info.parts.forEach(function(q){ for (var a = 0; a < 5; a++){ var out = true; for (var c = 0; c < 8 && out; c++){ var x = c & 1 ? q[5] : q[2], y = c & 2 ? q[6] : q[3], z = c & 4 ? q[7] : q[4], cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if ([cx > -cw, cx < cw, cy > -cw, cy < cw, cw > 0][a]) out = false; } if (out) return; } part(q); }); part();
      gl.depthFunc(gl.LEQUAL); u = common(P.sky); gl.uniformMatrix4fv(u.inv, false, invert(vp)); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); calls++;
      /* the dark under things and the light of the shops */
      var on = []; things.concat(seen).forEach(function(q){ if (Math.hypot(q.x - cam.eye[0], q.y - cam.eye[1]) < 90) on.push(q.x, q.y, (q.z || 0) + .022, q.turn, q.half * (q.wide || 1), q.len * (q.long || 1), q.dark || .8, 0); }); if (mood != "morning" && mood != "misty") info.glow.forEach(function(q){ on.push(q[0] + Math.sin(q[2]) * 1.2, q[1] + Math.cos(q[2]) * 1.2, .142, q[2], q[3] * .85, .5, mood == "night" ? -.95 : -.22, 0); });
      gl.useProgram(P.blot.p); gl.uniformMatrix4fv(P.blot.u.vp, false, vp); gl.bindBuffer(gl.ARRAY_BUFFER, crowd); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(on), gl.DYNAMIC_DRAW); many(quad, 0, 8, [[6, 4, 0], [7, 4, 4]]); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, on.length / 8); calls++; gl.depthMask(true); gl.disable(gl.BLEND);
      /* glow */
      var g = [], nt = mood == "night"; if (nt) BULBS.forEach(function(q){ g.push(q[0], q[1], 7.28, 3.2, 1, .80, .52, .5); });
      things.forEach(function(q){ var s = Math.sin(q.turn), c = Math.cos(q.turn); function at(x, y, z, r, col, k){ g.push(q.x + x * c + y * s, q.y - x * s + y * c, z, r, col[0], col[1], col[2], k); }
        if (q.mesh == "car" || q.mesh == "other" || q.mesh == "van" || q.mesh == "bus"){ var van = q.mesh == "van" || q.mesh == "bus", e = q.mesh == "bus" ? q.len : van ? 2.7 : 2.12, lit = nt || mood == "misty"; if (q.blink) at((q.mesh == "bus" ? 1.3 : .98) * q.blink, q.mesh == "bus" ? -e : -2.12, .84, 1.3, [1, .55, .08], nt ? .8 : .5); if (lit || q.brake) [-.75, .75].forEach(function(x){ at(van ? x * 1.2 : x, -e, van ? 1.1 : .84, q.brake ? 1.2 : .8, [1, .08, .04], nt ? .7 : .35); }); if (lit) [-.7, .7].forEach(function(x){ at(x * (van ? 1.1 : 1), e - .05, van ? .85 : .68, nt ? 1.6 : 1.1, [1, .92, .78], nt ? .6 : .5); }); }
        else if (q.mesh == "tram"){ [-.8, .8].forEach(function(x){ at(x, q.front * 11.7, .9, 2.0, [1, .95, .85], nt ? .9 : .5); }); } else if (nt && q.mesh.slice(0, 4) == "bike") at(0, -1, .75, .5, [1, .1, .05], .8); });
      if (g.length){ gl.useProgram(P.dot.p); gl.uniformMatrix4fv(P.dot.u.vp, false, vp); gl.uniform1f(P.dot.u.px, f * H / 2); gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, g.length / 8); calls++;
        if (nt){ gl.useProgram(P.rain.p); gl.uniform1f(P.rain.u.t, time); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(rain); gl.drawArrays(gl.LINES, 0, 840); gl.enable(gl.DEPTH_TEST); calls++; } gl.depthMask(true); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null);
    }}; };
window.KlaarDraw.project = null;
})();
