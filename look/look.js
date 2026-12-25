/* Look C, Tegelwijsheid: the seven screens and the finished wall. Everything stays in this page: nothing is saved or sent. */
(function(){
"use strict";
var P = window.PAINT, J = window.JUNCTION, T = window.TILES, app = document.getElementById("app"), live = document.getElementById("live"), note = document.getElementById("note");
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return [].slice.call((r || document).querySelectorAll(s)); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]; }); }
var calmQ = matchMedia("(prefers-reduced-motion: reduce)"), darkQ = matchMedia("(prefers-color-scheme: dark)");
function calm(){ return calmQ.matches; }
function mode(){ return darkQ.matches ? "night" : "day"; }

/* one place for haptics, so the native app can replace it: window.KLAAR_HAPTIC = function(kind){...} */
var BUZZ = {tap:8, set:18, right:[14, 60, 26], wrong:[45, 40, 45], ready:[14, 50, 14, 50, 70]};
function haptic(kind){ if (window.KLAAR_HAPTIC) return window.KLAAR_HAPTIC(kind); try { if (navigator.vibrate) navigator.vibrate(BUZZ[kind]); } catch (e) {} }

/* ---- one clock for everything that moves, so a recording can step it ---- */
var clock = {now:0, manual:false, list:[], raf:0, gen:0};
function tick(t){ clock.now = t; var was = clock.list, keep, gen = clock.gen; clock.list = []; keep = was.filter(function(a){ if (clock.gen !== gen) return false; var u = (t - a.t0 - a.delay) / a.ms; if (u < 0) return true; if (u >= 1){ a.fn(1); if (a.done) a.done(); return false; } a.fn(a.ease(u)); return true; }); if (clock.gen === gen) clock.list = keep.concat(clock.list); }
function loop(t){ clock.raf = 0; if (clock.manual) return; tick(t); if (clock.list.length) clock.raf = requestAnimationFrame(loop); }
function lin(u){ return u; }
function soft(u){ return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
function out(u){ return 1 - Math.pow(1 - u, 3); }
function run(ms, fn, o){ o = o || {}; if (calm()){ fn(1); if (o.done) o.done(); return; }
  clock.list.push({t0:clock.manual ? clock.now : performance.now(), delay:o.delay || 0, ms:ms, fn:fn, ease:o.ease || lin, done:o.done}); if (!clock.manual && !clock.raf) clock.raf = requestAnimationFrame(loop); }
function stopAll(){ clock.list = []; clock.gen++; }

/* ---- what the app knows (made up for this sample, except the lessons, questions and rules) ---- */
var ORDER = LESSON_ORDER.drive, Q = DRIVE.QUESTIONS.filter(function(q){ return q && q.t === "Priority" && /^You turn right\. A cyclist on the separate/.test(q.q); })[0];
/* a second, ordinary question: words to choose from, no car to tap */
var WQ = DRIVE.QUESTIONS.filter(function(q){ return q && /only amber is flashing/.test(q.q); })[0];
var STEP = LESSONS.drive.Priority.filter(function(s){ return s.scene === "turnStraight"; })[0], STEPNO = LESSONS.drive.Priority.indexOf(STEP) + 1, STEPS = LESSONS.drive.Priority.length;
var S = {screen:"today", days:23, before:[1, 1, 1, 0, 1, 1, 0, 1, 1], first:null, pick:null, seen:{}, sel:null, word:null};
var DONE = {"Priority: roundabouts and lights":9, "Priority: special manoeuvres":8, "Priority: crossings and buses":10};
/* sayings: each one is the heading or text of a step in that lesson, said shorter */
var SAY = {"Priority":"If you turn, wait your turn.", "Priority: roundabouts and lights":"Green is no reason to block the junction.", "Priority: special manoeuvres":"Reversing? Everyone goes first.", "Priority: crossings and buses":"Stop for who waits, not only for who walks.", "Traffic controllers":"A raised arm beats a green light."};
function short(t){ t = t.replace(/^Priority: /, ""); return t.charAt(0).toUpperCase() + t.slice(1); }
/* one blunt answer to each wrong one */
var BLUNT = ["The path is separate. The rule is not.", "", "Your indicator is a message, not a ticket.", "It is not a race. Straight on goes first."];
function score(){ var s = S.before.reduce(function(a, b){ return a + b; }, 0); return s + (S.first === Q.c ? 1 : 0); }
function fired(){ return S.first != null && score() >= 8; }
function state(t){ if (t === "Priority") return fired() ? "done" : "read"; if (DONE[t]) return "done"; return t === "Traffic controllers" ? "next" : "clay"; }

var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0E1726"/><circle cx="16" cy="16" r="9.5" fill="#19B35C"/><path d="M11.6 16.3l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function mark(right){ return '<header class="slab w4 mark"><span class="brand">' + LOGO + '<span translate="no">klaar</span></span>' + (right || "") + '</header>'; }
function act(id, text, cls){ return '<button class="act ' + (cls || "") + '" data-act="' + id + '"><span>' + text + '</span></button>'; }
function v(i){ return " v" + (1 + (i * 7 + (i >> 1) * 3) % 4); }
function leave(text){ return '<button class="back" data-go="' + (text === "Your wall" ? "learn" : "today") + '">' + text + '</button>'; }

/* ---- the screens ---- */
var SCREENS = {
  today:function(){
    var f = fired(), t = f ? "Traffic controllers" : "Priority", first = S.first == null, n = first ? 9 : 10;
    return '<main class="wall">' + mark('<span class="where">' + n + ' of 10 today</span>') +
      '<section class="slab w4 big"><canvas class="paint" data-paint="' + (f ? "bigcop" : "bigbike") + '"></canvas><h1>' + SAY[t] + '</h1></section>' +
      (f ? act("go-learn", "Next: traffic controllers") : act("go-lesson", first ? "Finish Priority, one question left" : "Read Priority again")) +
      '<div class="tableau" id="tram" role="img" aria-label="Tram ' + S.days + ' to Exam: ' + S.days + ' days until your exam"></div></main>';
  },
  learn:function(){
    return '<main class="wall">' + mark('<span class="where">' + count() + ' of 27 done</span>') + '<section class="slab w4 lead"><h1>Your wall</h1><p>Tap a tile for its name. Learn it, colour it.</p></section>' + tiles(false) +
      '<div class="slab w4 plate" id="plate" aria-live="polite">' + plate() + '</div></main>';
  },
  lesson:function(){
    return '<main class="wall">' + mark('<span class="where">' + STEPNO + ' of ' + STEPS + '</span>' + leave("Your wall")) + '<div class="tableau" id="scene" data-need="265" role="img" aria-label="A car signals right at a junction. First the cyclist beside it and a woman on foot go straight on. Then the car turns."></div>' +
      '<section class="slab w4 text"><h1>' + esc(STEP.h) + '</h1><p>Here: the cyclist and the walker first. Then you.</p>' +
      '<details><summary>The whole rule, and why</summary><p>' + esc(STEP.t) + '</p><p>' + esc(STEP.why) + '</p><p><a class="src" href="' + esc(STEP.src) + '" target="_blank" rel="noopener">The law itself: RVV 1990, article 18 (in Dutch)</a></p></details></section>' + act("replay", "Show again", "plain half") + act("go-question", "Ask me", "half") + '</main>';
  },
  question:function(){
    return '<main class="wall">' + mark('<span class="where">Question 10 of 10</span>' + leave("Stop")) + '<div class="tableau" id="scene" data-need="150" role="img" aria-label="' + esc("Your car, signalling right, before a side street on the right. A cyclist rides on the red cycle path to the right of your car, in the same direction.") + '"></div><div class="wall w4" id="panel" style="padding:0">' + ask() + '</div></main>';
  },
  words:function(){
    return '<main class="wall">' + mark('<span class="where">Question 9 of 10</span>' + leave("Stop")) + '<div class="tableau" id="amber" role="img" aria-label="A traffic light with only the amber lamp on"></div><section class="slab w4 ask"><h1 id="q">' + esc(WQ.q) + '</h1></section><div class="wall w4" id="lines">' +
      WQ.o.map(function(o, i){ return '<button class="slab ans" data-word="' + i + '"><canvas class="paint" data-paint="blank"></canvas><span>' + esc(o) + '</span></button>'; }).join("") + '</div></main>';
  },
  result:function(){
    var ok = fired(), n = score();
    function cell(t, i){ var s = state(t); return '<div class="tile mini ' + (i > 7 ? "nx nx2 " : i > 3 ? "nx " : "") + (s === "clay" ? "clay" : s === "next" ? "slip" : "") + v(i) + '" role="img" aria-label="' + esc(t + ": " + WORDS(t).toLowerCase()) + '"><canvas class="paint" data-paint="mini" data-t="' + esc(t) + '" data-s="' + s + '"></canvas></div>'; }
    return '<main class="wall">' + mark('<span class="where">Priority</span>') + '<section class="slab w4 score"><div class="n" aria-hidden="true">' + n + '</div><div><small aria-hidden="true">out of 10</small><h1><span class="sr">' + n + ' out of 10. </span>' + (ok ? "Enough." : n === 7 ? "One short." : "Not yet.") + '</h1><p>' + (ok ? "Up it goes. Hats off." : "Eight makes a lesson done. The heron counted.") + '</p></div></section>' + strip() +
      '<div class="set w4"><div class="hole" role="img" aria-label="' + (ok ? "Your Priority tile, painted, being set into the wall" : "Your Priority tile, still pale, leaning in its gap in the wall. A heron looks at it.") + '"><div class="drop ' + (ok ? "" : "slip") + '" id="drop"><canvas class="paint" data-paint="mini" data-t="Priority" data-s="' + state("Priority") + '"></canvas>' + (ok ? '<canvas class="paint" id="hatsoff" data-paint="mini" data-t="Priority" data-s="done" data-mood="tip"></canvas><div class="shine" id="dropshine"></div>' : "") + '</div>' + (ok ? '<canvas class="paint" id="mortar" data-paint="mortar"></canvas>' : '<canvas class="paint" data-paint="watch"></canvas>') + '</div>' + ORDER.slice(1, 12).map(function(t, i){ return cell(t, i + 1); }).join("") + '</div>' +
      (ok ? act("go-learn", "Back to your wall") : act("go-lesson", "Read Priority again")) + '</main>';
  },
  finished:function(){
    return '<main class="wall">' + mark('<span class="where">Preview</span>' + leave("Your wall")) + tiles(true) +
      '<div class="slab w4 road" id="road"></div><section class="slab w4 fin"><h1><span class="g">Klaar.</span> Go take your exam.</h1><p>27 lessons done. Klaar is Dutch for ready.</p></section>' + act("mock", "Start a mock exam") + '</main>';
  }
};
function count(){ return ORDER.filter(function(t){ return state(t) === "done"; }).length; }
function WORDS(t){ var s = state(t); return s === "done" ? "Done, " + (t === "Priority" ? score() : DONE[t]) + " of 10 right" : s === "read" ? "Read, " + score() + " of " + (S.first == null ? 9 : 10) + " right" : s === "next" ? "Next lesson" : "Not started"; }
/* the wall: 27 lessons in the app's order, and one traffic light over eight tiles that waits for you from the first day */
function tiles(all){
  return '<div class="five w4">' + ORDER.map(function(t, i){ var s = all ? "done" : state(t), c = '<canvas class="paint" data-paint="mini" data-t="' + esc(t) + '" data-s="' + s + '"></canvas>'; return all ? '<div class="tile mini' + v(i) + '">' + c + '<div class="glow"></div></div>' :
      '<button class="tile mini ' + (s === "clay" ? "clay" : s === "read" || s === "next" ? "slip" : "") + v(i) + '" data-lesson="' + esc(t) + '" aria-label="' + esc(t + ". " + WORDS(t)) + '"' + (sel() === t ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + c + (s === "next" ? '<span class="soon">Next</span>' : "") + '</button>'; }).join("") +
    (all ? '<div class="light" id="bigL"><canvas class="paint" data-paint="tower" data-s="red"></canvas><canvas class="paint" id="greenlight" data-paint="tower" data-s="green" style="opacity:0"></canvas><canvas class="paint" data-paint="joints"></canvas>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function(i){ return '<i class="cover" style="left:' + (i % 2) * 50 + '%;top:' + (i >> 1) * 25 + '%"></i>'; }).join("") + '</div>' :
      '<button class="light slip" data-act="go-finished" aria-label="The last piece: a green light, when all 27 lessons are done. See the finished wall."><canvas class="paint" data-paint="tower" data-s="next"></canvas><canvas class="paint" data-paint="joints"></canvas></button>') + '</div>';
}
function sel(){ return S.sel || (fired() ? "Traffic controllers" : "Priority"); }
function plate(){ var t = sel(), s = state(t); return '<div><b>' + esc(short(t)) + '</b><span>' + WORDS(t) + '</span></div>' + (t === "Priority" ? '<button class="open" data-act="go-lesson">' + (s === "done" ? "Read again" : "Finish it") + '</button>' : '<span class="only">Only Priority opens in this sample</span>'); }
function strip(){
  var a = S.before.concat([S.first === Q.c ? 1 : 0]), bad = []; a.forEach(function(x, i){ if (!x) bad.push("question " + (i + 1)); });
  return '<div class="ten" role="img" aria-label="Wrong: ' + bad.join(", ") + '. The rest were right.">' + a.map(function(x, i){ return '<i><canvas class="paint" data-paint="' + (x ? "wheel" : "cracked") + '" data-i="' + i + '"></canvas></i>'; }).join("") + '</div>';
}
/* the answers are in the street: two real buttons, one over the car and one over the rider */
function ask(){ return '<section class="slab w4 ask"><div><h1 id="q">' + esc(Q.q) + '</h1><p>Tap who goes first.</p></div></section><button class="target" data-ans="0" aria-label="You go first"><span>You</span></button><button class="target" data-ans="' + Q.c + '" aria-label="The cyclist goes first"><span>The cyclist</span></button>'; }
function reply(ok, head, blunt, text, src, mood, dry){
  var pg = /page=(\d+)/.exec(src);
  return '<section class="slab w4 verdict ' + (ok ? "yes" : "no") + '"><h1 tabindex="-1" id="verdict"><span class="word">' + (ok ? "Correct." : "Wrong.") + '</span> ' + head + '</h1></section><div class="tile why"><canvas class="paint" data-paint="him" data-mood="' + mood + '"></canvas></div><div class="slab w3 whytext v2"><p>' + (blunt ? "<b>" + blunt + "</b> " : "") + esc(text) + (dry ? " <b>" + dry + "</b>" : "") + '</p><p><a class="src" href="' + esc(src) + '" target="_blank" rel="noopener">The rule in English, page ' + pg[1] + '</a></p></div>';
}
function verdict(ok){
  return reply(ok, ok ? SAY.Priority : "He had to brake.", ok ? "" : BLUNT[S.pick], Q.e + (ok && S.first !== S.pick ? " Your first answer is the one that counts." : ""), Q.source, ok ? "tip" : "judge", ok ? "" : "The heron saw that.") +
    (ok ? act("go-result", "See your score") : act("retry", "Try it again", "plain half") + act("go-result", "Your score", "half"));
}

/* ---- painting the canvases a screen asked for ---- */
function sized(c, fn, seed){ var p = c.parentNode, w = p.clientWidth, h = p.clientHeight, b = new P.Brush(c, w, h, mode(), seed || 7); fn(b, w, h); b.grain(); }
/* tiles in one of their states: dotted, painted, fired */
function motif(c, w, h, cx, cy, s, t, st, r){
  var b, col = getComputedStyle(document.documentElement).getPropertyValue("--slipink").trim();
  if (st === "next" || st === "clay"){ b = st === "next" ? new P.Pounce(c, w, h, mode(), 9, col) : new P.Press(c, w, h, mode(), 9, getComputedStyle(document.documentElement).getPropertyValue("--clayink").trim()); b.at(cx, cy, s, function(){ T.T[t](b, {}); }); return; }
  var half = null; if (st === "read"){ half = document.createElement("canvas"); b = new P.Pounce(half, w, h, mode(), 9, col); b.gap = w > 130 ? 5.4 : 3.4; b.at(cx, cy, s, function(){ T.T[t](b, {}); }); }
  b = new P.Brush(c, w, h, mode(), 9 + t.length); T.corners(b, w, h, r); b.at(cx, cy, s, function(){ T.T[t](b, {on:st === "green" ? "green" : "red", mood:c.dataset.mood}); }); b.grain(); if (!half) gloss(b, w, h, r); else { /* the painter stopped halfway: colour below a slanted edge, his dots above it */
    var x = b.c, d = c.width / w; x.save(); x.setTransform(d, 0, 0, d, 0, 0); x.beginPath(); x.moveTo(w * .5, -2); x.lineTo(w + 2, -2); x.lineTo(w + 2, h + 2); x.lineTo(w * .62, h + 2); x.quadraticCurveTo(w * .5, h * .6, w * .58, h * .3); x.closePath(); x.globalCompositeOperation = "destination-out"; x.fill(); x.clip(); x.globalCompositeOperation = "source-over"; x.drawImage(half, 0, 0, w, h); x.restore(); }
  c.style.opacity = st === "green" ? 0 : 1;
}
/* what the kiln adds: the window of the room, caught in the glaze */
function gloss(b, w, h, r){ var x = r * 1.1, y = r * 1.25, k = w > 130 ? 1 : .62, a = mode() === "day" ? 1 : .62; [[0, 0, 0, 24], [6, -3, 6, 11]].forEach(function(l){ b.line("M" + (x + l[0] * k) + " " + (y + (l[1] + 18) * k) + "Q" + (x + (l[0] - 2) * k) + " " + (y + (l[1] + 4) * k) + " " + (x + (l[0] + 9) * k) + " " + (y + (l[1] - 9) * k), 3.4 * k, {color:mode() === "day" ? "#fff" : "#FFE2B0", a:a}); }); }
var PAINTERS = {
  /* dotted corners on bare clay slip: waiting for paint */
  blank:function(c){ var p = c.parentNode, w = p.clientWidth, h = p.clientHeight, b = new P.Pounce(c, w, h, mode(), 5, css("--slipink")); [[0, 0, 0], [w, 0, 90], [w, h, 180], [0, h, 270]].forEach(function(q){ var d = "", i, a; for (i = 0; i <= 8; i++){ a = (q[2] + i / 8 * 90) * Math.PI / 180; d += (i ? "L" : "M") + (q[0] + Math.cos(a) * 24) + " " + (q[1] + Math.sin(a) * 24); } b.line(d, 1.4); }); },
  glazed:function(c){ sized(c, function(b, w, h){ T.corners(b, w, h, h > 115 ? 26 : 17); /* a brushed border, a tulip in the middle of each long side */
    b.line("M30 5Q" + w / 2 + " 8 " + (w - 30) + " 5M30 " + (h - 5) + "Q" + w / 2 + " " + (h - 8) + " " + (w - 30) + " " + (h - 5), 2); b.line("M5 30Q7 " + h / 2 + " 5 " + (h - 30) + "M" + (w - 5) + " 30Q" + (w - 7) + " " + h / 2 + " " + (w - 5) + " " + (h - 30), 2);
    (h > 135 ? [[w / 2, 5, 1], [w / 2, h - 5, -1]] : [[w * .76, h - 5, -.8]]).forEach(function(q){ b.at(q[0], q[1], 1.3, function(){ var f = q[2]; b.body("M-7 0R-9 " + 9 * f + " -5 " + 13 * f + " 0 " + 8 * f + " 5 " + 13 * f + " 9 " + 9 * f + " 7 0Z", .5, 1.1, {red:1}); b.line("M-9 " + f + "Q-20 " + 9 * f + " -28 " + 2 * f + "M9 " + f + "Q20 " + 9 * f + " 28 " + 2 * f, 2.4, {tone:.6}); }); }); }, 8); },
  broken:function(c){ var p = c.parentNode, w = p.clientWidth, h = p.clientHeight, b = new P.Brush(c, w, h, mode(), 8), x = b.c, n = mode() === "night", q = [[.66, 1], [1, 1], [1, .5], [.93, .56], [.86, .52], [.82, .7], [.74, .78]];
    function path(dx, dy, r){ x.save(); x.translate(w * .85 + dx, h * .8 + dy); x.rotate(r); x.translate(-w * .85, -h * .8); x.beginPath(); q.forEach(function(a, i){ x[i ? "lineTo" : "moveTo"](a[0] * w, a[1] * h); }); x.closePath(); x.restore(); }
    path(0, 0, 0); x.fillStyle = n ? "#7A4430" : "#C08A63"; x.fill(); x.save(); x.clip(); x.strokeStyle = n ? "#54301F" : "#9C6A47"; x.lineWidth = 1.4; for (var i = 0; i < 9; i++){ x.beginPath(); x.moveTo(w * .5, h - i * 9); x.quadraticCurveTo(w * .75, h - i * 9 - 5, w, h - i * 9 + 2); x.stroke(); }
    path(8, 12, .13); x.fillStyle = n ? "#C98A62" : "#8A5634"; x.fill(); path(8, 9, .13); x.fillStyle = css("--slip"); x.fill(); x.restore(); x.strokeStyle = n ? "#1a0d12" : "#7A4A2C"; x.lineWidth = 1.6; path(0, 0, 0); x.stroke();
    b.line("M" + w * .86 + " " + h * .52 + "L" + w * .9 + " " + h * .34 + "L" + w * .87 + " " + h * .2 + "L" + w * .92 + " 0", 1.8, {color:n ? "#1a0d12" : "#7A4A2C"}); b.line("M" + w * .9 + " " + h * .34 + "L" + w * .96 + " " + h * .26 + "L" + w + " " + h * .29, 1.2, {color:n ? "#1a0d12" : "#7A4A2C"}); },
  mortar:function(c){ sized(c, function(b, w, h){ var g = {color:css("--grout"), px:1, taper:0, wob:1.4}, r = P.rng(6); b.line("M2 2L" + (w - 2) + " 2L" + (w - 2) + " " + (h - 2) + "L2 " + (h - 2) + "L2 1", 9, g); for (var i = 0; i < 26; i++){ var a = r(), s = Math.floor(r() * 4), q = 3 + r() * 5; b.wash(P.el(s === 0 ? 3 : s === 1 ? w - 3 : a * w, s === 2 ? 3 : s === 3 ? h - 3 : a * h, q, q * .8), .1, {color:css("--grout"), streak:0, pool:0}); } }, 6); },
  watch:function(c){ sized(c, function(b, w, h){ J.heron(b, w * .84, h - 10, w / 78, true); }, 6); },
  him:function(c){ sized(c, function(b, w, h){ b.at(w * .53, h - 2 + 58 * w / 97, w / 97, function(){ T.bust(b, c.dataset.mood); }); }, 6); },
  corners:function(c){ sized(c, function(b, w, h){ T.corners(b, w, h, 19); }, 3); },
  wheel:function(c){ sized(c, function(b, w){ var k = w / 2; b.at(k, k, w / 40, function(){ b.line(P.el(0, 0, 12, 12), 2.2); for (var i = 0; i < 8; i++){ var a = i / 8 * 6.283 + .2; b.line("M0 0L" + Math.cos(a) * 11 + " " + Math.sin(a) * 11, .8, {tone:mode() === "night" ? .1 : .6}); } b.wash(P.el(0, 0, 2.4, 2.4), .9, {flat:1}); }); }, 3 + +c.dataset.i); },
  cracked:function(c){ sized(c, function(b, w){ b.at(w / 2, w / 2, w / 40, function(){ b.line(P.el(0, 0, 12, 12), 2, {tone:mode() === "night" ? .4 : .3}); b.line("M-9 -20L-3 -8L-6 -1L3 5L1 12L8 20M-6 -1L-20 5M3 5L20 0", 1.5); }); }, 4); },
  mini:function(c){ var w = c.parentNode.clientWidth; motif(c, w, w, w / 2, w / 2, w / 100 * .76, c.dataset.t, c.dataset.s, w > 130 ? 36 : 12); },
  tower:function(c){ var p = c.parentNode, w = p.clientWidth, h = p.clientHeight, st = c.dataset.s, k = h / 104, b = st === "next" ? new P.Pounce(c, w, h, mode(), 9, css("--slipink")) : new P.Brush(c, w, h, mode(), 9), on = st === "green"; if (st === "next") b.dots = function(d, gap, q, o){ return P.Pounce.prototype.dots.call(b, d, 6.4, 1.7, o); };
    b.at(w / 2, h * .485, k, function(){ if (on || st === "red"){ var y = on ? 12 : -32, i, a; for (i = 0; i < 18; i++){ a = i / 18 * 6.283; b.line("M" + Math.cos(a) * 18.5 + " " + (y + Math.sin(a) * 16) + "L" + Math.cos(a) * (i % 2 ? 23 : 25) + " " + (y + Math.sin(a) * (i % 2 ? 21 : 25)), .9, {color:on ? (mode() === "day" ? "#138A4A" : "#5BE08F") : (mode() === "day" ? "#C44E36" : "#FF8A70")}); } } T.T.light(b, {on:on ? "green" : "red"}); }); b.grain(); if (on) c.style.opacity = 0; },
  joints:function(c){ var p = c.parentNode; grout(p, p.clientWidth, p.clientHeight, 2, 4); c.remove(); },
  bigbike:function(c){ sized(c, function(b, w, h){ var k = w / 390; T.corners(b, w, h, 34); var foot = h - 30 * k; b.at(w * .665, foot - 45 * k, 1.36 * k, function(){ T.burgher(b, {heron:1}); }); ground(b, w, foot, k); }, 12); },
  bigcop:function(c){ sized(c, function(b, w, h){ var k = w / 390; T.corners(b, w, h, 34); var foot = h - 30 * k; b.at(w * .7, foot - 108 * k, 2.2 * k, function(){ T.T["Traffic controllers"](b); }); ground(b, w, foot, k); }, 12); }
};
function ground(b, w, y, k){ var r = P.rng(8); b.line("M" + w * .08 + " " + (y - 3) + "Q" + w * .5 + " " + (y - 7) + " " + w * .92 + " " + (y - 2), 1.3, {tone:.6}); for (var i = 0; i < 12; i++){ var x = w * (.1 + r() * .8); b.line("M" + x + " " + (y - 2) + "Q" + (x + 1) + " " + (y - 8) + " " + (x + 4 + r() * 3) + " " + (y - 9 - r() * 4), 1.2, {tone:.7}); } }
function css(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function innerWidthT(){ return app.clientWidth / 4; }
function paintAll(root){ $$("[data-paint]", root).forEach(function(c){ PAINTERS[c.dataset.paint](c); }); lamps(); }
/* night: one warm lamp, high on the left; every tile takes one flat step of its light */
function lamps(){ var r = app.getBoundingClientRect(); $$(".tile,.slab,.act,.light", app).forEach(function(e){ var a = "0"; if (mode() === "night"){ var q = e.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - r.left, (q.top + q.height / 2 + scrollY - 250) * .8); a = (Math.max(0, .1 - Math.floor(d / 78) * .02)).toFixed(3); } e.style.setProperty("--lamp", a); }); }

/* ---- pictures over many tiles ---- */
function layer(box, w, h, fn, seed, cls){ var c = document.createElement("canvas"); c.className = cls || "paint"; box.appendChild(c); var b = new P.Brush(c, w, h, mode(), seed || 5); fn(b); return c; }
/* joints, small differences in glaze between tiles, a chip here and there, and at night the lamp */
function grout(box, w, h, cols, rows){
  layer(box, w, h, function(b){
    var c = b.c, t = w / cols, r = P.rng(cols * 31 + rows), i, j, g = getComputedStyle(document.documentElement).getPropertyValue("--grout").trim(), night = mode() === "night";
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++){
      var k = r(); c.globalAlpha = .015 + r() * .05; c.fillStyle = k < .45 ? "#20408F" : k < .7 ? "#fff" : "#C9B27A"; c.fillRect(i * t, j * t, t, t);
      if (night){ var d = Math.hypot((i + .5) * t, ((j + .5) * t - 200) * .8); c.globalAlpha = Math.max(0, .1 - Math.floor(d / 90) * .02); c.fillStyle = "#FFC98A"; c.fillRect(i * t, j * t, t, t);
        /* the lamp itself, caught in the glaze of the tiles close to it */
        if (d < 250){ c.globalAlpha = d < 130 ? .5 : .26; c.fillStyle = "#FFE7BE"; c.beginPath(); c.moveTo(i * t + 6, j * t + 26); c.quadraticCurveTo(i * t + 6, j * t + 8, i * t + 17, j * t + 5); c.quadraticCurveTo(i * t + 9, j * t + 12, i * t + 9, j * t + 27); c.fill(); } }
      c.globalAlpha = night ? .1 : .5; c.fillStyle = "#fff"; c.fillRect(i * t + 1.4, j * t + 1.4, t - 2.8, 1); c.fillRect(i * t + 1.4, j * t + 1.4, 1, t - 2.8);
      c.globalAlpha = .16; c.fillStyle = "#0B1A55"; c.fillRect(i * t + 1.4, j * t + t - 2.6, t - 2.8, 1.2); c.fillRect(i * t + t - 2.6, j * t + 1.4, 1.2, t - 2.8);
    }
    c.globalAlpha = 1;
    for (i = 1; i < cols; i++) b.line("M" + i * t + " 0V" + h, 2, {color:g, taper:0, wob:.25, px:1}), c.fillStyle = g, c.fillRect(i * t - .8, 0, 1.6, h);
    for (j = 1; j < rows; j++) b.line("M0 " + j * t + "H" + w, 2, {color:g, taper:0, wob:.25, px:1}), c.fillStyle = g, c.fillRect(0, j * t - .8, w, 1.6);
    for (i = 0; i < 5; i++){ var x = Math.floor(1 + r() * (cols - 1)) * t, y = Math.floor(1 + r() * (rows - 1)) * t; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 + r() * 4, y); c.lineTo(x, y + 3 + r() * 4); c.fill(); }
  }, 3);
}
function overlay(box, w, cols, rows){ /* one veil and one ember per tile: unfired paint is dull, the kiln burns it off tile by tile */
  var t = w / cols, out = []; for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++){ var o = {x:(i + .5) * t, y:(j + .5) * t}; ["veil"].forEach(function(k){ var e = document.createElement("div"); e.className = k; e.style.cssText = "left:" + i * t + "px;top:" + j * t + "px;width:" + t + "px;height:" + t + "px"; box.appendChild(e); o[k] = e; }); out.push(o); } return out;
}

