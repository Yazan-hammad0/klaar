/* What the app shows in the street (js/street.js draws it): your car at the light on Today, the road with the lessons on Learn,
   a strip of street above the other tabs, the light that turns green when a topic is klaar. The guided lesson is in js/guide.js. */
var KLAAR_ROAD = (function(){
"use strict";
var S = window.KLAAR_STREET, api = {};
function $(s, e){ return (e || document).querySelector(s); }
function $$(s, e){ return Array.prototype.slice.call((e || document).querySelectorAll(s)); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]; }); }
function calm(){ return matchMedia("(prefers-reduced-motion: reduce)").matches; }
function scroller(){ return document.documentElement.classList.contains("shell") ? document.getElementById("main") : (document.scrollingElement || document.documentElement); }
var scene = "", onScroll = null, onSize = null;
/* the scene decides how much street you see; css/street.css reads it from the body */
function set(name, scroll, size){ if (name !== "result") gone = false; document.body.classList.remove("in-test"); if (name !== "drive") document.getElementById("street").style.removeProperty("--lift"); scene = name; onScroll = scroll || null; onSize = size || null; document.body.setAttribute("data-scene", name); }
function scrolled(){ var y = scroller().scrollTop; document.body.classList.toggle("scrolled", y > 8); if (onScroll) onScroll(y); }
addEventListener("scroll", scrolled, {passive:true}); document.getElementById("main").addEventListener("scroll", scrolled, {passive:true});
addEventListener("resize", function(){ if (onSize) onSize(); });
var LAMP = {"new":"red", weak:"red", going:"amber", strong:"green"};

/* ---- Today: your car waits at the light ---- */
var TODAY = {eye:[1.7, -76, 2.95], at:[2.4, -61, 1.7], fov:56, shift:.15}, rolled = false, lampNow = null;
api.TODAY = TODAY;
function plate(){ var el = $("#v-home .rl"), box = $("#v-home .td"); if (!el || !box) return; var L = S.LIGHT, p = S.project(TODAY, [L.x, L.y, L.z + 2.16]), r = box.getBoundingClientRect(), w = el.offsetWidth, x = Math.min(r.width - w, Math.max(0, p[0] - r.left - w / 2)); el.style.insetInlineStart = "auto"; el.style.left = x + "px"; el.style.top = Math.max(0, p[1] - (r.top + (scene === "today" ? scroller().scrollTop : 0))) + "px";
  /* very large letters: the panel moves down, it never covers the plate */
  var hi = $(".td-hi", box), low = el.offsetTop + el.offsetHeight; hi.style.marginBottom = Math.max(0, low - hi.offsetTop - hi.offsetHeight + 8) + "px"; }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if (scene === "today") plate(); });
/* lamp: which light burns. The first time you open the app the car rolls up to the line */
api.today = function(lamp){
  set("today", null, plate); lampNow = lamp;
  var y = S.WAIT, go = !rolled && !calm() && S.live() && !document.querySelector("#setup, #onb"), f = function(){ return S.crossing(TODAY, {on:lampNow, y:y, brake:true}); };
  S.show(f, "today"); plate();
  S.whenReady(function(){ if (scene === "today") plate(); });
  if (!rolled && !go && !calm()) S.whenReady(function(){ if (scene === "today" && S.live() && !rolled) roll(); });
  if (go) roll();
  function roll(){ rolled = true; if ($("#setup, #onb")) return; var t = 0; y = S.WAIT - 7; S.play(function(dt){ if (scene !== "today") return false; t = Math.min(1, t + dt / 1.7); y = S.WAIT - 7 * Math.pow(1 - t, 2.2); return t < 1; }); }
};
api.lamp = function(l){ lampNow = l; S.need(); };

