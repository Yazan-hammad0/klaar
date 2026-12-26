/* The one street behind the whole app. It is loaded once, in the mood you picked, and drawn only when something changes.
   The drawing code and the street are the files of the test drive (look/a2/drive), used as they are. This file adds the camera places,
   the traffic light (which the test drive does not have), white paint on the road, and pictures made in advance for a phone without WebGL.
   Metres: x right, y ahead, z up. The avenue runs along +y, the street with cycle lanes along +x. */
(function(){
"use strict";
var DATA = "look/a2/drive/data/", STILLS = "street/stills/", KEY = "klaarMood", MOODS = ["evening", "night", "morning", "misty"], NAME = {evening:"Evening", night:"Night", morning:"Morning", misty:"Misty"};
var box = document.getElementById("street"), canvas = box.querySelector("canvas"), still = box.querySelector("img");
var mood = null, draw = null, extra = null, numbers = null, state = "wait", frame = null, shown = "", seen = false, moods = {}, quality = 1, slow = [], waiting = [];
try{ mood = localStorage.getItem(KEY); }catch(e){}
var picked = MOODS.indexOf(mood) >= 0;
if (!picked){ mood = "evening"; try{ var q = JSON.parse(localStorage.getItem("klaarLookDrive")); if (q && q.picked && MOODS.indexOf(q.mood) >= 0){ mood = q.mood; picked = true; } }catch(e){} }   /* the mood from the test drive counts */
document.body.setAttribute("data-mood", mood);

/* ---- the road, with the same numbers as the test drive: a straight, a bend of 5.4 m, a straight ---- */
var R = 5.4, BEND = -6.75, LANE = BEND + R, L1 = 130, L2 = R * Math.PI / 2, Y0 = BEND - L1, XC = 112;
function road(s){ if (s < L1) return [1.6, Y0 + s, 0]; if (s < L1 + L2){ var a = (s - L1) / R; return [1.6 + R - R * Math.cos(a), BEND + R * Math.sin(a), a]; } return [1.6 + R + s - L1 - L2, LANE, Math.PI / 2]; }
function atX(x){ return L1 + L2 + x - 1.6 - R; }
function mix(a, b, k){ return a + (b - a) * k; }
function ease(k){ k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
function between(a, b, k){ var c = {fov:mix(a.fov || 60, b.fov || 60, k), shift:mix(a.shift || 0, b.shift || 0, k), side:mix(a.side || 0, b.side || 0, k), eye:[], at:[]}; for (var i = 0; i < 3; i++){ c.eye[i] = mix(a.eye[i], b.eye[i], k); c.at[i] = mix(a.at[i], b.at[i], k); } return c; }

/* ---- who is in the picture ---- */
var PAINTS = [[.05, .08, .16], [.30, .31, .32], [.62, .62, .60], [.10, .02, .02], [.05, .07, .06]], WHO = [[.03, .05, .10], [.32, .12, .05], [.10, .13, .08], [.38, .30, .14]];
function you(x, y, turn, o){ return Object.assign({mesh:"car", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.86, beam:mood === "night" ? 1.1 : 0}, o); }
function car(x, y, turn, c, o){ return Object.assign({mesh:"other", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.84, coat:PAINTS[c || 0], high:1 + .02 * (c || 0)}, o); }
function bike(x, y, turn, along, c){ var k = ((Math.floor(along * 1.15 * 8 / 6.283) % 8) + 8) % 8, b = {mesh:"bike" + k, x:x, y:y, z:.006, turn:turn, half:.2, len:.8, dark:.6}; if (c != null) b.coat = WHO[c]; return b; }
/* people walk up and down the pavements; the places are in the street file */
function walkers(clock, pack){
  var l = [], street = pack ? (rigs[pack] || {}).draw : draw; if (!street || !street.walks) return l;
  /* what somebody has with them (a dog, a walker): its own shape beside or before them, turning with them */
  function beside(q, mesh, side, ahead, half, len, step){ var s = Math.sin(q.turn), c = Math.cos(q.turn); l.push({mesh:mesh, part:true, x:q.x + side * c + ahead * s, y:q.y - side * s + ahead * c, z:q.z, turn:q.turn, half:half, len:len, dark:.1, step:step || 0}); }
  street.walks.forEach(function(w){     /* the same people as in the test drive (look/a2/drive/drive.js). Alone they keep to their right, so two who meet pass each other */
    var dx = w[2] - w[0], dy = w[3] - w[1], d = Math.hypot(dx, dy), s = (clock + w[5]) * w[4] % (2 * d), back = s > d; if (back) s = 2 * d - s;
    var turn = Math.atan2(dx, dy) + (back ? Math.PI : 0), aside = w[11] || (w[12] ? 0 : (pack || w[1] > -9 && w[1] < 9 || w[0] < 0 ? .2 : .14) * ease(Math.min(s, d - s) / 1.5)), extra = w[9], step = .001 + (clock + w[5]) * w[4] * (extra & 128 ? 6 : extra & 256 ? 5.4 : 4.2);
    var q = {mesh:"who", x:w[0] + dx * s / d + aside * Math.cos(turn), y:w[1] + dy * s / d - aside * Math.sin(turn), z:.12, turn:turn, half:.16, len:.12, dark:.45, coat:w[6], high:w[7], look:w[8], extra:extra, long:w[10], step:step, dry:!!(w[12] || w[11] > 0)}; l.push(q);
    if (w[12] == 1) beside(q, "rollator", 0, .55, .3, .3);
    if (w[12] == 2) beside(q, "dog", .55, .6, .12, .42, step * 1.5); });
  return l; }
function tram(x, y, front){ return {mesh:"tram", x:x, y:y, z:Math.abs(x) < 20 ? .11 : .02, turn:0, half:1.15, len:11.8, dark:.8, front:front, beam:mood === "night" ? 1.1 : 0}; }

/* ---- our own additions: a traffic light, paint, the shadow of the pole. Drawn after the street, with its depth ---- */
/* cv: the canvas it draws on; num(): the light of the street that is on it (a place has its own) */
function Extra(gl, cv, num){
  var COMMON = "#version 300 es\nprecision highp float;", LIT = COMMON + `
in vec3 w, n, c; flat in float lamp; out vec4 o; uniform vec3 eye, sunDir, sun, hazeCol, par, tintLo, tintHi, cube[6], on; uniform float night;
vec3 film(vec3 x){ x = max(x * .6, 0.); return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){ vec3 N = normalize(n), q = N * N; vec3 E = q.x * cube[N.x > 0. ? 0 : 1] + q.y * cube[N.y > 0. ? 2 : 3] + q.z * cube[N.z > 0. ? 4 : 5] + sun * max(dot(N, sunDir), 0.) + night * .16;
  vec3 L = c * E; if (lamp > .5) { float k = lamp < 1.5 ? on.x : lamp < 2.5 ? on.y : on.z; L = mix(c * E * mix(.5, .07, night), c / par.x, k); }
  float d = length(w - eye), f = 1. - exp(-max(d - 14., 0.) / par.y); L = mix(L, hazeCol * par.z, f) * par.x; L = pow(film(L), vec3(1. / 2.2)); if (lamp > .5) { float k = lamp < 1.5 ? on.x : lamp < 2.5 ? on.y : on.z; L = mix(L, c, k); }
  float l = dot(L, vec3(1. / 3.)); o = vec4(L * mix(tintLo, tintHi, l), 1.); }`;
  var V = COMMON + "in vec3 pos, nor, col; in float id; uniform mat4 vp; uniform vec3 at; uniform vec2 turn; out vec3 w, n, c; flat out float lamp; vec3 r(vec3 p){ return vec3(turn.x * p.x + turn.y * p.y, -turn.y * p.x + turn.x * p.y, p.z); } void main(){ w = r(pos) + at; n = r(nor); c = col; lamp = id; gl_Position = vp * vec4(w, 1.); }";
  var VP = COMMON + "in vec3 pos; uniform mat4 vp; void main(){ gl_Position = vp * vec4(pos, 1.); }", FP = COMMON + "uniform float k; out vec4 o; void main(){ o = vec4(vec3(k), 1.); }";
  var VG = COMMON + "in vec4 pos; in vec4 col; uniform mat4 vp; uniform float px; out vec4 c; void main(){ gl_Position = vp * vec4(pos.xyz, 1.); gl_PointSize = clamp(pos.w * px / gl_Position.w, 1., 400.); c = col; }", FG = COMMON + "in vec4 c; out vec4 o; void main(){ float r = length(gl_PointCoord - .5) * 2.; o = vec4(c.rgb * pow(clamp(1. - r, 0., 1.), 2.4) * c.a, 0.); }";
  function program(v, f, names){ var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(q){ var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    names.forEach(function(n, i){ gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return {p:p, u:function(n){ return gl.getUniformLocation(p, n); }}; }
  var lit = program(V, LIT, ["pos", "nor", "col", "id"]), flat = program(VP, FP, ["pos"]), plain = program(VP, COMMON + "uniform vec3 rgb; out vec4 o; void main(){ o = vec4(rgb, 1.); }", ["pos"]), glow = program(VG, FG, ["pos", "col"]);
  /* the shape: a pole in black and white, a black shield with a white edge, three lamps with a hood */
  var P = [];
  function face(a, b, c, d, n, k, id){ [a, b, c, a, c, d].forEach(function(p){ P.push(p[0], p[1], p[2], n[0], n[1], n[2], k[0], k[1], k[2], id || 0); }); }
  function block(x0, y0, z0, x1, y1, z1, k){ var v = function(i){ return [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; }; face(v(0), v(1), v(5), v(4), [0, -1, 0], k); face(v(3), v(2), v(6), v(7), [0, 1, 0], k); face(v(1), v(3), v(7), v(5), [1, 0, 0], k); face(v(2), v(0), v(4), v(6), [-1, 0, 0], k); face(v(4), v(5), v(7), v(6), [0, 0, 1], k); }
  var dark = [.012, .013, .015], white = [.5, .5, .48], TOP = 2.25, H = 1.26, LENS = [[1, .23, .13], [1, .66, .06], [.12, .92, .45]], i, j, M = 16;
  for (i = 0; i < 6; i++) for (j = 0; j < M; j++){ var a = j / M * 6.2832, b = (j + 1) / M * 6.2832, z0 = i * .42, z1 = (i + 1) * .42, r = .065; face([r * Math.cos(a), r * Math.sin(a), z0], [r * Math.cos(b), r * Math.sin(b), z0], [r * Math.cos(b), r * Math.sin(b), z1], [r * Math.cos(a), r * Math.sin(a), z1], [Math.cos(a), Math.sin(a), 0], i % 2 ? white : dark); }
  block(-.36, .02, TOP, .36, .06, TOP + H, white); block(-.315, 0, TOP + .045, .315, .02, TOP + H - .045, dark); block(-.19, -.2, TOP + .08, .19, 0, TOP + H - .08, [.02, .021, .024]);
  [0, 1, 2].forEach(function(q){ var z = TOP + H - .27 - q * .36, r = .145; for (j = 0; j < 24; j++){ var a = j / 24 * 6.2832, b = (j + 1) / 24 * 6.2832; face([0, -.205, z], [r * Math.cos(a), -.205, z + r * Math.sin(a)], [r * Math.cos(b), -.205, z + r * Math.sin(b)], [0, -.205, z], [0, -1, 0], LENS[q], q + 1);
      if (Math.sin(a + .13) > -.3) face([r * 1.1 * Math.cos(a), -.2, z + r * 1.1 * Math.sin(a)], [r * 1.1 * Math.cos(b), -.2, z + r * 1.1 * Math.sin(b)], [r * 1.1 * Math.cos(b), -.4, z + r * 1.1 * Math.sin(b)], [r * 1.1 * Math.cos(a), -.4, z + r * 1.1 * Math.sin(a)], [Math.cos(a) * .7, 0, Math.sin(a) * .7], dark); } });
  function made(data, spec, per){ var va = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (data) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); var o = 0; spec.forEach(function(n, i){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, per * 4, o * 4); o += n; }); gl.bindVertexArray(null); return {va:va, b:b}; }
  var pole = made(P, [3, 3, 3, 1], 10), quads = made(null, [3], 3), dots = made(null, [4, 4], 8), count = P.length / 10;
  function cubes(x, y){ var i = x < 9 ? Math.max(0, Math.min(8.99, (y + 170) / 20)) : 10 + Math.max(0, Math.min(20, (x - 12) / 10)), a = Math.floor(i), b = Math.min(a + 1, 30), o = new Float32Array(18); for (var k = 0; k < 18; k++) o[k] = num().cubes[a][k / 3 | 0][k % 3] * (1 - i + a) + num().cubes[b][k / 3 | 0][k % 3] * (i - a); return o; }
  function bright(x, y){ return cubes(x, y).reduce(function(a, b){ return a + b / 18; }, 0); }
  function lay(vp, list, k, times){ if (!list.length) return; gl.useProgram(flat.p); gl.uniformMatrix4fv(flat.u("vp"), false, vp); gl.uniform1f(flat.u("k"), k); gl.bindVertexArray(quads.va); gl.bindBuffer(gl.ARRAY_BUFFER, quads.b); var v = []; list.forEach(function(q){ [0, 1, 2, 0, 2, 3].forEach(function(i){ v.push(q[i][0], q[i][1], q[i][2] || .016); }); }); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); for (var i = 0; i < times; i++) gl.drawArrays(gl.TRIANGLES, 0, v.length / 3); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND); }
  return function(f, vp){
    var nt = mood === "night", L = f.light, g = (f.glows || []).slice(), S = num().sunDir;
    /* paint lets the light and the shadows of the street show through: it makes what is there about three times lighter */
    lay(vp, f.paint || [], .86, 2);
    if (L){
      var on = L.on === "red" ? [1, 0, 0] : L.on === "amber" ? [0, 1, 0] : [0, 0, 1], c = Math.cos(L.turn || 0), s = Math.sin(L.turn || 0), gain = Math.max(.75, Math.min(nt ? 1.2 : 2.2, Math.pow(bright(1.6, -60) / Math.max(.001, bright(f.cam.at[0], f.cam.at[1])), .6)));
      if (num().sun[0] > .01){ var k = 1 / S[2], x = -S[0] * k, y = -S[1] * k, h = Math.min(3.4, 3 / Math.hypot(x, y) * 3); lay(vp, [[[L.x - .05, L.y - .05, L.z + .016], [L.x + .05, L.y + .05, L.z + .016], [L.x + x * h + .05, L.y + y * h + .05, L.z + .016], [L.x + x * h - .05, L.y + y * h - .05, L.z + .016]]], .33, 1); }
      gl.useProgram(lit.p); var u = lit.u; gl.uniformMatrix4fv(u("vp"), false, vp); gl.uniform3f(u("at"), L.x, L.y, L.z); gl.uniform2f(u("turn"), c, s); gl.uniform3fv(u("eye"), f.cam.eye); gl.uniform3fv(u("sunDir"), S); gl.uniform3fv(u("sun"), num().sun); gl.uniform3fv(u("hazeCol"), num().haze[0]); gl.uniform3f(u("par"), num().ev * gain * (nt ? 1.7 : 1), num().haze[1], num().haze[2]); gl.uniform3fv(u("tintLo"), num().tint[1]); gl.uniform3fv(u("tintHi"), num().tint[0]); gl.uniform3fv(u("cube"), cubes(L.x, L.y)); gl.uniform3fv(u("on"), on); gl.uniform1f(u("night"), nt ? 1 : 0);
      gl.bindVertexArray(pole.va); gl.drawArrays(gl.TRIANGLES, 0, count);
      var q = on.indexOf(1), z = L.z + TOP + H - .27 - q * .36; g.push([L.x - .3 * s, L.y - .3 * c, z, nt ? 3.4 : 2.2, LENS[q][0], LENS[q][1], LENS[q][2], nt ? .75 : .5]);
    }
    /* flat arrows on the road, in one plain colour. The street hides what is behind something: f.marks = [{rgb, tri:[x, y, z, ...]}] */
    (f.marks || []).forEach(function(m){ gl.useProgram(plain.p); gl.uniformMatrix4fv(plain.u("vp"), false, vp); gl.uniform3fv(plain.u("rgb"), m.rgb); gl.bindVertexArray(quads.va); gl.bindBuffer(gl.ARRAY_BUFFER, quads.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.tri), gl.DYNAMIC_DRAW); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); gl.drawArrays(gl.TRIANGLES, 0, m.tri.length / 3); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); });
    if (g.length){ gl.useProgram(glow.p); gl.uniformMatrix4fv(glow.u("vp"), false, vp); gl.uniform1f(glow.u("px"), cv.height / 2 / Math.tan(f.cam.fov * Math.PI / 360)); gl.bindVertexArray(dots.va); gl.bindBuffer(gl.ARRAY_BUFFER, dots.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([].concat.apply([], g)), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, g.length); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
  };
}

/* ---- the camera as numbers, the same as in draw.js: also used to put a sign at a place in the street ---- */
function matrix(cam, k){   /* k: height / width, when it is not the street behind the app */
  var canvas = shownOn(), on = state === "live", W = (on ? canvas.width : box.clientWidth) || innerWidth, H = (on ? canvas.height : box.clientHeight) || innerHeight, f = 1 / Math.tan(cam.fov * Math.PI / 360), n = .3, r = 1600, sub = function(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }, norm = function(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = function(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }, dot = function(a, b){ return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var a = [f * (k || H / W), 0, 0, 0, 0, f, 0, 0, 2 * (cam.side || 0), -2 * (cam.shift || 0), -(r + n) / (r - n), -1, 0, 0, -2 * r * n / (r - n), 0], z = norm(sub(cam.eye, cam.at)), x = norm(cross([0, 0, 1], z)), y = cross(z, x), b = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, cam.eye), -dot(y, cam.eye), -dot(z, cam.eye), 1], o = new Float32Array(16);
  for (var c = 0; c < 4; c++) for (var i = 0; i < 4; i++) o[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3]; return o;
}
/* where a place in the street is on the screen: [x, y, metres away], in CSS pixels */
function project(cam, p){ var m = matrix(cam), w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(1 + (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * box.clientWidth / 2, (1 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * box.clientHeight / 2, w]; }

/* ---- draw, but only when it is asked for ---- */
/* one picture of a frame, as a canvas of its own. d draws it, x adds arrows and lights, cv is the canvas they draw on */
var LONGER = {night:1.7, evening:1.55};   /* a question picture is exposed longer in the dark: everybody in it has to be seen */
function shoot(d, x, cv, f, w, h, light){ var ev = light.ev; cv.width = w; cv.height = h; light.ev = ev * (LONGER[mood] || 1); try{ d.draw(f.cam, f.things, f.clock || 0); x(f, matrix(f.cam, h / w)); } finally { light.ev = ev; } var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(cv, 0, 0); return c; }
function snap(f, w, h){ if (!draw || state !== "live") return null; var c = shoot(draw, extra, canvas, f, w, h, numbers); paint(); return c; }
var asked = false, loop = null, last = 0, off = false;
/* another place (js/ride.js): a street of its own on a canvas of its own, over the first one. The street of the app stays loaded underneath */
var rigs = {}, front = "", ghost = null;
function shownOn(){ return front && rigs[front] ? rigs[front].cv : canvas; }
function place(name){
  if (!name) return Promise.resolve(); if (rigs[name]) return rigs[name].ready;
  var R = rigs[name] = {cv:document.createElement("canvas"), draw:null}; R.cv.className = "pl"; R.cv.setAttribute("aria-hidden", "true"); box.insertBefore(R.cv, canvas.nextSibling);
  R.ready = Promise.all([window.KLAAR_PLACE.load(name), window.KLAAR_PLACE.mood(name, mood)]).then(function(q){ if (rigs[name] !== R) return; var d = window.KlaarDraw(R.cv, q[0]); if (!d) throw new Error("no WebGL"); R.extra = Extra(d.gl, R.cv, function(){ return R.numbers; }); R.numbers = q[1].numbers; d.setMood(q[1]); R.draw = d;
    R.cv.addEventListener("webglcontextlost", function(){ leave(name); need(); }); });
  R.ready.catch(function(){ leave(name); }); return R.ready;
}
function leave(name){ var R = rigs[name]; if (!R) return; delete rigs[name]; if (front === name) front = ""; if (R.cv.parentNode) R.cv.parentNode.removeChild(R.cv); var x = R.draw && R.draw.gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
/* keep only these places: a phone has little room for more than two streets */
function only(names){ Object.keys(rigs).forEach(function(n){ if (names.indexOf(n) < 0) leave(n); }); }
/* the picture you see now stays and fades, while the next one is there underneath. Nothing jumps from one street to another */
function fade(){
  if (state !== "live" || !frame || off || matchMedia("(prefers-reduced-motion: reduce)").matches) return; paint(); var from = shownOn();
  if (!ghost){ ghost = document.createElement("canvas"); ghost.className = "gh"; ghost.setAttribute("aria-hidden", "true"); box.appendChild(ghost); }
  ghost.width = Math.max(1, from.width >> 1); ghost.height = Math.max(1, from.height >> 1); try{ ghost.getContext("2d").drawImage(from, 0, 0, ghost.width, ghost.height); }catch(e){ return; }
  ghost.classList.add("on");
}
function unfade(){ if (ghost && ghost.classList.contains("on")) requestAnimationFrame(function(){ requestAnimationFrame(function(){ ghost.classList.remove("on"); }); }); }
function size(){ var canvas = shownOn(), d = Math.min(2, window.devicePixelRatio || 1) * quality, w = Math.max(1, Math.round(box.clientWidth * d)), h = Math.max(1, Math.round(box.clientHeight * d)); if (canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; } }
function paint(){
  if (!draw || !frame || off || document.hidden) return;
  var f = typeof frame === "function" ? frame() : frame, R = f.pack ? rigs[f.pack] : null; if (f.pack && !(R && R.draw)) return;
  if (front !== (f.pack || "")){ front = f.pack || ""; Object.keys(rigs).forEach(function(n){ rigs[n].cv.classList.toggle("on", n === front); }); } size(); f.cam.fov = f.cam.fov || 60; f.cam.shift = f.cam.shift || 0;
  (R || {draw:draw}).draw.draw(f.cam, f.things, f.clock || 0); (R ? R.extra : extra)(f, matrix(f.cam)); API.drawn++;
  if (!seen){ seen = true; box.classList.add("live"); }
}
function need(){ if (asked || loop) return; asked = true; requestAnimationFrame(function(){ asked = false; paint(); }); }
function tick(now){
  if (!loop) return; var dt = Math.min(.05, (now - last) / 1000 || 0); if (last) slow.push(now - last); last = now;
  var more = loop(dt); paint(); if (!more){ loop = null; last = 0; slow = []; return; }
  if (slow.length > 40){ slow.sort(function(a, b){ return a - b; }); if (slow[20] > 27 && quality > .5) quality *= .8; slow = []; }   /* an older phone gets fewer pixels, not fewer pictures */
  requestAnimationFrame(tick);
}
function play(fn){ if (loop){ loop = fn; return; } loop = fn; last = 0; requestAnimationFrame(tick); }

/* ---- the files ---- */
function get(f){ return fetch(DATA + f).then(function(r){ if (!r.ok) throw new Error(f); return r; }); }
function json(f){ return get(f).then(function(r){ return r.json(); }); }
function packed(f){ return get(f).then(function(r){ return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }); }
function image(f){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ no(new Error(f)); }; i.src = DATA + f; }); }
function ofMood(m){ return [m + ".json", m + "-mats.json", m + "-sky.webp", m + "-mirror.webp"]; }
/* the first time, the street is here before the service worker is: tell it what to keep for a start without internet */
function keep(files){ if ("serviceWorker" in navigator) navigator.serviceWorker.ready.then(function(r){ if (r.active) r.active.postMessage({street:files.map(function(f){ return DATA + f; }).concat(["today", "strip"].concat(files.length ? [] : ["words", "result-red", "result-green"]).map(function(n){ return STILLS + n + "-" + mood + ".webp"; }))}); }).catch(function(){}); }
function moodFiles(m){ return moods[m] || (moods[m] = Promise.all([json(m + ".json"), json(m + "-mats.json"), image(m + "-sky.webp"), image(m + "-mirror.webp")]).then(function(q){ return {mood:m, numbers:q[0], mats:q[1], sky:q[2], mirror:q[3]}; }).catch(function(e){ delete moods[m]; throw e; })); }
function fallback(){ if (state === "still") return; state = "still"; draw = null; box.classList.remove("live"); document.body.classList.add("no-street"); picture(shown || "today"); keep([]); waiting.splice(0).forEach(function(f){ f(); }); }
function capable(){ if (!window.DecompressionStream || !window.KlaarDraw || !window.WebGL2RenderingContext || /[?&]still\b/.test(location.search)) return false; try{ return !!document.createElement("canvas").getContext("webgl2", {failIfMajorPerformanceCaveat:false}); }catch(e){ return false; } }
function load(){
  if (state !== "wait") return; if (!capable()) return fallback(); state = "loading";
  Promise.all([json("shared.json"), packed("street.bin.gz"), packed("live.bin.gz"), image("surfaces.webp"), moodFiles(mood)]).then(function(q){
    draw = window.KlaarDraw(canvas, {shared:q[0], street:q[1], live:q[2], surfaces:q[3]}); if (!draw) return fallback();
    extra = Extra(draw.gl, canvas, function(){ return numbers; }); numbers = q[4].numbers; draw.setMood(q[4]); state = "live"; paint(); keep(["shared.json", "street.bin.gz", "live.bin.gz", "surfaces.webp"].concat(ofMood(mood))); waiting.splice(0).forEach(function(f){ f(); });
  }).catch(function(e){ console.warn("street: " + (e && e.message)); fallback(); });
}
/* a picture made in advance: the first thing you see, and all there is without WebGL */
function picture(name){ shown = name; if (state === "live") return; var u = STILLS + name + "-" + (name.indexOf("drive-") ? mood : "morning") + ".webp"; if (still.getAttribute("src") !== u) still.src = u; }
still.addEventListener("load", function(){ box.classList.add("pic"); });
function setMood(m){
  if (MOODS.indexOf(m) < 0) return Promise.resolve(false);
  function done(){ mood = m; picked = true; try{ localStorage.setItem(KEY, m); }catch(e){} document.body.setAttribute("data-mood", m); if (state !== "live"){ picture(shown || "today"); keep([]); } }
  if (state !== "live"){ done(); return Promise.resolve(true); }
  return moodFiles(m).then(function(f){ done(); numbers = f.numbers; draw.setMood(f); keep(ofMood(m)); Object.keys(moods).forEach(function(k){ if (k !== m) delete moods[k]; }); need(); return true; }, function(){ return false; });
}
canvas.addEventListener("webglcontextlost", function(e){ e.preventDefault(); box.classList.remove("live"); seen = false; draw = null; loop = null; if (state === "live"){ state = "lost"; picture(shown || "today"); } });
canvas.addEventListener("webglcontextrestored", function(){ if (state === "lost"){ state = "wait"; moods = {}; load(); } });
addEventListener("resize", need); document.addEventListener("visibilitychange", function(){ last = 0; if (!document.hidden) need(); });

/* ---- the place of the traffic light: a crossing for pedestrians on the avenue ---- */
var STOP = -64, WAIT = STOP - 2.7, LIGHT = {x:3.72, y:STOP + .35, z:.1, turn:0};
function bar(x0, y0, x1, y1){ return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
var CROSSING = [bar(.12, STOP, 3.15, STOP + .3)]; [STOP + 2.1, STOP + 5.4].forEach(function(y){ for (var x = -3.0; x < 3.1; x += .8) CROSSING.push(bar(x, y, x + .42, y + .14)); });
function crossing(cam, o){
  o = o || {}; var y = o.y == null ? WAIT : o.y;
  return {cam:cam, clock:o.clock || 0, light:Object.assign({}, LIGHT, {on:o.on || "red"}), paint:CROSSING, things:[you(1.6, y, 0, {brake:o.brake !== false}), car(-1.7, 26, Math.PI, 1), car(-1.7, -8, Math.PI, 0), car(1.65, 70, 0, 4), tram(-5.6, -28, 1), bike(6.1, -44, 0, -44, 1)].concat(o.more || [])};
}
var API = window.KLAAR_STREET = {place:place, only:only, has:function(n){ return !n || !!(rigs[n] && rigs[n].draw); }, fade:fade, unfade:unfade, snap:snap, shoot:shoot, Extra:Extra, capable:capable, load:load, moods:MOODS, names:NAME, drawn:0, mood:function(){ return mood; }, picked:function(){ return picked; }, setMood:setMood, state:function(){ return state; }, live:function(){ return state === "live"; },
  /* f: what to draw (or a function that says so). name: the picture that stands in for it */
  show:function(f, name){ off = false; loop = null; box.hidden = false; frame = f; picture(name || "today"); need(); }, off:function(){ off = true; loop = null; box.hidden = true; }, need:need, play:play, stop:function(){ loop = null; }, now:paint,
  whenReady:function(f){ if (state === "live" || state === "still") f(); else waiting.push(f); }, picture:picture, still:function(name){ return STILLS + name + "-" + mood + ".webp"; },
  project:project, matrix:matrix, road:road, atX:atX, mix:mix, ease:ease, between:between, you:you, car:car, bike:bike, tram:tram, walkers:walkers, crossing:crossing, LIGHT:LIGHT, WAIT:WAIT, L1:L1, L2:L2, Y0:Y0, XC:XC, LANE:LANE,
  stats:function(){ return draw ? draw.stats() : null; }, quality:function(){ return quality; }, frame:function(){ return typeof frame === "function" ? frame() : frame; }};
})();
