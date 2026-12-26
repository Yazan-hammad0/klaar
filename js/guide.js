/* The guided lesson: one lesson is three rides through the same streets (docs/LOOK-APP.md has the reasons).
   WATCH: past all rules, one by one, at your own pace. TRY: one whole ride without teaching, what you miss comes back later in the same ride.
   TEST: the same kind of ride, nothing is said until the end; it decides the light.
   Which moments there are and who drives where: js/ride.js. This file is the screen. It is built once: the street, the plate on top and the bar with the
   main button stay where they are, and only the panel between them changes. The rule texts are the steps in js/lessons.js, by the name of their scene. */
var KLAAR_GUIDE_LESSON = (function(){
"use strict";
var S = window.KLAAR_STREET, R = window.KLAAR_RIDE, C = window.KLAAR_SCENE;
/* Which rules of this lesson a question card needs. The first one is the rule to watch again after a mistake; tests/bank.py checks the list. */
var NEEDS = {"d14":["bikeFirst", "rightFirst"],
  "d15":["tramFirst"],
  "d20":["turnStraight"],
  "d21":["turnStraight"],
  "d22":["turnStraight"],
  "x-d-1qgcjm5":["bikeFirst", "rightFirst"],
  "x-d-85nudc":["leftWaits"],
  "x-d-xwqpd4":["rightFirst"],
  "x-d-tq8eb":["signsWin"],
  "x-d-18lczxv":["tramFirst", "turnStraight"],
  "x-d-1lkbsxo":["leftWaits", "rightFirst"],
  "x-d-17ziao7":["turnStraight", "rightFirst"],
  "x-d-1u561sj":["turnStraight", "rightFirst"],
  "x-d-1kqmofo":["turnStraight", "leftWaits"],
  "x-d-1doaich":["bikeFirst", "turnStraight"],
  "x-d-daoxca":["turnStraight"]};
var ORDER = R.WATCH.map(function(m){ return m.rule; }), PASS = .8, REST = 3;
var NAMES = {rightFirst:"Right goes first", bikeFirst:"Cyclists count too", tramFirst:"Trams go first", signsWin:"Signs beat the rule", turnStraight:"Turning: straight on goes first", leftWaits:"Turning left"};
var RIDES = [["watch", "Watch", "Six rules, one by one. Nothing to answer."], ["try", "Try", "One whole ride. Mistakes are fine."], ["test", "Test", "No hints. The result sets the light."]];
var OWN = "The test ride is Klaar's own test. The CBR exam has no driving: Exams has the real form.";

/* ---- a ride is a list of streets. A name with "-" in front is a street where nothing is asked ---- */
function moment(k){ if (k.charAt(0) === "-") return R.FREE[k.slice(1)]; return R.WATCH.concat(R.TRY, R.TEST).filter(function(m){ return (m.id || m.rule) === k && !m.quiet; })[0]; }
function names(list){ return list.map(function(m){ return m.quiet ? "-" + Object.keys(R.FREE).filter(function(k){ return R.FREE[k] === m; })[0] : m.id || m.rule; }); }
function where(k){ var m = moment(k).map, t = (m.teeth || []).join(); return m.g === "round" ? "round" : t === "S" ? "side" : t === "E" ? "avenue" : t === "W" ? "shops" : m.rails || m.cycle ? "tram" : "homes"; }
/* another order every time: never the same place, the same rule or two quiet streets behind each other when that can be helped */
function mixed(list){
  var all = names(list), best = null, low = 1e9; if (list === R.WATCH) return all;
  for (var n = 0; n < 250; n++){ var l = ctx.shuffle(all.slice()), bad = 0; if (l[0].charAt(0) === "-") bad += 9; if (l[l.length - 1].charAt(0) === "-") bad += 9;
    for (var i = 1; i < l.length; i++){ var a = moment(l[i - 1]), b = moment(l[i]); if (where(l[i - 1]) === where(l[i])) bad += 3; if (a.quiet && b.quiet) bad += 9; if (a.rule && a.rule === b.rule) bad += 2; }
    if (bad < low){ low = bad; best = l; } if (!low) break; }
  return best;
}

/* ---- where you are ----
   save (kept with your progress): {auto, seen, tried, test:{n, ok, miss, at}, green, now:{k, q, i, ans, back, rest}}
   g (only while the screen is open): the street you are in and the moment in it */
var g = null, ctx = null, el = null, save = null;
function $(s, e){ return (e || document).querySelector(s); }
function $$(s, e){ return Array.prototype.slice.call((e || document).querySelectorAll(s)); }
function esc(s){ return KLAAR_ROAD.esc(s); }
function calm(){ return KLAAR_ROAD.calm(); }
function still(){ return !S.live() || calm(); }
function step(r){ return ctx.steps.filter(function(x){ return x.scene === r; })[0]; }
function keep(){ save.at = Date.now(); ctx.save(); }
/* a ride you were in the middle of; one that does not fit this version any more starts again */
function going(){ var n = save.now; if (!n || !Array.isArray(n.q) || !(n.i >= 0 && n.i < n.q.length) || RIDES.every(function(r){ return r[0] !== n.k; }) || !n.q.every(function(k){ return typeof k === "string" && !!moment(k); })) return null; n.ans = n.ans || {}; n.back = n.back || {}; return n; }
function count(ans){ return Object.keys(ans).filter(function(k){ return ans[k]; }).length; }

/* ---- the screen, built once ---- */
var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function build(){
  if (el && el.isConnected) return;
  ctx.v.innerHTML = '<div class="gd"><div class="gd-top"><button class="gd-x" data-act="gd-leave" aria-label="Leave this lesson. Your place is kept.">' + X + '</button><ol class="gd-beats" aria-label="The three rides of this lesson">' +
    RIDES.map(function(r){ return '<li data-k="' + r[0] + '">' + r[1] + '</li>'; }).join("") + '</ol><span class="gd-n tabular"></span></div><div class="gd-road"><div class="gd-map" aria-hidden="true"></div><div class="gd-pts"></div></div><div class="gd-hold"><div class="gd-panel"></div></div>' +
    '<div class="gd-foot"><div class="gd-row"></div><button class="btn pop" data-act="gd-main"></button></div><p class="sr-only" role="status"></p></div>';
  el = $(".gd", ctx.v); $('[data-act="gd-leave"]', el).addEventListener("click", leave); wire();
}
var shown = {html:"", cls:""}, main = null, turn = 0, turned = 0;
/* change only what changes. o: {panel, cls, row:[[name, words, what it does]], main:[words, what it does] or "drive", say, focus, map} */
function put(o){
  var html = o.panel || "", cls = o.cls || "", box = $(".gd-panel", el), hold = $(".gd-hold", el); turn++; turned = Date.now();
  if (html !== shown.html || cls !== shown.cls){
    if (shown.html && !calm()){   /* the old words fade out in the same place, while the new ones come in */
      var old = box.cloneNode(true); old.className = box.className.replace(" in", "") + " gd-old"; old.setAttribute("aria-hidden", "true"); old.inert = true; $$("[data-act],[data-who]", old).forEach(function(b){ b.removeAttribute("data-act"); b.removeAttribute("data-who"); }); hold.appendChild(old); old.scrollTop = box.scrollTop; setTimeout(function(){ if (old.parentNode) old.parentNode.removeChild(old); }, 260);
    }
    shown = {html:html, cls:cls}; box.className = "gd-panel" + (cls ? " " + cls : "") + (html ? "" : " gd-none"); box.innerHTML = html; box.scrollTop = 0; if (html && !calm()){ void box.offsetWidth; box.classList.add("in"); }
  }
  $(".gd-row", el).innerHTML = (o.row || []).map(function(r){ return r[2] ? '<button class="link" data-act="' + r[0] + '">' + esc(r[1]) + '</button>' : '<span>' + esc(r[1]) + '</span>'; }).join("");
  (o.row || []).forEach(function(r){ if (r[2]) $('[data-act="' + r[0] + '"]', el).addEventListener("click", r[2]); });
  main = o.main; word(); if (o.say != null) $("[role=status]", el).textContent = o.say;
  if (o.focus !== false && html){ var h = $("h1,h2", box); if (h){ h.setAttribute("tabindex", "-1"); h.focus({preventScroll:true}); } }
  room();
}
function on(act, f){ var b = $('[data-act="' + act + '"]', el); if (b) b.addEventListener("click", f); }
/* the plate on top: which ride, and how far */
function plate(k){
  $$(".gd-beats li", el).forEach(function(li){ if (li.getAttribute("data-k") === k) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
  var n = save.now, t = $(".gd-n", el), w = g && g.b && n && !g.only ? (n.k === "watch" ? ["Rule ", n.i + 1, n.q.length] : ["Street ", n.i + 1, n.q.length]) : null; t.hidden = !w; t.innerHTML = w ? '<span class="sr-only">' + w[0] + '</span>' + w[1] + ' of ' + w[2] : "";
}

/* ---- the one main button: it drives, or it answers. A press that began before the screen changed never counts as an answer ---- */
var hold = false, latch = false, paused = false, pressed = -1;
function auto(){ return save.auto !== 0; }
function driving(){ return main === "drive"; }
function going2(){ return auto() ? !paused : hold || latch; }
function word(){ var b = $('[data-act="gd-main"]', el); b.textContent = !driving() ? main[0] : auto() ? (paused ? "Drive on" : "Stop the car") : going2() ? "Driving" : "Hold to drive"; b.classList.toggle("held", driving() && going2()); b.classList.toggle("quiet", driving() && auto() && !paused); }
function wire(){
  var b = $('[data-act="gd-main"]', el), road = $(".gd-road", el);
  function press(e){ if (e.button) return; if (e.currentTarget === b) pressed = Date.now() - turned < 350 ? -1 : turn; if (!driving() || auto()) return; e.preventDefault(); hold = true; latch = false; word(); wake(); }
  [b, road].forEach(function(x){ x.addEventListener("pointerdown", press); x.addEventListener("contextmenu", function(e){ e.preventDefault(); }); });
  b.addEventListener("click", function(e){
    if (e.detail !== 0 && pressed !== turn) return;
    if (!driving()) return main[1](); if (auto()){ paused = !paused; word(); wake(); } else if (e.detail === 0){ latch = !latch; hold = false; word(); wake(); }   /* keyboard or a screen reader: press once to drive, once to stop */
  });
}
function letGo(){ if (!hold) return; hold = false; if (el && el.isConnected && main) word(); }
["pointerup", "pointercancel", "blur"].forEach(function(n){ addEventListener(n, letGo); });
document.addEventListener("visibilitychange", function(){ if (document.hidden) letGo(); });
function switcher(){ return [["gd-mode", auto() ? "I want to hold to drive" : "Drive for me", function(){ save.auto = auto() ? 0 : 1; paused = latch = hold = false; keep(); this.textContent = auto() ? "I want to hold to drive" : "Drive for me"; word(); wake(); }]]; }

/* ---- the camera: behind your car, and at the moment itself high enough to see everybody in the part of the screen that is free ---- */
var STEPS = [[10.5, 4.6], [11, 5.6], [12, 7], [13, 8.6], [14, 10.5], [15, 12.5], [16.5, 15], [18.5, 18], [21, 21.5], [24, 26]];
function follow(p){ var a = p[2], d = [Math.sin(a), Math.cos(a)]; return {eye:[p[0] - d[0] * 11.2 + d[1] * .5, p[1] - d[1] * 11.2 - d[0] * .5, 4.6], at:[p[0] + d[0] * 9 + d[1] * .7, p[1] + d[1] * 9 - d[0] * .7, 1.3]}; }
var speed = 0, clock = 20, sh = .04, want = .04, soft = 0, heading = null;
function tall(){ return document.getElementById("street").clientHeight || innerHeight; }
/* follow the free part of the picture: it glides, it never jumps */
function room(){ if (!el) return; var B = $(".gd-panel", el); el.classList.remove("big"); if (B.clientHeight < Math.min(B.scrollHeight, 5.5 * parseFloat(getComputedStyle(document.documentElement).fontSize))) el.classList.add("big");   /* very large letters: everything scrolls */
  var r = $(".gd-road", el).getBoundingClientRect(); want = Math.max(-.06, Math.min(.3, .5 - (r.top + r.height * .5) / tall())); if (calm() || !g || !g.b) sh = want; wake(); points(); }
/* the camera of a moment, for a free part of `high` pixels that starts at `top` */
function seat(b, top, high){
  var H = tall(), W = document.getElementById("street").clientWidth || innerWidth; high = Math.max(120, high); var c = C.camera(b.f, {k:high / W, steps:b.m.also || b.ids.length > 2 ? STEPS.slice(3) : STEPS, fov:58});
  return {eye:c.eye, at:c.at, fov:2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * H / high) * 180 / Math.PI, shift:.5 - (top + high / 2) / H};
}
/* how much room is left once the words of the next stop are there: measured before you arrive, so that the camera goes there in one move */
function plan(o){
  var box = $(".gd-panel", el).cloneNode(false), h = $(".gd-hold", el), road = $(".gd-road", el).getBoundingClientRect(), foot = $(".gd-foot", el).getBoundingClientRect(); box.className = "gd-panel gd-old " + (o.cls || ""); box.style.visibility = "hidden"; box.style.maxHeight = "none"; box.innerHTML = o.panel; h.appendChild(box); var high = box.getBoundingClientRect().height; h.removeChild(box);
  return seat(g.b, road.top + 6, Math.max(130, foot.top - high - road.top - 8) - 12);
}
var last = null;   /* between two streets the last picture stays */
function frame(){
  if (!g || !g.b) return last; var b = g.b, l = b.at(g.how, g.time), me = l.filter(function(q){ return q.id === "you"; })[0], y = [me.x, me.y, me.turn], go = b.runs[g.how].go.you.from || 0;
  if (b.m.slow){ var out = b.U.you.u.thing.turn; heading = y[2] = out; }   /* round a bend up to the question: the camera already looks where you will stand, and does not swing with the car */
  else if (soft){ heading = heading == null ? y[2] : heading + Math.atan2(Math.sin(y[2] - heading), Math.cos(y[2] - heading)) * soft; y[2] = heading; } else if (heading == null) heading = y[2]; else y[2] = heading;
  var k = b.m.quiet ? 0 : g.time < 0 ? S.ease((g.time + 3.4) / 3.2) : g.how.indexOf("bad") ? 1 - S.ease((g.time - go - .5) / 4.6) : 1, near = follow(y); near.fov = 60; near.shift = sh;
  var cam = g.cam ? S.between(near, g.cam, k) : near, blink = !speed || Math.floor(clock / .36) % 2 === 0; if (!blink) l.forEach(function(q){ q.blink = 0; });
  return last = {pack:b.pack, cam:cam, clock:clock, things:l.concat(S.walkers(clock, b.pack)), glows:blink ? C.glows(l) : [], marks:g.ph === "stop" ? b.f.marks : []};
}

/* ---- time ---- */
function wake(){ if (g && g.b && S.live() && !g.map) S.play(tick); }
function tick(dt){
  if (!g || !g.b || KLAAR_ROAD.scene() !== "drive") return false;
  var bad = g.how.indexOf("bad") === 0, end = g.ph === "pre" ? 0 : (bad ? g.till : g.b.runs[g.how].T), moves = (g.ph === "pre" || g.ph === "after") && !still(), go = moves && (bad && g.ph === "after" || going2());
  speed += ((go ? 1 : 0) - speed) * Math.min(1, dt * (go ? 5 : 9)); if (!go && speed < .02) speed = 0;       /* the world slows down, it does not freeze in one frame */
  if (moves){ g.time += dt * speed; clock += dt * speed; soft = Math.min(1, dt * speed * 1.7) || 1e-6; if (g.time >= end){ if (g.ph === "pre" && g.b.m.quiet) g.ph = "after"; else { g.time = end; if (g.ph === "pre"){ speed = 0; halt(); } else { arrive(); return true; } } } }
  sh += (want - sh) * Math.min(1, dt * 5); if (Math.abs(want - sh) < .001) sh = want;
  setTimeout(points, 0);
  return speed > 0 || go || sh !== want;
}
/* what lies on the picture: names in Watch, and a letter for everybody you can choose. The same letters stand in the panel */
function points(){
  var box = el && $(".gd-pts", el); if (!box) return; var P = [], b = g && g.b, map = g && g.map;
  if (b && g.ph === "stop"){
    if (g.kind === "decide") b.f.users.forEach(function(u){ var id = u.item.id; if (id !== "you") P.push([id, letter(b, id), u]); });
    else b.f.users.forEach(function(u){ var id = u.item.id, t = (b.m.points || {})[id]; if (id !== "you" && (t || !b.m.points)) P.push([id, t || called(b, id), u]); }); }
  var key = b && g.ph === "stop" ? g.kind + P.map(function(p){ return p[0] + p[1]; }).join() + turn : "";
  if (box.getAttribute("data-k") !== key){ box.setAttribute("data-k", key); box.innerHTML = map ? "" : P.map(function(p){ return g.kind === "decide" ? '<button class="gd-at" data-at="' + p[0] + '" tabindex="-1" aria-hidden="true"><i>' + p[1] + '</i></button>' : '<b>' + esc(p[1]) + '</b>'; }).join("");
    $$("[data-at]", box).forEach(function(x){ x.addEventListener("click", function(){ pick(x.getAttribute("data-at")); }); }); if (g && g.kind === "decide") marks(); }
  if (map || !P.length) return; var cam = frame().cam, road = $(".gd-road", el).getBoundingClientRect(), base = box.getBoundingClientRect(), put = [];
  P.forEach(function(p, i){ var u = p[2], lab = box.children[i], w = lab.offsetWidth, h = lab.offsetHeight, q = S.project(cam, [u.thing.x, u.thing.y, u.high + .2]), x = Math.max(6, Math.min(road.width - w - 6, q[0] - base.left - w / 2)), y = Math.max(road.top - base.top + 4, q[1] - base.top - h);
    /* two labels never lie on each other: the second one goes under its owner, beside the first, or above it */
    var low = S.project(cam, [u.thing.x, u.thing.y, 0])[1] - base.top + 2, free = function(c){ return c[0] >= 4 && c[0] + w <= road.width - 4 && put.every(function(o){ return !(c[0] < o[0] + o[2] + 2 && o[0] < c[0] + w + 2 && c[1] < o[1] + o[3] + 2 && o[1] < c[1] + h + 2); }); }, spot = ((b.m.under || []).indexOf(p[0]) >= 0 ? [[x, low]] : []).concat([[x, y], [x, low], [x + w, y], [x - w, y], [x, y - h - 4]]).filter(free)[0] || [x, y]; x = spot[0]; y = spot[1]; put.push([x, y, w, h]); lab.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; });
}
/* without a live street: the flat map of this moment, with the same letters */
function flat(yes){
  var m = $(".gd-map", el), b = g && g.b; g.map = !!yes; m.innerHTML = yes ? window.KLAAR_MAP(b.m.map) : ""; el.classList.toggle("flat", !!yes); if (!yes) return;
  $$(".mp-slot", m).forEach(function(s){ var id = s.getAttribute("data-id"); if (id === "you" || !b.U[id]) return; s.classList.add("set"); $("text", s).textContent = letter(b, id); s.addEventListener("click", function(){ if (g.kind === "decide") pick(id); }); });
}

/* ---- one street after the other ---- */
function letter(b, id){ return "ABC".charAt(b.ids.filter(function(x){ return x !== "you"; }).indexOf(id)); }
function start(k){ if (!save.now || save.now.k !== k || !going()){ save.now = {k:k, q:mixed(k === "watch" ? R.WATCH : k === "try" ? R.TRY : R.TEST), i:0, ans:{}, back:{}}; } keep(); enter(); }
function next(){ if (!g) return; if (g.only) return finishOnly(); save.now.i++; if (save.now.i >= save.now.q.length) return finish(); keep(); if (save.now.k === "watch" && save.now.i === REST && !save.now.rest) return rest(); enter(); }
/* into the street you are due in. The last picture stays until the next street is there, and then fades */
function enter(again){
  var n = save.now, k = g && g.only || n.q[n.i], m = moment(k), only = g && g.only, cap = !again && g && g.cap || null; if (still() && m.quiet) return next();
  var b = R.build(m), kind = only || n.k === "watch" ? "watch" : "decide"; paused = latch = false;
  function go(ok){
    if (g !== wait || !el || !el.isConnected) return; S.fade();
    g = {b:b, k:k, kind:kind, only:only, how:"good", time:-R.PRE, ph:"pre", cap:null, pick:[], ride:only ? "watch" : n.k}; heading = null; soft = 0; flat(!ok); plate(only ? "" : n.k);
    if (!ok || calm()){ g.time = 0; if (ok){ g.cam = plan(words()); show(); } halt(); S.unfade(); return; }
    put({panel:cap ? cap.html : "", cls:cap ? cap.cls : "", focus:false, main:"drive", row:switcher(), say:cap ? null : "You drive to the next street."}); if (!m.quiet) g.cam = plan(words()); sh = want; show();
    if (cap){ var here = g; setTimeout(function(){ if (g === here && g.ph === "pre") put({panel:"", focus:false, main:"drive", row:switcher()}); }, 3000); }   /* what was wrong in the last street: gone before the next one asks something */
    S.unfade(); S.only([b.pack, ahead()]); if (m.quiet) setTimeout(fetchNext, 900); wake();
  }
  var wait = g = {k:k, only:only, ph:"load", cap:cap, how:"good", time:0, b:null, kind:kind, pick:[]};
  if (!S.live()) return go(false); if (S.has(b.pack)) return go(true);
  var late = setTimeout(function(){ if (g === wait) put({panel:shown.html, cls:shown.cls, focus:false, main:["One moment", function(){}], say:"The next street is loading."}); }, 700);
  S.place(b.pack).then(function(){ clearTimeout(late); go(true); }, function(){ clearTimeout(late); go(false); });
}
function show(){ KLAAR_ROAD.set("drive", null, resized); S.show(frame, "today"); S.now(); }
function resized(){ if (!g || !g.b || g.map){ room(); return; } room(); if (!g.b.m.quiet){ var r = $(".gd-road", el).getBoundingClientRect(); g.cam = g.ph === "stop" ? seat(g.b, r.top + 6, r.height - 12) : plan(words()); } S.need(); points(); }
function ahead(){ var n = save.now; if (!n || !g || g.only || n.i + 1 >= n.q.length) return ""; return R.build(moment(n.q[n.i + 1])).pack; }
function fetchNext(){ if (!g || !g.b || g.map || still()) return; var p = ahead(); if (p) S.place(p).catch(function(){}); }
/* the world stops at the moment that matters */
function halt(){ g.ph = "stop"; g.time = 0; hold = latch = false; heading = null; soft = 0; var o = words(); put(o); if (g.map || calm()) resized(); else wake(); if (g.kind === "decide") chips(); setTimeout(fetchNext, 300); }

/* what is said at a stop */
var WAY = {left:"You turn left.", right:"You turn right.", straight:"You go straight on."};
function mine(b){ var y = b.U.you.u.item; return b.m.map.g === "round" ? (b.m.map.cycle ? "You leave the roundabout." : "You go onto the roundabout.") : WAY[y.go]; }
function words(){
  var b = g.b, m = b.m;
  if (g.kind === "watch"){
    var st = !m.id && step(m.rule), row = []; if (g.only) row.push(["gd-back", ctx.backTo || "Back", leave]); else if (save.now.i) row.push(["gd-back", "Back one rule", function(){ save.now.i--; keep(); g.cap = null; enter(true); }]);
    if (b.first.length && !still()) row.push(["gd-bad", "See a mistake", mistake]);
    return {cls:"gd-p", panel:'<h2>' + esc(st ? st.h : who(b)) + '</h2><p>' + esc(st ? st.t : m.why) + '</p>' + (st ? '<p class="gd-why"><b>Why?</b> ' + esc(st.why) + '</p>' : "") + ctx.src(st ? st.src : m.src), row:row, main:["Drive on", function(){ play("good"); }], say:"The car stops. " + R.scene(b) + " " + others(b)};
  }
  return {cls:"gd-p gd-ask", panel:'<h2>' + mine(b) + ' Who goes before you?</h2><p class="sr-only">' + esc(R.scene(b)) + '</p><div class="gd-who" role="group" aria-label="Who goes before you?">' + b.ids.filter(function(i){ return i !== "you"; }).map(function(i){ return '<button data-who="' + i + '" aria-pressed="false"><i aria-hidden="true">' + letter(b, i) + '</i><span>' + called(b, i) + '<span class="sr-only">, ' + esc(R.side(b, i)) + '</span></span></button>'; }).join("") + '</div>' + (g.ride === "try" ? '<p class="gd-hint" hidden>' + "Think of " + [m.rule].concat(m.also || []).map(function(r){ return "“" + esc(NAMES[r]) + "”"; }).join(" and ") + ".</p>" : ""),
    row:[["", "Tap everybody you let go first"]].concat(g.ride === "try" ? [["gd-hint", "Hint", hint]] : []), main:["I go first", confirm], say:"The car stops. " + R.scene(b)};
}
function others(b){ return b.ids.filter(function(i){ return i !== "you"; }).map(function(i){ return called(b, i) + " " + R.side(b, i) + "."; }).join(" "); }
/* the flat map draws its cars in its own colours, so there a car is called by its letter */
function called(b, id){ var n = R.name(b, id); return / car$/.test(n) && (g && g.map || !S.live()) ? "Car " + letter(b, id) : n; }
function list(b, ids){ return ids.map(function(i){ var n = called(b, i); return (/^Car /.test(n) ? "" : "the ") + n.charAt(0).toLowerCase() + n.slice(1); }).join(" and "); }
function who(b){ if (!b.first.length) return "You go first"; var t = list(b, b.first); return t.charAt(0).toUpperCase() + t.slice(1) + (b.first.length > 1 ? " go" : " goes") + " before you"; }
function hint(){ var h = $(".gd-panel .gd-hint", el), b = $('.gd-row [data-act="gd-hint"]', el); h.hidden = !h.hidden; b.textContent = h.hidden ? "Hint" : "Hide"; b.setAttribute("aria-expanded", String(!h.hidden)); shown.html = "*"; resized(); }

/* ---- you decide ---- */
function chips(){ $$("[data-who]", el).forEach(function(b){ b.addEventListener("click", function(){ pick(b.getAttribute("data-who")); }); }); }
function pick(id){ if (!g || g.ph !== "stop" || g.kind !== "decide") return; var i = g.pick.indexOf(id); if (i < 0) g.pick.push(id); else g.pick.splice(i, 1); marks(); }
function marks(){
  $$("[data-who]", el).forEach(function(b){ b.setAttribute("aria-pressed", String(g.pick.indexOf(b.getAttribute("data-who")) >= 0)); }); $$("[data-at]", el).forEach(function(b){ b.classList.toggle("on", g.pick.indexOf(b.getAttribute("data-at")) >= 0); });
  $$(".gd-map .mp-slot", el).forEach(function(s){ s.classList.toggle("on", g.pick.indexOf(s.getAttribute("data-id")) >= 0); });
  if (g.ph === "stop"){ main = [g.pick.length ? "I let " + (g.pick.length > 2 ? "all three" : g.pick.length > 1 ? "both" : list(g.b, g.pick)) + " go first" : "I go first", confirm]; word(); }
}
function confirm(){
  if (g.ph !== "stop") return; var n = save.now, a = R.answer(g.b, g.pick), first = n.ans[g.k] == null; if (first) n.ans[g.k] = a.ok ? 1 : 0;
  if (n.k === "test"){ keep(); g.ph = "said"; return next(); }
  if (!a.ok && (n.back[g.k] || 0) < 2){ n.back[g.k] = (n.back[g.k] || 0) + 1; n.q.splice(Math.min(n.q.length, n.i + 4), 0, g.k); if (n.q[n.i + 1] === g.k) n.q.splice(n.i + 1, 0, where(g.k) === "homes" ? "-shops" : "-homes"); }   /* it comes back three streets later, and never straight away */
  keep();
  var b = g.b;
  g.cap = a.ok ? null : {cls:"gd-cap gd-no", html:'<h2>Not quite. ' + esc(who(b)) + '</h2><p>' + esc(b.m.why) + '</p>'};
  play(a.how, a.ok ? {cls:"gd-cap gd-yes", html:"<h2>Correct</h2>"} : g.cap);
}
/* and this is what it does. After a mistake the ride goes on a moment after everybody stands still */
function still2(b, how){ var T = b.runs[how].T, z = b.at(how, T), t = T; while (t > .5 && b.at(how, t - .1).every(function(q, i){ return Math.hypot(q.x - z[i].x, q.y - z[i].y) < .15; })) t -= .1; return Math.min(T + 1, t + 1.3); }
function play(how, cap){
  var bad = how.indexOf("bad") === 0, b = g.b; g.how = how; g.ph = "after"; g.time = 0; g.till = bad ? still2(b, how) : 0; speed = 0; heading = null; soft = 0; paused = latch = false; cap = cap || (g.kind === "watch" && b.m.good ? {cls:"gd-cap gd-yes", html:'<h2 class="gd-plain">' + esc(b.m.good) + '</h2>'} : {html:"", cls:""});
  var o = {panel:cap.html, cls:cap.cls, main:"drive", row:switcher(), say:cap.html.replace(/<[^>]*>/g, " ") || "You drive on.", focus:false};
  if (still()){ if (!g.map){ g.time = bad ? b.runs[how].T : Math.min(b.runs[how].T, (b.runs[how].go.you.from || 0) + .2); } if (!cap.html) return arrive(); o.main = ["Go on", arrive]; o.row = []; o.focus = true; g.cap = null; put(o); S.need(); return; }
  if (bad){ o.main = ["Go on", arrive]; o.row = []; } put(o); wake();
}
function mistake(){ var b = g.b, id = b.first[0]; g.undo = true; play(b.wrong(id), {cls:"gd-cap gd-no", html:'<h2>This is what goes wrong</h2><p>You drive on, and ' + list(b, [id]) + ' has to brake for you.</p>'}); }
function arrive(){ if (!g || g.ph !== "after") return; if (g.undo){ S.fade(); g.undo = false; g.how = "good"; heading = null; halt(); S.now(); S.unfade(); return; } g.ph = "end"; next(); }

/* ---- before, between and after the rides ---- */
function quietly(k, o){ stop(); g = {ph:"rest", b:null, only:null, cap:null}; flat2(); plate(k); put(o); }
function flat2(){ el.classList.remove("flat"); $(".gd-map", el).innerHTML = ""; }
function backdrop(){ KLAAR_ROAD.set("drive", null, room); S.show(function(){ return S.crossing(KLAAR_ROAD.TODAY, {on:save.green ? "green" : "red"}); }, "today"); }
function state(k){ var n = going(); if (n && n.k === k) return n.i ? "Stopped at " + (k === "watch" ? "rule " : "street ") + (n.i + 1) : "Started"; return k === "watch" ? (save.seen ? "Done" : "") : k === "try" ? (save.tried ? "Done" : "") : save.test ? save.test.ok + " of " + save.test.n + " right" : ""; }
function due(){ var n = going(); return n ? n.k : !save.seen ? "watch" : !save.tried ? "try" : "test"; }
function hub(){
  var k = due(), n = going(), at = RIDES.map(function(r){ return r[0]; }).indexOf(k);
  quietly(k, {cls:"gd-p gd-hub", panel:'<h1>Priority</h1><p>One lesson is three rides.</p><div class="gd-rides">' + RIDES.map(function(r, i){ var s = state(r[0]); return '<button data-ride="' + r[0] + '"' + (r[0] === k ? ' class="now"' : "") + '><b>' + (i + 1) + '. ' + r[1] + '</b><span>' + (s ? '<em>' + esc(s) + '</em>' : "") + r[2] + '</span></button>'; }).join("") + '</div>' +
    '<div class="gd-modes" role="group" aria-label="Who drives?"><button data-auto="1">Drive for me</button><button data-auto="0">Hold to drive</button></div><p class="gd-mode-p"></p><p class="gd-own">' + OWN + '</p>',
    row:k === "test" ? [] : [["gd-test", "I know this, take the test", function(){ start("test"); }]], main:[n ? "Go on with ride " + (at + 1) : "Start ride " + (at + 1), function(){ start(k); }], say:""});
  function mode(){ $$("[data-auto]", el).forEach(function(b){ b.setAttribute("aria-pressed", String((b.getAttribute("data-auto") === "1") === auto())); }); $(".gd-mode-p", el).textContent = auto() ? "The car stops only when you have to decide." : "Keep the button pressed to drive."; }
  mode(); $$("[data-auto]", el).forEach(function(b){ b.addEventListener("click", function(){ save.auto = +b.getAttribute("data-auto"); keep(); mode(); }); });
  $$("[data-ride]", el).forEach(function(b){ b.addEventListener("click", function(){ start(b.getAttribute("data-ride")); }); }); backdrop();
}
function rest(){ save.now.rest = 1; keep(); g.ph = "rest"; g.b = null; put({cls:"gd-p", panel:'<h2>Three rules done</h2><p>You are halfway through this ride. Take a rest if you like, your place is kept.</p>', row:[["gd-later", "Stop here for now", leave]], main:["Go on", function(){ enter(); }], say:""}); }
function finish(){
  var n = save.now, all = Object.keys(n.ans).length, ok = count(n.ans); save.now = null;
  if (n.k === "watch"){ save.seen = Date.now(); keep(); return over("watch", '<h2>You have seen all six rules</h2><p>Ride 2 mixes them, from other sides, and explains nothing first. You look and decide who goes before you.</p>', "try", "Start ride 2"); }
  if (n.k === "try"){ save.tried = Date.now(); keep(); return over("try", '<h2>Ride 2 is done</h2><p>' + ok + ' of ' + all + ' right the first time. ' + (ok < all * .7 ? "Drive it once more before the test: it comes in another order." : "The test ride is the same, without hints. You hear the result at the end.") + '</p>', ok < all * .7 ? "try" : "test", ok < all * .7 ? "Drive ride 2 again" : "Start the test ride", ok < all * .7 ? "test" : "try"); }
  var miss = Object.keys(n.ans).filter(function(k){ return !n.ans[k]; }), pass = ok >= Math.ceil(all * PASS), had = !!save.green; save.test = {n:all, ok:ok, miss:miss, at:Date.now(), ans:Object.keys(n.ans).map(function(k){ return n.ans[k]; })}; if (pass && !save.green) save.green = Date.now(); keep(); stop(); ctx.done(); result(!had && pass);
}
function over(k, html, then, label, other){ if (!g.map) S.fade(); stop(); g = {ph:"rest", b:null, only:null, cap:null}; flat2(); plate(k); backdrop(); S.unfade(); put({cls:"gd-p", panel:html, row:[["gd-later", "Later", leave]].concat(other ? [["gd-other", other === "try" ? "Drive ride 2 again" : "Take the test now", function(){ start(other); }]] : []), main:[label, function(){ start(then); }], say:""}); }
/* the end of the test: the light, and everything you missed to watch again */
function result(fresh){
  var t = save.test, need = Math.ceil(t.n * PASS), pass = t.ok >= need, green = !!save.green, c = ctx; close(true);
  KLAAR_ROAD.result(green ? "green" : "red", fresh);
  c.v.innerHTML = '<article class="qcard unit-done res' + (fresh ? " enter" : "") + '"><h2 tabindex="-1">' + (pass ? "Priority is klaar" : "Not klaar yet") + '</h2><div class="lamps" role="img" aria-label="' + t.ok + ' of ' + t.n + ' right">' + (t.ans || []).map(function(a){ return '<i class="' + (a ? "ok" : "no") + '"></i>'; }).join("") + '</div><p class="res-n">' + t.ok + ' of ' + t.n + ' right. ' +
    (pass ? "The light is green." : green ? "The light stays green, you passed before." : "The light turns green at " + need + ".") + '</p>' + (t.miss.length ? '<h3>What you missed</h3><ul class="res-l">' + t.miss.filter(moment).map(function(k){ var b = R.build(moment(k)); return '<li><span><b>' + esc(NAMES[b.m.rule]) + '</b>' + esc(who(b)) + '</span><button class="small" data-miss="' + k + '" aria-label="Watch again: ' + esc(NAMES[b.m.rule] + ". " + who(b)) + '">Watch</button></li>'; }).join("") + '</ul>' : "") +
    '<p class="unit-next">' + OWN + '</p><div class="fb-actions"><button class="btn ghost" data-act="res-cards">Practise with questions</button>' + (pass ? '<button class="btn ghost" data-act="res-again">Drive again</button>' : '<button class="btn ghost" data-act="res-out">Stop here</button>') + '</div><div class="nextbar"><button class="btn pop" data-act="res-go">' + (pass ? "Go on" : "Drive the test again") + '</button></div></article>';
  function tap(a, f){ var b = $('[data-act="' + a + '"]', c.v); if (b) b.addEventListener("click", f); }
  tap("res-cards", c.cards); tap("res-out", c.leave); tap("res-go", pass ? c.next : again); tap("res-again", again); function again(){ open(c); start("test"); }
  $$("[data-miss]", c.v).forEach(function(b){ b.addEventListener("click", function(){ var o = Object.assign({}, c, {only:b.getAttribute("data-miss"), backTo:"Back to the result", back:function(){ ctx = c; save = c.ride(); result(false); }}); open(o); }); }); $("h2", c.v).focus({preventScroll:true});
}
/* one rule or one missed moment, and then back to where you were */
function finishOnly(){ g.ph = "rest"; g.b = null; put({cls:"gd-p", panel:'<h2>That was it</h2><p>' + esc(moment(g.only).why || "You have seen the rule once more.") + '</p>', row:[["gd-again", "Watch again", function(){ enter(true); }]], main:[ctx.backTo || "Back", leave], say:""}); }

function stop(){ hold = latch = paused = false; speed = 0; S.stop(); }
function close(silent){ stop(); g = null; el = null; shown = {html:"", cls:""}; if (S.only) S.only([]); void silent; }
function leave(){ var c = ctx, only = g && g.only; close(); if (only) c.back(); else c.leave(); }
/* c: what the app gives (openGuide in js/app.js). only: watch just this rule or moment, then back */
function open(c){
  ctx = c; save = c.ride(); el = null; shown = {html:"", cls:""}; clock = 20; build();
  if (c.only){ g = {only:c.only, ph:"load", b:null}; S.whenReady(function(){ if (g && g.only === c.only && !g.b && ctx === c) enter(true); }); if (g && !g.b){ backdrop(); plate(""); if (!main || !S.live()) put({main:["One moment", function(){}], focus:false}); } } else hub();
}
/* the street came while you were already in the lesson */
S.whenReady(function(){ if (g && !g.b && g.ph === "rest") room(); });

return {NEEDS:NEEDS, ORDER:ORDER, NAMES:NAMES, RIDES:RIDES, open:open, close:function(){ close(); }, pause:function(){ if (g) close(); }, state:function(){ return g; }, moment:moment, mixed:function(list, shuffle){ var c = ctx; ctx = {shuffle:shuffle}; try{ return mixed(list); } finally { ctx = c; } }, frame:function(){ return g && g.b ? frame() : null; }, step:function(dt){ return tick(dt); }, skip:function(){ if (g && g.b) g.time = g.ph === "pre" ? -.05 : g.b.runs[g.how].T - .05; wake(); }};
})();
window.KLAAR_GUIDE_LESSON = KLAAR_GUIDE_LESSON;