var scene = null, CACHE = {}, LIGHTS = {}, warmT = 0;
/* one figure at a time, only while nothing moves, so the street opens without a wait */
function warm(){ clearTimeout(warmT); warmT = setTimeout(function(){ if (S.screen !== "today" && S.screen !== "learn") return; if (clock.list.length) return warm(); var id = mode() + app.clientWidth; if (warm.id === id) return; warm.id = id;
  var d = document.createElement("div"); d.className = "tableau"; d.dataset.need = 150; d.style.cssText = "position:absolute;visibility:hidden;left:0;top:0;width:" + app.clientWidth + "px"; document.body.appendChild(d); var jobs = stage(d, "question", true); d.remove();
  (function next(){ if (!jobs.length || (S.screen !== "today" && S.screen !== "learn")) return; var j = jobs.shift(); j[0].get(j[1]); warmT = setTimeout(next, 40); })(); }, 500); }
/* the path the turning car follows: straight up its lane, then a tight right turn into the near lane */
var LANE = 1.52, R = 4.3, Y1 = -4, ARC = R * Math.PI / 2;
function onPath(s){ /* s = 0 where the turn starts */ if (s < 0) return {x:LANE, y:Y1 + s, h:0}; if (s < ARC){ var a = s / R; return {x:LANE + R - R * Math.cos(a), y:Y1 + R * Math.sin(a), h:a * 180 / Math.PI}; } return {x:LANE + R + s - ARC, y:Y1 + R, h:90}; }
var WAIT = 1.35, HOLD = -2.4, BIKE0 = -9.1, BX = 5.15;
function mix(a, b, u){ return a + (b - a) * Math.max(0, Math.min(1, u)); }
/* both hands stay on the bars until he is well past the car: a hand in the air before that would read as a signal */
var PAST = 5.2, WALK = 7;
/* where everything is at second t. Pure, so a frame can be checked on its own. */
var PLAYS = {
  arrive:{ms:1500, at:function(t){ var u = out(Math.min(1, t / 1.5)); return {car:mix(-13, HOLD, u), bike:mix(-19, BIKE0, u), ped:u < 1 ? t * 1.1 : 0, blink:1}; }},
  right:{ms:3700, at:function(t){ var u = soft(Math.min(1, t / 2.5)); return {car:t < 1.62 ? mix(HOLD, WAIT, soft(Math.min(1, t / 1.1))) : mix(WAIT, 9.8, soft(Math.min(1, (t - 1.62) / 1.9))), bike:mix(BIKE0, 6.4, u), ped:u * 3.6, tip:mix(BIKE0, 6.4, u) > PAST, blink:t < 3.1 ? 1 : 0}; }},
  wrong:{ms:2300, at:function(t){ var u = Math.min(1, t / 1.35), b = t / 1.25; return {car:mix(HOLD, 5.5, u < .82 ? u * 1.08 : .8856 + .1144 * out((u - .82) / .18)), bike:mix(BIKE0, -7.2, b < .55 ? b * 1.36 : .748 + .252 * out((Math.min(1, b) - .55) / .45)), ped:Math.min(b, .5) * 1.4, brake:b >= .55, skid:Math.max(0, Math.min(1, (b - .55) / .45)), shout:t > .95 ? Math.min(1, (t - .95) / .12) : 0, feather:mix(0, 1, (t - .75) / 1.5), blink:1, look:t > .9}; }},
  lesson:{ms:6200, at:function(t){ var w = mix(-9.4, 7.6, (t - .2) / 4.4), go = 3.75; return {car:t < go ? mix(HOLD - 1.4, WAIT, soft(Math.min(1, t / 1.4))) : mix(WAIT, 9.6, soft(Math.min(1, (t - go) / 2.2))), bike:mix(-10.5, 18, soft(Math.min(1, t / 4.2))), tip:mix(-10.5, 18, soft(Math.min(1, t / 4.2))) > PAST, ped:t * 1.3, walk:Math.min(w, 7), blink:t < 5.5 ? 1 : 0, nums:1}; }}
};
/* calm version: no travel, one clear still per moment */
var STILL = {arrive:1.5, right:3.7, wrong:2.3, lesson:2.05};
function stage(box, kind, quiet, more){
  var w = box.clientWidth, t = w / 4, rows = Math.max(4, Math.min(5, Math.floor((innerHeight - 46 - parseFloat(getComputedStyle(app).paddingTop) - box.dataset.need) / t))), h = rows * t + (more || 0), zoom = Math.max(1.15, Math.min(1.5, h / w * 390 / 345)), k = w / 390 * zoom, left = 217 - 195 / zoom, up = 482 - h / k; box.style.height = h + "px"; box.innerHTML = "";
  var ground = layer(box, w, h, function(b){ b.at(-left * k, -up * k, k, function(){ J.ground(b); }); b.grain(); });
  /* the painter leaves a light rim round whoever matters, so nobody gets lost in the blue */
  function rim(f, shade, sw, sh){ var o = document.createElement("canvas"), b = new P.Brush(o, sw * k, sh * k, mode(), 22), x = b.c, s = document.createElement("canvas"), y = s.getContext("2d"), q = 2.6 * b.dpr; b.at(0, 0, k, function(){ shade(b); });
    s.width = f.width; s.height = f.height; for (var i = 0; i < 12; i++) y.drawImage(f, Math.cos(i / 12 * 6.283) * q, Math.sin(i / 12 * 6.283) * q); y.globalCompositeOperation = "source-in"; y.fillStyle = mode() === "day" ? "#FBFBF6" : "#FFF1D8"; y.fillRect(0, 0, s.width, s.height);
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(s, 0, 0); x.drawImage(f, 0, 0); return o; }
  function sprite(name, sw, sh, fns, z){ var id = name + mode() + k.toFixed(4); /* several frames, one canvas; drawn again only when the frame changes */
    var c = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1), frames = CACHE[id] || (CACHE[id] = {}), cur = null; c.className = "actor"; c.width = sw * k * dpr; c.height = sh * k * dpr; c.style.width = sw * k + "px"; c.style.height = sh * k + "px"; c.style.zIndex = z || 1; box.appendChild(c);
    function get(n){ if (!frames[n]){ var f = document.createElement("canvas"), b = new P.Brush(f, sw * k, sh * k, mode(), 21); b.at(0, 0, k, function(){ fns(b, n, "figure"); }); b.grain(); frames[n] = rim(f, function(b){ fns(b, n, "shadow"); }, sw, sh); } return frames[n]; }
    return {el:c, get:get, show:function(n){ if (n === cur) return; cur = n; var x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); x.drawImage(get(n), 0, 0); }, to:function(x, y, on){ c.style.visibility = on === false ? "hidden" : "visible"; c.style.transform = "translate3d(" + ((x - left) * k - sw * k / 2).toFixed(2) + "px," + ((y - up) * k - sh * k * .62).toFixed(2) + "px,0)"; }};
  }
  var m = mode(), lid = m + k.toFixed(4), lights = LIGHTS[lid] || (LIGHTS[lid] = {});
  var skid = document.createElement("canvas"); skid.className = "actor"; box.appendChild(skid);
  (function(){ var a = J.pr(BX, -11.6), z = J.pr(BX, -8.9), sw = z[0] - a[0] + 8, sh = a[1] - z[1] + 6, b = new P.Brush(skid, sw * k, sh * k, m, 4); b.at(0, 0, k, function(){ b.line("M4 " + (sh - 3) + "L" + (sw - 4) + " 3", 3.4, {color:m === "day" ? "#3a1512" : "#1c0a14", a:.75}); }); skid.style.transform = "translate(" + (a[0] - 4 - left) * k + "px," + (z[1] - 3 - up) * k + "px)"; skid.style.opacity = 0; })();
  var heron = sprite("heron", 66, 92, function(b, n, part){ if (part === "figure") J.heron(b, 33, 57, 1.1, n === "look"); }, 1), walker = kind === "lesson" ? sprite("walker", 70, 110, function(b, n, part){ J.walker(b, 28, 68.2, n, part); }, 1) : null;
  var bike = sprite("bike", 84, 130, function(b, n, part){ J.bike(b, 42, 80.6, n === "tip" ? 1 : n * Math.PI / 4, {brake:n === "brake", tip:n === "tip", part:part}); }, 3), car = sprite("car", 130, 120, function(b, n, part){ var l = J.car(b, 65, 74.4, n * 7.5, {tone:.76, hat:1, part:part}); if (l) lights[n] = l; }, 2), plume = sprite("plume", 34, 26, function(b, n, part){ if (part === "figure") J.feather(b, 17, 13); }, 3);
  var hp = J.pr(11, -8.7); heron.show("rest"); heron.to(hp[0], hp[1]); plume.show(0);
  var jobs = []; [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].forEach(function(n){ jobs.push([car, n]); }); [0, 1, 2, 3, 4, 5, 6, 7, "brake", "tip"].forEach(function(n){ jobs.push([bike, n]); }); jobs.push([heron, "look"]);
  if (quiet) return jobs; jobs.forEach(function(j){ j[0].get(j[1]); });
  function star(){ var c = document.createElement("canvas"); c.className = "actor"; c.style.zIndex = 4; var b = new P.Brush(c, 22 * k, 22 * k, m, 2); b.at(11 * k, 11 * k, k, function(){ b.wash(P.el(0, 0, 3.6, 3.6), 0, {color:"#F7A51C", streak:0, pool:0}); for (var i = 0; i < 8; i++){ var a = i / 8 * 6.283 + .2; b.line("M" + Math.cos(a) * 5.4 + " " + Math.sin(a) * 5.4 + "L" + Math.cos(a) * 9 + " " + Math.sin(a) * 9, 1.8, {color:m === "day" ? "#D9780A" : "#FFC04A"}); } }); box.appendChild(c); return c; }
  var s1 = star(), s2 = star();
  function tag(html, cls){ var e = document.createElement("div"); e.className = cls; e.innerHTML = html; e.style.zIndex = 10; box.appendChild(e); return e; }
  var you = tag(kind === "lesson" ? "Then you" : "You", "you"), one = kind === "lesson" ? tag("First", "you") : null, two = kind === "lesson" ? tag("First", "you") : null, shout = tag("Tring!", "shout");
  var groutBox = document.createElement("div"); groutBox.className = "paint"; groutBox.style.zIndex = 6; box.appendChild(groutBox); grout(groutBox, w, h, 4, Math.ceil(h / t - .02));
  var veilBox = document.createElement("div"); veilBox.className = "paint"; veilBox.style.zIndex = 7; box.appendChild(veilBox); var veils = kind === "lesson" ? [] : overlay(veilBox, w, 4, rows);
  var api = {car:car.el, bike:bike.el, left:left, ground:ground, kind:kind, box:box, w:w, h:h, k:k, up:up, veils:veils, rows:rows, last:null, put:function(o, sec){
    api.last = o; var c = onPath(o.car), f = Math.round(c.h / 7.5), p = J.pr(c.x, c.y), l;
    car.show(f); car.to(p[0], p[1]); l = lights[f]; var on = o.blink && (calm() || sec == null || (sec * 1.6) % 1 < .55);
    [[s1, l.rear], [s2, l.front]].forEach(function(q){ q[0].style.opacity = on ? 1 : 0; q[0].style.transform = "translate(" + ((p[0] - 65 + q[1][0] - 11 - left) * k) + "px," + ((p[1] - up - 74.4 + q[1][1] - 11) * k) + "px)"; });
    function put(e, x, y){ e.style.transform = "translate(" + ((x - left) * k).toFixed(1) + "px," + ((y - up) * k).toFixed(1) + "px) translate(-50%,-100%)"; }
    put(you, p[0] + (f > 6 ? 0 : 6), p[1] - 47);
    var bp = J.pr(BX, o.bike), n = o.brake ? "brake" : o.tip ? "tip" : ((Math.round((o.ped || 0) * 8) % 8) + 8) % 8; bike.show(n); bike.to(bp[0], bp[1], o.bike > -17); car.el.style.zIndex = c.y > o.bike ? 2 : 3; bike.el.style.zIndex = c.y > o.bike ? 3 : 2;
    skid.style.opacity = o.skid || 0; shout.style.opacity = o.shout ? 1 : 0; if (o.shout) shout.style.transform = "translate(" + (bp[0] + 24 - left) * k + "px," + (bp[1] - up - 62) * k + "px) rotate(-7deg) scale(" + (.7 + .3 * o.shout) + ")";
    heron.show(o.look ? "look" : "rest");
    if (o.feather){ var u = o.feather, fx = bp[0] + 4 + u * 26 + Math.sin(u * 9) * 5, fy = bp[1] - 74 - Math.sin(Math.min(1, u * 2) * 1.57) * 12 + u * u * 100; plume.to(fx, fy + 3); } else plume.to(0, 0, false);
    var tg = $$(".target"); if (tg.length && kind === "question"){ [[p[0] + 4, p[1] + 26, 104, tg[0]], [bp[0], bp[1] + 20, 112, tg[1]]].forEach(function(q){ q[3].style.height = Math.round(q[2] * k) + "px"; q[3].style.top = box.offsetTop + "px"; /* no label over the question while he still rides in */ q[3].firstChild.style.visibility = (q[1] - up - q[2] * (q[3] === tg[0] ? 1 : .76)) * k + 42 > h ? "hidden" : ""; q[3].style.transform = "translate(" + ((q[0] - left) * k).toFixed(1) + "px," + ((q[1] - up) * k).toFixed(1) + "px) translate(-50%,-100%)"; }); you.style.visibility = "hidden"; } else you.style.visibility = "visible";
    if (walker){ var wp = J.pr(WALK, o.walk); walker.show(Math.floor((o.ped || 0) * 2.4) % 4); walker.to(wp[0], wp[1], o.walk > -9); put(two, wp[0] + 38, wp[1] - 22); put(one, bp[0] + 2, bp[1] - (o.tip ? 100 : 84)); }
  }};
  return api;
}
function inset(){ var s = getComputedStyle(app); return parseFloat(s.paddingTop) + parseFloat(s.paddingBottom); }
function play(kind, then){ var p = PLAYS[kind], sc = scene; if (calm()){ sc.put(p.at(STILL[kind])); if (then) then(); return; } run(p.ms, function(u){ if (scene === sc) sc.put(p.at(u * p.ms / 1000), u * p.ms / 1000 + (kind === "arrive" ? 0 : 1.5)); }, {done:then}); }
/* the indicator keeps blinking while you think */
function idle(){ var sc = scene; if (calm()) return; run(625, function(u){ if (scene === sc && sc.last && S.pick == null) sc.put(sc.last, u * .625 + 5); }, {done:function(){ if (scene === sc && S.pick == null) idle(); }}); }

