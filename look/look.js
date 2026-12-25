/* Look A, "the road is the app": the seven screens and how you drive between them.
   The town is drawn by stage.js; here we decide where the camera stands, what is written on the street, and what happens when you tap. */
(function(){
"use strict";
var T = window.Town, Road = window.TownRoad, clamp = T.clamp, ease = T.ease, lerp = window.TownGL.lerp;
var $ = function(s, r){ return (r || document).querySelector(s); }, $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
var root = document.documentElement, screen = $("#screen"), paint = $("#paint"), notes = $("#notes"), nav = $("#nav"), say = $("#say"), tramEl = $("#tram");
var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), dark = window.matchMedia("(prefers-color-scheme: dark)");

/* ---- what is real: the lesson step and the question come from the app's own files ---- */
var STEPS = window.LESSONS.drive.Priority, stepNo = STEPS.findIndex(function(s){ return s.scene === "turnStraight"; }), STEP = STEPS[stepNo];
var Q = {q:"You turn right. A cyclist on the separate cycle path beside you goes straight on. Who goes first?"};
Object.keys(window.DRIVE).some(function(k){ var l = window.DRIVE[k]; if (!Array.isArray(l)) return false; var f = l.find(function(x){ return x && x.q === Q.q; }); if (f) Q = f; return !!f; });
var ORDER = window.LESSON_ORDER.drive;
/* what is made up for this preview: one learner */
var ME = {days:23, today:4, goal:10, scores:{"Priority: special manoeuvres":6, "Priority: crossings and buses":9, "Bikes, plates and bridges":9}, score:7, done:false, missed:false};
var ACTS = [
  {k:"wrong", t:"Turn now, the path is separate"},
  {k:"right", t:"Let the cyclist go first"},
  {k:"wrong", t:"Speed up and turn in front"}
];

/* one place for every buzz, so the phone app can swap in its own */
function haptic(kind){
  var P = {tap:[8], right:[14, 60, 22], wrong:[45, 45, 45], green:[10, 50, 10, 50, 70], arrive:[6]};
  if (P[kind] && navigator.vibrate) try { navigator.vibrate(P[kind]); } catch (e){}
}

/* ---- drawings used in the signs ---- */
var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0E1726"/><circle cx="16" cy="16" r="9.5" fill="#19B35C"/><path d="M11.6 16.3l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
var OK = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#137A40"/><path d="M9 16.5l5 5 9.4-10.4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var NO = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M10 1.5h12L30.500 10v12L22 30.500H10L1.500 22V10z" fill="#B3241B"/><path d="M10.500 10.500l11 11M21.500 10.500l-11 11" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
var HALF = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="#14202E" stroke-width="4"/><path d="M16 3a13 13 0 0 0 0 26z" fill="#14202E"/></svg>';
var RIDER = '<svg viewBox="0 0 54 61" aria-hidden="true"><g class="ride" fill="none" stroke-linecap="round" stroke-linejoin="round"><g class="wheel"><circle cx="12" cy="47" r="9.500" stroke="#14202E" stroke-width="2.600"/><path d="M12 38v18M3 47h18" stroke="#C9CED1" stroke-width="1"/></g><g class="wheel"><circle cx="42" cy="47" r="9.500" stroke="#14202E" stroke-width="2.600"/><path d="M42 38v18M33 47h18" stroke="#C9CED1" stroke-width="1"/></g>' +
  '<path d="M12 47l8-15h15l7 15M20 32l5 15h-13M25 47l10-15-1.500-6h-4" stroke="#F6B719" stroke-width="2.600"/><path d="M16.500 30.500h7" stroke="#14202E" stroke-width="3.600"/><path d="M22 28l7 7-3 11M22 28l3 9-3 8" stroke="#1D2A3A" stroke-width="4.600"/><path d="M21.500 27c0-6 1-11 3.500-13" stroke="#5FB0D8" stroke-width="8.500"/><path d="M25.500 16l3 7 5 2" stroke="#4A97BE" stroke-width="3.600"/><path d="M24 11.500l-7 3" stroke="#F6B719" stroke-width="3.600"/><circle cx="27" cy="6.500" r="4.700" fill="#EDC09B"/><path d="M22.500 7c-.5-5 3-6.500 5.500-5.700 2 .6 3 1.800 3.200 2.700-3 .3-5 .3-5.500 4z" fill="#4A2A1E" stroke="#4A2A1E" stroke-width="1"/></g></svg>';
var CAT = '<svg class="attic" viewBox="0 0 84 92" aria-hidden="true"><rect x="2" y="2" width="80" height="82" fill="#F7F4EA"/><rect class="pane" x="9" y="9" width="66" height="68"/><path d="M22 77V56c0-8 4-13 9-15l-1-10 7 5h8l7-5-1 10c5 3 8 8 8 14l1 22z" fill="#E08A3C"/><path d="M59 77c9 0 12-6 11-15" fill="none" stroke="#E08A3C" stroke-width="5" stroke-linecap="round"/><path d="M36 45v2M46 45v2M39 50.500l2 1.500 2-1.500" stroke="#14202E" stroke-width="2.400" stroke-linecap="round" fill="none"/><path d="M42 9v20M9 29h66" stroke="#F7F4EA" stroke-width="4"/><rect x="0" y="82" width="84" height="8" fill="#F7F4EA"/></svg>';
function banner(html, cls, delay){
  return '<div class="banner ' + (cls || "") + '"' + (delay ? ' style="animation-delay:' + delay + 's"' : "") + '><svg class="rope l up" viewBox="0 0 96 38" preserveAspectRatio="none" aria-hidden="true"><path d="M96 36Q50 26 0 2"/></svg><svg class="rope r up" viewBox="0 0 96 38" preserveAspectRatio="none" aria-hidden="true"><path d="M0 36Q46 26 96 2"/></svg><svg class="rope l dn" viewBox="0 0 96 38" preserveAspectRatio="none" aria-hidden="true"><path d="M96 4L0 34"/></svg><svg class="rope r dn" viewBox="0 0 96 38" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4L96 34"/></svg>' +
    '<svg class="cloth" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0Q50 5 100 0Q99.300 50 100 98Q50 103 0 98Q.7 50 0 0Z" fill="var(--cloth)"/><path d="M0 0Q6 7 9.500 17Q4 9 0 6ZM100 0Q94 7 90.500 17Q96 9 100 6ZM0 98Q6 92 9 84Q4 90 0 93ZM100 98Q94 92 91 84Q96 90 100 93Z" fill="var(--cloth-fold)"/></svg><i class="ring" style="left:.42rem;top:.5rem"></i><i class="ring" style="right:.42rem;top:.5rem"></i><i class="ring" style="left:.42rem;bottom:.6rem"></i><i class="ring" style="right:.42rem;bottom:.6rem"></i><div class="txt">' + html + '</div></div>'; }
/* what the car does, as a driver would draw it: turn, wait at a line, turn with speed */
var MOVES = ['<path d="M9 29V17q0-6 6-6h8"/><path d="M20 4l9 7-9 7z" class="f"/>', '<path d="M4 6h24" stroke-width="4.500"/><path d="M16 29V17"/><path d="M9 20l7-9 7 9z" class="f"/>', '<path d="M12 29V17q0-6 6-6h5"/><path d="M20 4l9 7-9 7z" class="f"/><path d="M4 12v5M4 22v7" stroke-width="3"/>'].map(function(d){ return '<svg class="move" viewBox="0 0 32 32" aria-hidden="true">' + d + '</svg>'; });
function plank(act, text, cls, small, delay){ return '<button class="plank ' + (cls || "") + '" data-act="' + act + '"' + (delay ? ' style="animation-delay:' + delay + 's"' : "") + '><span>' + text + (small ? '<small>' + small + '</small>' : "") + '</span></button>'; }
function esc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

/* ---- the clock. Everything that moves asks it, so tests and recordings can step through a scene ---- */
var clock = {t:0, manual:false, last:0, jobs:[]};
function after(s, fn){ var j = {at:clock.t + s, fn:fn}; clock.jobs.push(j); return j; }
var stage = window.Stage($("#town")); if (!stage) document.body.classList.add("nogl");
else { $("#town").addEventListener("webglcontextlost", function(e){ e.preventDefault(); stage = null; document.body.classList.add("nogl"); }); $("#town").addEventListener("webglcontextrestored", function(){ location.reload(); }); }
var S = {name:null, place:null, t:3.2, w:0, kind:null, from:0, light:"red", greenAt:0, cam:null, camFrom:null, camAt:0, camLong:.01, marks:[], notes:[]};
var W = 0, H = 0, col = 390, rem = 16, ratio = 2;

/* ---- where the camera stands, per screen. The view is centred in the free space between the signs ---- */
function free(){
  var gap = $(".gap", screen); if (!gap) return [0, H]; var r = gap.getBoundingClientRect(); return [clamp(r.top, 0, H), clamp(r.bottom, 0, H)];
}
function fit(f, want){ return clamp((f[1] - f[0]) / want, .5, 1); }   /* a short phone gets a wider view, so nothing on the street hides behind a sign */
var CAMS = {
  today:function(){ var f = free(), m = lerp(f[0], f[1], .43); return {eye:[.35, 7.6, -32.5], at:[.75, 2.0, -4], zoom:1.72 * fit(f, 480), cx:W / 2, cy:m, focus:[1, 0, -6], span:36, haze:[60, 190]}; },
  light:function(){ return {eye:[2.2, 4.1, -19], at:[4.0, 3.7, -7.9], zoom:2.5, cx:W / 2, cy:H * .47, focus:[1, 0, -4], span:34, haze:[60, 190]}; },
  result:function(){ var f = free(), m = lerp(f[0], f[1], .36); return {eye:[.5, 6.6, -29], at:[1.6, 2.9, -4], zoom:1.8 * fit(f, 470), cx:W / 2, cy:m, focus:[1, 0, -4], span:34, haze:[60, 190]}; },
  question:function(){ var f = free(); return {eye:[-7.4, 17, -34], at:[4.3, 0, -4.4], zoom:2.45, cx:W / 2, cy:lerp(f[0], f[1], .56), focus:[4, 0, 0], span:34, haze:[60, 200]}; },
  lesson:function(){ return {eye:[-5.5, 25, -27], at:[4.2, 0, -2.6], zoom:1.72, cx:W / 2, cy:9.6 * rem, focus:[4, 0, 2], span:34, haze:[70, 220]}; },
  learn:function(){ var s = mapScale(); return {map:true, at:[0, 0, (learnH() - learnPad() - screen.scrollTop - H * .8) / (s * .8)], cx:W / 2 - col / 2 + 7.7 * s * (rem > 20 ? .4 : 1), cy:H * .8, scale:s, focus:null, span:Math.max(44, H / s * .72), back:40, front:H / s * 1.25 + 20, sun:[.5, .8, -.42]}; }
};
CAMS.play = function(){ return {eye:[-6.4, 15, -29], at:[4.2, 0, -2.6], zoom:2.28, cx:W / 2, cy:H * .50, focus:[4, 0, 0], span:34, haze:[60, 200]}; };
CAMS.wrong = function(){ var f = free(), c = CAMS.play(); c.cy = lerp(f[0], f[1], .56); c.at = [6.2, 0, -3.4]; c.zoom = 3.2; return c; };
CAMS.right = function(){ var f = free(), c = CAMS.play(); c.cy = lerp(f[0], f[1], .60); c.at = [7.5, 0, .4]; c.zoom = 2.6; return c; };
function blend(a, b, t){ if (!a || a.map || b.map || t >= 1) return b; var o = Object.assign({}, b); ["eye", "at", "focus"].forEach(function(k){ o[k] = b[k].map(function(v, i){ return lerp(a[k][i], v, t); }); }); ["zoom", "cx", "cy"].forEach(function(k){ o[k] = lerp(a[k], b[k], t); }); return o; }
function camTo(name, secs){ S.camFrom = S.camNow || null; S.cam = name; S.camAt = clock.t; S.camLong = calm.matches ? 0 : secs || 0; }

/* ---- the Learn road in pixels ---- */
function mapScale(){ return 10 * (col / 390) * clamp(rem / 16, 1, 1.7); }
function learnPad(){ return 26 * mapScale() * .8 + 40; }
function learnH(){ return learnPad() + (Road.END + 66) * mapScale() * .8; }
function learnY(z){ return learnH() - learnPad() - z * mapScale() * .8; }

/* ---- drawing ---- */
var drawn = "", slow = 0, frames = 0;
function render(force){
  if (!stage || !S.cam || document.hidden && !clock.manual) return;
  var k = S.camLong ? ease((clock.t - S.camAt) / S.camLong) : 1, c = blend(S.camFrom, CAMS[S.cam](), k); S.camNow = c; if (c.map) c.focus = [2, 0, c.at[2] + (c.cy - H / 2) / c.scale / .8];
  var s = {place:S.place, t:S.t, kind:S.kind, w:S.w, night:dark.matches, light:S.light, since:clock.t - S.greenAt, gone:S.gone, tram:S.tram, line:S.name === "today" ? S.line : 1, blink:calm.matches || S.solid ? true : (clock.t * 1.45) % 1 < .55, cam:c};
  if (S.place === "learn"){ s.you = Road.spots[nextLesson()].z - 1; s.youX = 1.45; }
  var key = [s.place, S.t.toFixed(3), S.w.toFixed(3), s.night, s.light, S.light === "green" ? s.since.toFixed(2) : "", s.blink, S.kind, c.map ? c.at[2].toFixed(3) : c.eye.concat(c.at, c.zoom, c.cy).map(function(v){ return v.toFixed(3); }), W, H, ratio].join("|");
  if (key === drawn && !force) return; drawn = key; frames++;
  stage.frame(s);
  S.marks.forEach(function(m){ var w = m.el.offsetWidth, h = m.el.offsetHeight, deep = m.m * h / w * m.long; m.el.style.transform = stage.onRoad(w, h, m.x - m.m / 2, m.z + deep / 2, m.m, deep, .03); });
  S.notes.forEach(function(n){ var p = stage.project(n.at()); n.el.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px) translate(" + (n.dx || "-50%") + "," + (n.dy || "-50%") + ")"; });
}
function tick(dt, unseen){
  clock.t += dt;
  clock.jobs.slice().sort(function(a, b){ return a.at - b.at; }).forEach(function(j){ if (j.at <= clock.t && !j.gone){ j.gone = true; j.fn(); } }); clock.jobs = clock.jobs.filter(function(j){ return !j.gone; });
  var rate = calm.matches ? 0 : 1;
  if (S.name === "question" && !S.kind){ var u = clamp((clock.t - S.from) / 1.7, 0, 1); S.w = calm.matches ? 0 : -1.7 * Math.pow(1 - u, 2.2); rate *= 1 - u; }   /* the town slows down and holds still while you think */
  else if (S.kind){ var end = T.PLAN[S.kind].end; S.w = S.held != null ? S.held : Math.min(clock.t - S.from, end); if (S.loop && clock.t - S.from > end + 1.1) S.from = clock.t + 1.5; if (S.loop && S.w < 0) S.w = Math.max(S.w, -1.5); if (S.w >= end && S.kind === "wrong") rate = 0; }
  S.t += dt * rate; if (!unseen) render();
  if (clock.manual) document.getAnimations().forEach(function(a){ a.pause(); var e = a.effect.getComputedTiming().endTime; a.currentTime = (a.currentTime || 0) + dt * 1000; if (a.currentTime >= e) a.finish(); });
}
function loop(now){
  if (!clock.manual){ var dt = clock.last ? (now - clock.last) / 1000 : 0; clock.last = now;
    /* an older phone gets a slightly softer picture rather than a stutter */
    if (dt > 0 && dt < .5){ slow = slow * .95 + dt * .05; if (slow > .027 && ratio > 1 && frames > 50){ ratio = Math.max(1, ratio - .35); slow = .016; frames = 0; resize(); } }
    tick(Math.min(dt, .05)); }
  requestAnimationFrame(loop);
}
function resize(){
  W = window.innerWidth; H = window.innerHeight; rem = parseFloat(getComputedStyle(root).fontSize); col = Math.min(W, 30 * rem);
  if (rem > 16 && W < 480) col = W; if (stage) stage.size(W, H, Math.min(ratio, window.devicePixelRatio || 1), Math.min(col, 480)); if (S.name === "learn") layRoad(); drawn = ""; render(true); }

/* ---- the screens ---- */
function mark(html, x, z, m, long){ var e = document.createElement("div"); e.className = "road"; e.innerHTML = html; paint.appendChild(e); S.marks.push({el:e, x:x, z:z, m:m, long:long}); return e; }
function note(html, cls, at, dx, dy){ var e = document.createElement("div"); e.className = cls; e.innerHTML = html; notes.appendChild(e); S.notes.push({el:e, at:at, dx:dx, dy:dy}); return e; }
function clear(){ S.marks = []; S.notes = []; paint.textContent = notes.textContent = ""; clock.jobs = []; S.kind = null; S.held = null; S.loop = S.gone = S.solid = false; screen.scrollTop = 0; }
function top(no, label){ return '<div class="top"><button class="stop" data-act="today" aria-label="Stop and go back to Today">' + X + '</button><span class="post-no"><span class="sr">' + label + ' </span>' + no + '</span></div>'; }
function nextLesson(){ return ME.done ? 1 : 0; }
var tail = Q.source.split("#")[1].replace("page=", "");

var SCREENS = {
  today:function(){
    S.place = "lights"; S.light = "red"; S.tram = 38;
    var n = nextLesson(), after = ME.done;
    screen.innerHTML = '<section class="scr tabs lights"><div class="top"><span class="brand">' + LOGO + 'klaar</span></div>' +
      banner('<h1 tabindex="-1">' + (after ? "Next: roundabouts. Fewer signs than you think." : "Next: turn right without cutting off a cyclist.") + '</h1>', "drop") +
      '<div class="gap"></div><p class="sr">' + ME.days + ' days to your exam. ' + ME.today + ' of ' + ME.goal + ' questions done today. The light is red: not klaar yet.</p><div class="signpost">' +
      plank(after ? "learn" : "lesson", after ? "See the road" : "Practise while you wait", "go in", after ? ORDER[1] : "Priority, step " + (stepNo + 1) + " of " + STEPS.length) + '</div></section>';
    mark("<b style='font-size:7rem;line-height:.8'>" + ME.days + "</b><span style='font-size:2.1rem;margin-top:.7rem'>days to go</span>", 1.66, -16.9, 2.45, 1.6);
    mark("<b style='font-size:2.6rem'>" + ME.today + " of " + ME.goal + "</b><span style='font-size:2rem;margin-top:.4rem'>done today</span>", -1.6, -16.9, 2.45, 1.75); S.line = ME.today / ME.goal;
    note("Not klaar yet", "plate", function(){ return [4.15, 2.45, -7.9]; }, "-50%", "0");
    camTo("today", .9);
  },
  learn:function(){
    S.place = "learn";
    var next = nextLesson();
    screen.innerHTML = '<div class="hang scr" style="min-height:0">' + banner('<h1 tabindex="-1">' + ORDER.length + ' lessons, one road. It ends at the exam.</h1>') + '</div><div class="drive"><ol>' + ORDER.map(function(k, i){
      var s = ME.scores[k], st = i === next ? "next" : s >= 8 ? "done" : s ? "read" : "open", steps = window.LESSONS.drive[k].length;
      if (i === 0 && ME.done) { st = "done"; s = ME.score; }
      var tag = st === "next" ? (i === 0 ? "You are here, step " + (stepNo + 1) + " of " + steps : "You are here, " + steps + " steps") : st === "done" ? OK.replace(' class="mark"', "") + "Done, " + s + " of 10 right" : st === "read" ? HALF + "Read, " + s + " of 10 right" : "";
      return '<li class="spot ' + st + '" data-i="' + i + '"><span class="leg" aria-hidden="true"></span><button data-act="spot" data-i="' + i + '"><span class="name">' + esc(k) + (st === "open" ? '<small>' + steps + ' steps</small>' : '') + '</span>' + (tag ? '<span class="tag">' + tag + '</span>' : "") + '</button></li>'; }).join("") + '</ol>' +
      Road.heads.map(function(h, i){ return '<h2 class="place" data-h="' + i + '">' + h.name + '</h2>'; }).join("") + '</div>';
    layRoad(); screen.scrollTop = learnY(Road.spots[next].z) - H * (next ? .55 : .7); camTo("learn", 0);
  },
  lesson:function(){
    S.place = "turn"; S.kind = "right"; S.loop = true; S.from = clock.t + 1.5; if (calm.matches) S.held = T.PLAN.right.still;
    screen.innerHTML = '<section class="scr">' + top((stepNo + 1) + " of " + STEPS.length, "Priority, step") + '<div style="flex:none;height:min(25vh,12.6rem);pointer-events:none"></div><div class="wall">' +
      [[0, 4.8, 12.4], [12, 3.2, 10.4], [22, 1.6, 10.4], [32, 0, 36], [67.6, 1.6, 10.4], [77.6, 3.2, 10.4], [87.6, 4.8, 12.4]].map(function(c){ return '<div class="cap" style="left:' + c[0] + '%;top:' + c[1] + 'rem;width:' + c[2] + '%"></div>'; }).join("") + CAT +
      '<div><h1 tabindex="-1">' + esc(STEP.h) + '</h1><p>' + esc(STEP.t) + '</p><p class="why"><b>Why?</b> ' + esc(STEP.why) + '</p><a class="src" href="' + esc(STEP.src) + '" target="_blank" rel="noopener">The rule: RVV 1990, article 18</a></div><div class="signpost">' + plank("question", "Got it. Ask me", "go") + '</div></div></section>';
    camTo("lesson", 0);
  },
  question:function(){
    S.place = "turn"; S.from = clock.t; S.w = calm.matches ? 0 : -1.7;
    screen.innerHTML = '<section class="scr">' + top("10 of 10", "Question") + banner('<h1 tabindex="-1">' + esc(Q.q) + '</h1>', "ask drop") + '<div class="gap"></div><div class="signpost" role="group" aria-label="What does your car do?">' +
      ACTS.map(function(a, i){ return plank("answer", a.t, "in", null, .12 + i * .07).replace("<button", '<button data-i="' + i + '"').replace("<span>", MOVES[i] + "<span>"); }).join("") + '</div></section>';
    camTo("question", 1.1);
  },
  right:function(){ verdict("right"); }, wrong:function(){ verdict("wrong"); },
  result:function(){
    var ok = ME.score >= 8, q = calm.matches; S.place = "lights"; S.light = "red"; S.tram = -60; S.t = 3; if (ok) ME.done = true;
    screen.innerHTML = '<section class="scr lights"><div class="top" style="visibility:hidden"></div>' +
      banner(ok ? '<h1 tabindex="-1">Klaar. Priority is behind you.</h1><p>' + ME.score + ' out of 10 right. You needed 8.</p>' : '<h1 tabindex="-1">Not klaar yet. One short.</h1><p>' + ME.score + ' out of 10 right. You need 8, and the one you missed is the cyclist.</p>', "drop", q ? 0 : ok ? 2.4 : .7) + '<div class="gap"></div><div class="signpost">' +
      (ok ? plank("learn", "Next stop", "go in", ORDER[1].replace("Priority: ", "").replace(/^./, function(c){ return c.toUpperCase(); }), q ? 0 : 2.9) : plank("retry", "Do that one again", "go in", null, q ? 0 : 1.1)) + plank("today", "Back to today", "back in", null, q ? 0 : ok ? 3.0 : 1.2) + '</div></section>';
    mark("<b style='font-size:8rem;line-height:.8'>" + ME.score + "</b><span style='font-size:1.7rem;margin-top:.5rem'>out of 10</span>", 1.62, -15.7, 2.0, 1.75);
    var pl = note("Not klaar yet", "plate", function(){ return [4.15, 2.45, -7.9]; }, "-50%", "0");
    function green(){ S.light = "green"; S.greenAt = clock.t; pl.textContent = "klaar"; pl.className = "plate on"; if (q) S.gone = true; haptic("green"); tell("Green light. Klaar. " + ME.score + " out of 10 right."); }
    if (ok){ if (q) green(); else { after(1.0, green); after(1.75, function(){ camTo("result", 1.3); }); } } else tell("Red light. Not klaar yet. " + ME.score + " out of 10 right.");
    camTo(ok && !q ? "light" : "result", 0);
  }
};
function tell(t){ say.textContent = ""; setTimeout(function(){ say.textContent = t; }, 30); }

/* ---- answering ---- */
function answer(i, btn){
  var a = ACTS[i], q = calm.matches; if (S.kind) return; haptic("tap");
  S.kind = a.k; S.from = clock.t - S.w; if (a.k === "wrong") ME.missed = true;
  $$(".plank", screen).forEach(function(p){ p.style.animationDelay = ""; p.classList.remove("in"); p.classList.add(p === btn ? "taken" : "out"); p.disabled = true; });
  var b = $(".banner", screen); b.classList.remove("drop"); b.classList.add("lift");
  if (q){ go(a.k); return; }
  camTo("play", 1.2);
  if (a.k === "wrong"){
    after(.5, function(){ haptic("wrong"); note("<i>Tring!</i>", "shout", function(){ var p = T.turnState("wrong", S.w).bike; return [p.x + .55, 2.2, p.z]; }, "0"); });
    after(1.75, function(){ notes.textContent = ""; S.notes = []; note("<i>Hé!</i>", "shout", function(){ var p = T.turnState("wrong", S.w).bike; return [p.x + 1.4, 1.2, p.z - .7]; }, "0"); });
    after(2.9, function(){ go("wrong"); });
  } else { after(2.3, function(){ haptic("right"); }); after(3.5, function(){ go("right"); }); }
}
/* the same street, a moment later, with the reason on the banner */
function verdict(kind){
  var ok = kind === "right", live = S.kind === kind && !calm.matches; S.place = "turn";
  if (!live){ S.kind = kind; S.held = T.PLAN[kind][calm.matches ? "still" : "show"]; }
  if (ok) ME.score = ME.missed ? 7 : 8;
  screen.innerHTML = '<section class="scr">' + top("10 of 10", "Question") + banner('<div class="verdict">' + (ok ? OK : NO) + '<div><h1 tabindex="-1">' + (ok ? "Correct. She rode on, nobody braked." : "Wrong. She had to brake for you.") + '</h1><p>' +
    "You turn, she goes straight on, so she goes first. Separate path or not." + '</p><a class="src" href="' + esc(Q.source) + '" target="_blank" rel="noopener">The rule: traffic booklet, page ' + tail + '</a></div></div>', "drop") + '<div class="gap"></div><div class="signpost">' +
    (ok ? plank("result", "How did I do?", "go in", null, .25) : plank("retry", "Try that again", "go in", null, .25)) + '</div></section>';
  S.solid = true;
  if (!ok){ notes.textContent = ""; S.notes = []; }
  camTo(kind, .7); tell((ok ? "Correct. " : "Wrong. ") + $(".banner p", screen).textContent);
}

/* ---- Learn: hang every sign at its spot along the road ---- */
function layRoad(){
  var s = mapScale(), d = $(".drive", screen), x0 = rem > 20 ? 3.9 * rem : (7.7 + 8.6) * s; if (!d) return; d.style.height = learnH() + "px"; d.style.marginTop = -$(".hang", screen).offsetHeight + "px";
  $$(".spot", d).forEach(function(e){ var p = Road.spots[+e.dataset.i], wide = p.place === "ring" ? 6.6 : p.place === "motor" ? 8.6 : 0; e.style.top = learnY(p.z) + "px"; e.style.left = (rem > 20 ? x0 : Math.max(x0, (7.7 + wide + 1.4) * s)) + "px"; e.style.maxWidth = "calc(100% - " + ((rem > 20 ? x0 : Math.max(x0, (7.7 + wide + 1.4) * s)) + 8) + "px)"; });
  $$(".place", d).forEach(function(e){ var h = Road.heads[+e.dataset.h]; e.style.top = learnY(h.z) - h.up * .6 * s + "px"; if (rem > 20){ e.style.left = "auto"; e.style.right = "10px"; } else { e.style.right = "auto"; e.style.left = (7.7 + h.x - h.up * .34) * s + "px"; } });
}

/* ---- the menu ---- */
var TABS = [["today", "Today"], ["learn", "Learn"], ["question", "Practice"], ["exams", "Exams"]];
nav.innerHTML = '<ul><li class="rider" aria-hidden="true">' + RIDER + '</li>' + TABS.map(function(t){ return '<li><button data-act="' + t[0] + '" data-tab="' + t[0] + '">' + t[1] + '</button></li>'; }).join("") + '</ul>';
var rider = $(".rider", nav), at = 0;
function menu(name){
  var i = name === "learn" ? 1 : 0, on = name === "today" || name === "learn"; nav.hidden = !on; if (!on) return;
  $$("button", nav).forEach(function(b){ if (b.dataset.tab === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  var w = $("ul", nav).offsetWidth / 4; if (i !== at) { rider.classList.toggle("left", i < at); $(".ride", rider).style.setProperty("animation", "none"); } rider.style.transform = "translateX(" + (w * (i + .5) - rider.offsetWidth / 2) + "px)"; at = i;
}

/* ---- going somewhere ---- */
var TRAM = '<svg viewBox="0 0 1500 844" preserveAspectRatio="xMinYMid slice" aria-hidden="true"><path d="M60 0H1440Q1500 300 1500 844H0Q0 300 60 0Z" fill="#EDEBE3"/><path d="M4 600H1498V844H0Z" fill="#1E6B66"/><path d="M4 590H1498V604H3Z" fill="#F6B719"/><rect x="110" y="120" width="1280" height="390" fill="#2A3038"/>' +
  [130, 375, 865, 1110].map(function(x, i){ return '<rect x="' + x + '" y="140" width="225" height="350" fill="#4A6B79"/><path d="M' + (x + 30) + ' 490L' + (x + 130) + ' 140H' + (x + 180) + 'L' + (x + 80) + ' 490Z" fill="#7FA2AE"/><circle cx="' + (x + 120) + '" cy="330" r="42" fill="' + ["#8A5A3E", "#F0C6A2", "#E2AE88", "#C98F6A"][i] + '"/><path d="M' + (x + 45) + ' 490q8-110 75-110t75 110z" fill="' + ["#D7A02C", "#A8322B", "#20303C", "#DCC7A2"][i] + '"/><path d="M' + (x + 78) + ' 326q0-46 42-46t42 46q-42-24-84 0z" fill="' + ["#1D1A1C", "#5B3422", "#C2503A", "#C9A25A"][i] + '"/>'; }).join("") + '<rect x="620" y="110" width="225" height="734" fill="#2A3038"/><rect x="636" y="130" width="92" height="690" fill="#4A6B79"/><rect x="738" y="130" width="92" height="690" fill="#4A6B79"/></svg>';
var busy = false;
function show(name){
  clear(); S.name = name; SCREENS[name](); root.classList.toggle("still", calm.matches); menu(name);
  var h = $("h1", screen); if (h) h.focus({preventScroll:true}); drawn = ""; render(true);
}
function go(name, how){
  if (busy || !SCREENS[name]) return;
  var keep = (name === "right" || name === "wrong") && S.kind === name;
  if (location.hash.slice(1) !== name) history[how === "back" ? "replaceState" : "pushState"](null, "", "#" + name);
  if (keep){ var w0 = S.from, n = S.notes; S.name = name; clock.jobs = []; SCREENS[name](); S.from = w0; menu(name); $("h1", screen).focus({preventScroll:true}); return; }
  var town = {today:"lights", result:"lights", lesson:"turn", question:"turn", right:"turn", wrong:"turn", learn:"learn"}, same = town[name] === S.place;
  if (calm.matches || !S.name || same){ show(name); return; }
  /* another part of town: a tram passes, and there you are */
  busy = true; var left = name === "today" || name === "learn" && S.name !== "today" ; tramEl.style.visibility = "visible"; tramEl.innerHTML = TRAM; var svg = tramEl.firstChild, wide = svg.getBoundingClientRect().width, a = left ? W : -wide, b = left ? -wide : W;
  svg.animate([{transform:"translateX(" + a + "px)"}, {transform:"translateX(" + b + "px)"}], {duration:820, easing:"cubic-bezier(.35,.1,.65,.9)", fill:"both"});
  after(.41, function(){ busy = false; show(name); after(.44, function(){ tramEl.style.visibility = "hidden"; tramEl.textContent = ""; }); });
}
function act(b){
  var a = b.dataset.act;
  if (a === "answer") return answer(+b.dataset.i, b);
  haptic("tap");
  if (a === "retry"){ if (S.name === "result") ME.missed = false; return go("question"); }
  if (a === "question") ME.missed = false;
  if (a === "spot"){ if (+b.dataset.i === 0) return go("lesson"); return sorry("This preview has one lesson: Priority. The other " + (ORDER.length - 1) + " keep their place on the road."); }
  if (a === "exams") return sorry("Mock exams are not in this preview.");
  go(a);
}
function sorry(t){ var h = $(".banner h1", screen); if (!h) return; h.textContent = t; tell(t); var b = $(".banner", screen); b.classList.remove("drop"); void b.offsetWidth; b.classList.add("drop"); if (S.name === "today") drawn = ""; }
document.addEventListener("click", function(e){ var b = e.target.closest("[data-act]"); if (b && !b.disabled) act(b); });
window.addEventListener("popstate", function(){ var n = location.hash.slice(1); busy = false; if (SCREENS[n] && n !== S.name) show(n); });
window.addEventListener("resize", resize); calm.addEventListener("change", function(){ show(S.name); }); dark.addEventListener("change", function(){ drawn = ""; render(true); });
if (window.ResizeObserver) new ResizeObserver(function(){ var r = parseFloat(getComputedStyle(root).fontSize); if (r !== rem) { resize(); menu(S.name); } }).observe($(".rider", nav));

/* for tests and recordings: take over the clock and step it */
window.look = {go:go, show:show, state:S, me:ME, clock:clock, haptic:haptic, turnState:T.turnState, plan:T.PLAN, stage:stage, tick:tick, manual:function(on){ clock.manual = on; clock.last = 0; }, ratio:function(r){ ratio = r; resize(); }};
resize(); show(SCREENS[location.hash.slice(1)] ? location.hash.slice(1) : "today");
if (document.fonts) document.fonts.ready.then(function(){ if (S.name === "learn") layRoad(); drawn = ""; render(true); });
requestAnimationFrame(loop);
})();