/* ---- Learn: one road through the neighbourhood. You scroll, you drive ---- */
var LEN = 366, learn = null;
/* metres along the road for place i of n, and the point beside the road where its sign stands */
function at(i){ return 11 + i * (LEN - 22) / Math.max(1, learn.n - 1); }
function beside(s, side, out){ var p = S.road(s); return [p[0] + Math.cos(p[2]) * out * side, p[1] - Math.sin(p[2]) * out * side, 0]; }
function high(s){ var a = S.road(Math.max(0, s - 15)), b = S.road(s + 11), h = 0, i; for (i = 0; i < 9; i++) h += S.road(Math.max(0, s - 10 + i * 2.5))[2] / 9; return {eye:[b[0] - Math.sin(h) * 27, b[1] - Math.cos(h) * 27, 17.5], at:[b[0], b[1], 0], fov:56, shift:0}; }
function learnFrame(){
  var s = learn.s, h = at(learn.here), y = S.road(h), v = [S.you(y[0], y[1], y[2], {brake:true})];
  return {cam:high(s), clock:0, things:v.concat([S.car(-1.7, -20, Math.PI, 1), S.car(-1.7, -86, Math.PI, 0), S.tram(-8.8, -58, -1), S.car(58, 1.5, -Math.PI / 2, 2), S.car(171, 1.5, -Math.PI / 2, 3), S.bike(86, -3.72, Math.PI / 2, 86, 2), S.bike(40, 3.62, -Math.PI / 2, 41, 1), S.tram(S.XC + 1.65, 38, 1)])};
}
function signs(){
  if (!learn || scene !== "learn") return; var cam = high(learn.s), box = learn.view.getBoundingClientRect(), W = box.width, H = box.height, put = [], foot = learn.foot.offsetTop;
  learn.li.map(function(li, i){ var d = at(i) - learn.s; return [i, li, d]; }).forEach(function(q){
    var i = q[0], li = q[1], show = q[2] > -9 && q[2] < 52, side = i % 2 ? -1 : 1; if (i === learn.here) side = 1;
    if (show){ var p = S.project(cam, beside(at(i), side, side > 0 ? 6.2 : 5.2)), y = p[1] - box.top, w = li.firstChild.offsetWidth, h = li.firstChild.offsetHeight, x = Math.max(12, Math.min(W - w - 12, p[0] - box.left - (side > 0 ? 24 : w - 24)));
      /* two signs never touch: the farther one stands on a longer post */
      var top = y - (i === learn.here ? 58 : 26) - h; put.forEach(function(u){ if (x < u[0] + u[2] + 8 && u[0] < x + w + 8 && top < u[1] + u[3] + 8 && u[1] < top + h + 8) top = u[1] - h - 8; });
      show = y < foot - 14 && top > 92; if (show){ put.push([x, top, w, h]); li.style.setProperty("--tall", (y - h - top).toFixed(0) + "px"); li.style.transform = "translate(" + x.toFixed(1) + "px," + top.toFixed(1) + "px)"; li.style.setProperty("--post", Math.max(6, Math.min(w - 8, p[0] - box.left - x)).toFixed(0) + "px"); } }
    li.classList.toggle("away", !show); li.style.zIndex = String(100 - i);
  });
}
/* with very large letters, reduced motion or no live street: the same road, painted flat, with every place under the other */
function flat(){ return calm() || !S.live() || parseFloat(getComputedStyle(document.documentElement).fontSize) > 21; }
api.learn = function(v){
  var li = $$(".lr-road > li", v), here = li.findIndex(function(x){ return x.firstChild.classList.contains("now"); });
  learn = {v:v, view:$(".lr-view", v), foot:$(".lr-foot", v), li:li, n:li.length, here:here < 0 ? li.length - 1 : here, s:0};
  var root = $(".lr", v), f = flat(); root.classList.toggle("flat", f); li.forEach(function(x, i){ x.style.transform = ""; if (i === learn.here) x.classList.add("here"); });
  if (f){ api.strip(); if (!S.live() && !calm() && S.state() !== "still") S.whenReady(function(){ if (learn && learn.v === v && scene === "strip" && !v.hidden && document.body.getAttribute("data-view") === "learn" && S.live()){ api.learn(v); api.toHere(); } }); return; }
  root.style.setProperty("--long", Math.round((at(learn.n - 1) - 12) * PX) + "px");
  set("learn", function(y){ learn.s = Math.max(0, Math.min(LEN, y / PX)); S.need(); signs(); }, signs); learn.s = 0; S.show(learnFrame, "learn"); signs();
  li.forEach(function(x, i){ x.firstChild.addEventListener("focus", function(){ if (x.classList.contains("away")) scroller().scrollTop = Math.max(0, at(i) - 12) * PX; }); });
};
var PX = 17;                                      /* pixels you scroll for one metre */
api.toHere = function(){ if (scene !== "learn" || !learn) return false; scroller().scrollTop = Math.max(0, at(learn.here) - 7) * PX; scrolled(); return true; };

