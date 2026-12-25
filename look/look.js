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
var S = {days:23, answered:9, right:7,  read:{"Priority: special manoeuvres":6}, done:{"Bikes, plates and bridges":9}, picked:-1, missed:[2, 6]};
var TOPIC = "Priority", STEP = 4;
var Q = null;
var BANK = DRIVE.QUESTIONS.concat(EXTRA.drive).filter(Boolean);
BANK.forEach(function(x){ if (!Q && x.q.indexOf("You turn right. A cyclist on the separate cycle path") === 0) Q = x; });   /* d21 in the app */
/* The bank asks "Who goes first?" with four worded answers. With two road users in the picture it is really one
   choice, so here you choose the road user. Both answers are equally long and equally plain. */
var WHO = [{w:"You", say:"You go first", ok:false}, {w:"Cyclist", say:"The cyclist goes first", ok:true}];
/* an ordinary question of this topic that needs no picture, for the four-answer version */
function worded(t){ return BANK.filter(function(x){ return x.t === t && !x.kind && !x.map && !x.sign && !x.view && x.o && x.o.length === 4; })[0]; }
function lessonState(t){
  if (S.done[t]) return "done"; if (S.read[t]) return "read";
  return t === nextLesson() ? "now" : "new";
}
function nextLesson(){ return LESSON_ORDER.drive.filter(function(t){ return !S.done[t] && !S.read[t]; })[0]; }
function short(t){ t = t.replace(/^Priority: /, ""); return t.charAt(0).toUpperCase() + t.slice(1); }

/* ---------- pieces of road ---------- */
var BACK = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M2 13L13 3V9.500H24V16.500H13V23Z" fill="currentColor"/></svg>';
var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0E1726"/><circle cx="16" cy="16" r="9.500" fill="#19B35C"/><path d="M11.600 16.300l3 3 5.800-6.200" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var TURN = '<svg class="turn" viewBox="0 0 96 214" aria-hidden="true"><path d="M6 214V104Q6 54 48 54H54V4L94 68L54 132V84H48Q30 84 30 106V214Z"/></svg>';
function roll(html){ return '<span class="roll"><span class="rin">' + html + '</span></span>'; }
function painted(html){ return '<span class="p" style="display:block">' + html + '</span>'; }
/* a stop line, and your car waiting at it. This is the one thing to do */
function stop(label, to){ return '<button class="stop" data-go="' + to + '"><span class="bar" aria-hidden="true"></span><span class="big">' + label + '</span><span class="nose">' + SCENE.yours("-31 -58 62 74") + '</span></button>'; }
function foot(label, to, lane){ return '<div class="foot">' + stop(label, to) + (lane ? lanes(lane) : '<div class="under"></div>') + '</div>'; }
function lanes(on){
  return '<nav class="lanes" aria-label="Sections">' + [["today", "Today"], ["learn", "Learn"], ["question", "Practice"]].map(function(x){
    return '<button class="big" data-lane="' + x[0] + '"' + (x[0] === on ? ' aria-current="page"' : "") + '>' + x[1] + '</button>'; }).join("") + '</nav>';
}
/* one stripe per question: whole = right, broken = missed, chalk outline = not asked yet */
function zebra(fresh){
  var h = "", bad = S.missed.length; for (var i = 0; i < 10; i++) h += '<i class="' + (i >= S.answered ? "off" : S.missed.indexOf(i) >= 0 ? "miss" : "p") + (fresh && i === 9 ? " last" : "") + '"></i>';
  return '<div class="zebra" role="img" aria-label="' + S.right + ' right, ' + bad + ' missed' + (S.answered < 10 ? ', 1 to go' : '') + '">' + h + '</div><p class="say key" aria-hidden="true">' + S.right + ' right, ' + bad + ' missed' + (S.answered < 10 ? ', 1 to go' : '') + '</p>';
}
/* the cycle path along your lane, and the cyclist from the question. She has something to say on every screen */
function path(){ return '<div class="path" aria-hidden="true"><svg class="mark" viewBox="-20 -14 40 28">' + SCENE.SYMBOL + '</svg></div>'; }
function talk(line){ return '<div class="talk"><p class="bubble"><span>' + line + '</span></p>' + SCENE.rider() + '</div>'; }
function row(a, b){ return '<div class="row">' + a + (b ? "<b>" + b + "</b>" : "") + '</div>'; }
function back(to, label){ return '<button class="back" data-back="' + to + '" aria-label="Back, ' + label + '">' + BACK + label + '</button>'; }
function sceneFor(lesson){
  /* always the whole junction: on a short phone it gets smaller and shows more street on both sides */
  var W = Math.min(innerWidth, 480), full = lesson ? 292 : 370, px = Math.max(210, Math.min(full * W / 390, innerHeight - (lesson ? 560 : 474))), w = Math.round(full * W / px);
  return SCENE.make({lesson:lesson, view:[195 - w / 2, lesson ? 52 : 42, w, full],
    label:lesson ? "Seen from above: a yellow car, you, waits to turn left. A white car comes the other way and drives straight on, first. Then you turn."
                 : "Seen from above: you drive the yellow car and signal right, towards a side street. On your right, a cyclist rides the same way on a separate red cycle path that crosses that side street."});
}
function lightsSvg(pass){
  return '<div class="lights" role="img" aria-label="' + (pass ? "The light is green: done" : "The light is amber: not yet") + '"><svg class="pole" viewBox="0 0 58 150"><path d="M25-60h8v72h-8z" fill="#2B2E31"/><rect x="4" y="10" width="50" height="136" rx="10" fill="#16181A" stroke="#fff" stroke-width="2.500"/>' +
    '<circle cx="29" cy="34" r="17" fill="#3A1511"/><circle cx="29" cy="78" r="17" fill="' + (pass ? "#3A2C07" : "#FFB000") + '"/><circle class="go" cx="29" cy="122" r="17" fill="' + (pass ? "#1FC46A" : "#0B2E1B") + '"/>' +
    (pass ? '<path d="M21 122.500l5.500 5.500 10.500-11.500" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>' : "") + '</svg></div>';
}

