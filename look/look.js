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
var STEP = LESSONS.drive.Priority.filter(function(s){ return s.scene === "turnStraight"; })[0], STEPNO = LESSONS.drive.Priority.indexOf(STEP) + 1, STEPS = LESSONS.drive.Priority.length;
var S = {screen:"today", days:23, before:[1, 1, 1, 0, 1, 1, 0, 1, 1], first:null, pick:null, seen:{}};
var DONE = {"Priority: roundabouts and lights":9, "Priority: special manoeuvres":8, "Priority: crossings and buses":10};
/* sayings: each one is the heading or text of a step in that lesson, said shorter */
var SAY = {"Priority":"If you turn, wait your turn.", "Priority: roundabouts and lights":"Green is no reason to block the junction.", "Priority: special manoeuvres":"Reversing? Everyone goes first.", "Priority: crossings and buses":"Stop for who waits, not only for who walks.", "Traffic controllers":"A raised arm beats a green light."};
/* one blunt answer to each wrong one */
var BLUNT = ["The path is separate. The rule is not.", "", "Your indicator is a message, not a ticket.", "It is not a race. Straight on goes first."];
function score(){ var s = S.before.reduce(function(a, b){ return a + b; }, 0); return s + (S.first === Q.c ? 1 : 0); }
function fired(){ return S.first != null && score() >= 8; }
function state(t){ if (t === "Priority") return fired() ? "done" : "read"; if (DONE[t]) return "done"; return t === "Traffic controllers" ? "next" : "clay"; }

var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0E1726"/><circle cx="16" cy="16" r="9.5" fill="#19B35C"/><path d="M11.6 16.3l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* where a button would get an arrow, someone is already on the way */
function off(id, text){ var k = {"go-result":"wheel", "go-learn":"ducks"}[id] || (/again/.test(text) ? "snail" : "bike"); return '<canvas class="off" data-paint="off" data-k="' + k + '"></canvas>'; }
function mark(right){ return '<header class="slab w4 mark"><span class="brand">' + LOGO + '<span translate="no">klaar</span></span>' + (right || "") + '</header>'; }
function act(id, text, cls){ return '<button class="act ' + (cls || "") + '" data-act="' + id + '"><span>' + text + '</span>' + (cls && /plain/.test(cls) ? "" : off(id, text)) + '</button>'; }
function v(i){ return " v" + (1 + (i * 7 + (i >> 1) * 3) % 4); }
function leave(text){ return '<button class="back" data-go="' + (text === "Your wall" ? "learn" : "today") + '">' + text + '</button>'; }