/* ---- the other tabs: the same street, in a strip above the page ---- */
var STRIP = {eye:[-1.9, -77, 2.5], at:[1.9, -62, 1.2], fov:60, shift:.33};
api.strip = function(){ set("strip"); S.show(function(){ return S.crossing(STRIP, {on:lampNow || "red"}); }, "strip"); };
/* a question in words: you wait at the same light */
var WORDS = {eye:[-3.4, -78, 4.6], at:[1.9, -63.5, 1.5], fov:56, shift:.1};
api.WORDS = WORDS;
api.words = function(){ set("words"); S.show(function(){ return S.crossing(WORDS, {on:lampNow || "red"}); }, "words"); };
/* the result: the light turns green and you drive off, or it stays red. go: play it once */
var DONE = {eye:[1.0, -79, 3.6], at:[2.5, -61.5, 1.2], fov:56, shift:.29}, gone = false;
api.result = function(on, go){
  if (scene === "result" && gone === on) return; gone = on;
  var y = S.WAIT, l = go && !calm() ? "red" : on, t = 0, clock = 0; set("result");
  S.show(function(){ return S.crossing(DONE, {on:l, y:y, brake:l !== "green"}); }, "result-" + on);
  if (!go || calm()) return; if (!S.live()){ l = on; return; }
  S.play(function(dt){ if (scene !== "result") return false; t += dt; if (t > .7) l = "green"; if (t > 1.3){ var u = t - 1.3; y = S.WAIT + (u < 3 ? 1.1 * u * u : 9.9 + 6.6 * (u - 3)); } return t < 6.5; });
};
api.none = function(){ set("none"); S.off(); };

/* ---- the mood ---- */
api.moodHtml = function(){ return '<div class="moods" role="group" aria-label="When do you want to drive?">' + S.moods.map(function(m){ return '<button data-mood-pick="' + m + '" aria-pressed="' + (m === S.mood()) + '"><img src="street/stills/mood-' + m + '.webp" alt="" width="240" height="150"><span>' + S.names[m] + '</span></button>'; }).join("") + '</div>'; };
api.wireMoods = function(v, after){ $$("[data-mood-pick]", v).forEach(function(b){ b.addEventListener("click", function(){ var m = b.getAttribute("data-mood-pick"); b.setAttribute("aria-busy", "true"); S.setMood(m).then(function(ok){ b.removeAttribute("aria-busy"); $$("[data-mood-pick]", v).forEach(function(x){ x.setAttribute("aria-pressed", String(x.getAttribute("data-mood-pick") === S.mood())); }); if (after) after(ok, m); }); }); }); };
/* every picture that is made in advance (look/studio/stills.mjs): [name, what to draw]. The guided lesson adds its own */
api.stills = function(m){ return [["today", S.crossing(TODAY)], ["strip", S.crossing(STRIP)], ["words", S.crossing(WORDS)], ["result-red", S.crossing(DONE)], ["result-green", S.crossing(DONE, {on:"green", brake:false})]].concat(window.KLAAR_GUIDE_LESSON ? KLAAR_GUIDE_LESSON.stills(m) : []); };
api.plate = plate; api.scene = function(){ return scene; }; api.set = set; api.LAMP = LAMP; api.calm = calm; api.esc = esc;
return api;
})();
window.KLAAR_ROAD = KLAAR_ROAD;