/* ---------- Learn: one road, driven from the bottom to the top ---------- */
/* what you pass at each lesson: the thing the lesson is about, drawn on the road where there is one */
var MARK = {
  "*":"M-32-7H32M-32 7H32",
  "Priority: roundabouts and lights":"round", "Priority: special manoeuvres":"drive", "Priority: crossings and buses":"zebra", "Convoys and processions":"convoy",
  "Bikes, plates and bridges":"bridge", "Road markings":"arrows", "Speed limits":"50", "Distances":"gap", "Lane use":"lanes", "Stopping & parking":"park", "Railway crossings":"rail", "Motorway":"lanes", "Safety":"zebra"
};
function mini(x, y, c, r){ return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (r || 0) + ')"><rect x="-8" y="-17" width="16" height="34" rx="5" fill="' + c + '"/><path d="M-6-8Q0-11 6-8L5-2H-5ZM-5 9H5L6 13H-6Z" fill="var(--glass)"/></g>'; }
function mark(t){
  var k = MARK[t], P = 'fill="var(--paint)"', T = 'fill="var(--tar)"', white = "#F1EFE8";
  if (k === "round") return '<circle r="55" fill="var(--kerb)"/><circle r="51" ' + T + '/><circle r="19" fill="var(--kerb)"/><circle r="16" fill="var(--crown)"/><circle r="35" fill="none" stroke="var(--paint)" stroke-width="2.500" stroke-dasharray="9 9.330"/>';
  if (k === "drive") return '<path d="M20-20H96V20H20Z" fill="var(--tile)"/>' + mini(56, 0, white, 90);
  if (k === "zebra") return '<path ' + P + ' d="M-27-13h7v26h-7zM-13-13h7v26h-7zM1-13h7v26H1zM15-13h7v26h-7z"/>';
  if (k === "convoy") return mini(14, -44, "#7C8468") + mini(14, 0, "#7C8468") + mini(14, 44, "#7C8468");
  if (k === "bridge") return '<path d="M-90-22H130V22H-90Z" fill="var(--water)"/><path d="M-36-30H36V30H-36Z" ' + T + '/><path d="M-40-30h5v60h-5zM35-30h5v60h-5z" fill="var(--kerb)"/><path d="M0-28v18M0 10v18" stroke="var(--paint)" stroke-width="3"/>';
  if (k === "arrows") return '<path ' + P + ' d="M-15-26l7 16h-4v34h-6v-34h-4zM15-26l7 16h-4v34h-6v-34H8z"/>';
  if (k === "50") return '<text x="0" y="22" text-anchor="middle" font-family="Wegdek" font-size="64" fill="var(--paint)">50</text>';
  if (k === "gap") return mini(14, -46, white) + mini(14, 40, "#4C7FB8");
  if (k === "lanes") return '<path d="M-52-60H52V60H-52Z" fill="var(--kerb)"/><path d="M-48-60H48V60H-48Z" ' + T + '/><path d="M-16-52v24M-16-12v24M-16 28v24M16-52v24M16-12v24M16 28v24" stroke="var(--paint)" stroke-width="3"/>' + mini(32, 14, "#4C7FB8") + mini(0, -20, white);
  if (k === "park") return '<path d="M30-56H58V56H30Z" ' + T + '/><path d="M30-56H58M30-18H58M30 20H58M30 56H58" stroke="var(--paint)" stroke-width="2.500"/>' + mini(45, -37, white) + mini(45, 38, "#4C7FB8");
  if (k === "rail") return '<path d="M-90-16h6v32h-6zM-74-16h6v32h-6zM-58-16h6v32h-6zM52-16h6v32h-6zM68-16h6v32h-6zM84-16h6v32h-6zM100-16h6v32h-6z" fill="var(--seal)"/><path d="M-100-9H130M-100 9H130" stroke="var(--other)" stroke-width="3.500"/>';
  return "";
}
function bx(k){ return 72 + 20 * Math.sin(k * 1.25); }
function lane(i, state){
  /* the bends: each piece starts where the one below it ended. Lines are painted as far as you have been */
  var a = bx(i), b = bx(i + 1), d = "M" + a.toFixed(1) + " 100C" + a.toFixed(1) + " 62 " + b.toFixed(1) + " 38 " + b.toFixed(1) + " 0";
  var off = function(x){ return "M" + (a + x).toFixed(1) + " 100C" + (a + x).toFixed(1) + " 62 " + (b + x).toFixed(1) + " 38 " + (b + x).toFixed(1) + " 0"; };
  return '<svg class="way" viewBox="0 0 150 100" preserveAspectRatio="none" aria-hidden="true"><path class="wk" d="' + d + '"/><path class="wt" d="' + d + '"/><path class="wr" d="' + off(45) + '"/><path class="wl ' + state + '" d="' + d + '"/></svg>';
}
function place(t, i, state, name, sub, extra){
  var x = (bx(i) + bx(i + 1)) / 2, tr = i % 3 === 1 ? SCENE.tree(0, 0, 25) : i % 3 === 2 ? SCENE.tree(0, 0, 18) : null;
  return '<li class="' + state + '"' + (state === "now" ? ' aria-current="step"' : "") + '>' + lane(i, state) +
    '<svg class="thing" style="left:' + x.toFixed(1) + 'px" viewBox="-100 -60 200 120" aria-hidden="true">' + (state === "now" ? "" : mark(t)) + '</svg>' +
    (tr ? '<svg class="wood" viewBox="-44 -34 80 80" aria-hidden="true">' + tr.shadow + tr.crown + '</svg>' : "") + (extra || "").replace("CAR", (bx(i) * .9 + bx(i + 1) * .1).toFixed(1)).replace("HER", (bx(i) * .12 + bx(i + 1) * .88).toFixed(1)) +
    '<button data-topic="' + t.replace(/&/g, "&amp;") + '"><span class="board">' + name.replace(/&/g, "&amp;") + '</span><span class="plate">' + sub + '</span></button></li>';
}

