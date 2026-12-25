/* The guided lesson, in three beats: WATCH (nothing is asked), TRY (the same rule in another situation, does not count), TEST (the ordinary questions, they count).
   First half of this file: who is where at every moment. Everything follows from one clock, so tests/guide.py can check every moment.
   Second half: the screen. The rule texts are the steps in js/lessons.js, by the name of their scene. The TRY questions are in TRIES below. */
var KLAAR_GUIDE_LESSON = (function(){
"use strict";
var S = window.KLAAR_STREET, PI = Math.PI;
/* metres gone after t seconds, from pieces of [seconds, speed at the end]; then it keeps the last speed */
function mv(v0, list){
  function each(t, f){ var v = v0; for (var i = 0; i < list.length; i++){ var d = list[i][0], a = (list[i][1] - v) / d, u = Math.min(t, d); if (f(v, a, u, t <= d)) return; t -= d; v = list[i][1]; } f(v, 0, t, true); }
  return {at:function(t){ var s = 0; if (t <= 0) return v0 * t; each(t, function(v, a, u, last){ s += v * u + a * u * u / 2; return last; }); return s; },
    slow:function(t){ var b = false; if (t <= 0) return v0 < .1; each(t, function(v, a, u, last){ if (last) b = a < -.5 || v + a * u < .1; return last; }); return b; }};
}
/* metres still to go at time t for somebody who stands still from tEnd on */
function rem(t, tEnd, v, b){ var u = tEnd - t; return u <= 0 ? 0 : u < v / b ? b * u * u / 2 : v * v / 2 / b + v * (u - v / b); }
/* the paths: right turn off the avenue (S.road), left turn off the avenue coming from the other side, right turn onto the avenue out of the street */
var RL = 6.9, YL = S.LANE + RL, L1 = S.L1, LANE = S.LANE, XC = S.XC, RO = 5.4;
function left(d){ var u = d - (60 - YL), a = Math.min(PI / 2, Math.max(0, u / RL)); if (u < 0) return [-1.6, 60 - d, PI]; return [-1.6 + RL - RL * Math.cos(a) + Math.max(0, u - RL * PI / 2), YL - RL * Math.sin(a), PI - a]; }
function out(d){ var u = d - (60 - 1.6 - RO), a = Math.min(PI / 2, Math.max(0, u / RO)); if (u < 0) return [60 - d, 1.35, -PI / 2]; return [1.6 + RO - RO * Math.sin(a), 1.35 + RO - RO * Math.cos(a) + Math.max(0, u - RO * PI / 2), -PI / 2 + a]; }
function east(d){ return [d, LANE, PI / 2]; }

/* ---- one situation = how you get there (pre) and what can happen then. t runs on from 0, the moment the world stops ---- */
var PRE = 6.4, STOPS = mv(8.3, [[2.6, 8.3], [3.8, 0]]), STOPV = mv(11, [[2, 11], [4.4, 0]]), stopsAt = function(p){ return p.at(PRE); };
function youAt(path, stop, how, go){ return function(t){ var d = t <= 0 ? stop - stopsAt(how) + how.at(PRE + t) : stop + go.at(t); return {p:path(d), brake:t <= 0 ? how.slow(PRE + t) : go.slow(t)}; }; }
function goes(wait, v, then){ return mv(0, [[wait, 0], [v / 2, v], [3, v], [2, then || v]]); }
var NUDGE = mv(0, [[.5, 0], [1.1, 3.2], [.9, 0]]), INTO = mv(0, [[.4, 0], [1.5, 4], [1.2, 0]]), FAR = mv(0, [[.4, 0], [1.6, 4.2], [.2, 4.2], [1.2, 0]]), CUT = mv(0, [[.3, 0], [1.6, 3.8], [.5, 3.8], [1.35, 0]]), STAY = mv(0, [[9, 0]]);   /* how far you drive on by mistake: just into the path of the tram, the car or the cyclist. And waiting for nothing */
function braked(v, at, b){ var k = mv(v, [[at, v], [v / b, 0]]); return function(t){ return k.at(t); }; }
var CROSS = 105.4, W = XC - 1.65, E = XC + 1.65, BIKE = XC + 2.7, CORNER = L1 - 1.65, LSTOP = 52, TEETH = 60 - 11.2;   /* the front stands 0.6 m before the shark teeth (their points are at x = 8.55), never on them */

/* others(t, how): everybody else; how is "good", "bad" or "idle" */
function sit(o){
  var run = {}; Object.keys(o.go).forEach(function(k){ var y = youAt(o.path, o.stop, o.how || STOPS, o.go[k]); run[k] = {T:o.T[k], look:o.look && o.look[k] != null ? o.look[k] : o.T[k] * .55, you:y}; });
  return Object.assign({}, o, {pre:PRE, run:run, at:function(how, t){
    var y = run[how].you(t), p = y.p, turnOn = o.turn && t < (o.straight || 6), l = [S.you(p[0], p[1], p[2], {brake:y.brake, blink:o.turn === "R" && turnOn, sig:o.turn === "L" && turnOn ? "L" : ""})];
    return l.concat(o.others(t, how)); }});
}
function vehicle(mesh, x, y, turn, c, o){ var k = S.car(x, y, turn, c, o); k.mesh = mesh; if (mesh === "van"){ k.half = .97; k.len = 2.65; k.high = 1; } return k; }
function turned(p, c, sig){ return S.car(p[0], p[1], p[2], c, {sig:sig}); }

var AT_J = {eye:[XC - 36, -1.4, 13], at:[XC, -1.4, .4]}, AT_B = {eye:[XC - 19, .6, 7.6], at:[XC + 1.6, -4.4, .4]}, AT_JR = {eye:[XC - 31, 2.4, 10.8], at:[XC + .6, -4.2, .4]}, AT_JL = {eye:[XC - 32, -5, 11], at:[XC - 1, 5, .8]};
var WATCH = {
  rightFirst:sit({path:east, stop:CROSS, go:{good:goes(3.3, 6, 8.3), bad:INTO}, T:{good:9, bad:3.8}, look:{good:2.9}, cam:AT_JR,
    others:function(t, how){ var b = braked(5.2, .3, 6.4); return [S.car(E, -9.3 + (how === "bad" && t > 0 ? b(t) : 5.2 * t), 0, 2)]; },
    points:[[[E, -9.3, .8], "A car from your right", 62], [[XC - 4.2, -4.9, 0], "No signs, no shark teeth"]],
    good:"It drives on first. You wait, then you go.", bad:"You drove on and the other car had to brake for you."}),
  bikeFirst:sit({path:east, stop:CROSS, go:{good:goes(2.7, 6, 8.3), bad:FAR}, T:{good:8.4, bad:3.8}, look:{good:2.4}, cam:AT_B,
    others:function(t, how){ var b = braked(4.4, .3, 3.6); return [S.bike(BIKE, -8.6 + (how === "bad" && t > 0 ? b(t) : 4.4 * t), 0, -8.6 + (how === "bad" && t > 0 ? b(t) : 4.4 * t), 1)]; },
    points:[[[BIKE, -8.6, 1], "A cyclist from your right", 48]],
    good:"The cyclist rides on first. You wait, then you go.", bad:"You drove on and the cyclist had to brake for you."}),
  tramFirst:sit({path:east, stop:CROSS, go:{good:goes(4.9, 5.5, 8.3), bad:NUDGE}, T:{good:10.6, bad:4}, look:{good:2.6}, cam:AT_JL,
    others:function(t, how){ var b = braked(6.5, .35, 3.9); return [S.tram(W, 20.6 - (how === "bad" && t > 0 ? b(t) : 6.5 * t), -1)]; },
    points:[[[W, 9, 2.6], "A tram from your left"]],
    good:"The tram goes first, although it comes from your left. Then you go.", bad:"You drove on and the tram had to brake hard for you."}),
  signsWin:sit({path:function(d){ return [1.6, d, 0]; }, stop:-17, how:mv(11, [[PRE, 11]]), go:{good:mv(11, [[1.6, 9.5], [3, 12]]), bad:mv(11, [[.45, 11], [1.55, 0]])}, T:{good:5, bad:3.4}, look:{good:1.15}, cam:{eye:[-1.4, -36, 8.6], at:[5.6, -2.4, .4]},
    others:function(t, how){ var n = mv(0, [[.1, 0], [1.1, 4], [1.1, 0]]), g = mv(0, [[3, 0], [2, 4.5], [4, 7]]), d = TEETH - rem(t, -1.2, 6.5, 2) + (t > 0 ? (how === "bad" ? n : g).at(t) : 0); return [turned(out(d), 2, "R")]; },
    points:[[[7.9, 1.35, 0], "Shark teeth: this car waits"]],
    good:"You drive on. The car waits behind the shark teeth until you have passed.", bad:"The other car drove over the shark teeth. You had to brake hard."}),
  turnStraight:sit({path:S.road, stop:CORNER, how:STOPV, turn:"R", go:{good:goes(2.2, 4, 8), bad:mv(0, [[.3, 0], [1.5, 4], [.4, 4], [1.35, 0]])}, T:{good:8.6, bad:4.4}, look:{good:2}, cam:{eye:[.4, -26.5, 7.4], at:[4.4, -2.6, .6]},
    others:function(t, how){ var b = braked(4.6, .5, 6.2), y = -10.6 + (how === "bad" && t > 0 ? b(t) : 4.6 * t); return [S.bike(6.1, y, 0, y, 1)]; },
    points:[[[6.1, -10.6, 1.2], "She goes straight on", 48]],
    good:"She rides straight on first. Then you turn.", bad:"You turned and she had to brake for you."}),
  leftWaits:sit({path:left, stop:LSTOP, how:STOPV, turn:"L", straight:7.6, go:{good:goes(3.9, 4, 8), bad:CUT}, T:{good:10, bad:4.2}, look:{good:3.1}, cam:{eye:[-4.2, 27, 9], at:[1.6, -3.4, .4]},
    others:function(t, how){ var g = mv(7, [[2.4, 4], [3, 4], [3, 8]]), b = mv(7, [[.6, 7], [1.25, 0]]); return [turned(S.road(L1 - 12 + (t <= 0 ? 7 * t : (how === "bad" ? b : g).at(t))), 0, t < 5 ? "R" : "")]; },
    points:[[[1.6, -18.7, .8], "It turns right", 60], [[8.6, LANE, 0], "Into the same street"]],
    good:"The oncoming car turns right first. Then you turn left.", bad:"You turned and the oncoming car had to brake for you."})
};

/* TRY: the same rule in another situation. what: what each answer makes happen */
var TRY = {
  rightFirst:sit({path:east, stop:CROSS, go:{good:goes(.4, 6, 8.3), idle:STAY}, T:{good:6.4, idle:3.4}, look:{good:2.6, idle:1}, cam:AT_JL,
    others:function(t, how){ var y = 7.9 + rem(t, .3, 7, 2.4) - (how === "good" ? goes(4.4, 5).at(Math.max(0, t)) : 0); return [vehicle("van", W, y, PI, 2)]; }}),
  bikeFirst:sit({path:east, stop:CROSS, go:{good:goes(2.7, 6, 8.3), bad:FAR, idle:STAY}, T:{good:8.4, bad:3.8, idle:4.6}, look:{good:2.4, idle:4.4}, cam:AT_J,
    others:function(t, how){ var b = braked(4.4, .2, 5), y = -7.4 + (how === "bad" && t > 0 ? b(t) : 4.4 * t), c = 6.7 + rem(t, .5, 7, 2.4) - (how === "good" ? goes(6.6, 5).at(Math.max(0, t)) : 0); return [S.bike(BIKE, y, 0, y, 3), S.car(W, c, PI, 3)]; }}),
  tramFirst:sit({path:east, stop:CROSS, go:{good:goes(5.6, 5.5, 8.3), bad:NUDGE}, T:{good:11.2, bad:4}, look:{good:2.4}, cam:AT_J,
    others:function(t, how){ var b = braked(5.2, .25, 6), k = braked(4.4, .25, 6.2), bad = how === "bad" && t > 0; return [S.tram(W, 16.3 - (bad ? b(t) : 5.2 * t), -1), S.car(E, -8.6 + (bad ? k(t) : 4.4 * t), 0, 2)]; }}),
  signsWin:sit({path:out, stop:TEETH, turn:"R", go:{good:goes(3.1, 4.5, 11), bad:mv(0, [[.4, 0], [1.5, 3.6], [1.3, 0]])}, T:{good:8.6, bad:4}, look:{good:2.3}, cam:{eye:[37, 3.6, 11.5], at:[4.6, -5, .4]},
    others:function(t, how){ var b = braked(9, .6, 7); return [S.car(1.6, -19 + (how === "bad" && t > 0 ? b(t) : 9 * t), 0, 1)]; }}),
  turnStraight:sit({path:left, stop:LSTOP, how:STOPV, turn:"L", go:{good:goes(2.9, 4, 8), bad:CUT}, T:{good:9, bad:4.2}, look:{good:1.9}, cam:{eye:[-4.2, 27, 9], at:[1.6, -4.4, .4]},
    others:function(t, how){ var b = braked(11, .6, 6.6); return [vehicle("van", 1.65, -24 + (how === "bad" && t > 0 ? b(t) : 11 * t), 0, 1)]; }}),
  leftWaits:sit({path:S.road, stop:CORNER, how:STOPV, turn:"R", go:{good:goes(.4, 4, 8), idle:STAY}, T:{good:6.8, idle:3.4}, look:{good:2.9, idle:1}, cam:{eye:[.2, -28, 8.2], at:[1.8, 1.2, .4]},
    others:function(t, how){ var d = 60 - 8.4 - rem(t, -.2, 9, 2.5) + (how === "good" ? goes(4.8, 4, 8).at(Math.max(0, t)) : 0); return [turned(left(d), 0, t < 8 ? "L" : "")]; }})
};
/* The questions for TRY. New texts, written only from the source of the rule they belong to: still to be read by a person who knows the rules (review).
   Each answer: [text, what it makes happen, one plain line about that]. The first one is right; the screen shuffles them. */
var RVV = "https://www.government.nl/site/binaries/site-content/collections/documents/2024/02/09/road-traffic-signs-and-regulations-in-the-netherlands/Road+Traffic+Signs+and+Regulations+in+the+Netherlands.pdf#page=";
var TRIES = [
  {id:"try-rightFirst", rule:"rightFirst", review:true, source:RVV + 25, q:"No signs, no shark teeth. This time a van comes from your left. You go straight on. Who goes first?",
    o:[["You", "good", "You drive on. The van waits for you."], ["The van", "idle", "You both stand still. The van is waiting for you."], ["Whoever gets there first", "idle", "Nobody moves. Who was first does not decide it."]],
    e:"For the van driver, you are the one who comes from the right. So you go first."},
  {id:"try-bikeFirst", rule:"bikeFirst", review:true, source:RVV + 25, q:"No signs, no shark teeth. A cyclist comes from your right and a car from your left. You go straight on. Who goes first?",
    o:[["The cyclist", "good", "The cyclist rides on. Then you go, and the car on your left waits for you."], ["You", "bad", "The cyclist had to brake for you."], ["The car from your left", "idle", "The cyclist rides on, and then you wait for a car that is waiting for you."]],
    e:"A cyclist is a driver too, and comes from your right. The car on your left has you on its right, so it waits."},
  {id:"try-tramFirst", rule:"tramFirst", review:true, source:RVV + 25, q:"No signs, no shark teeth. A tram comes from your left and a car from your right. Who do you let go first?",
    o:[["Both of them", "good", "The tram and the car go. Then you."], ["Only the car", "bad", "The tram had to brake hard for you."], ["Only the tram", "bad", "The car from your right had to brake for you."]],
    e:"The tram goes first from any side. The car goes before you because it comes from your right."},
  {id:"try-signsWin", rule:"signsWin", review:true, source:RVV + 43, q:"Now the shark teeth are in front of you. A car comes from your left. You want to turn right. Who goes first?",
    o:[["The car from your left", "good", "The car drives past. Then you turn."], ["You, because you come from its right", "bad", "The car had to brake for you."], ["Whoever gets there first", "bad", "You drove on, and the car had to brake for you."]],
    e:"The shark teeth beat the rule about the right. They tell you to give way to everybody on the road you come to, from both sides."},
  {id:"try-turnStraight", rule:"turnStraight", review:true, source:RVV + 26, q:"Now you come from the other side and want to turn left. A van comes towards you and goes straight on. Who goes first?",
    o:[["The van", "good", "The van drives past. Then you turn."], ["You", "bad", "The van had to brake for you."], ["Whoever signals first", "bad", "You turned, and the van had to brake for you."]],
    e:"You are the one who turns. Everybody on the same road who goes straight on goes first, also when they come towards you."},
  {id:"try-leftWaits", rule:"leftWaits", review:true, source:RVV + 26, q:"Now you turn right. An oncoming car wants to turn left into the same street. Who goes first?",
    o:[["You", "good", "You turn. The other car waits, then follows."], ["The oncoming car", "idle", "You both stand still. The other car is waiting for you."], ["Whoever signals first", "idle", "Nobody moves. Signalling does not give you priority."]],
    e:"The one who turns left waits for the one who turns right. This time that is the other driver."}
];
/* Which rules of this lesson a question of the TEST needs. The first one is the rule to watch again after a mistake. A question that is not in this list is never in the test; tests/guide.py checks the list. */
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
var ORDER = ["rightFirst", "bikeFirst", "tramFirst", "signsWin", "turnStraight", "leftWaits"], HALVES = [["Junctions without signs", 0, 3], ["Signs and turning", 3, 6]];
var NAMES = {rightFirst:"Right goes first", bikeFirst:"Cyclists count too", tramFirst:"Trams go first", signsWin:"Signs beat the rule", turnStraight:"Turning: straight on goes first", leftWaits:"Turning left"};

/* ---- the picture of a moment ---- */
function follow(p){ var a = p[2], d = [Math.sin(a), Math.cos(a)]; return {eye:[p[0] - d[0] * 11.2 + d[1] * .5, p[1] - d[1] * 11.2 - d[0] * .5, 4.6], at:[p[0] + d[0] * 9 + d[1] * .7, p[1] + d[1] * 9 - d[0] * .7, 1.3]}; }
var heading = null;
function view(sc, how, t, shift, soft){
  var y = sc.run[how].you(t).p.slice(), k = t < 0 ? S.ease((t + 3.4) / 3.2) : how === "good" ? 1 - S.ease((t - sc.run.good.look - .9) / 3) : 1;
  if (soft){ heading = heading == null ? y[2] : heading + (y[2] - heading) * soft; y[2] = heading; } else heading = null;
  var cam = S.between(follow(y), {eye:sc.cam.eye, at:sc.cam.at, fov:60}, k); cam.fov = 60; cam.shift = shift; return cam;
}
function lights(list, on){ var g = []; if (!on) return g; list.forEach(function(q){ if (!q.sig) return; var s = Math.sin(q.turn), c = Math.cos(q.turn), x = q.sig === "L" ? -.94 : .94; [[x, 2.02, .72], [x, -2.12, .84]].forEach(function(p){ g.push([q.x + p[0] * c + p[1] * s, q.y - p[0] * s + p[1] * c, p[2], 1.2, 1, .55, .08, S.mood() === "night" ? .8 : .55]); }); }); return g; }
function picture(sc, how, t, shift, clock, moving, soft){ var l = sc.at(how, t), on = !moving || Math.floor(clock / .36) % 2 === 0; l.forEach(function(q){ if (q.blink) q.blink = on; }); return {cam:view(sc, how, t, shift, soft), clock:clock, glows:lights(l, on), things:l.concat(S.walkers(clock))}; }
var STILL_SHIFT = .1;
function stills(m){ if (m !== "morning") return []; var l = []; [["watch", WATCH], ["try", TRY]].forEach(function(b){ ORDER.forEach(function(r){ var sc = b[1][r]; l.push(["drive-" + b[0] + "-" + r + "-stop", picture(sc, "good", 0, STILL_SHIFT, 20, false)]); Object.keys(sc.run).forEach(function(h){ l.push(["drive-" + b[0] + "-" + r + "-" + h, picture(sc, h, h === "good" ? sc.run[h].look : sc.run[h].T, STILL_SHIFT, 20, false)]); }); }); }); return l; }

/* ================= the screen ================= */
var g = null, ctx = null;       /* g: where you are in the lesson. ctx: what the app gives (js/app.js, guideCtx) */
function $(s, e){ return (e || document).querySelector(s); }
function $$(s, e){ return Array.prototype.slice.call((e || document).querySelectorAll(s)); }
function esc(s){ return KLAAR_ROAD.esc(s); }
function stillOnly(){ return !S.live() || KLAAR_ROAD.calm(); }
function step(r){ return ctx.steps.filter(function(x){ return x.scene === r; })[0]; }
function sit0(){ return (g.beat === "try" ? TRY : WATCH)[g.rule]; }
function nextRule(){ var t = ctx.tried(); for (var i = 0; i < ORDER.length; i++) if (!t[ORDER[i]]) return i; return -1; }
/* the plate at the top: which beat you are in, in words, and which rule */
function top(){
  var B = [["watch", "Watch"], ["try", "Try"], ["test", "Test"]], i = ORDER.indexOf(g.rule);
  return '<div class="gd-top"><button class="gd-x" data-act="gd-leave" aria-label="Leave this lesson. Your place is kept."><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><ol class="gd-beats" aria-label="The three parts of a lesson">' +
    B.map(function(b){ return '<li' + (b[0] === g.beat ? ' aria-current="step"' : "") + '>' + b[1] + '</li>'; }).join("") + '</ol>' + (g.rule && !g.only ? '<span class="gd-n tabular"><span>Rule </span>' + (i + 1) + ' of ' + ORDER.length + '</span>' : "") + '</div>';
}
function draw(mid, bottom, say){
  ctx.v.innerHTML = '<div class="gd" data-beat="' + g.beat + '">' + top() + (mid || "") + '<div class="gd-road"><div class="gd-pts" aria-hidden="true"></div></div>' + (bottom || "") + '<p class="sr-only" role="status">' + esc(say || "") + '</p></div>';
  $('[data-act="gd-leave"]', ctx.v).addEventListener("click", leave);
}
function on(act, f){ var b = $('[data-act="' + act + '"]', ctx.v); if (b) b.addEventListener("click", f); return b; }
function focus(sel){ var h = $(sel, ctx.v); if (h){ h.setAttribute("tabindex", "-1"); h.focus({preventScroll:true}); } }
function leave(){ stop(); var c = ctx; if (g.only) return c.back(); g = null; c.leave(); }
function stop(){ hold = latch = false; S.stop(); }

/* ---- time ---- */
var hold = false, latch = false, speed = 0, clock = 20, sh = .04, want = .04, soft = 0, down = 0;
function frame(){ return picture(sit0(), g.how, g.time, sh, clock, speed > 0, soft); }
/* the picture moves up or down so that the junction stands in the part you can see */
function room(){ var v = ctx.v, r = $(".gd-road", v); if (!r) return; var b = r.getBoundingClientRect(), H = document.getElementById("street").clientHeight || innerHeight; want = Math.max(-.06, Math.min(.3, .5 - (b.top + b.height * .5) / H)); if (stillOnly()) sh = want;
  if (!S.live()){ sh = want = Math.max(STILL_SHIFT, want); document.getElementById("street").style.setProperty("--lift", ((sh - STILL_SHIFT) * H).toFixed(0) + "px"); } }
function show(name){ KLAAR_ROAD.set("drive", null, function(){ room(); wake(); }); S.show(frame, name); points(); }
function wake(){ if (!S.live()) { points(); return; } S.play(tick); }
function tick(dt){
  if (!g || KLAAR_ROAD.scene() !== "drive") return false;
  var end = g.ph === "pre" ? 0 : sit0().run[g.how].T, moving = (g.ph === "pre" || g.ph === "after") && !stillOnly(), go = moving && (hold || latch);
  speed += ((go ? 1 : 0) - speed) * Math.min(1, dt * (go ? 5 : 11)); if (!go && speed < .02) speed = 0;       /* the world slows down, it does not freeze in one frame */
  if (moving){ g.time += dt * speed; clock += dt * speed; soft = Math.min(1, dt * speed * 5) || 1e-6; if (g.time >= end){ g.time = end; speed = 0; hold = latch = false; if (g.ph === "pre") halt(); else arrive(); } }
  sh += (want - sh) * Math.min(1, dt * 7); if (Math.abs(want - sh) < .001) sh = want;
  setTimeout(points, 0);
  return speed > 0 || (moving && (hold || latch)) || sh !== want;
}
/* rings and labels on the picture, at the moment the world stops */
function points(){
  var box = $(".gd-pts", ctx && ctx.v); if (!box || !g) return; var P = g.beat === "watch" && g.ph === "stop" ? sit0().points || [] : []; if ($(".gd-road", ctx.v).clientHeight < 170) P = P.slice(0, 1);   /* a very small phone: no room for two labels */
  if (box.childElementCount !== P.length * 2) box.innerHTML = P.map(function(p){ return '<i></i><b>' + esc(p[1]) + '</b>'; }).join("");
  if (!P.length) return; var cam = frame().cam, r = $(".gd-road", ctx.v).getBoundingClientRect(), base = box.getBoundingClientRect(), k = box.children, used = [], rings = P.map(function(p){ var q = S.project(cam, p[0]), d = p[2] || 34; return [q[0] - base.left - d / 2, q[1] - base.top - d / 2, d]; });
  P.forEach(function(p, i){ var q = S.project(cam, p[0]), x = q[0] - base.left, y = q[1] - base.top, ring = k[i * 2], lab = k[i * 2 + 1], d = p[2] || 34, w = lab.offsetWidth, h = lab.offsetHeight;
    x = Math.max(16, Math.min(r.width - 16, x)); ring.style.transform = "translate(" + (x - d / 2) + "px," + (y - d / 2) + "px)"; ring.style.width = ring.style.height = d + "px";
    var lx = Math.max(10, Math.min(r.width - w - 10, x - w / 2)), ly = y - d / 2 - 9 - h; if (ly < r.top - base.top + 4 || used.some(function(u){ return Math.abs(u[1] - ly) < h && u[0] < lx + w && lx < u[0] + u[2]; }) || rings.some(function(u, n){ return n !== i && lx < u[0] + u[2] && u[0] < lx + w && ly < u[1] + u[2] && u[1] < ly + h; })) ly = y + d / 2 + 7; used.push([lx, ly, w]); lab.style.transform = "translate(" + lx + "px," + ly + "px)"; });
}
function holdBar(label){ return '<div class="gd-b gd-go"><button class="btn pop" data-act="gd-go">' + (label || "Hold to drive") + '</button><span>Or tap once</span></div>'; }
/* hold the button (or the road), or tap once and it drives by itself; tap again to stop */
function wireHold(){
  var b = $('[data-act="gd-go"]', ctx.v), road = $(".gd-road", ctx.v); if (!b) return;
  function text(){ b.textContent = latch ? "Tap to stop" : hold ? "Driving" : "Hold to drive"; b.classList.toggle("held", hold || latch); }
  function press(e){ if (e.button) return; e.preventDefault(); down = Date.now(); if (latch){ latch = false; down = 0; } else hold = true; text(); wake(); }
  function up(){ if (!hold) return; hold = false; if (down && Date.now() - down < 260) latch = true; if (g && ctx && b.isConnected) text(); }
  [b, road].forEach(function(el){ el.addEventListener("pointerdown", press); el.addEventListener("contextmenu", function(e){ e.preventDefault(); }); });
  ["pointerup", "pointercancel"].forEach(function(n){ var f = function(){ if (!b.isConnected){ removeEventListener(n, f); hold = false; return; } up(); }; addEventListener(n, f); });
  b.addEventListener("click", function(e){ if (e.detail === 0){ latch = !latch; hold = false; text(); wake(); } });      /* keyboard, or a screen reader */
  text();
}

/* ---- the beats ---- */
var NOTE = '<p class="gd-note">Just trying. This does not count.</p>';
function begin(beat, r){ g.beat = beat; g.rule = r; g.how = "good"; g.time = -PRE; g.ph = "pre"; heading = null; soft = 0; if (stillOnly()) return halt();
  draw(beat === "try" ? '<div class="gd-q gd-say">' + NOTE + '<p>Same rule, another situation. This time you decide.</p></div>' : '<div class="gd-q gd-say"><p>' + esc(NAMES[r]) + '. Nothing to answer, just look.</p></div>', holdBar(), beat === "try" ? "You drive to the next situation. Then you decide." : "You drive to a junction. Nothing is asked.");
  room(); wireHold(); show("drive-" + beat + "-" + r + "-stop"); wake(); }
/* the world stops at the moment that matters */
function halt(){ g.ph = "stop"; g.time = 0; hold = latch = false; heading = null; soft = 0; if (g.beat === "watch") rule(); else decide(); room(); show("drive-" + g.beat + "-" + g.rule + "-stop"); wake(); }
function rule(){
  var st = step(g.rule);
  draw("", '<div class="gd-b gd-p"><h2>' + esc(st.h) + '</h2><p>' + esc(st.t) + '</p><p class="gd-why"><b>Why?</b> ' + esc(st.why) + '</p>' + ctx.src(st.src) + '<button class="btn pop" data-act="gd-on">Drive on</button></div>', "The world stops. " + (sit0().points || []).map(function(p){ return p[1]; }).join(". ") + ".");
  on("gd-on", function(){ play("good"); }); focus(".gd-p h2");
}
function play(how){
  g.how = how; g.ph = "after"; g.time = 0; g.kind = how; var name = "drive-" + g.beat + "-" + g.rule + "-" + how;
  if (stillOnly()){ g.time = how === "good" ? sit0().run.good.look : sit0().run[how].T; arrive(); show(name); return; }
  draw(g.beat === "watch" && how === "bad" ? '<div class="gd-q gd-say"><p>This is what goes wrong.</p></div>' : "", holdBar(), "You drive on."); wireHold(); latch = true; $('[data-act="gd-go"]', ctx.v).textContent = "Tap to stop"; room(); show(name); wake();
}
function arrive(){ g.ph = "end"; if (g.beat === "watch") seen(); else told(); room(); points(); wake(); }
function seen(){
  var sc = sit0(), bad = g.how === "bad";
  draw("", '<div class="gd-b gd-p' + (bad ? " gd-no" : " gd-yes") + '"><h2>' + (bad ? "What goes wrong" : "This is correct") + '</h2><p>' + esc(bad ? sc.bad : sc.good) + '</p>' +
    '<div class="gd-two"><button class="btn ghost" data-act="gd-again">Watch again</button>' + (bad ? "" : '<button class="btn ghost" data-act="gd-bad">See a mistake</button>') + '</div>' +
    '<button class="btn pop" data-act="gd-try">' + (g.only ? (ctx.backTo || "Back") : "Now you try") + '</button></div>');
  on("gd-again", function(){ begin("watch", g.rule); }); on("gd-bad", function(){ g.time = 0; sh = want; play("bad"); }); on("gd-try", function(){ if (g.only) leave(); else begin("try", g.rule); }); focus(".gd-p h2");
}
function decide(){
  var q = TRIES.filter(function(x){ return x.rule === g.rule; })[0], st = step(g.rule); g.q = q; g.order = ctx.shuffle([0, 1, 2]);
  draw('<div class="gd-q">' + NOTE + '<h2>' + esc(q.q) + '</h2><button class="link" data-act="gd-hint" aria-expanded="false">Show the rule</button><p class="gd-hint" hidden>' + esc(st.t) + '</p></div>',
    '<div class="gd-b opts">' + g.order.map(function(k, i){ return '<button class="opt" data-try="' + k + '"><span class="k">' + "ABC"[i] + '</span><span>' + esc(q.o[k][0]) + '</span></button>'; }).join("") + '</div>');
  on("gd-hint", function(){ var h = $(".gd-hint", ctx.v); h.hidden = !h.hidden; this.setAttribute("aria-expanded", String(!h.hidden)); this.textContent = h.hidden ? "Show the rule" : "Hide the rule"; room(); wake(); });
  $$("[data-try]", ctx.v).forEach(function(b){ b.addEventListener("click", function(){ g.a = +b.getAttribute("data-try"); play(q.o[g.a][1]); }); }); focus(".gd-q h2");
}
function told(){
  var q = g.q, ok = g.a === 0, i = ORDER.indexOf(g.rule); if (ok) ctx.setTried(g.rule);
  var half = HALVES[0][2] - 1 === i, last = i === ORDER.length - 1;
  draw("", '<div class="gd-b gd-p ' + (ok ? "gd-yes" : "gd-no") + '"><h2>' + (ok ? "Correct" : "Not quite") + '</h2><p>' + esc(q.o[g.a][2]) + '</p><p>' + esc(q.e) + '</p>' + ctx.src(q.source) + (ok ? "" : NOTE) +
    (ok ? '<button class="btn pop" data-act="gd-next">' + (half || last ? "Go on" : "Next rule") + '</button>' : '<div class="gd-two"><button class="btn ghost" data-act="gd-watch">Watch the rule again</button></div><button class="btn pop" data-act="gd-retry">Try again</button>') + '</div>');
  on("gd-next", function(){ if (half) halfway(); else if (nextRule() < 0) gate(); else begin("watch", ORDER[nextRule()]); });
  on("gd-watch", function(){ begin("watch", g.rule); }); on("gd-retry", function(){ g.how = "good"; halt(); }); focus(".gd-p h2");
}
/* ---- before, between and after the rules ---- */
function pause(html, wire){ stop(); g.beat = g.beat || "watch"; g.ph = "rest"; draw("", '<div class="gd-b gd-p">' + html + '</div>'); wire(); focus(".gd-p h1, .gd-p h2"); KLAAR_ROAD.set("drive"); g.rule = null; S.show(function(){ return S.crossing(KLAAR_ROAD.TODAY, {on:"red"}); }, "today"); }
function list(){ var t = ctx.tried(); return HALVES.map(function(h, k){ return '<h2>Part ' + (k + 1) + '. ' + h[0] + '</h2><ul class="gd-list">' + ORDER.slice(h[1], h[2]).map(function(r){ return '<li>' + esc(NAMES[r]) + (t[r] ? '<span>Done</span>' : "") + '</li>'; }).join("") + '</ul>'; }).join(""); }
function intro(){
  var n = nextRule(); if (n < 0) return gate(); g.beat = "watch"; g.rule = null;
  pause('<h1>Priority</h1><p>First you watch a rule, then you try it yourself. Only the test at the end counts.</p>' + list() + '<button class="btn ghost" data-act="gd-test">I know this, take the test</button><button class="btn pop" data-act="gd-start">' + (n ? "Go on with rule " + (n + 1) : "Start part 1") + '</button>', function(){ on("gd-start", function(){ begin("watch", ORDER[n]); }); on("gd-test", function(){ test(true); }); });
}
function halfway(){ g.beat = "watch"; pause('<h1>Part 1 is done</h1><p>You watched and tried three rules about junctions without signs. A good moment to stop. Your place is kept.</p><button class="btn ghost" data-act="gd-later">Stop here for now</button><button class="btn pop" data-act="gd-start">Go on with part 2</button>', function(){ on("gd-start", function(){ var n = nextRule(); if (n < 0) gate(); else begin("watch", ORDER[n]); }); on("gd-later", leave); }); }
function gate(){ g.beat = "test"; g.rule = null; pause('<h1>Now the test</h1><p>You watched and tried all six rules. The test mixes them: ' + ctx.count + ' questions, no hints. These answers count. With ' + Math.ceil(ctx.count * .8) + ' right the light turns green.</p><div class="gd-two"><button class="btn ghost" data-act="gd-over">Watch a rule again</button><button class="btn ghost" data-act="gd-later">Later</button></div><button class="btn pop" data-act="gd-start">Start the test</button>', function(){ on("gd-start", function(){ test(false); }); on("gd-later", leave); on("gd-over", choose); }); }
function choose(){ pause('<h1>Watch a rule again</h1><div class="gd-pick">' + ORDER.map(function(r){ return '<button class="btn ghost" data-rule="' + r + '">' + esc(NAMES[r]) + '</button>'; }).join("") + '</div><button class="btn pop" data-act="gd-start">Back to the test</button>', function(){ on("gd-start", gate); $$("[data-rule]", ctx.v).forEach(function(b){ b.addEventListener("click", function(){ begin("watch", b.getAttribute("data-rule")); }); }); }); }
function test(skipped){ stop(); var c = ctx; g = null; c.test(skipped); }
/* open (or draw again) the lesson. only: watch just this rule, then back to where you were */
function open(c){
  if (g && ctx && ctx.key === c.key){ ctx = c; if (g.ph === "rest" || !g.rule) return intro(); g.how = "good"; return begin(g.beat, g.rule); }      /* you looked at another tab: the same rule from its start */
  ctx = c; g = {beat:"watch", rule:null, only:c.only || null, ph:"rest"}; if (c.only) begin("watch", c.only); else intro();
}
/* the street came or went while you were in the lesson */
S.whenReady(function(){ if (g && ctx && KLAAR_ROAD.scene() === "drive" && g.rule && g.ph === "stop") begin(g.beat, g.rule); });

/* the same plate above the questions of the test, so the three parts stay one lesson */
function testTop(){ var o = g; g = {beat:"test"}; var h = top(); g = o; return h; }

return {testTop:testTop, WATCH:WATCH, TRY:TRY, TRIES:TRIES, NEEDS:NEEDS, ORDER:ORDER, HALVES:HALVES, NAMES:NAMES, picture:picture, stills:stills, open:open, close:function(){ stop(); g = null; }, pause:stop, state:function(){ return g; }};
})();
window.KLAAR_GUIDE_LESSON = KLAAR_GUIDE_LESSON;
