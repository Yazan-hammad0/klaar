/* Look B, seven screens. No framework, nothing leaves the phone, nothing is saved. */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- haptics: one place, so a native app can swap it ---------- */
var BUZZ = {pick:[12], drive:[10, 60, 10], right:[18, 70, 30], wrong:[70, 40, 70], stripe:[25], ready:[20, 60, 20, 60, 60]};
function haptic(kind){ try { if (navigator.vibrate && BUZZ[kind]) navigator.vibrate(BUZZ[kind]); } catch (e) {} }
window.haptic = haptic;

/* ---------- one clock drives every movement, so a test can step it ---------- */
var jobs = [], ticking = false, fake = null;
function now(){ return fake == null ? performance.now() : fake; }
function tick(){
  var t = now();
  jobs.slice().forEach(function(j){
    var x = j.d ? Math.min(1, Math.max(0, (t - j.t0) / j.d)) : 1;
    if (j.dead) return;
    j.f(x, t - j.t0);
    if (x >= 1) { kill(j); j.ok(); }
  });
  if (fake == null && jobs.length) requestAnimationFrame(tick); else ticking = false;
}
function kill(j){ j.dead = true; var i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); }
function run(d, f){
  var j = {d:d, f:f || function(){}, t0:now()};
  j.done = new Promise(function(ok){ j.ok = ok; });
  jobs.push(j); j.f(0, 0);
  if (!ticking && fake == null) { ticking = true; requestAnimationFrame(tick); }
  return j;
}
window.LOOK = {hold:function(){ fake = performance.now(); }, step:function(ms){ fake += ms; tick(); return new Promise(function(ok){ setTimeout(ok, 0); }); }, go:function(n){ if (n === "question") reset(); go(n, "cut"); }};
function io(x){ return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function out(x){ return 1 - Math.pow(1 - x, 3); }

/* ---------- where this person is. Made up for the sketch, the rest is the app's own data ---------- */
var S = {days:23, answered:9, right:7, read:{"Priority: special manoeuvres":6}, done:{"Bikes, plates and bridges":9}, picked:-1};
var TOPIC = "Priority", STEP = 4;
var Q = null;
DRIVE.QUESTIONS.concat(EXTRA.drive).forEach(function(x){ if (!Q && x.q.indexOf("You turn right. A cyclist on the separate cycle path") === 0) Q = x; });   /* d21 in the app */
var WORDS = [["You", "the path is separate"], ["The cyclist", ""], ["You", "if you indicated early"], ["Whoever", "is in front"]];
function lessonState(t){
  if (S.done[t]) return "done"; if (S.read[t]) return "read";
  return t === nextLesson() ? "now" : "new";
}
function nextLesson(){ return LESSON_ORDER.drive.filter(function(t){ return !S.done[t] && !S.read[t]; })[0]; }
function short(t){ t = t.replace(/^Priority: /, ""); return t.charAt(0).toUpperCase() + t.slice(1); }

/* ---------- pieces of road ---------- */
var UP = '<svg viewBox="0 0 20 42" aria-hidden="true"><path d="M10 0L19 17H13V42H7V17H1Z" fill="currentColor"/></svg>';
var BACK = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M2 13L13 3V9.500H24V16.500H13V23Z" fill="currentColor"/></svg>';
var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0E1726"/><circle cx="16" cy="16" r="9.500" fill="#19B35C"/><path d="M11.600 16.300l3 3 5.800-6.200" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var SEAMS = ['M330-10q-20 90 4 170t-14 190q-8 70 14 130M-10 520q90-14 150 6t270-10', 'M60-10q14 120-6 210t10 200q4 120-12 460M400 250q-70 14-140-2t-110 8', 'M380 90q-60 24-130 10t-120 30q-60 20-150 4M250 480q-10 120 12 200t-8 200'];
function base(i){
  return '<svg class="beams" viewBox="0 0 390 800" preserveAspectRatio="none" aria-hidden="true"><path d="M10 800L-90 90Q195-60 480 90L380 800Z"/><path d="M70 800L14 330Q195 200 376 330L320 800Z"/></svg>' +
    '<svg class="seams" viewBox="0 0 390 800" preserveAspectRatio="none" aria-hidden="true"><path d="' + SEAMS[i % 3] + '"/></svg>';
}
function roll(html){ return '<span class="roll"><span class="rin">' + html + '</span></span>'; }
function stop(label, to){ return '<button class="stop" data-go="' + to + '"><span>' + label + '</span>' + UP + '</button>'; }
function lanes(on){
  var a = [["today", "Today", "M14 46V26Q14 17 23 17H26V9L42 20.500L26 32V25H24Q22 25 22 27V46Z"], ["learn", "Learn", "M23 0L33 20H27V46H19V20H13Z"], ["question", "Practice", "M14 46V26Q14 17 23 17H26V9L42 20.500L26 32V25H24Q22 25 22 27V46Z"]];
  return '<nav class="lanes" aria-label="Sections">' + a.map(function(x, i){
    return '<button data-lane="' + x[0] + '"' + (x[0] === on ? ' aria-current="page"' : "") + '><svg viewBox="0 0 46 46" aria-hidden="true"' + (i ? "" : ' style="transform:scaleX(-1)"') + '><path d="' + x[2] + '"/></svg>' + x[1] + '</button>';
  }).join("") + '</nav>';
}
function zebra(n, fresh){
  var h = ""; for (var i = 0; i < 10; i++) h += '<i class="' + (i < n ? "p" : "off") + (fresh && i === n - 1 ? " last" : "") + '"></i>';
  return '<div class="zebra" role="img" aria-label="' + n + ' of 10 questions done today">' + h + '</div>';
}
function sceneFor(lesson){
  /* on a short phone the picture is cut at the top, so the four answers stay on screen */
  var h = Math.round(Math.max(250, Math.min(370, (innerHeight - 474) * 390 / Math.min(innerWidth, 480))));
  return SCENE.make({lesson:lesson, view:lesson ? [0, 84, 390, 310] : [0, 412 - h, 390, h],
    label:lesson ? "Seen from above: a yellow car, you, waits to turn right. A cyclist on the red cycle path next to the road rides straight on, first. Then the car turns."
                 : "Seen from above: you drive the yellow car and signal right, towards a side street. On your right, a cyclist rides the same way on a separate red cycle path that crosses that side street."});
}

/* ---------- the screens ---------- */
var SCREENS = {
  today:{
    sign:function(){ return row('<span class="brand">' + LOGO + '<span translate="no">klaar</span></span>', "Exam in " + S.days + " days") + row("Today", S.answered + " of 10"); },
    html:function(){
      var last = S.answered < 10;
      var n = nextLesson();
      return '<div class="wrap today">' + (last
        ? '<h1 class="big" aria-label="Next: turning right"><span class="l1">' + roll('<span class="p" style="display:block">Turning</span>') + '</span><span class="l2">' + roll('<span class="p" style="display:block;padding-right:1em;position:relative">right' + TURN + '</span>') + '</span></h1>' +
          '<p class="say">One question to go today. It has a cyclist in it. They usually do.</p>'
        : '<h1 class="big" aria-label="Done for today"><span class="l1">' + roll('<span class="p" style="display:block">Done</span>') + '</span><span class="l2">' + roll('<span class="p" style="display:block">today</span>') + '</span></h1>' +
          '<p class="say">Ten out of ten asked. Next up is ' + short(n).toLowerCase() + ', and it can wait until tomorrow.</p>') +
        zebra(S.answered) + '</div><div class="foot">' + (last ? stop("Read the rule first", "lesson") : stop("Keep going anyway", "learn")) + lanes("today") + '</div>';
    }},
  learn:{
    sign:function(){ return row("Learn", LESSON_ORDER.drive.length + " lessons"); },
    html:function(){
      var li = '<li class="done"><button data-topic="*"><span class="big p">What\u2019s different here</span><small><b>Done.</b> ' + LESSON_PATHS.drive.steps().length + ' steps, for people who drove abroad</small></button></li>';
      LESSON_ORDER.drive.forEach(function(t){
        var s = lessonState(t), n = LESSONS.drive[t].length;
        var sub = s === "done" ? "<b>Done.</b> " + S.done[t] + " of 10 right" : s === "read" ? "<b>Read.</b> " + S.read[t] + " of 10 right, 8 makes it done" : s === "now" ? (t === TOPIC ? "You are here. " + S.answered + " of 10 questions answered." : "This one is next. " + n + " steps, then 10 questions.") : n + " steps";
        li += '<li class="' + s + '"' + (s === "now" ? ' aria-current="step"' : "") + '><button data-topic="' + t.replace(/&/g, "&amp;") + '"><span class="big ' + (s === "read" ? "w" : s === "now" || s === "new" ? "" : "p") + '">' + short(t).replace(/&/g, "&amp;") + '</span><small>' + sub + '</small></button></li>';
      });
      return '<div class="wrap learn"><h1 class="sr">Lessons in order</h1><ol>' + li + '</ol></div><div class="foot">' + (S.answered < 10 ? stop("Carry on with Priority", "lesson") : stop("Start " + short(nextLesson()).toLowerCase(), "next")) + lanes("learn") + '</div>';
    }},
  lesson:{
    sign:function(){ var t = S.topic || TOPIC; return row(back("learn", short(t)), "Step " + ((S.step == null ? STEP : S.step) + 1) + " of " + LESSONS.drive[t].length); },
    html:function(){
      var t = S.topic || TOPIC, k = S.step == null ? STEP : S.step, s = LESSONS.drive[t][k], main = s.scene === "turnStraight", more = k + 1 < LESSONS.drive[t].length;
      return '<div class="wrap step"><h1 class="big">' + roll('<span class="p" style="display:block">' + s.h + '</span>') + '</h1>' + (main ? '<div data-scene="lesson"></div>' : "") +
        '<p class="say">' + s.t + '</p><p class="say why">' + s.why + '</p><p class="say"><a class="txt" href="' + s.src + '" target="_blank" rel="noopener">Read the official rule</a></p></div>' +
        '<div class="foot">' + (main ? stop("Try the question", "question") : more ? stop("Next step", "step") : stop("Back to the lessons", "learn")) + '<div class="under"></div></div>';
    }},
  question:{
    sign:function(){ return row(back("lesson", "Priority"), "Question 10 of 10"); },
    html:function(){
      return '<div class="wrap quiz"><div data-scene="question"></div><div class="ask" id="ask">' +
        '<p class="say">You turn right. A cyclist on the separate cycle path beside you goes straight on.</p><h1 class="big">Who goes first?</h1>' +
        '<div class="opts">' + Q.o.map(function(o, i){ return '<button data-opt="' + i + '" aria-label="' + o + '"><span class="tall">' + WORDS[i][0] + '</span><span>' + WORDS[i][1] + '</span></button>'; }).join("") + '</div></div></div>';
    }},
  result:{
    sign:function(){ return row(back("today", "Priority"), "Your score"); },
    html:function(){
      var pass = S.right >= 8;
      return '<div class="wrap score">' + lightsSvg(pass) + '<h1 class="tall" aria-label="' + S.right + ' out of 10">' + roll('<span class="p" style="display:block">' + S.right + '/10</span>') + '</h1>' +
        '<p class="say lead">' + (pass ? "Priority is done." : "Not done yet. You need 8.") + '</p><p class="say">' +
        (pass ? "You know who goes first. That puts you ahead of half the roundabout." : "One more right answer does it. Priority stays on your list, with the questions you missed.") + '</p>' +
        '<div style="flex:1"></div>' + zebra(10, true) + '</div><div class="foot">' + (pass ? stop("Next: " + short(nextLesson()).toLowerCase(), "next") : stop("Try the last one again", "retry")) + '<div class="under"></div></div>';
    }}
};
var TURN = '<svg class="turn" viewBox="0 0 84 152" aria-hidden="true"><path d="M6 152V74Q6 38 40 38H46V4L84 50L46 96V62H40Q26 62 26 78V152Z"/></svg>';
function row(a, b){ return '<div class="row"><span class="plain">' + a + '</span>' + (b ? "<b>" + b + "</b>" : "") + '</div>'; }
function back(to, label){ return '<button class="back" data-back="' + to + '" aria-label="Back, ' + label + '">' + BACK + label + '</button>'; }
function lightsSvg(pass){
  return '<div class="lights" role="img" aria-label="' + (pass ? "The light is green: done" : "The light is red: not yet") + '"><svg class="pole" viewBox="0 0 58 150"><path d="M25 0h8v12h-8z" fill="var(--ink)"/><rect x="4" y="10" width="50" height="136" rx="10" fill="#16181A" stroke="#fff" stroke-width="2.500"/>' +
    '<circle cx="29" cy="34" r="17" fill="' + (pass ? "#3A1511" : "#FF3B26") + '"/><circle cx="29" cy="78" r="17" fill="#3A2C07"/><circle class="go" cx="29" cy="122" r="17" fill="' + (pass ? "#1FC46A" : "#0B2E1B") + '"/>' +
    (pass ? '<path d="M21 122.500l5.500 5.500 10.500-11.500" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>' : "") + '</svg></div>';
}

/* ---------- moving between screens ---------- */
var cur = null, at = "", busy = false, playing = null, blinkJob = null;
var ORDER = ["today", "learn", "question"];
function build(name){
  var el = document.createElement("section");
  el.className = "scr"; el.id = "s-" + name; el.tabIndex = -1;
  el.innerHTML = base(["today", "learn", "lesson", "question", "result"].indexOf(name)) + SCREENS[name].html();
  var h = el.querySelector("[data-scene]");
  if (h) { var s = sceneFor(name === "lesson"); h.replaceWith(s); el.scene = s; }
  return el;
}
function fit(el){
  /* four lanes only while the words fit; with large text they become four rows */
  var a = el.querySelector(".ask"); if (!a) return;
  a.classList.remove("rows");
  var bad = [].some.call(a.querySelectorAll(".opts button"), function(b){ return b.scrollWidth > b.clientWidth + 1 || [].some.call(b.children, function(c){ return c.scrollWidth > c.clientWidth + 1; }); });
  if (bad || parseFloat(getComputedStyle(document.documentElement).fontSize) > 21) a.classList.add("rows");
}
function setSign(name){ $("sign").innerHTML = '<div class="sign-in' + "" + '">' + SCREENS[name].sign() + '</div>'; }
var P = 1250;
function camera(a, d){
  /* a = how far the camera drops to the driver's seat, d = how far we have driven */
  var pl = $("plane"), r = a * Math.PI / 180;
  pl.style.transform = a || d ? "perspective(" + P + "px) rotateX(" + a.toFixed(2) + "deg) translateY(" + d.toFixed(1) + "px)" : "";
  if (a > 1) { var H = $("stage").clientHeight, far = 9 * H - d; $("sky").style.transform = "translateY(" + Math.max(-200, H - far * Math.cos(r) * P / (P + far * Math.sin(r)) - 119).toFixed(1) + "px)"; }
}
function go(name, how){
  if (busy && how !== "cut") return Promise.resolve();
  if (playing) { kill(playing); playing = null; }
  var el = build(name), old = cur, plane = $("plane"), H = $("stage").clientHeight, W = $("stage").clientWidth;
  if (calm.matches || !old) how = "cut";
  plane.appendChild(el); cur = el; at = name;
  setSign(name); H = $("stage").clientHeight; fit(el);
  document.title = "Klaar Drive, " + name;
  if (location.hash !== "#" + name) history[how === "cut" && !old ? "replaceState" : "pushState"](null, "", "#" + name);
  var end = Promise.resolve();
  if (how === "cut") { if (old) old.remove(); camera(0, 0); plane.classList.remove("moving"); }
  else {
    busy = true; $("stage").classList.add("moving");
    if (how === "drive") {
      haptic("drive"); el.style.transform = "translateY(-100%)";
      if (name === "result") el.querySelector(".last").style.transform = "scaleY(0)";   /* painted when you get there */
      end = run(1350, function(x){
        var tilt = x < .3 ? io(x / .3) : x > .66 ? 1 - io((x - .66) / .34) : 1;
        camera(64 * tilt, H * io(Math.min(1, Math.max(0, (x - .1) / .8))));
      }).done;
    } else {
      var dx = how === "back" ? 0 : how === "left" ? -1 : 1;
      end = run(340, function(x){
        var e = out(x);
        if (dx) { el.style.transform = "translateX(" + (dx * W * (1 - e)).toFixed(1) + "px)"; old.style.transform = "translateX(" + (-dx * W * e).toFixed(1) + "px)"; }
        else { el.style.transform = "translateY(" + (H * (1 - e)).toFixed(1) + "px)"; old.style.transform = "translateY(" + (-H * e).toFixed(1) + "px)"; }
      }).done;
    }
  }
  return end.then(function(){
    if (cur !== el) return;
    if (old && old.parentNode) old.remove();
    el.style.transform = ""; camera(0, 0); $("stage").classList.remove("moving"); busy = false;
    el.focus({preventScroll:true});
    arrive(name, el, how);
  });
}
function rolls(el, p){
  el.querySelectorAll(".roll").forEach(function(r){
    if (p >= 1) { r.style.transform = r.firstChild.style.transform = ""; return; }
    r.style.transform = "translateY(" + (100 * (1 - p)) + "%)"; r.firstChild.style.transform = "translateY(" + (-100 * (1 - p)) + "%)";
  });
}
function arrive(name, el, how){
  if (name === "learn") { var n = el.querySelector(".now"); if (n && n.offsetTop > el.querySelector(".wrap").clientHeight * .5) el.querySelector(".wrap").scrollTop = n.offsetTop - 90; }
  if (el.scene) {
    blink(el.scene);
    if (name === "lesson") show(el.scene, "right");
  }
  if (name === "result") {
    var last = el.querySelector(".last"), pass = S.right >= 8;
    if (!calm.matches && how === "drive") {
      last.style.transformOrigin = "50% 100%";
      run(900, function(x){ last.style.transform = "scaleY(" + out(Math.max(0, (x - .45) / .55)).toFixed(3) + ")"; }).done.then(function(){ haptic(pass ? "ready" : "stripe"); });
    } else haptic(pass ? "ready" : "stripe");
    say(S.right + " out of 10. " + (pass ? "Priority is done." : "Not done yet, you need 8."));
  }
}
function blink(sc){
  if (blinkJob) kill(blinkJob);
  sc.blink(true);
  if (calm.matches) return;
  /* five seconds of indicator, then it stays lit: nothing on screen flashes for longer than that */
  blinkJob = run(4900, function(x, ms){ sc.blink(x >= 1 || ms % 700 < 380); });
}
function say(t){ $("live").textContent = ""; setTimeout(function(){ $("live").textContent = t; }, 30); }

/* play the junction. With less motion: the one still that tells it */
function show(sc, mode){
  if (playing) kill(playing);
  if (calm.matches) { sc.draw(mode, SCENE.STILL[mode]); return Promise.resolve(); }
  playing = run(SCENE.LEN[mode], function(x, ms){ sc.draw(mode, Math.min(ms, SCENE.LEN[mode])); });
  if (blinkJob) { var j = playing; }
  var me = playing;
  return me.done.then(function(){ if (playing === me) playing = null; });
}

/* ---------- answering ---------- */
function answer(i){
  if (S.picked >= 0 || busy) return;
  S.picked = i;
  var ok = i === Q.c, el = cur, box = el.querySelector(".opts"), b = box.children[i];
  haptic("pick");
  box.classList.add("set"); b.classList.add("pick"); b.setAttribute("aria-pressed", "true");
  [].forEach.call(box.children, function(c){ c.setAttribute("aria-disabled", "true"); });
  if (S.answered < 10) { S.answered = 10; if (ok) S.right++; }
  if (S.right >= 8) S.done[TOPIC] = S.right; else S.read[TOPIC] = S.right;
  S.ok = ok;
  blink(el.scene);
  var fill = calm.matches ? Promise.resolve(b.style.setProperty("--fill", 1)) : run(240, function(x){ b.style.setProperty("--fill", out(x)); }).done;
  fill.then(function(){
    if (!ok && !calm.matches) run(1000).done.then(function(){ haptic("wrong"); });
    return show(el.scene, ok ? "right" : "wrong");
  }).then(function(){ if (cur === el) verdict(el, ok); });
}
function verdict(el, ok){
  var a = el.querySelector("#ask"), v = document.createElement("div");
  v.className = "verdict " + (ok ? "yes" : "no");
  v.innerHTML = '<div class="fill"></div><div class="head"><h1 class="tall" tabindex="-1">' + roll('<span class="p" style="display:block">' + (ok ? "Yes." : "No.") + '</span>') + '</h1>' +
    '<div class="because"><p class="lead">' + (ok ? "The cyclist goes first, then you." : "The cyclist goes first. She had to brake.") + '</p><p>' + Q.e + '</p></div></div>' +
    '<div class="more"><button class="txt" data-replay>Play it again</button><a class="txt" href="' + Q.source + '" target="_blank" rel="noopener">The rule, page 26</a></div>';
  a.replaceWith(v);
  var f = document.createElement("div"); f.className = "foot"; f.innerHTML = stop("See your score", "result") + '<div class="under"></div>'; el.appendChild(f);
  if (ok) haptic("right");
  say((ok ? "Yes. " : "No. The cyclist goes first and had to brake. ") + Q.e);
  v.querySelector("h1").focus({preventScroll:true});
  if (calm.matches) return;
  var fl = v.querySelector(".fill");
  run(480, function(x){ rolls(v, io(x)); if (!ok) fl.style.transform = "scaleY(" + out(Math.min(1, x * 1.6)).toFixed(3) + ")"; });
}
function reset(){ if (S.picked >= 0) { S.answered = 9; S.right = 7; delete S.done[TOPIC]; delete S.read[TOPIC]; S.picked = -1; } }

document.addEventListener("click", function(e){
  var b = e.target.closest("button"); if (!b) return;
  var d = b.dataset;
  if (d.opt) answer(+d.opt);
  else if ("replay" in d) { show(cur.scene, S.ok ? "right" : "wrong"); }
  else if (d.back) { if (d.back === "today" || d.back === "learn") { S.topic = null; S.step = null; } if (d.back === "lesson") reset(); go(d.back, "back"); }
  else if (d.lane) { if (d.lane === at) return; if (d.lane === "question") reset(); go(d.lane, ORDER.indexOf(d.lane) < ORDER.indexOf(at) ? "left" : "right2"); }
  else if (d.topic) { S.topic = d.topic === "*" ? "Priority" : d.topic; S.step = d.topic === "*" ? 0 : d.topic === TOPIC ? STEP : 0; go("lesson", "drive"); }
  else if (d.go) {
    if (d.go === "step") { S.step++; go("lesson", "drive"); }
    else if (d.go === "next") { S.topic = nextLesson(); S.step = 0; go("lesson", "drive"); }
    else if (d.go === "retry") { reset(); go("question", "drive"); }
    else { if (d.go === "lesson") { S.topic = TOPIC; S.step = STEP; } if (d.go === "learn") S.topic = S.step = null; if (d.go === "question") reset(); go(d.go, "drive"); }
  }
});
document.addEventListener("click", function(e){ var s = e.target.closest(".is-lesson"); if (s) show(s, "right"); });
window.addEventListener("popstate", function(){ var n = location.hash.slice(1); if (SCREENS[n] && n !== at) { if (n === "question") reset(); go(n, "cut"); } });
window.addEventListener("resize", function(){ if (cur) fit(cur); });

/* what you see from the driver's seat: poplars, a farm, a church and two wind turbines */
$("sky").innerHTML = '<svg viewBox="0 0 780 90" aria-hidden="true"><g fill="currentColor"><path d="M0 91V83H780V91Z"/><path d="M268 84V62l22-20 22 20V84ZM366 84V60h30V84ZM366 60V44l8-30 8 30h14V62Z"/>' +
  [204, 217, 230, 243, 424, 437, 450, 540, 553, 566, 579, 40, 60, 80, 640, 662, 684, 706].map(function(x, i){ return '<ellipse cx="' + x + '" cy="66" rx="' + (5 + i % 2) + '" ry="' + (20 + i * 7 % 9) + '"/>'; }).join("") + '</g>' +
  '<path fill="none" stroke="currentColor" stroke-width="2.200" d="M482 84V22M482 22l-3-19M482 22l18 7M482 22l-15 12M514 84V38M514 38l10-13M514 38l6 16M514 38l-17-3"/><path class="nightlight" fill="#FFCB05" d="M283 66h5v6h-5zM292 66h5v6h-5z"/><path class="nightlight" fill="#FF4A33" d="M480 20h4v4h-4zM512 36h4v4h-4z"/></svg>';
var first = location.hash.slice(1);
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load("20px Wegdek"), document.fonts.load("20px 'Wegdek Tall'"), document.fonts.load("500 16px Overpass")]) : Promise.resolve()).catch(function(){}).then(function(){
  go(SCREENS[first] ? first : "today", "cut").then(function(){ document.documentElement.dataset.ready = "1"; });
});
})();