/* ---- the screens ---- */
var SCREENS = {
  today:function(){
    var f = fired(), t = f ? "Traffic controllers" : "Priority", n = S.first == null ? 9 : 10, last = S.first == null;
    return '<main class="wall">' + mark() +
      '<section class="slab w4 big"><canvas class="paint" data-paint="' + (f ? "bigcop" : "bigbike") + '"></canvas><h1>' + SAY[t] + '</h1><p>' +
      (f ? "Priority is fired and on your wall. Next tile: <b>Traffic controllers</b>." : last ? "<b>One question to go.</b> You have 7 of 9 right, and a tile needs 8." : "<b>Priority again.</b> You had " + score() + " of 10. A tile needs 8.") + '</p></section>' +
      (f ? act("go-learn", "See your wall") : act("go-lesson", last ? "Finish Priority" : "Read the tile again")) +
      '<div class="tableau" id="tram" role="img" aria-label="A tram with number ' + S.days + ' and the word Exam: ' + S.days + ' days to your exam"></div>' +
      strip(true) + '<p class="slab w4 caption"><b>' + S.days + ' days to your exam.</b> Tomorrow it is tram ' + (S.days - 1) + '.<br><b>' + n + ' of today\'s 10 questions done.</b>' + (n === 10 ? " Go and look at a junction." : "") + '</p></main>';
  },
  learn:function(){
    var done = ORDER.filter(function(t){ return state(t) === "done"; }).length;
    return '<main class="wall">' + mark() + '<section class="slab w4 lead"><h1>Your wall</h1><p><b>' + done + ' of 27 tiles fired.</b> Raw clay is not started. Paint without shine still needs 8 of 10 right.</p></section>' +
      ORDER.map(function(t, i){ var s = state(t), sc = t === "Priority" ? (S.first == null ? "7 of 9 right" : score() + " of 10 right") : DONE[t] + " of 10 right";
        var words = s === "done" ? "Done, " + sc : s === "read" ? "Read, " + sc : s === "next" ? "Next lesson" : "Not started";
        return '<button class="tile ' + (s === "next" ? "w4 wide" : "w2") + ' lesson ' + (s === "clay" ? "clay" : s === "read" ? "slip" : s === "next" ? "slip next" : "") + v(i) + '" data-lesson="' + esc(t) + '">' + '<canvas class="paint" data-paint="lesson" data-t="' + esc(t) + '" data-s="' + s + '"></canvas>' +
          '<span class="say">' + esc(t) + '</span><span class="state">' + words + '</span></button>'; }).join("") +
      '<button class="tile w4 wide lesson clay' + v(27) + '" data-act="go-finished"><canvas class="paint" data-paint="lesson" data-t="light" data-s="clay"></canvas><span class="say">The last tile</span><span class="state">Goes in when you are ready. Peek?</span></button></main>';
  },
  lesson:function(){
    return '<main class="wall">' + mark('<span class="where">' + STEPNO + ' of ' + STEPS + '</span>' + leave("Your wall")) + '<div class="tableau" id="scene" data-rows="3" role="img" aria-label="A car signals right at a junction. First the cyclist beside it and a woman on foot go straight on. Then the car turns."></div>' +
      '<section class="slab w4 text"><h1>' + esc(STEP.h) + '</h1><p>' + esc(STEP.t) + '</p><p><a class="src" href="' + esc(STEP.src) + '" target="_blank" rel="noopener">The law itself: RVV 1990, article 18 (in Dutch)</a></p></section><div class="tile why"><canvas class="paint" data-paint="asker"></canvas></div><p class="slab w3 whytext v2"><span><b>Why?</b> ' + esc(STEP.why) + '</span></p>' + act("replay", "Show again", "plain half") + act("go-question", "Ask me", "half") + '</main>';
  },
  question:function(){
    return '<main class="wall">' + mark('<span class="where">Question 10 of 10</span>' + leave("Stop")) + '<div class="tableau" id="scene" data-rows="5" role="img" aria-label="' + esc("Your car, signalling right, before a side street on the right. A cyclist rides on the red cycle path to the right of your car, in the same direction.") + '"></div><div class="wall w4" id="panel" style="padding:0">' + ask() + '</div></main>';
  },
  result:function(){
    var ok = fired(), n = score();
    return '<main class="wall">' + mark('<span class="where">Priority</span>') + '<section class="slab w4 score"><canvas class="paint" data-paint="score"></canvas><div class="n" aria-hidden="true">' + n + '</div><div><small aria-hidden="true">out of 10</small><h1><span class="sr">' + n + ' out of 10. </span>' + (ok ? "Fired. It is yours." : "Not fired yet.") + '</h1></div></section>' + strip(false) +
      '<p class="slab w4 caption">' + (ok ? "Cracked tiles are the ones you missed. <b>Priority</b> goes on your wall." : "Cracked tiles are the ones you missed. A tile needs <b>8 of 10</b> before it goes in the kiln.") + '</p>' +
      ORDER.slice(0, 12).map(function(t, i){ var s = state(t); return '<div class="tile mini ' + (i === 0 ? "hole" : s === "clay" ? "clay" : s === "next" ? "slip" : "") + v(i) + '" role="img" aria-label="' + esc(t + ": " + (s === "done" ? "done" : s === "read" ? "read, not done" : s === "next" ? "next" : "not started")) + '">' + (i === 0 ? '<div class="drop ' + (ok ? "" : "slip") + '" id="drop"><canvas class="paint" data-paint="mini" data-t="Priority" data-s="' + s + '"></canvas>' + (ok ? '<div class="shine" id="dropshine"></div>' : "") + '</div>' : '<canvas class="paint" data-paint="mini" data-t="' + esc(t) + '" data-s="' + s + '"></canvas>') + '</div>'; }).join("") +
      '<p class="slab w4 caption">' + (ok ? "Next tile: <b>Traffic controllers</b>. " + SAY["Traffic controllers"] : "Read the tile once more. Then ten questions, and you know the last one.") + '</p>' +
      (ok ? act("go-learn", "Back to your wall") : act("go-lesson", "Read the tile again")) + '</main>';
  },
  finished:function(){
    return '<main class="wall">' + mark(leave("Your wall")) + ORDER.map(function(t, i){ return '<div class="tile mini' + v(i) + '"><canvas class="paint" data-paint="mini" data-t="' + esc(t) + '" data-s="done"></canvas><div class="glow"></div></div>'; }).join("") +
      '<div class="tile mini hole"><div class="drop" id="drop"><canvas class="paint" data-paint="mini" data-t="light" data-s="done"></canvas><canvas class="paint" id="greenlight" data-paint="mini" data-t="light" data-s="green" style="opacity:0"></canvas></div></div>' +
      '<section class="slab w4 fin"><h1><span class="g">Klaar.</span> Go take your exam.</h1><p>That is Dutch for ready. You are only peeking: your own wall has <b>' + ORDER.filter(function(t){ return state(t) === "done"; }).length + ' of 27</b> tiles.</p></section></main>';
  }
};
function strip(today){
  var a = S.before.concat(S.first == null ? [null] : [S.first === Q.c ? 1 : 0]);
  return '<div class="ten" role="img" aria-label="' + (today && S.first == null ? "Nine questions done, one to go. Questions 4 and 7 were wrong." : "Wrong: question 4, question 7" + (S.first === Q.c ? "" : " and question 10") + ". The rest were right.") + '">' + a.map(function(x, i){ return '<i class="' + (x == null ? "clay" : "") + '">' + (x == null ? "" : '<canvas class="paint" data-paint="' + (x ? "wheel" : "cracked") + '" data-i="' + i + '"></canvas>') + '</i>'; }).join("") + '</div>';
}
function ask(){ return '<section class="slab w4 ask"><h1 id="q">' + esc(Q.q) + '</h1></section>' + Q.o.map(function(o, i){ return '<button class="slab ans' + v(i + 1) + '" data-ans="' + i + '"><canvas class="paint" data-paint="corners"></canvas><span>' + esc(o) + '</span></button>'; }).join(""); }
function verdict(ok){
  var pg = /page=(\d+)/.exec(Q.source), more = S.first === S.pick ? "" : " Your first answer is the one that counts.";
  return '<section class="slab w4 verdict ' + (ok ? "yes" : "no") + '"><h1 tabindex="-1" id="verdict"><span class="word">' + (ok ? "Right." : "Wrong.") + '</span> ' + (ok ? SAY.Priority : "He had to brake.") + '</h1></section><div class="tile why"><canvas class="paint" data-paint="asker"></canvas></div><div class="slab w3 whytext v2"><p>' + (ok ? "" : "<b>" + BLUNT[S.pick] + "</b> ") + esc(Q.e) + (ok ? more : "") + '</p><p><a class="src" href="' + esc(Q.source) + '" target="_blank" rel="noopener">The rule in English, page ' + pg[1] + '</a></p></div>' +
    (ok ? act("go-result", "See your score") : act("retry", "Try it again", "plain half") + act("go-result", "Score", "half"));
}