/* the kiln: the dull veil goes, tile by tile, and only the tile you earned, the one where he crossed, glows. The picture stays readable all the time */
function fire(then){
  var sc = scene, o = J.pr(4.9, 0), t = sc.w / 4, cx = (o[0] - sc.left) * sc.k, cy = (o[1] - sc.up) * sc.k;
  sc.veils.forEach(function(v){ var d = Math.hypot(v.x - cx, v.y - cy) * .95; run(500, function(u){ v.veil.style.opacity = .1 * (1 - u); }, {delay:d}); });
  if (!calm()){ var e = document.createElement("div"); e.className = "ember"; e.style.cssText = "left:" + Math.floor(cx / t) * t + "px;top:" + Math.floor(cy / t) * t + "px;width:" + t + "px;height:" + t + "px;z-index:0"; sc.ground.insertAdjacentElement("afterend", e); run(900, function(u){ e.style.opacity = Math.sin(u * Math.PI) * .5; }, {done:function(){ e.remove(); }}); }
  if (calm()){ if (then) then(); return; }
  var s = document.createElement("div"); s.className = "shine"; s.style.zIndex = 8; sc.box.appendChild(s);
  run(700, function(u){ s.style.transform = "translateX(" + (-160 + u * 640) + "%) skewX(-18deg)"; }, {delay:700, ease:soft, done:function(){ s.remove(); if (then) then(); }});
}
/* one clean crack, at the car: it runs through the tile between them from joint to joint, clay in the gap, drawn under everybody */
function crack(then){
  var sc = scene, t = sc.w / 4, at = J.pr(4.9, sc.last.bike + 5), cx = (at[0] - sc.left) * sc.k, cy = (at[1] - sc.up) * sc.k, X = Math.floor(cx / t) * t, n = mode() === "night", c = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1), H = 60, x = c.getContext("2d");
  c.className = "paint crack"; c.width = t * dpr; c.height = H * dpr; c.style.cssText = "width:" + t + "px;height:" + H + "px;left:" + X + "px;top:" + (cy - H / 2) + "px;z-index:0"; c.setAttribute("aria-hidden", "true"); sc.ground.insertAdjacentElement("afterend", c);
  var top = [[0, 24], [.13, 19], [.22, 26], [.37, 17], [.5, 25], [.64, 21], [.76, 30], [.88, 27], [1, 33]], low = [[1, 36], [.87, 37], [.77, 41], [.63, 35], [.51, 40], [.38, 33], [.23, 38], [.12, 30], [0, 28]];
  run(260, function(u){ x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, t, H); x.save(); x.beginPath(); x.rect(t * (.5 - .5 * u), 0, t * u, H); x.clip();
    x.beginPath(); top.concat(low).forEach(function(p, i){ x[i ? "lineTo" : "moveTo"](p[0] * t, p[1]); }); x.closePath(); x.fillStyle = n ? "#B4714F" : "#C08A63"; x.fill(); x.lineJoin = "round"; x.strokeStyle = n ? "#160a10" : "#5E371F"; x.lineWidth = 1.6; x.stroke();
    x.beginPath(); top.forEach(function(p, i){ x[i ? "lineTo" : "moveTo"](p[0] * t, p[1] + 2); }); x.lineWidth = 3; x.stroke(); x.restore(); }, {ease:out, done:then});
}