/* ---------- the screens ---------- */
/* the rule for this step in short; the app's own full text is one tap away */
var SHORT = "Turning left or right, you let everyone on your road who goes straight on go first. That is oncoming traffic, but also cyclists, mopeds and people walking beside you.";
var SCREENS = {
  today:{html:function(){
    var more = S.answered < 10, n = nextLesson();
    return '<div class="wrap today">' + path() +
      '<div class="gantry"><span class="brand">' + LOGO + '<span translate="no">klaar</span></span><p class="exam"><span>Theory exam</span><b>' + S.days + ' days</b></p></div>' +
      (more ? '<h1 class="tall" aria-label="Next: turning right">' + roll(painted("Turning")) + roll('<span class="p l2">right' + TURN + '</span>') + '</h1><p class="say">One left. It has a cyclist in it.</p>'
            : '<h1 class="tall" aria-label="Done for today">' + roll(painted("Done")) + roll(painted("today")) + '</h1><p class="say">Next is ' + short(n).toLowerCase() + '. It can wait until tomorrow.</p>') +
      talk(more ? "That\u2019s me." : "See you tomorrow.") + zebra() + '</div>' + (more ? foot("Read the rule", "lesson", "today") : foot("Go on anyway", "learn", "today"));
  }},
  learn:{html:function(){
    var li = place("*", 0, "done", "What\u2019s different here", "Done. " + LESSON_PATHS.drive.steps().length + " steps"), i = 0;
    LESSON_ORDER.drive.forEach(function(t){
      var s = lessonState(t), n = LESSONS.drive[t].length; i++;
      var sub = s === "done" ? "Done. " + S.done[t] + " of 10 right" : s === "read" ? "Read. " + S.read[t] + " of 10 right, 8 makes it done" : s === "now" ? (t === TOPIC ? S.answered + " of 10 questions asked" : n + " steps, then 10 questions") : n + " steps";
      li += place(t, i, s, short(t), sub, s === "now" ? '<div class="here" style="left:CARpx">' + SCENE.yours("-34 -58 68 116") + '</div><div class="her" aria-hidden="true" style="left:HERpx">' + SCENE.rider() + '<p class="bubble"><span>No rush.</span></p></div>' : "");
    });
    return '<div class="wrap learn"><h1 class="sr">Lessons, in order</h1><ol>' + li + '</ol></div>' + (S.answered < 10 ? foot("Go on", "lesson", "learn") : foot("Drive on", "next", "learn"));
  }},
  lesson:{html:function(){
    var t = S.topic || TOPIC, k = S.step == null ? STEP : S.step, s = LESSONS.drive[t][k], main = s.scene === "turnStraight", more = k + 1 < LESSONS.drive[t].length;
    return '<div class="wrap step">' + row(back("learn", short(t)), "Step " + (k + 1) + " of " + LESSONS.drive[t].length) + '<h1 class="big">' + painted(s.h) + '</h1>' + (main ? '<div data-scene="lesson"></div>' : "") +
      '<p class="say rule">' + (main ? SHORT : s.t) + '</p>' + (main ? '<p class="say full" id="full" hidden>' + s.t + '</p>' : "") + '<p class="say why">' + s.why + '</p>' +
      '<div class="more">' + (main ? '<button class="txt" data-full aria-expanded="false" aria-controls="full">The full rule</button>' : "") + '<a class="txt" href="' + s.src + '" target="_blank" rel="noopener">The law</a></div></div>' +
      (main ? foot("Your turn", "question") : more ? foot("Next step", "step") : worded(t) ? foot("Try a question", "four") : foot("All lessons", "learn"));
  }},
  question:{html:function(){
    return '<div class="wrap quiz">' + row(back("lesson", "Priority"), S.retry ? "Missed, 1 of " + S.retry : "Question 10 of 10") + '<div data-scene="question"></div><div class="ask" id="ask">' +
      '<p class="say">You turn right. A cyclist on the separate cycle path beside you goes straight on.</p><h1 class="big">Who goes first?</h1><p class="say hint">Tap a lane, or tap them in the picture.</p>' +
      '<div class="opts">' + WHO.map(function(o, i){ return '<button data-opt="' + i + '" aria-label="' + o.say + '"><span class="tall">' + o.w + '</span></button>'; }).join("") + '</div></div></div>';
  }},
  /* the same idea for an ordinary question: four worded answers are four lanes, one above the other */
  four:{html:function(){
    var q = worded(S.topic) || worded("Priority: crossings and buses");
    S.four = q;
    return '<div class="wrap quad">' + row(back("learn", short(q.t)), "One question") + '<h1 class="big' + (q.q.length > 50 ? " long" : "") + '">' + painted(q.q) + '</h1><p class="say hint">Pick a lane.</p><div class="rows">' +
      q.o.map(function(o, i){ return '<button data-row="' + i + '"><span>' + o + '</span><small></small></button>'; }).join("") + '</div><div class="after"></div></div>';
  }},
  result:{html:function(){
    var pass = S.right >= 8, m = S.missed.length;
    return '<div class="wrap score">' + path() + lightsSvg(pass) + row(back("today", "Priority")) + '<h1 class="tall" aria-label="' + S.right + ' out of 10">' + painted(S.right + '/10') + '</h1>' +
      '<p class="say lead">' + (pass ? "Priority is done." : "Not done yet.") + '</p><p class="say">' + (pass ? "You know who goes first. That puts you ahead of half the roundabout." : "8 makes it done. You are one short.") + '</p>' +
      '<div class="gap"></div>' + talk(pass ? "Nice driving." : "My brakes are fine.") + zebra(true) + '</div>' + (pass ? foot("Next lesson", "next") : foot("Do the " + m + " you missed", "retry"));
  }}
};