/* ---- painting the canvases a screen asked for ---- */
function sized(c, fn, seed){ var p = c.parentNode, w = p.clientWidth, h = p.clientHeight, b = new P.Brush(c, w, h, mode(), seed || 7); fn(b, w, h); b.grain(); }
/* tiles in one of their states: dotted, painted, fired */
function motif(c, w, h, cx, cy, s, t, st, r){
  var b, col = getComputedStyle(document.documentElement).getPropertyValue("--slipink").trim();
  if (st === "next" || st === "clay"){ b = st === "next" ? new P.Pounce(c, w, h, mode(), 9, col) : new P.Press(c, w, h, mode(), 9, getComputedStyle(document.documentElement).getPropertyValue("--clayink").trim()); b.at(cx, cy, s, function(){ T.T[t](b, {}); }); return; }
  b = new P.Brush(c, w, h, mode(), 9 + t.length); T.corners(b, w, h, r); b.at(cx, cy, s, function(){ T.T[t](b, {on:st === "green" ? "green" : "red"}); }); b.grain(); if (st !== "read") gloss(b, w, h, r);
  c.style.opacity = st === "green" ? 0 : st === "read" ? (mode() === "day" ? .62 : .6) : 1;
}
/* what the kiln adds: the window of the room, caught in the glaze */
function gloss(b, w, h, r){ var x = r * 1.1, y = r * 1.25, k = w > 130 ? 1 : .62, a = mode() === "day" ? 1 : .3; [[0, 0, 0, 24], [6, -3, 6, 11]].forEach(function(l){ b.line("M" + (x + l[0] * k) + " " + (y + (l[1] + 18) * k) + "Q" + (x + (l[0] - 2) * k) + " " + (y + (l[1] + 4) * k) + " " + (x + (l[0] + 9) * k) + " " + (y + (l[1] - 9) * k), 3.4 * k, {color:"#fff", a:a}); }); }
var PAINTERS = {
  off:function(c){ var b = new P.Brush(c, 84, 66, mode() === "day" ? "night" : "day", 11), y = 54, k = c.dataset.k;
    if (k === "heron") J.heron(b, 46, y, 1.02, true);
    else if (k === "wheel") b.at(46, y - 23, 1.75, function(){ b.line(P.el(0, 0, 12, 12), 2.2); for (var i = 0; i < 12; i++){ var a = i / 12 * 6.283 + .2; b.line("M0 0L" + Math.cos(a) * 11 + " " + Math.sin(a) * 11, .5, {tone:b.mode === "night" ? .1 : .6}); } b.wash(P.el(0, 0, 2.4, 2.4), .9, {flat:1}); });
    else if (k === "ducks"){ T.duck(b, 52, y - 5, 1.05); T.duck(b, 29, y - 3, .6); T.duck(b, 13, y - 3, .6); }
    else if (k === "snail") b.at(45, y - 21, .72, function(){ T.T["Speed limits"](b, {}); });
    else b.at(50, y - 8.4, .27, function(){ T.burgher(b, {}); });
    if (k !== "snail") b.line("M2 " + (y - 1) + "Q40 " + (y - 3) + " 83 " + y, 1, {tone:b.mode === "night" ? .1 : .7}); },
  asker:function(c){ sized(c, function(b, w, h){ T.corners(b, w, h, 16); J.heron(b, w * .47, h * .5 + 38 * w / 97, 1.62 * w / 97); }, 6); },
  score:function(c){ sized(c, function(b, w, h){ var ok = fired(), k = w / 390; if (ok) b.at(w * .74, h - 22 * k, .45 * k, function(){ T.burgher(b, {heron:1}); }); else J.heron(b, w * .82, h - 12 * k, 1.7 * k, true); ground(b, w, h - 6 * k, k); }, 6); },
  corners:function(c){ sized(c, function(b, w, h){ T.corners(b, w, h, 19); }, 3); },
  wheel:function(c){ sized(c, function(b, w){ var k = w / 2; b.at(k, k, w / 40, function(){ b.line(P.el(0, 0, 12, 12), 2.2); for (var i = 0; i < 8; i++){ var a = i / 8 * 6.283 + .2; b.line("M0 0L" + Math.cos(a) * 11 + " " + Math.sin(a) * 11, .8, {tone:mode() === "night" ? .1 : .6}); } b.wash(P.el(0, 0, 2.4, 2.4), .9, {flat:1}); }); }, 3 + +c.dataset.i); },
  cracked:function(c){ sized(c, function(b, w){ b.at(w / 2, w / 2, w / 40, function(){ b.line(P.el(0, 0, 12, 12), 2, {tone:mode() === "night" ? .4 : .3}); b.line("M-9 -20L-3 -8L-6 -1L3 5L1 12L8 20M-6 -1L-20 5M3 5L20 0", 1.5); }); }, 4); },
  lesson:function(c){ var w = c.parentNode.clientWidth, h = c.parentNode.clientHeight, k = innerWidthT(); if (c.parentNode.classList.contains("wide")) return motif(c, w, h, k * .98, h / 2, k / 100 * 1.6, c.dataset.t, c.dataset.s, 26); motif(c, w, h, w / 2, k * .58, k / 100 * (c.dataset.t === "Priority" ? 1 : .84), c.dataset.t, c.dataset.s, 22); },
  mini:function(c){ var w = c.parentNode.clientWidth; motif(c, w, w, w / 2, w / 2 + (c.dataset.t === "light" ? 0 : 0), w / 100 * (c.dataset.t === "light" ? .78 : .74), c.dataset.t, c.dataset.s, 15); },
  bigbike:function(c){ sized(c, function(b, w, h){ var k = w / 390; T.corners(b, w, h, 34); var foot = $(".big p").offsetTop - 12; b.at(w * .665, foot - 45 * k, 1.36 * k, function(){ T.burgher(b, {heron:1}); }); ground(b, w, foot, k); }, 12); },
  bigcop:function(c){ sized(c, function(b, w, h){ var k = w / 390; T.corners(b, w, h, 34); var foot = $(".big p").offsetTop - 12; b.at(w * .7, foot - 108 * k, 2.2 * k, function(){ T.T["Traffic controllers"](b); }); ground(b, w, foot, k); }, 12); }
};
function ground(b, w, y, k){ var r = P.rng(8); b.line("M" + w * .08 + " " + (y - 3) + "Q" + w * .5 + " " + (y - 7) + " " + w * .92 + " " + (y - 2), 1.3, {tone:.6}); for (var i = 0; i < 12; i++){ var x = w * (.1 + r() * .8); b.line("M" + x + " " + (y - 2) + "Q" + (x + 1) + " " + (y - 8) + " " + (x + 4 + r() * 3) + " " + (y - 9 - r() * 4), 1.2, {tone:.7}); } }
function innerWidthT(){ return app.clientWidth / 4; }
function paintAll(root){ $$("[data-paint]", root).forEach(function(c){ PAINTERS[c.dataset.paint](c); }); lamps(); }
/* night: one warm lamp, high on the left; every tile takes one flat step of its light */
function lamps(){ var r = app.getBoundingClientRect(); $$(".tile,.slab,.act", app).forEach(function(e){ var a = "0"; if (mode() === "night"){ var q = e.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - r.left, (q.top + q.height / 2 + scrollY - 250) * .8); a = (Math.max(0, .1 - Math.floor(d / 90) * .02)).toFixed(3); } e.style.setProperty("--lamp", a); }); }