/* two ordinary-question pictures: the light that gave up, and a heron who has seen it before */
function amberScene(box, want){
  var w = box.clientWidth, t = w / 4, h = Math.max(t * 1.2, Math.min(t * 4.6, want || t * 2)), rows = h / t, k = w / 390, z = rows / 3; box.style.height = h + "px"; box.innerHTML = "";
  layer(box, w, h, function(b){ b.at(0, h, k, function(){ var n = b.mode === "night", L = (rows * 97.5 - 30) / 97;
    b.at(0, 0, 1.42 * z, function(){ T.row(b, [[70, 128, .14, "s"], [58, 158, .5, "b"], [66, 118, .3, "g"]], -26); T.row(b, [[60, 146, .42, "s"], [72, 122, .12, "b"], [60, 160, .5, "s"]], 262 / 1.42 / z); });
    b.wash("M-6 -34L396 -34L396 4L-6 4Z", .22, {dir:.02, bw:7}); b.line("M-4 -34H394", 1.8); b.wash("M-6 -34L396 -34L396 -26L-6 -26Z", .06, {flat:1});
    b.at(224, -24 - 47 * L, L, function(){ for (var i = 0; i < 12; i++){ var a = i / 12 * 6.283; b.line("M" + Math.cos(a) * 21 + " " + (-10 + Math.sin(a) * 13) + "L" + Math.cos(a) * 27 + " " + (-10 + Math.sin(a) * 18), 1.1, {color:n ? "#FFC95C" : "#C9780C"}); } T.T.light(b, {on:"amber"}); });
    J.heron(b, 84, -14, Math.min(3.8, 1.1 + 2.1 * z)); }); b.grain(); }, 9);
  var g = document.createElement("div"), full = Math.ceil(rows - .02); g.className = "paint"; box.appendChild(g); g.style.top = h - full * t + "px"; grout(g, w, full * t, 4, full);
}
/* the ducks wait under the question and do what the street does: they cross when you were right, and scatter when somebody has to brake */
var flock = [];
function rest(){
  var m = $(".wall", app); $$(".rest", m).forEach(function(e){ e.remove(); }); flock = []; if (S.screen !== "question" || S.verdict || S.pick != null) return;
  var gap = m.getBoundingClientRect().bottom - m.lastElementChild.getBoundingClientRect().bottom, w = m.clientWidth, z = Math.min(2.2, gap / 52); if (gap < 40) return;
  function put(W, H, x, fn){ var c = document.createElement("canvas"); c.className = "rest"; c.setAttribute("aria-hidden", "true"); m.appendChild(c); var b = new P.Brush(c, W, H, mode(), 21); fn(b); c.style.left = x + "px"; return c; }
  put(w, 22, 0, function(b){ var r = P.rng(5), i, x; b.wash("M-4 17Q" + w / 2 + " 13 " + (w + 4) + " 17L" + (w + 4) + " 25L-4 25Z", .4, {dir:.02}); for (i = 0; i < 46; i++){ x = i * w / 46 + r() * 6; b.line("M" + x + " 19Q" + (x + 1) + " 13 " + (x + 2 + r() * 4) + " " + (12 - r() * 5), 1, {tone:mode() === "night" ? .2 : .7}); } });
  [[112, .8], [66, .46], [32, .46]].forEach(function(q){ var s = q[1] * z, W = 62 * s, H = 58 * s, x = q[0] * z - W / 2; flock.push({w:W, x:x, sit:put(W, H, x, function(b){ T.duck(b, W * .52, H - 9 * s, s); }), fly:put(W, H, x, function(b){ T.duck(b, W * .52, H - 9 * s, s, false, true); })}); });
  flock.forEach(function(d){ d.fly.style.visibility = "hidden"; });
}
function ducks(ok){ if (calm()) return; var w = app.clientWidth;
  flock.forEach(function(d, i){ if (ok) run(2700, function(u){ d.sit.style.transform = "translate(" + u * (w - d.x) + "px," + -Math.abs(Math.sin(u * 34 + i)) * 4 + "px) rotate(" + Math.sin(u * 34 + i) * 4 + "deg)"; }, {delay:150 + i * 90});
    else run(1050, function(u){ d.sit.style.visibility = "hidden"; d.fly.style.visibility = "visible"; var s = [1, -1, .25][i]; d.fly.style.transform = "translate(" + s * u * w * .8 + "px," + -(Math.sin(u * 1.9) * 70 + Math.abs(Math.sin(u * 22)) * 7) + "px) rotate(" + -14 * Math.abs(s) + "deg) scaleX(" + (s < 0 ? -1 : 1) + ")"; d.fly.style.opacity = u > .8 ? (1 - u) * 5 : 1; }, {delay:900 + i * 70}); }); }
