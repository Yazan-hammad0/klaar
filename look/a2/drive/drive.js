/* The test drive: about a minute through Rotterdam with three decisions. Hold to drive, let go and the whole world stops.
   Everything is worked out from one clock, so every moment looks the same each time and can also be shown as a still. */
(function(){
"use strict";
var $ = function(s){ return document.querySelector(s); }, Q = window.DRIVE_QUESTIONS, ask = new URLSearchParams(location.search);
var MIX = ask.get("light") == "mix";                            /* for comparing: the street's own light worked out in advance */
var KEY = "klaarLookDrive", set = {mood:"evening", tap:false, stills:null};
try { Object.assign(set, JSON.parse(localStorage.getItem(KEY)) || {}); } catch(e){}
if (["evening", "night", "morning"].indexOf(ask.get("m")) >= 0) set.mood = ask.get("m");
function keep(){ try { localStorage.setItem(KEY, JSON.stringify(set)); } catch(e){} }
var calm = matchMedia("(prefers-reduced-motion: reduce)");
function stills(){ return set.stills === null ? calm.matches : set.stills; }

/* ---- the road: a straight, a bend of 5.4 m, a straight ---- */
var R = 5.4, BEND = -6.75, LANE = BEND + R, Y0 = -78, L1 = BEND - Y0, L2 = R * Math.PI / 2;
function road(s){ if (s < L1) return [1.6, Y0 + s, 0]; if (s < L1 + L2){ var a = (s - L1) / R; return [1.6 + R - R * Math.cos(a), BEND + R * Math.sin(a), a]; } return [1.6 + R + s - L1 - L2, LANE, Math.PI / 2]; }
function atX(x){ return L1 + L2 + x - 1.6 - R; }
var S1 = L1 - 1.65, S2 = atX(80), S3 = atX(143.4), S4 = atX(204);
function mix(a, b, k){ return a + (b - a) * k; }
function ease(k){ k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
/* from standing still to standing still: speed up, keep going, slow down */
function trip(d, v, a, b){ var top = Math.min(v, Math.sqrt(2 * d * a * b / (a + b))), ta = top / a, tb = top / b, da = top * ta / 2, db = top * tb / 2, tm = (d - da - db) / top, T = ta + tm + tb;
  return {T:T, at:function(t){ if (t <= 0) return 0; if (t >= T) return d; if (t < ta) return a * t * t / 2; if (t < ta + tm) return da + top * (t - ta); var r = T - t; return d - b * r * r / 2; }, slows:function(t){ return t > ta + tm && t < T + .6; }}; }

/* ---- the parts of the film. Each: how long, and where everybody is at time t ---- */
var A = trip(S1, 8.6, 2.2, 2.3), B = trip(S2 - S1, 8.4, 1.7, 2.2), C = trip(S3 - S2, 8.4, 1.9, 2.2), D = trip(S4 - S3, 8.4, 1.9, 2.0);
var NOSE = 6.1, over = trip(NOSE, 4.6, 2.2, 5.5), aside = trip(10, 4.6, 1.7, 2.6), out = trip(3.1, 3.4, 2., 5.);
function stopAfter(v, b, t0){ return function(t){ if (t < t0) return v * t; var u = Math.min(t - t0, v / b); return v * t0 + v * u - b * u * u / 2; }; }
var her1 = stopAfter(4.6, 6.6, .45), her2 = stopAfter(4.4, 5.2, 1.15), tram3 = stopAfter(6.5, 7., .35);
var PATH = 6.1, IN_LANE = -3.72, TRACK = 148.35, D3 = 21.6;
function run(t, v, a){ return t <= 0 ? 0 : t < v / a ? a * t * t / 2 : v * t - v * v / a / 2; }

var PARTS = {
  start:{T:A.T, f:function(t){ return {s:A.at(t), brake:A.slows(t), blink:t > A.T - 6, bikes:[[PATH, -10.6 - 4.6 * (A.T - t), 0, 1], [-6, 0, 0, 0]], cam:ease((t - A.T + 4) / 3.6), at:0}; }},
  ok0:{T:B.T + 2.3, f:function(t){ var u = t - 2.3; return {s:S1 + B.at(u), brake:u < 0 || B.slows(u), blink:u < 4.6, bikes:[[PATH, -10.6 + 4.6 * t, 0, 1], [74.4 - 4.4 * (B.T + 2.3 - t), IN_LANE, 1, 1]], cam:u < 6 ? 1 - ease((u - .6) / 3.4) : ease((t - B.T - 2.3 + 3.4) / 3), at:u < 6 ? 0 : 1}; }},
  bad0:{T:over.T + .8, f:function(t){ return {s:S1 + over.at(t), brake:over.slows(t) || t > over.T, blink:true, bikes:[[PATH, -10.6 + her1(t), 0, t < 1.1]], cam:1, at:0}; }},
  on0:{T:B.T + 1.2, f:function(t){ var w = 4.1, y0 = -10.6 + her1(9), y = y0 + run(t - .3, 4.6, 1.6), b = trip(S2 - S1 - NOSE, 8.4, 1.7, 2.2), u = t - w; return {s:S1 + NOSE + b.at(u), brake:u < 0 || b.slows(u), blink:u < 3, bikes:[[PATH + .45 * ease((y - y0) / 3) * (1 - ease((y - 2.5) / 5)), y, 0, t > .3], [74.4 - 4.4 * (b.T + w - t), IN_LANE, 1, 1]], cam:u < 6 ? 1 - ease((u - .4) / 3.2) : ease((t - b.T - w + 3.4) / 3), at:u < 6 ? 0 : 1}; }},
  ok1:{T:C.T, f:function(t){ return {s:S2 + C.at(t), brake:C.slows(t), bikes:[[74.4 + 4.4 * t, IN_LANE, 1, 1]], tram:D3 + 6.5 * (C.T - t), cam:t < 4 ? 1 - ease((t - .3) / 3.2) : ease((t - C.T + 3.6) / 3.4), at:t < 4 ? 1 : 2}; }},
  bad1:{T:aside.T + .9, f:function(t){ var d = aside.at(t); return {s:S2 + d, side:ease(d / 8.6) * (IN_LANE + .15 - LANE), brake:aside.slows(t) || t > aside.T, blink:true, bikes:[[74.4 + her2(t), IN_LANE, 1, t < 2]], cam:1, at:1}; }},
  on1:{T:0, f:function(t){ var c = trip(S3 - S2 - 10, 8.4, 1.6, 2.2), d = c.at(t); return {s:S2 + 10 + d, side:(1 - ease(d / 10)) * (IN_LANE + .15 - LANE), brake:c.slows(t), bikes:[[74.4 + her2(9) + run(t - 1.6, 4.4, 1.3), IN_LANE, 1, t > 1.6]], tram:D3 + 6.5 * (c.T - t), cam:t < 4 ? 1 - ease((t - .3) / 3.4) : ease((t - c.T + 3.4) / 3.2), at:t < 4 ? 1 : 2}; }},
  ok2:{T:D.T + 5.2, f:function(t){ var u = t - 5.2; return {s:S3 + D.at(u), brake:u < 0 || D.slows(u), bikes:[], tram:D3 - 6.5 * t, cam:1 - ease((u - .2) / 3.4), at:2}; }},
  bad2:{T:out.T + 1, f:function(t){ return {s:S3 + out.at(t), brake:out.slows(t) || t > out.T, bikes:[], tram:D3 - tram3(t), cam:1, at:2}; }},
  on2:{T:0, f:function(t){ var d = trip(S4 - S3 - 3.1, 8.4, 1.8, 2.); return {s:S3 + 3.1 + d.at(t), brake:d.slows(t), bikes:[], tram:D3 - tram3(9) - run(t - 2.6, 6.5, 1.2), cam:1 - ease((t - .2) / 3.4), at:2}; }}
};
PARTS.on0.T = trip(S2 - S1 - NOSE, 8.4, 1.7, 2.2).T + 4.1; PARTS.on1.T = trip(S3 - S2 - 10, 8.4, 1.6, 2.2).T; PARTS.on2.T = trip(S4 - S3 - 3.1, 8.4, 1.8, 2.).T;
var WHY = ["She had to brake for you.", "The cyclist had to stop behind you.", "The tram had to brake hard for you."], GOOD = ["Right. She rides on, then you turn.", "Right. You drive on and the lane stays free.", "Right. The tram goes, then you."];
var SAY = {start:"You drive along a wide avenue. A cyclist rides on the red cycle path to your right.", ok0:"You wait. She rides on. Then you turn right, into a street with a cycle lane on each side.", on0:"She rides on. Then you turn right, into a street with a cycle lane on each side.", ok1:"You drive on. At the end of the street tram rails cross the road.", on1:"You drive on. At the end of the street tram rails cross the road.", ok2:"You wait. The tram passes from left to right. Then you drive on.", on2:"You clear the rails and drive on. The tram goes on behind you."};

/* ---- where the camera is ---- */
var SPOT = [{eye:[2.0, -22.2, 4.9], at:[4.6, -1, 1.7]}, {eye:[63.2, -.2, 5.2], at:[84, -2.9, .9]}, {eye:[122.6, -3.6, 7.2], at:[147, 3.9, .9]}];
function follow(s){ var h = 0, n = 12; for (var i = 0; i < n; i++) h += road(Math.max(0, s - 10 + i))[2] / n; var p = road(s), d = [Math.sin(h), Math.cos(h)]; return {eye:[p[0] - d[0] * 11.2 + d[1] * .5, p[1] - d[1] * 11.2 - d[0] * .5, 4.3], at:[p[0] + d[0] * 9 + d[1] * .7, p[1] + d[1] * 9 - d[0] * .7, 1.5]}; }

function frame(part, t){
  var p = PARTS[part].f(Math.max(0, Math.min(PARTS[part].T, t))), r = road(p.s), turn = r[2], x = r[0], y = r[1];
  if (p.side){ var q = PARTS[part].f(Math.max(0, t - .05)), dx = p.s - q.s, dy = p.side - q.side; y += p.side; if (Math.abs(dx) > .002) turn -= Math.atan2(dy, dx); }
  var nt = set.mood == "night", th = [{mesh:"car", x:x, y:y, z:0, turn:turn, half:.92, len:2.0, dark:.86, brake:p.brake, blink:p.blink && Math.floor(clock / .36) % 2 == 0, beam:nt ? 1.1 : 0}];
  p.bikes.forEach(function(b){ if (b[0] < -5 || b[2] && b[0] < 20) return; var along = b[2] ? b[0] : b[1], k = ((Math.floor(along * 1.15 * 8 / 6.283) % 8) + 8) % 8; th.push({mesh:"bike" + k, x:b[0], y:b[1], z:.006, turn:b[2] ? Math.PI / 2 : 0, half:.2, len:.8, dark:.6}); });
  if (p.tram !== undefined && p.tram < 75) th.push({mesh:"tram", x:TRACK, y:p.tram, z:.02, turn:0, half:1.15, len:11.8, dark:.8, front:-1, beam:nt ? 1.1 : 0});
  /* someone from the other side, so the street is not empty */
  if (part == "ok0" || part == "on0"){ var o = 118 - 7.2 * (t - PARTS[part].T + 12); if (o > 12 && o < 118) th.push({mesh:"car", x:o, y:1.45, z:0, turn:-Math.PI / 2, half:.92, len:2, dark:.86, coat:[.04, .09, .13]}); }
  if (part == "start"){ var o2 = 40 - 9 * t; if (o2 > -110) th.push({mesh:"car", x:-1.7, y:o2, z:0, turn:Math.PI, half:.92, len:2, dark:.86, coat:[.22, .23, .24]}); }
  var a = follow(p.s), b = SPOT[p.at], k = p.cam, cam = {eye:[], at:[], fov:60, shift:.05};
  for (var i = 0; i < 3; i++){ cam.eye[i] = mix(a.eye[i], b.eye[i], k); cam.at[i] = mix(a.at[i], b.at[i], k); }
  cam.shift = mix(.02, .085, k); return {cam:cam, things:th};
}

/* ---- the screen ---- */
var canvas = $("#view"), draw = null, clock = 0, part = "start", t = 0, n = 0, results = [], state = "load", hold = false, latch = false, speed = 0, last = 0, busy = false, quality = 1, slow = [];
var shared = null, moods = {};
function size(){ var d = Math.min(2, window.devicePixelRatio || 1) * quality, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (canvas.width != w || canvas.height != h){ canvas.width = w; canvas.height = h; } }
function paint(){ if (!draw) return; size(); var f = frame(part, t); draw.draw(f.cam, f.things, clock); }
function advance(dt){
  var go = (hold || latch) && state == "drive";
  speed += ((go ? 1 : 0) - speed) * Math.min(1, dt * (go ? 5 : 11)); if (!go && speed < .02) speed = 0;                  /* the world slows down, it does not freeze in one frame */
  t += dt * speed; clock += dt * speed; if (t >= PARTS[part].T){ t = PARTS[part].T; arrive(); } return speed > 0 || (hold || latch) && state == "drive";
}
function tick(now){
  if (last) slow.push(now - last); var more = advance(Math.min(.05, (now - last) / 1000 || 0)); last = now; paint(); said();
  if (slow.length > 40){ slow.sort(function(a, b){ return a - b; }); if (slow[20] > 27 && quality > .5) quality *= .8; slow = []; }        /* an older phone gets fewer pixels, not fewer frames */
  if (more) requestAnimationFrame(tick); else { busy = false; last = 0; }
}
var byHand = false;
function wake(){ if (!busy && !byHand){ busy = true; last = 0; requestAnimationFrame(tick); } }
var told = "";
function say(s){ if (s && s != told){ told = s; $("#say").textContent = s; } }
function said(){ $("#done").style.transform = "scaleX(" + Math.min(1, (n + t / PARTS[part].T) / 4).toFixed(3) + ")"; if (state == "drive" && $("#why").classList.contains("on") && results.length && t > 7.5 && part.slice(0, 2) != "ba") $("#why").classList.remove("on"); }

function to(p){ part = p; t = 0; say(SAY[p]); label(); }
function arrive(){
  latch = false; speed = 0;
  if (part.slice(0, 3) == "bad"){ hold = false; state = "drive"; to("on" + part[3]); verdict(false); $("#hint").classList.remove("off"); label(); return; }
  if (n < 3) question(); else finish();
}
function question(){
  state = "ask"; hold = false; var q = Q[n], touched = null; $("#why").classList.remove("on"); $("#ask h2").textContent = q.q; var o = $("#answers"); o.textContent = "";
  q.o.forEach(function(a, i){ var b = document.createElement("button"); b.type = "button"; b.textContent = a; b.onpointerdown = function(){ touched = b; }; b.onclick = function(e){ if (state == "ask" && (e.detail === 0 || touched === b)) answer(i); }; o.append(b); });       /* the thumb that was driving must not answer by letting go: a touch counts only if it also began on the answer */
  document.body.classList.add("asking"); $("#ask").hidden = false; o.hidden = false; $("#go").hidden = true; requestAnimationFrame(function(){ $("#ask").classList.add("on"); o.classList.add("on"); }); $("#ask h2").focus({preventScroll:true}); label();
}
function answer(i){
  var ok = i == Q[n].c; results.push(ok); document.body.classList.remove("asking"); $("#ask").classList.remove("on"); $("#answers").classList.remove("on"); $("#ask").hidden = true; $("#answers").hidden = true; $("#go").hidden = false; state = "drive";
  var k = n; n++; to((ok ? "ok" : "bad") + k); if (ok) verdict(true); else { $("#why").classList.remove("on"); say("You chose: " + Q[k].o[i] + ". " + (stills() ? "Next" : "Drive on") + " to see what happens."); }
  if (stills()){ if (ok){ t = [1.5, 1.6, 1.7][k]; paint(); } else { t = PARTS[part].T; paint(); verdict(false); part = "on" + k; t = 0; } }
  $("#go").focus({preventScroll:true}); label();
}
function verdict(ok){
  var k = n - 1, q = Q[k], w = $("#why"); w.className = "on " + (ok ? "good" : "bad"); $("#why b").textContent = ok ? GOOD[k] : "Not right. " + WHY[k]; $("#why span").textContent = q.e; $("#why a").href = q.source; w.setAttribute("aria-hidden", "false"); $("#say").textContent = told = (ok ? GOOD[k] : "Not right. " + WHY[k]) + " " + q.e + " " + (SAY[(ok ? "ok" : "on") + k] || "");
}
function finish(){
  state = "end"; hold = false; var ok = results.filter(Boolean).length; $("#why").classList.remove("on"); $("#go").hidden = true; $("#end").hidden = false; $("#end h2").textContent = "You are there."; $("#end p").textContent = ok + " of 3 decisions right.";
  var l = $("#end ol"); l.textContent = ""; results.forEach(function(r, i){ var li = document.createElement("li"); li.className = r ? "good" : "bad"; li.textContent = (r ? "Right: " : "Not right: ") + ["cyclist beside you", "stopping on a cycle lane", "tram from the left"][i]; l.append(li); }); $("#end h2").focus({preventScroll:true}); $("#done").style.transform = "scaleX(1)";
}
function restart(){ n = 0; results = []; part = "start"; t = 0; speed = 0; hold = latch = false; state = "drive"; $("#end").hidden = true; $("#ask").hidden = $("#answers").hidden = true; document.body.classList.remove("asking"); $("#go").hidden = false; $("#why").classList.remove("on"); $("#hint").classList.remove("off"); told = ""; paint(); said(); say(SAY.start); label(); }
function label(){ var g = $("#go"), s = stills(), on = latch || hold; g.textContent = s ? "Next" : set.tap ? (on ? "Tap to stop" : "Tap to drive") : "Hold to drive"; if (s) g.removeAttribute("aria-pressed"); else g.setAttribute("aria-pressed", String(on)); g.setAttribute("aria-label", s ? "Next picture" : "Drive"); document.body.classList.toggle("moving", on && state == "drive"); }

/* ---- hold, tap, keyboard, screen reader ---- */
function next(){ if (state != "drive") return; $("#why").classList.remove("on"); t = PARTS[part].T; clock += 1; paint(); arrive(); said(); }
function press(on){ if (state != "drive" || stills()) return; hold = on; if (on){ $("#hint").classList.add("off"); wake(); } label(); }
function toggle(){ if (state != "drive") return; if (stills()) return next(); latch = !latch; $("#hint").classList.add("off"); if (latch) wake(); label(); }
var finger = null, road_ = $("#stage");
road_.addEventListener("pointerdown", function(e){ if (e.target.closest("a, .top, #answers, #end") || finger !== null || e.button > 0) return; finger = e.pointerId; try { road_.setPointerCapture(e.pointerId); } catch(x){} if (stills()) return; if (set.tap) toggle(); else press(true); });
["pointerup", "pointercancel", "lostpointercapture"].forEach(function(k){ road_.addEventListener(k, function(e){ if (e.pointerId !== finger) return; finger = null; if (!set.tap) press(false); }); });
$("#go").addEventListener("click", function(e){ if (e.detail === 0 || stills()) toggle(); });          /* detail 0: a keyboard or a screen reader, which cannot hold */
["contextmenu", "selectstart", "dragstart", "gesturestart", "dblclick"].forEach(function(k){ document.addEventListener(k, function(e){ e.preventDefault(); }, {passive:false}); });
document.addEventListener("touchmove", function(e){ if (e.touches.length > 1 || !e.target.closest("#menu, #end")) e.preventDefault(); }, {passive:false});
document.addEventListener("visibilitychange", function(){ if (document.hidden) halt(); }); addEventListener("blur", halt); function halt(){ hold = latch = false; finger = null; label(); }
var before = null;
function menu(open){ if (open){ halt(); before = document.activeElement; $("#menu").hidden = false; $("#stage").inert = true; marks(); $("#menu h2").focus({preventScroll:true}); } else { $("#menu").hidden = true; $("#stage").inert = false; label(); (state == "ask" ? $("#ask h2") : $("#pause")).focus({preventScroll:true}); } }
$("#pause").onclick = function(){ menu(true); }; $("#on").onclick = function(){ menu(false); }; $("#again").onclick = function(){ menu(false); restart(); }; $("#more").onclick = function(){ restart(); $("#go").focus({preventScroll:true}); };
addEventListener("keydown", function(e){ if (e.key == "Escape" && state != "load") menu($("#menu").hidden); });
function marks(){ document.querySelectorAll("[data-mood]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.mood == set.mood)); }); document.querySelectorAll("[data-way]").forEach(function(b){ var w = stills() ? "stills" : set.tap ? "tap" : "hold"; b.setAttribute("aria-pressed", String(b.dataset.way == w)); }); }
document.querySelectorAll("[data-mood]").forEach(function(b){ b.onclick = function(){ mood(b.dataset.mood); }; });
document.querySelectorAll("[data-way]").forEach(function(b){ b.onclick = function(){ set.stills = b.dataset.way == "stills"; set.tap = b.dataset.way == "tap"; keep(); marks(); label(); }; });

/* ---- the files ---- */
function get(f){ return fetch("data/" + f).then(function(r){ if (!r.ok) throw new Error(f); return r; }); }
function json(f){ return get(f).then(function(r){ return r.json(); }); }
function packed(f){ return get(f).then(function(r){ return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }); }
function image(f){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ no(new Error(f)); }; i.src = "data/" + f; }); }
function moodFiles(m){ return moods[m] || (moods[m] = Promise.all([json(m + ".json"), json(m + "-mats.json"), MIX ? packed(m + ".bin.gz") : null, MIX ? image(m + "-ground.webp") : null, image(m + "-sky.webp"), image(m + "-mirror.webp")]).then(function(q){ return {mood:m, numbers:q[0], mats:q[1], light:q[2], ground:q[3], sky:q[4], mirror:q[5]}; }).catch(function(e){ delete moods[m]; throw e; })); }
function mood(m){ var was = set.mood; $("#note").textContent = "Loading"; return moodFiles(m).then(function(f){ set.mood = m; keep(); draw.setMood(f); document.body.dataset.mood = m; $("#note").textContent = ""; marks(); paint(); }).catch(function(){ set.mood = was; $("#note").textContent = "This mood is not on your phone yet. Connect to the internet once."; marks(); }); }
function plain(){ document.body.classList.add("plain"); $("#load").hidden = false; $("#load p").textContent = "This phone cannot show the drive. The lessons and practice work as always."; }
function begin(){
  if (!window.DecompressionStream) return plain();
  Promise.all([json("shared.json"), packed("street.bin.gz"), packed("live.bin.gz"), image("surfaces.webp")]).then(function(q){
    try { draw = window.KlaarDraw(canvas, {shared:q[0], street:q[1], live:q[2], surfaces:q[3]}, {live:!MIX}); } catch(e){ console.error(e); }
    if (!draw) return plain();
    return mood(set.mood).then(function(){ $("#load").hidden = true; $("#stage").inert = false; state = "drive"; restart(); window.ready = true; });
  }).catch(function(e){ console.error(e); $("#load p").textContent = "The drive did not load. Connect to the internet once and try again."; });
}
canvas.addEventListener("webglcontextlost", function(e){ e.preventDefault(); location.reload(); });
addEventListener("resize", paint); calm.addEventListener("change", label);
/* for the tests and the pictures: jump to a moment */
window.KlaarDrive = {show:function(p, at, time){ part = p; t = at < 0 ? PARTS[p].T : at; clock = time || 0; paint(); }, parts:PARTS, now:function(){ return {state:state, part:part, t:t, n:n, results:results.slice(), speed:speed, quality:quality}; }, frame:frame, manual:function(on){ byHand = on; }, pixels:function(k){ quality = k; paint(); }, step:function(s){ for (var i = 0; i < s * 20; i++) advance(.05); paint(); said(); }, stats:function(){ return draw.stats(); }, paint:paint, gl:function(){ return draw.gl; }};
if ("serviceWorker" in navigator && !ask.has("nosw")) navigator.serviceWorker.register("sw.js").catch(function(){});
begin();
})();