/* ---------- moving between screens ---------- */
var cur = null, at = "", busy = false, playing = null, blinkJob = null;
var ORDER = ["today", "learn", "question"];
function build(name){
  var el = document.createElement("section");
  el.className = "scr"; el.id = "s-" + name; el.tabIndex = -1;
  el.innerHTML = SCREENS[name].html();
  var h = el.querySelector("[data-scene]");
  if (h) { var s = sceneFor(name === "lesson"); h.replaceWith(s); el.scene = s; }
  return el;
}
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
  document.title = "Klaar Drive, " + name;
  if (location.hash !== "#" + name) history[how === "cut" && !old ? "replaceState" : "pushState"](null, "", "#" + name);
  if (name === "learn") toHere(el);
  var end = Promise.resolve();
  if (how === "cut") { if (old) old.remove(); camera(0, 0); plane.classList.remove("moving"); }
  else {
    busy = true; $("stage").classList.add("moving");
    if (how === "drive") {
      haptic("drive"); el.style.transform = "translateY(-100%)";
      if (name === "result") el.querySelector(".last").style.transform = "scaleY(0)";   /* painted when you get there */
      var g = old.querySelector(".exam"), nose = old.querySelector(".foot .mycar");
      end = run(1350, function(x){
        var tilt = x < .3 ? io(x / .3) : x > .66 ? 1 - io((x - .66) / .34) : 1;
        camera(64 * tilt, H * io(Math.min(1, Math.max(0, (x - .1) / .8))));
        /* you drive under the sign, and your car crosses the line first */
        if (g) g.style.transform = "translateY(" + (-160 * Math.min(1, x / .16)).toFixed(0) + "%)";
        if (nose) nose.style.transform = "translateY(" + (-90 * io(Math.min(1, x / .3))).toFixed(1) + "%)";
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
/* start with your own car in the lower part of the picture, the road ahead above it */
function toHere(el){ var w = el.querySelector(".wrap"), n = el.querySelector(".now"); if (n) w.scrollTop = n.offsetTop + n.offsetHeight + 96 - w.clientHeight; }
function rolls(el, p){
  el.querySelectorAll(".roll").forEach(function(r){
    if (p >= 1) { r.style.transform = r.firstChild.style.transform = ""; return; }
    r.style.transform = "translateY(" + (100 * (1 - p)) + "%)"; r.firstChild.style.transform = "translateY(" + (-100 * (1 - p)) + "%)";
  });
}
function arrive(name, el, how){

  if (el.scene) {
    blink(el.scene);
    if (name === "lesson") show(el.scene, "left");
  }
  if (name === "result") {
    var last = el.querySelector(".last"), pass = S.right >= 8;
    if (!calm.matches && how === "drive") {
      last.style.transformOrigin = "50% 100%";
      run(900, function(x){ last.style.transform = "scaleY(" + out(Math.max(0, (x - .45) / .55)).toFixed(3) + ")"; }).done.then(function(){ haptic(pass ? "ready" : "stripe"); });
    } else haptic(pass ? "ready" : "stripe");
    say(S.right + " out of 10. " + (pass ? "Priority is done." : "Not done yet, 8 makes it done."));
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
  var ok = WHO[i].ok, el = cur, box = el.querySelector(".opts"), b = box.children[i];
  haptic("pick");
  box.classList.add("set"); b.classList.add("pick"); b.setAttribute("aria-pressed", "true");
  [].forEach.call(box.children, function(c){ c.setAttribute("aria-disabled", "true"); });
  if (S.answered < 10) { S.answered = 10; if (ok) S.right++; else S.missed.push(9); }
  else if (S.retry && ok) { S.right++; S.missed = S.missed.filter(function(x){ return x !== 9; }); }
  if (S.right >= 8) { S.done[TOPIC] = S.right; delete S.read[TOPIC]; } else S.read[TOPIC] = S.right;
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
    '<div class="because"><p class="lead">' + (ok ? "The cyclist goes first, then you." : "She goes first, and she had to brake.") + '</p><p>' + Q.e + '</p><p class="said">You picked \u201c' + WHO[S.picked].w + '\u201d</p></div></div>' +
    '<div class="more"><button class="txt" data-replay>Play it again</button><a class="txt" href="' + Q.source + '" target="_blank" rel="noopener">The rule, page 26</a></div>';
  a.replaceWith(v);
  var f = document.createElement("div"); f.className = "foot"; f.innerHTML = stop("Your score", "result") + '<div class="under"></div>'; el.appendChild(f);
  if (ok) haptic("right");
  say((ok ? "Yes. The cyclist goes first, then you. " : "No. The cyclist goes first and had to brake. ") + Q.e);
  v.querySelector("h1").focus({preventScroll:true});
  if (calm.matches) return;
  var fl = v.querySelector(".fill");
  run(480, function(x){ rolls(v, io(x)); if (!ok) fl.style.transform = "scaleY(" + out(Math.min(1, x * 1.6)).toFixed(3) + ")"; });
}
function reset(){ if (S.picked >= 0) { S.answered = 9; S.right = 7; S.missed = [2, 6]; S.retry = 0; delete S.done[TOPIC]; delete S.read[TOPIC]; S.picked = -1; } }
function answerRow(b){
  var q = S.four, i = +b.dataset.row, ok = i === q.c, box = b.parentNode; if (box.classList.contains("set")) return;
  haptic("pick"); box.classList.add("set");
  [].forEach.call(box.children, function(c, k){ c.setAttribute("aria-disabled", "true"); if (k === i) { c.classList.add("pick"); c.setAttribute("aria-pressed", "true"); } if (k === q.c) c.classList.add("best");
    c.querySelector("small").textContent = k === i ? (ok ? "You picked this. Yes." : "You picked this. No.") : k === q.c ? "This one" : ""; });
  var a = cur.querySelector(".after"); a.innerHTML = '<p class="say lead">' + (ok ? "Yes." : "No.") + '</p><p class="say">' + q.e + '</p><p class="say"><a class="txt" href="' + q.source + '" target="_blank" rel="noopener">The rule</a></p>';
  var f = document.createElement("div"); f.innerHTML = foot("All lessons", "learn"); cur.appendChild(f.firstChild);
  box.querySelector(".best").scrollIntoView({block:"center"});
  say((ok ? "Yes. " : "No. The right answer: " + q.o[q.c] + ". ") + q.e); haptic(ok ? "right" : "wrong");
  var fl = calm.matches ? 1 : 0; b.style.setProperty("--fill", fl); if (!fl) run(240, function(x){ b.style.setProperty("--fill", out(x)); });
}

document.addEventListener("click", function(e){
  var b = e.target.closest("button"); if (!b) return;
  var d = b.dataset;
  if (d.opt) answer(+d.opt);
  else if (d.row) answerRow(b);
  else if ("full" in d) { var f = cur.querySelector("#full"), open = f.hidden; f.hidden = !open; b.setAttribute("aria-expanded", open); b.textContent = open ? "Less" : "The full rule"; if (open) f.scrollIntoView({block:"nearest"}); }
  else if ("replay" in d) { show(cur.scene, S.ok ? "right" : "wrong"); }
  else if (d.back) { if (d.back === "today" || d.back === "learn") { S.topic = null; S.step = null; } if (d.back === "lesson") reset(); go(d.back, "back"); }
  else if (d.lane) { if (d.lane === at) return; if (d.lane === "question") reset(); go(d.lane, ORDER.indexOf(d.lane) < ORDER.indexOf(at) ? "left" : "right2"); }
  else if (d.topic) { S.topic = d.topic === "*" ? "Priority" : d.topic; S.step = d.topic === "*" ? 0 : d.topic === TOPIC ? STEP : 0; go("lesson", "drive"); }
  else if (d.go) {
    if (d.go === "step") { S.step++; go("lesson", "drive"); }
    else if (d.go === "next") { S.topic = nextLesson(); S.step = 0; go("lesson", "drive"); }
    else if (d.go === "retry") { S.retry = S.missed.length; S.picked = -1; go("question", "drive"); }
    else { if (d.go === "lesson") { S.topic = TOPIC; S.step = STEP; } if (d.go === "learn") S.topic = S.step = null; if (d.go === "question") { S.retry = 0; reset(); } go(d.go, "drive"); }
  }
});
document.addEventListener("click", function(e){ var g = at === "question" && e.target.closest(".mv.car, .mv.bike"); if (g) answer(g.classList.contains("bike") ? 1 : 0); });
document.addEventListener("click", function(e){ var s = e.target.closest(".is-lesson"); if (s) show(s, "left"); });
window.addEventListener("popstate", function(){ var n = location.hash.slice(1); if (SCREENS[n] && n !== at) { if (n === "question") reset(); go(n, "cut"); } });

/* what you see from the driver's seat: poplars, a farm, a church and two wind turbines */
$("sky").innerHTML = '<svg viewBox="0 0 780 90" aria-hidden="true"><g fill="currentColor"><path d="M0 91V83H780V91Z"/><path d="M268 84V62l22-20 22 20V84ZM366 84V60h30V84ZM366 60V44l8-30 8 30h14V62Z"/>' +
  [204, 217, 230, 243, 424, 437, 450, 540, 553, 566, 579, 40, 60, 80, 640, 662, 684, 706].map(function(x, i){ return '<ellipse cx="' + x + '" cy="66" rx="' + (5 + i % 2) + '" ry="' + (20 + i * 7 % 9) + '"/>'; }).join("") + '</g>' +
  '<path fill="none" stroke="currentColor" stroke-width="2.200" d="M482 84V22M482 22l-3-19M482 22l18 7M482 22l-15 12M514 84V38M514 38l10-13M514 38l6 16M514 38l-17-3"/><path class="nightlight" fill="#FFCB05" d="M283 66h5v6h-5zM292 66h5v6h-5z"/><path class="nightlight" fill="#FF4A33" d="M480 20h4v4h-4zM512 36h4v4h-4z"/></svg>';
var first = location.hash.slice(1);
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load("20px Wegdek"), document.fonts.load("20px 'Wegdek Tall'"), document.fonts.load("500 16px Overpass")]) : Promise.resolve()).catch(function(){}).then(function(){
  go(SCREENS[first] ? first : "today", "cut").then(function(){ document.documentElement.dataset.ready = "1"; });
});
})();