/* today's tram: its number is the days that are left */
function tramScene(box){
  var w = box.clientWidth, t = w / 4, rows = innerHeight > 760 ? 3 : 2, z = rows / 2, k = w / 390 * z, h = rows * t, dx = rows === 3 ? -121 * k : 0; box.style.height = h + "px"; box.innerHTML = "";
  layer(box, w, h, function(b){ b.at(dx, 0, k, function(){
    var r = P.rng(4), i, n = b.mode === "night";
    b.at(0, 132, 1, function(){ T.row(b, [[38, 74, .2, "b"], [32, 84, .55, "s"], [36, 70, .1, "g"], [34, 80, .42, "b"], [40, 66, .6, "s"]], -6); T.row(b, [[36, 60, .14, "s"], [30, 70, .5, "b"], [38, 62, .3, "g"]], 286); });
    /* the bridge: brick, three low arches, and the water through them */
    b.wash("M0 152L390 152L390 196L0 196Z", n ? .6 : .4, {dir:.02, bw:5, streak:.45});
    b.body("M-6 128L396 128L396 168L372 168Q366 146 330 144Q292 146 286 170L262 170Q254 140 195 138Q136 140 128 170L104 170Q98 146 60 144Q24 146 18 168L-6 168Z", n ? .42 : .26, 1.5, {dir:.02});
    for (var y = 134; y < 166; y += 5) for (i = 0; i < 26; i++){ var x = i * 15.4 + (y % 2) * 7 + r() * 3; var hole = [[60, 42, 144], [195, 67, 138], [330, 42, 144]].some(function(a){ var u = (x + 4 - a[0]) / (a[1] + 6); return Math.abs(u) < 1 && y > a[2] - 5 + 26 * u * u; }); if (!hole && r() < .62) b.line("M" + x + " " + y + "H" + (x + 8), .9, {tone:n ? .1 : .7, a:.7, wob:.1}); }
    b.line("M-2 128.4H392", 2.6); [[60, 144, 42], [195, 138, 67], [330, 144, 42]].forEach(function(a){ b.body("M" + (a[0] - 5) + " " + (a[1] - 7) + "L" + (a[0] + 5) + " " + (a[1] - 7) + "L" + (a[0] + 3.4) + " " + (a[1] + 2) + "L" + (a[0] - 3.4) + " " + (a[1] + 2) + "Z", .02, .9); });
    for (i = 0; i < 34; i++){ var wx = r() * 380, wy = 172 + r() * 20, l = 8 + r() * 18; b.line("M" + wx + " " + wy + "Q" + (wx + l / 2) + " " + (wy - 2) + " " + (wx + l) + " " + wy, 1.2, {tone:r() < .5 ? .02 : .95, a:.75}); }
    T.duck(b, 170, 184, .95); T.duck(b, 142, 187, .52); T.duck(b, 126, 188, .52);
    b.line("M-2 40Q195 45 392 40", 1); [22, 366].forEach(function(x){ b.line("M" + x + " 128V36", 2.4); b.line("M" + x + " 44H" + (x + (x < 100 ? 18 : -18)), 1.4); });
  }); b.grain(); });
  var c = layer(box, w, h, function(b){ b.at(dx, 0, k, function(){ b.at(204, 128, 1, function(){ T.tram(b); });
    var n = b.mode === "night"; b.body("M223 63H288V80H223Z", 1, .9, {flat:1, color:n ? "#050B26" : "#101D5C"}); T.text(b, S.days + "  Exam", 255.5, 72.4, 16.5, "#FFC23C"); }); b.grain(); }, 5, "actor");
  var top = document.createElement("div"); top.className = "paint"; top.style.zIndex = 3; box.appendChild(top); grout(top, w, h, 4, rows);
  run(1500, function(u){ c.style.transform = "translate3d(" + ((1 - u) * -370 * k).toFixed(1) + "px,0,0)"; }, {ease:out, delay:380}); if (!calm()) c.style.transform = "translate3d(" + -370 * k + "px,0,0)";
}