/* ---- pictures over many tiles ---- */
function layer(box, w, h, fn, seed, cls){ var c = document.createElement("canvas"); c.className = cls || "paint"; box.appendChild(c); var b = new P.Brush(c, w, h, mode(), seed || 5); fn(b); return c; }
/* joints, small differences in glaze between tiles, a chip here and there, and at night the lamp */
function grout(box, w, h, cols, rows){
  layer(box, w, h, function(b){
    var c = b.c, t = w / cols, r = P.rng(cols * 31 + rows), i, j, g = getComputedStyle(document.documentElement).getPropertyValue("--grout").trim(), night = mode() === "night";
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++){
      var k = r(); c.globalAlpha = .015 + r() * .05; c.fillStyle = k < .45 ? "#20408F" : k < .7 ? "#fff" : "#C9B27A"; c.fillRect(i * t, j * t, t, t);
      if (night){ var d = Math.hypot((i + .5) * t, ((j + .5) * t - 200) * .8); c.globalAlpha = Math.max(0, .1 - Math.floor(d / 90) * .02); c.fillStyle = "#FFD9A0"; c.fillRect(i * t, j * t, t, t); }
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
  var t = w / cols, out = []; for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++){ var o = {x:(i + .5) * t, y:(j + .5) * t}; ["veil", "ember"].forEach(function(k){ var e = document.createElement("div"); e.className = k; e.style.cssText = "left:" + i * t + "px;top:" + j * t + "px;width:" + t + "px;height:" + t + "px"; box.appendChild(e); o[k] = e; }); out.push(o); } return out;
}

var scene = null;
/* the path the turning car follows: straight up its lane, then a tight right turn into the near lane */
var LANE = 1.7, R = 4.3, Y1 = -3.1, ARC = R * Math.PI / 2;
function onPath(s){ /* s = 0 where the turn starts */ if (s < 0) return {x:LANE, y:Y1 + s, h:0}; if (s < ARC){ var a = s / R; return {x:LANE + R - R * Math.cos(a), y:Y1 + R * Math.sin(a), h:a * 180 / Math.PI}; } return {x:LANE + R + s - ARC, y:Y1 + R, h:90}; }
var WAIT = 1.35, HOLD = -4.2, BIKE0 = -9.2;
function mix(a, b, u){ return a + (b - a) * Math.max(0, Math.min(1, u)); }
/* where everything is at second t. Pure, so a frame can be checked on its own. */
var PLAYS = {
  arrive:{ms:1500, at:function(t){ var u = out(Math.min(1, t / 1.5)); return {car:mix(-13, HOLD, u), bike:mix(-19, BIKE0, u), ped:u < 1 ? t * 1.1 : 0, blink:1}; }},
  right:{ms:3700, at:function(t){ var u = soft(Math.min(1, t / 2.5)); return {car:t < 1.62 ? mix(HOLD, WAIT, soft(Math.min(1, t / 1.1))) : mix(WAIT, 10.7, soft(Math.min(1, (t - 1.62) / 1.9))), bike:mix(BIKE0, 9, u), ped:u * 3.6, blink:t < 3.1 ? 1 : 0, other:t > .3 ? 17 - (t - .3) * 7.6 : null}; }},
  wrong:{ms:2300, at:function(t){ var u = Math.min(1, t / 1.35), b = t / 1.25; return {car:mix(HOLD, 5.5, u < .82 ? u * 1.08 : .8856 + .1144 * out((u - .82) / .18)), bike:mix(BIKE0, -5.3, b < .55 ? b * 1.36 : .748 + .252 * out((Math.min(1, b) - .55) / .45)), ped:Math.min(b, .5) * 1.4, brake:b >= .55, skid:Math.max(0, Math.min(1, (b - .55) / .45)), shout:t > .95 ? Math.min(1, (t - .95) / .12) : 0, blink:1, look:t > .9}; }},
  lesson:{ms:6200, at:function(t){ var w = mix(-7.6, 7.5, (t - .2) / 4.4), go = 3.75; return {car:t < go ? mix(HOLD - 1, WAIT, soft(Math.min(1, t / 1.4))) : mix(WAIT, 11.2, soft(Math.min(1, (t - go) / 2.2))), bike:mix(-10.5, 8.4, soft(Math.min(1, t / 2.8))), ped:t * 1.3, walk:w, blink:t < 5.5 ? 1 : 0, nums:1}; }}
};
/* calm version: no travel, one clear still per moment */
var STILL = {arrive:1.5, right:3.7, wrong:2.3, lesson:1.9};
function stage(box, kind){
  var w = box.clientWidth, k = w / 390, rows = +box.dataset.rows, t = w / 4, h, up;
  if (rows === 5){ var free = innerHeight - 44 - 2.95 * t - inset(); rows = free >= 5 * t ? 5 : 4; }
  h = rows * t; box.style.height = h + "px"; up = rows === 5 ? 0 : rows === 4 ? 66 : 112; box.innerHTML = "";
  layer(box, w, h, function(b){ b.at(0, -up * k, k, function(){ J.ground(b); }); b.grain(); });
  function sprite(sw, sh, fns, z){ /* several frames, one canvas; drawn again only when the frame changes */
    var c = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1), frames = {}, cur = null; c.className = "actor"; c.width = sw * k * dpr; c.height = sh * k * dpr; c.style.width = sw * k + "px"; c.style.height = sh * k + "px"; c.style.zIndex = z || 1; box.appendChild(c);
    function get(n){ if (!frames[n]){ var f = document.createElement("canvas"), b = new P.Brush(f, sw * k, sh * k, mode(), 21); b.at(0, 0, k, function(){ fns(b, n); }); b.grain(); frames[n] = f; } return frames[n]; }
    return {el:c, get:get, show:function(n){ if (n === cur) return; cur = n; var x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); x.drawImage(get(n), 0, 0); }, to:function(x, y, on){ c.style.visibility = on === false ? "hidden" : "visible"; c.style.transform = "translate3d(" + (x * k - sw * k / 2).toFixed(2) + "px," + ((y - up) * k - sh * k * .62).toFixed(2) + "px,0)"; }};
  }
  var lights = {}, m = mode();
  var skid = document.createElement("canvas"); skid.className = "actor"; box.appendChild(skid);
  (function(){ var a = J.pr(5.05, -9.4), z = J.pr(5.05, -6.9), sw = z[0] - a[0] + 8, sh = a[1] - z[1] + 6, b = new P.Brush(skid, sw * k, sh * k, m, 4); b.at(0, 0, k, function(){ b.line("M4 " + (sh - 3) + "L" + (sw - 4) + " 3", 3.4, {color:m === "day" ? "#3a1512" : "#1c0a14", a:.75}); }); skid.style.transform = "translate(" + (a[0] - 4) * k + "px," + (z[1] - 3 - up) * k + "px)"; skid.style.opacity = 0; })();
  var other = sprite(120, 110, function(b){ J.car(b, 60, 68, 180, {tone:.2}); }, 1), heron = sprite(60, 70, function(b, n){ J.heron(b, 30, 43, 1.1, n === "look"); }, 1), walker = kind === "lesson" ? sprite(50, 80, function(b, n){ J.walker(b, 22, 49.6, n); }, 1) : null;
  var bike = sprite(80, 120, function(b, n){ J.bike(b, 40, 74.4, n * Math.PI / 4, {brake:n === "brake"}); }, 3), car = sprite(130, 120, function(b, n){ lights[n] = J.car(b, 65, 74.4, n * 7.5, {tone:.76, hat:1}); }, 2);
  var hp = J.pr(9.2, -6.2); heron.show("rest"); heron.to(hp[0], hp[1]); other.show(0);
  for (var i = 0; i <= 12; i++) car.get(i); for (i = 0; i < 8; i++) bike.get(i); bike.get("brake"); heron.get("look");
  function star(){ var c = document.createElement("canvas"); c.className = "actor"; c.style.zIndex = 4; var b = new P.Brush(c, 22 * k, 22 * k, m, 2); b.at(11 * k, 11 * k, k, function(){ b.wash(P.el(0, 0, 3.6, 3.6), 0, {color:"#F7A51C", streak:0, pool:0}); for (var i = 0; i < 8; i++){ var a = i / 8 * 6.283 + .2; b.line("M" + Math.cos(a) * 5.4 + " " + Math.sin(a) * 5.4 + "L" + Math.cos(a) * 9 + " " + Math.sin(a) * 9, 1.8, {color:m === "day" ? "#D9780A" : "#FFC04A"}); } }); box.appendChild(c); return c; }
  var s1 = star(), s2 = star();
  function tag(html, cls){ var e = document.createElement("div"); e.className = cls; e.innerHTML = html; e.style.zIndex = 10; box.appendChild(e); return e; }
  var you = tag(kind === "lesson" ? "2, you" : "You", "you"), one = kind === "lesson" ? tag("1", "you") : null, two = kind === "lesson" ? tag("1", "you") : null, shout = tag("Tring!", "shout");
  var groutBox = document.createElement("div"); groutBox.className = "paint"; groutBox.style.zIndex = 6; box.appendChild(groutBox); grout(groutBox, w, h, 4, rows);
  var veilBox = document.createElement("div"); veilBox.className = "paint"; veilBox.style.zIndex = 7; box.appendChild(veilBox); var veils = kind === "lesson" ? [] : overlay(veilBox, w, 4, rows);
  var api = {box:box, w:w, h:h, k:k, up:up, veils:veils, rows:rows, last:null, put:function(o, sec){
    api.last = o; var c = onPath(o.car), f = Math.round(c.h / 7.5), p = J.pr(c.x, c.y), l;
    car.show(f); car.to(p[0], p[1]); l = lights[f]; var on = o.blink && (calm() || sec == null || (sec * 1.6) % 1 < .55);
    [[s1, l.rear], [s2, l.front]].forEach(function(q){ q[0].style.opacity = on ? 1 : 0; q[0].style.transform = "translate(" + ((p[0] - 65 + q[1][0] - 11) * k) + "px," + ((p[1] - up - 74.4 + q[1][1] - 11) * k) + "px)"; });
    you.style.transform = "translate(" + ((p[0] - (kind === "lesson" ? 30 : 17)) * k) + "px," + ((p[1] - up - 70) * k) + "px)";
    var bp = J.pr(5.05, o.bike), n = o.brake ? "brake" : ((Math.round((o.ped || 0) * 8) % 8) + 8) % 8; bike.show(n); bike.to(bp[0], bp[1], o.bike > -17); car.el.style.zIndex = c.y > o.bike ? 2 : 3; bike.el.style.zIndex = c.y > o.bike ? 3 : 2;
    skid.style.opacity = o.skid || 0; shout.style.opacity = o.shout ? 1 : 0; if (o.shout) shout.style.transform = "translate(" + (bp[0] + 24) * k + "px," + (bp[1] - up - 60) * k + "px) rotate(-7deg) scale(" + (.7 + .3 * o.shout) + ")";
    heron.show(o.look ? "look" : "rest");
    if (o.other != null){ var op = J.pr(-1.5, o.other); other.to(op[0], op[1], o.other > -17 && o.other < 16); other.el.style.opacity = Math.max(0, Math.min(1, (15 - o.other) / 2)); } else other.to(0, 0, false);
    if (walker){ var wp = J.pr(6.6, o.walk); walker.show(Math.floor((o.ped || 0) * 1.6) % 2); walker.to(wp[0], wp[1], o.walk > -9); two.style.transform = "translate(" + (wp[0] + 12) * k + "px," + (wp[1] - up - 40) * k + "px)"; one.style.transform = "translate(" + (bp[0] + 18) * k + "px," + (bp[1] - up - 58) * k + "px)"; }
  }};
  return api;
}
function inset(){ var s = getComputedStyle(app); return parseFloat(s.paddingTop) + parseFloat(s.paddingBottom); }
function play(kind, then){ var p = PLAYS[kind], sc = scene; if (calm()){ sc.put(p.at(STILL[kind])); if (then) then(); return; } run(p.ms, function(u){ if (scene === sc) sc.put(p.at(u * p.ms / 1000), u * p.ms / 1000 + (kind === "arrive" ? 0 : 1.5)); }, {done:then}); }
/* the indicator keeps blinking while you think */
function idle(){ var sc = scene; if (calm()) return; run(625, function(u){ if (scene === sc && sc.last && S.pick == null) sc.put(sc.last, u * .625 + 5); }, {done:function(){ if (scene === sc && S.pick == null) idle(); }}); }