/* ---- going from screen to screen: the new wall is tiled in front of you ---- */
function setTiles(){
  var box = $("#setting"), t = app.clientWidth / 4, rows = Math.ceil(innerHeight / t), i, j; box.innerHTML = ""; if (calm()) return;
  for (j = 0; j < rows; j++) for (i = 0; i < 4; i++) (function(i, j){ var e = document.createElement("i"); e.style.cssText = "left:" + i * t + "px;top:" + j * t + "px;width:" + t + "px;height:" + t + "px"; box.appendChild(e); run(170, function(u){ e.style.opacity = 1 - u; }, {delay:(i + j) * 26, done:function(){ e.remove(); }}); })(i, j);
}
function go(to, quiet){
  stopAll(); scene = null; S.screen = to; S.seen[to] = 1; hush(); if (to === "question") S.pick = null; S.word = null; S.verdict = null;
  var nav = to === "today" || to === "learn"; app.className = "app" + (nav ? "" : " nonav"); $("#skirting").hidden = !nav;
  /* very large text: one column, so nothing is squeezed */
  document.documentElement.classList.toggle("large", parseFloat(getComputedStyle(document.documentElement).fontSize) > 21);
  app.innerHTML = SCREENS[to](); $$("#skirting button").forEach(function(b){ if (b.dataset.go === to) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  document.title = {today:"Today", learn:"Your wall", lesson:"Lesson", words:"Question", question:"Question", result:"Result", finished:"The finished wall"}[to] + ", Klaar Drive"; scrollTo(0, 0);
  if (!quiet){ setTiles(); var h = $("h1", app); if (h){ h.tabIndex = -1; h.style.outline = "none"; h.focus({preventScroll:true}); } }
  paintAll(app);
  if (to === "today" || to === "learn") warm();
  if (to === "words"){ amberScene($("#amber")); fill(); $$("[data-paint=blank]").forEach(PAINTERS.blank); }
  if (to === "today") tramScene($("#tram"));
  if (to === "lesson"){ scene = stage($("#scene"), "lesson"); var spare = $(".wall", app).getBoundingClientRect().bottom - $(".wall", app).lastElementChild.getBoundingClientRect().bottom - 2; if (spare > 6 && spare < 200) scene = stage($("#scene"), "lesson", false, spare); if (!calm()) scene.put(PLAYS.lesson.at(0)); play("lesson"); }
  if (to === "question"){ scene = stage($("#scene"), "question"); if (!calm()) scene.put(PLAYS.arrive.at(0)); play("arrive", idle); }
  if (to === "result") resultMoves();
  rest();
  if (to === "finished") finale();
}
/* the big tile: painted ones come down on the mortar and are pressed flat, pale ones slump in the gap */
function resultMoves(){ var d = $("#drop"), ok = fired(), s = $("#dropshine"), m = $("#mortar"), A = ok ? [0, 0, 0, 1] : [-3, 13, -5, .8];
  if (!calm()) d.style.opacity = 0; if (m && !calm()) m.style.opacity = 0;
  run(560, function(u){ var q = 1 - u; d.style.transform = "translate(" + (A[0] * u + q * 46) + "px," + (A[1] * u - q * 150) + "px) rotate(" + (A[2] * u + q * 11) + "deg) scale(" + (A[3] + q * .16) + ")"; d.style.opacity = Math.min(1, u * 4); }, {delay:500, ease:out, done:function(){ haptic("set"); }});
  /* set, wiped, and then he takes his hat off to you, and nods the whole tile */
  if (ok){ var hat = $("#hatsoff"), first = hat.previousSibling; if (!calm()) hat.style.opacity = 0; run(120, function(u){ hat.style.opacity = u; first.style.opacity = 1 - u; }, {delay:2000, done:function(){ haptic("right"); }});
    run(160, function(u){ m.style.opacity = u; }, {delay:940}); run(620, function(u){ s.style.transform = "translateX(" + (-160 + u * 640) + "%) skewX(-18deg)"; }, {delay:1180, ease:soft}); } }
/* the last tile goes in, the light goes from red straight to green, as Dutch lights do, and the wall takes it over tile by tile */
function road(){ var e = $("#road"), m = $(".wall", app), free = m.getBoundingClientRect().bottom - m.lastElementChild.getBoundingClientRect().bottom, w = app.clientWidth, h = Math.max(64, Math.min(120, e.clientHeight + free)), k = w / 390; e.style.height = h + "px";
  layer(e, w, h, function(b){ var y = h - 16, n = b.mode === "night", i; b.at(w * .8, 0, 1, function(){ var r = 1.6 * (w * .4 * 2 / 104); b.body("M" + -r + " -3L" + r + " -3L" + r + " " + (y - 6) + "L" + -r + " " + (y - 6) + "Z", .3, .9); });
    b.wash("M-4 " + (y - 12) + "L" + (w + 4) + " " + (y - 12) + "L" + (w + 4) + " " + (h + 4) + "L-4 " + (h + 4) + "Z", .5, {red:1, dir:.02, bw:6, streak:.4}); b.line("M-4 " + (y - 12) + "H" + (w + 4), 1.6); for (i = 0; i < 9; i++) b.wash("M" + (i * 48 - 6) + " " + (h - 5) + "h26".replace("h26", "L" + (i * 48 + 20) + " " + (h - 5)) + "L" + (i * 48 + 20) + " " + (h - 2) + "L" + (i * 48 - 6) + " " + (h - 2) + "Z", 0, {flat:1, color:n ? "#C9D8F6" : "#FDFDF8"}); b.grain(); }, 9);
  /* the man from the first tile, hat off to the light he waited 27 lessons for, and the ducks who followed him */
  var W = 330 * k, H = 176 * k, f = document.createElement("canvas"), b = new P.Brush(f, W, H, mode(), 12); b.at(W - 74 * k, H - 32 * .78 * k - 2, .78 * k, function(){ T.burgher(b, {heron:1, mood:"tip"}); }); [[92, 1], [58, .6], [32, .6]].forEach(function(q){ T.duck(b, q[0] * k, H - 7 * k, q[1] * .8 * k); }); b.grain();
  var c = document.createElement("canvas"), x = c.getContext("2d"), s = document.createElement("canvas"), y = s.getContext("2d"), i; c.className = "rider"; c.width = s.width = f.width; c.height = s.height = f.height; c.style.cssText = "width:" + W + "px;height:" + H + "px;bottom:8px"; for (i = 0; i < 12; i++) y.drawImage(f, Math.cos(i / 12 * 6.283) * 2.6 * b.dpr, Math.sin(i / 12 * 6.283) * 2.6 * b.dpr); y.globalCompositeOperation = "source-in"; y.fillStyle = mode() === "day" ? "#FBFBF6" : "#FFF1D8"; y.fillRect(0, 0, s.width, s.height); x.drawImage(s, 0, 0); x.drawImage(f, 0, 0); e.appendChild(c);
  function at(u){ c.style.transform = "translate3d(" + (-W + u * (w + 2 * k)).toFixed(1) + "px," + (Math.sin(u * 40) * .8 * (1 - u)).toFixed(2) + "px,0)"; } at(calm() ? 1 : 0); return at; }
function finale(){ var ride = road(); run(2600, ride, {delay:2500, ease:out}); var g = $("#greenlight"), glow = $$(".glow"), cov = $$(".cover");
  cov.forEach(function(e, i){ run(130, function(u){ e.style.opacity = 1 - u; }, {delay:500 + (7 - i) * 150, done:function(){ if (i % 2) haptic("set"); }}); });
  run(60, function(u){ g.style.opacity = u; g.previousSibling.style.opacity = 1 - u; }, {delay:2300, done:function(){ haptic("ready"); say("The last piece is in. The light is green. Klaar is Dutch for ready."); }});
  glow.forEach(function(e, i){ var r = i < 15 ? Math.floor(i / 5) : 3 + Math.floor((i - 15) / 3), x = i < 15 ? i % 5 : (i - 15) % 3, n = Math.hypot(3.5 - x, 5 - r); run(700, function(u){ e.style.opacity = u < .3 ? u / .3 * .6 : .6 * (1 - (u - .3) / .7); }, {delay:2300 + n * 95}); }); }

function say(t){ live.textContent = ""; live.textContent = t; }
var noteT; function tell(t){ note.textContent = t; note.className = "note on"; clearTimeout(noteT); noteT = setTimeout(hush, 4200); }
function hush(){ clearTimeout(noteT); note.className = "note"; note.textContent = ""; }

function answer(i){
  var ok = i === Q.c, sc = scene; if (S.pick != null) return; S.pick = i; if (S.first == null) S.first = i; stopAll(); haptic("tap");
  $$(".target").forEach(function(b){ b.remove(); });
  ducks(ok);
  /* the kiln lights up while you are still finishing the turn */
  play(ok ? "right" : "wrong", ok && !calm() ? null : then); if (ok && !calm()) run(2900, function(){}, {done:then});
  function then(){
    if (scene !== sc) return;
    function show(){ if (scene !== sc) return; $("#panel").innerHTML = verdict(ok); paintAll($("#panel")); rest(); $("#verdict").focus({preventScroll:true}); var p = $("#panel"); if (p.getBoundingClientRect().bottom > innerHeight) p.scrollIntoView({block:"end"}); say((ok ? "Correct. " : "Wrong. The cyclist had to brake. ") + Q.e); S.verdict = ok ? "right" : "wrong"; }
    if (ok){ haptic("right"); fire(); show(); } else { haptic("wrong"); crack(); show(); }
  }
}
/* four bare tiles: the right one gets painted, the one you got wrong breaks. Always with a mark and a word */
/* the picture takes whatever height the question, the answers and the reason leave, and always keeps the lit lamp in view */
function fill(){ var m = $(".wall", app), a = $("#amber"), left = m.getBoundingClientRect().height - (m.lastElementChild.getBoundingClientRect().bottom - m.getBoundingClientRect().top) - 2; amberScene(a, a.offsetHeight + left - Math.max(0, m.offsetHeight - innerHeight + inset())); }
var MARK = {good:'<b class="mk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13.5l6 6L21 5"/></svg>Right</b>', bad:'<b class="mk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>Not this</b>'};
function word(i){ if (S.word != null) return; S.word = i; var ok = i === WQ.c; S.before[8] = ok ? 1 : 0; haptic(ok ? "right" : "wrong");
  /* the tiles close up, so the question, the four answers and the reason fit on one screen */
  $("#lines").classList.add("told");
  $$(".ans").forEach(function(b, j){ var k = j === WQ.c ? "good" : j === i ? "bad" : ""; b.disabled = true; b.dataset.k = k; if (k){ b.classList.add(k); b.insertAdjacentHTML("beforeend", MARK[k]); } });
  $$(".ans").forEach(function(b){ var k = b.dataset.k; if (!k) return PAINTERS.blank($("canvas", b)); var c = $("canvas", b), n = document.createElement("canvas"); n.className = "paint"; n.dataset.paint = k === "good" ? "glazed" : "broken"; c.replaceWith(n); PAINTERS[n.dataset.paint](n); if (!calm()) n.style.opacity = 0; run(k === "good" ? 420 : 120, function(u){ n.style.opacity = u; }, {delay:k === "good" && !ok ? 260 : 0}); });
  $("#lines").insertAdjacentHTML("afterend", '<div class="wall w4" id="panel" style="padding:0">' + reply(ok, ok ? "Follow the signs." : "Signs still count.", "", WQ.e, WQ.source, ok ? "sign" : "sigh", ok ? "" : "The heron expected this.") + act("go-question", "Next question") + '</div>'); paintAll($("#panel")); fill(); $("#verdict").focus({preventScroll:true}); scrollTo(0, 0); say((ok ? "Correct. " : "Wrong. ") + WQ.e); }
function retry(){ stopAll(); S.pick = null; S.verdict = null; $("#panel").innerHTML = ask(); $("#panel").removeAttribute("style"); $("#panel").style.padding = 0; paintAll($("#panel")); rest(); scene = stage($("#scene"), "question"); if (!calm()) scene.put(PLAYS.arrive.at(0)); play("arrive", idle); $("#q").tabIndex = -1; $("#q").focus({preventScroll:true}); scrollTo(0, 0); }

document.addEventListener("click", function(e){
  var b = e.target.closest("button"); if (!b) return; var a = b.dataset.act;
  if (b.dataset.go){ haptic("tap"); go(b.dataset.go); }
  else if (b.dataset.ans != null) answer(+b.dataset.ans);
  else if (b.dataset.word != null) word(+b.dataset.word);
  else if (b.dataset.lesson){ haptic("tap"); S.sel = b.dataset.lesson; $$("[data-lesson]").forEach(function(e){ e.setAttribute("aria-pressed", e === b); }); $("#plate").innerHTML = plate(); }
  else if (a === "retry"){ haptic("tap"); retry(); }
  else if (a === "replay"){ haptic("tap"); stopAll(); scene.put(PLAYS.lesson.at(0)); play("lesson"); }
  else if (a === "mock"){ haptic("tap"); tell("The mock exam is in the app itself, not in this sample."); }
  else if (a && a.indexOf("go-") === 0){ haptic("tap"); go(a.slice(3)); }
});
var rz, lastW = 0; addEventListener("resize", function(){ clearTimeout(rz); rz = setTimeout(function(){ if (innerWidth === lastW) return; lastW = innerWidth; redraw(); }, 150); });
/* new size or day turning into night: paint again, keep your place */
function redraw(){ if (S.screen === "words" && S.word != null) return; if (S.screen === "question" && S.verdict){ var ok = S.verdict === "right", o = scene && scene.last; scene = stage($("#scene"), "question"); if (o) scene.put(o); if (ok) scene.veils.forEach(function(v){ v.veil.style.opacity = 0; }); else crack(); paintAll($("#panel")); rest(); return; } go(S.screen, true); }
darkQ.addEventListener("change", redraw);

window.LOOK = {state:S, go:go, haptic:haptic, clock:clock, step:function(t){ clock.manual = true; tick(t); }, plays:PLAYS, onPath:onPath, walkX:WALK, bikeX:BX, stage:function(){ return scene; }};
lastW = innerWidth;
Promise.all(["700 20px 'Grenze Gotisch'", "700 20px 'Atkinson Hyperlegible Next'"].map(function(f){ return document.fonts.load(f); })).then(function(){ var h = location.hash.slice(1); go(SCREENS[h] ? h : "today", true); document.documentElement.dataset.ready = "1"; });
})();