/* the kiln: starts where the cyclist was, burns off the dull veil tile by tile, then one pass of light over the new glaze */
function fire(then){
  var sc = scene, o = J.pr(4.8, 0), cx = o[0] * sc.k, cy = (o[1] - sc.up) * sc.k;
  sc.veils.forEach(function(v){ var d = Math.hypot(v.x - cx, v.y - cy) * .95; run(620, function(u){ v.ember.style.opacity = u < .35 ? u / .35 * .8 : Math.max(0, .8 * (1 - (u - .35) / .65)); v.veil.style.opacity = u < .35 ? "" : 0; }, {delay:d}); });
  var s = document.createElement("div"); s.className = "shine"; s.style.zIndex = 8; sc.box.appendChild(s);
  run(700, function(u){ s.style.transform = "translateX(" + (-160 + u * 640) + "%) skewX(-18deg)"; }, {delay:900, ease:soft, done:function(){ s.remove(); if (then) then(); }}); if (calm()) s.remove();
}
/* a hairline crack, out from the front wheel to the edges of the wall */
function crack(then){
  var sc = scene, o = J.pr(2.4, 1.6), x = o[0] * sc.k, y = (o[1] - sc.up) * sc.k, r = P.rng(14), w = sc.w, h = sc.h;
  function branch(x, y, a, n, st){ var d = "M" + x + " " + y; for (var i = 0; i < n; i++){ var q = a + (r() - .5) * 1.7, l = st * (.35 + r() * 1.1); a += (r() - .5) * .16; x += Math.cos(q) * l; y += Math.sin(q) * l; d += "L" + x.toFixed(1) + " " + y.toFixed(1); } return d; }
  var ds = [branch(x, y, -2.4, 46, 11), branch(x, y, -.42, 44, 11), branch(x, y, -1.3, 20, 9), branch(x, y, 2.75, 30, 9)], n = "http://www.w3.org/2000/svg", s = document.createElementNS(n, "svg"), night = mode() === "night";
  s.setAttribute("class", "crack"); s.setAttribute("viewBox", "0 0 " + w + " " + h); s.style.zIndex = 9; s.setAttribute("aria-hidden", "true");
  var ps = []; ds.forEach(function(d, i){ [[night ? "#B9C9F7" : "#fff", night ? 2 : 1.6, .8], [night ? "#02051A" : "#2A2433", night ? 1.5 : 1.2, 1]].forEach(function(c, j){ var p = document.createElementNS(n, "path"); p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", c[0]); p.setAttribute("stroke-width", i > 1 ? c[1] * .65 : c[1]); p.setAttribute("stroke-linejoin", "bevel"); if (!j){ p.setAttribute("transform", "translate(.9 .9)"); p.setAttribute("stroke-opacity", night ? .8 : .55); } p.setAttribute("pathLength", 1); p.setAttribute("stroke-dasharray", "1 1"); p.setAttribute("stroke-dashoffset", 1); s.appendChild(p); ps.push([p, i > 1 ? 160 : 0]); }); });
  sc.box.appendChild(s); ps.forEach(function(q, i){ run(420, function(u){ q[0].setAttribute("stroke-dashoffset", 1 - u); }, {delay:q[1], ease:out, done:i === 0 ? then : null}); });
}

/* what is left of the wall below the last tile gets a row of low tiles: grass and somebody passing by */
function rest(){
  var m = $(".wall", app), o = $(".rest", m), l, gap; if (o) o.remove(); if (S.screen === "today" || S.screen === "learn" || S.screen === "finished") return;
  l = m.lastElementChild; gap = m.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom; if (gap < 24) return;
  o = document.createElement("canvas"); o.className = "rest"; o.setAttribute("aria-hidden", "true"); m.appendChild(o);
  var w = m.clientWidth, h = Math.min(gap, 90), b = new P.Brush(o, w, h, mode(), 21), i, r = P.rng(5), y = h - 5; o.style.height = h + "px";
  b.wash("M-4 " + (y - 3) + "Q" + w / 2 + " " + (y - 7) + " " + (w + 4) + " " + (y - 3) + "L" + (w + 4) + " " + (h + 3) + "L-4 " + (h + 3) + "Z", .4, {dir:.02});
  for (i = 0; i < 46; i++){ var x = i * w / 46 + r() * 6; b.line("M" + x + " " + (y + 1) + "Q" + (x + 1) + " " + (y - 5) + " " + (x + 2 + r() * 4) + " " + (y - 6 - r() * 5), 1, {tone:mode() === "night" ? .2 : .7}); }
  if (S.screen === "result" && fired()) b.at(w * .2, y - 10, .42, function(){ T.T["Speed limits"](b, {}); }); else { T.duck(b, w * .24, y - 4, .8); T.duck(b, w * .24 - 21, y - 3, .46); T.duck(b, w * .24 - 34, y - 3, .46); }
}
/* today's tram: its number is the days that are left */
function tramScene(box){
  var w = box.clientWidth, k = w / 390, t = w / 4, h = 2 * t; box.style.height = h + "px"; box.innerHTML = "";
  layer(box, w, h, function(b){ b.at(0, 0, k, function(){
    var r = P.rng(4), i, n = b.mode === "night";
    b.line("M250 24R262 14 276 18 288 10 304 16 318 24M262 28R280 24 296 29", 1.1, {tone:.4}); b.line("M206 20Q209 15 212 20Q215 15 218 20M226 28Q228 24.6 230 28Q232 24.6 234 28", .9);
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
  var c = layer(box, w, h, function(b){ b.at(0, 0, k, function(){ b.at(204, 128, 1, function(){ T.tram(b); });
    var n = b.mode === "night"; b.body("M223 63H288V80H223Z", 1, .9, {flat:1, color:n ? "#050B26" : "#101D5C"}); T.text(b, S.days + "  Exam", 255.5, 72.4, 16.5, "#FFC23C"); }); b.grain(); }, 5, "actor");
  var top = document.createElement("div"); top.className = "paint"; top.style.zIndex = 3; box.appendChild(top); grout(top, w, h, 4, 2);
  run(1500, function(u){ c.style.transform = "translate3d(" + ((1 - u) * -370 * k).toFixed(1) + "px,0,0)"; }, {ease:out, delay:380}); if (!calm()) c.style.transform = "translate3d(" + -370 * k + "px,0,0)";
}

/* ---- going from screen to screen: the new wall is tiled in front of you ---- */
function setTiles(){
  var box = $("#setting"), t = app.clientWidth / 4, rows = Math.ceil(innerHeight / t), i, j; box.innerHTML = ""; if (calm()) return;
  for (j = 0; j < rows; j++) for (i = 0; i < 4; i++) (function(i, j){ var e = document.createElement("i"); e.style.cssText = "left:" + i * t + "px;top:" + j * t + "px;width:" + t + "px;height:" + t + "px"; box.appendChild(e); run(170, function(u){ e.style.opacity = 1 - u; }, {delay:(i + j) * 26, done:function(){ e.remove(); }}); })(i, j);
}
function go(name, quiet){
  stopAll(); scene = null; S.screen = name; S.seen[name] = 1; hush(); if (name === "question"){ S.pick = null; } S.verdict = null;
  var nav = name === "today" || name === "learn"; app.className = "app" + (nav ? "" : " nonav"); $("#skirting").hidden = !nav;
  /* very large text: one column, so nothing is squeezed */
  document.documentElement.classList.toggle("large", parseFloat(getComputedStyle(document.documentElement).fontSize) > 21);
  app.innerHTML = SCREENS[name](); $$("#skirting button").forEach(function(b){ if (b.dataset.go === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  document.title = {today:"Today", learn:"Your wall", lesson:"Lesson", question:"Question", result:"Result", finished:"The finished wall"}[name] + ", Klaar Drive"; scrollTo(0, 0);
  if (!quiet){ setTiles(); var h = $("h1", app); if (h){ h.tabIndex = -1; h.style.outline = "none"; h.focus({preventScroll:true}); } }
  paintAll(app);
  if (name === "today") tramScene($("#tram"));
  if (name === "lesson"){ scene = stage($("#scene"), "lesson"); if (!calm()) scene.put(PLAYS.lesson.at(0)); play("lesson"); }
  if (name === "question"){ scene = stage($("#scene"), "question"); if (!calm()) scene.put(PLAYS.arrive.at(0)); play("arrive", idle); }
  if (name === "result") resultMoves();
  if (name !== "question") rest();
  if (name === "finished") finale();
}
function resultMoves(){ var d = $("#drop"), ok = fired(), s = $("#dropshine");
  run(420, function(u){ d.style.transform = "translate(" + (1 - u) * 26 + "px," + (1 - u) * -90 + "px) rotate(" + (1 - u) * 9 + "deg)"; d.style.opacity = Math.min(1, u * 3); }, {delay:650, ease:out, done:function(){ haptic("set"); }}); if (!calm()) d.style.opacity = 0;
  if (ok) run(560, function(u){ s.style.transform = "translateX(" + (-160 + u * 640) + "%) skewX(-18deg)"; }, {delay:1180, ease:soft}); }
/* the last tile goes in, the light goes from red straight to green, as Dutch lights do, and the wall takes it over tile by tile */
function finale(){ var d = $("#drop"), g = $("#greenlight"), tiles = $$(".glow");
  if (!calm()) d.style.opacity = 0;
  run(520, function(u){ d.style.transform = "translate(" + (1 - u) * -40 + "px," + (1 - u) * 110 + "px) rotate(" + (1 - u) * -10 + "deg)"; d.style.opacity = Math.min(1, u * 3); }, {delay:900, ease:out, done:function(){ haptic("set"); }});
  run(60, function(u){ g.style.opacity = u; }, {delay:2150, done:function(){ haptic("ready"); say("The last tile is in. The light is green. Klaar is Dutch for ready."); }});
  tiles.forEach(function(e, i){ var x = i % 4, y = Math.floor(i / 4), n = Math.hypot(3 - x, 6 - y); run(700, function(u){ e.style.opacity = u < .3 ? u / .3 * .6 : .6 * (1 - (u - .3) / .7); }, {delay:2150 + n * 95}); }); }

function say(t){ live.textContent = ""; live.textContent = t; }
var noteT; function tell(t){ note.textContent = t; note.className = "note on"; clearTimeout(noteT); noteT = setTimeout(hush, 4200); }
function hush(){ clearTimeout(noteT); note.className = "note"; note.textContent = ""; }

function answer(i){
  var ok = i === Q.c, sc = scene; if (S.pick != null) return; S.pick = i; if (S.first == null) S.first = i; stopAll(); haptic("tap");
  $$(".ans").forEach(function(b){ b.disabled = true; if (+b.dataset.ans !== i) b.lastChild.style.opacity = .4; });
  /* the kiln lights up while you are still finishing the turn */
  play(ok ? "right" : "wrong", ok && !calm() ? null : then); if (ok && !calm()) run(2900, function(){}, {done:then});
  function then(){
    if (scene !== sc) return;
    function show(){ if (scene !== sc) return; $("#panel").innerHTML = verdict(ok); paintAll($("#panel")); rest(); $("#verdict").focus({preventScroll:true}); var p = $("#panel"); if (p.getBoundingClientRect().bottom > innerHeight) p.scrollIntoView({block:"end"}); say((ok ? "Right. " : "Wrong. The cyclist had to brake. ") + Q.e); S.verdict = ok ? "right" : "wrong"; }
    if (ok){ haptic("right"); fire(); show(); } else { haptic("wrong"); crack(); show(); }
  }
}
function retry(){ stopAll(); S.pick = null; S.verdict = null; $("#panel").innerHTML = ask(); paintAll($("#panel")); var o = $(".rest"); if (o) o.remove(); scene = stage($("#scene"), "question"); if (!calm()) scene.put(PLAYS.arrive.at(0)); play("arrive", idle); $("#q").tabIndex = -1; $("#q").focus({preventScroll:true}); scrollTo(0, 0); }

document.addEventListener("click", function(e){
  var b = e.target.closest("button"); if (!b) return; var a = b.dataset.act;
  if (b.dataset.go){ haptic("tap"); go(b.dataset.go); }
  else if (b.dataset.ans != null) answer(+b.dataset.ans);
  else if (b.dataset.lesson){ haptic("tap"); var t = b.dataset.lesson, s = state(t); if (t === "Priority") go("lesson"); else tell(s === "done" ? SAY[t] : (s === "next" ? SAY[t] + " " : "Still clay. ") + "In this sample only Priority opens."); }
  else if (a === "retry"){ haptic("tap"); retry(); }
  else if (a === "replay"){ haptic("tap"); stopAll(); scene.put(PLAYS.lesson.at(0)); play("lesson"); }
  else if (a && a.indexOf("go-") === 0){ haptic("tap"); go(a.slice(3)); }
});
var rz, lastW = 0; addEventListener("resize", function(){ clearTimeout(rz); rz = setTimeout(function(){ if (innerWidth === lastW) return; lastW = innerWidth; redraw(); }, 150); });
/* new size or day turning into night: paint again, keep your place */
function redraw(){ if (S.screen === "question" && S.verdict){ var ok = S.verdict === "right", o = scene && scene.last; scene = stage($("#scene"), "question"); if (o) scene.put(o); if (ok) scene.veils.forEach(function(v){ v.veil.style.opacity = 0; }); else crack(); paintAll($("#panel")); rest(); return; } go(S.screen, true); }
darkQ.addEventListener("change", redraw);

window.LOOK = {state:S, go:go, haptic:haptic, clock:clock, step:function(t){ clock.manual = true; tick(t); }, plays:PLAYS, onPath:onPath, stage:function(){ return scene; }};
lastW = innerWidth;
Promise.all(["700 20px 'Grenze Gotisch'", "700 20px 'Atkinson Hyperlegible Next'"].map(function(f){ return document.fonts.load(f); })).then(function(){ var h = location.hash.slice(1); go(SCREENS[h] ? h : "today", true); document.documentElement.dataset.ready = "1"; });
})();
