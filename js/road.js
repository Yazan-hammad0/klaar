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
function set(name, scroll, size){ scene = name; onScroll = scroll || null; onSize = size || null; document.body.setAttribute("data-scene", name); }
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

/* ---- the other tabs: the same street, in a strip above the page ---- */
var STRIP = {eye:[-1.9, -77, 2.5], at:[1.9, -62, 1.2], fov:60, shift:.33};
api.strip = function(){ set("strip"); S.show(function(){ return S.crossing(STRIP, {on:lampNow || "red"}); }, "strip"); };
/* a question in words: the same place, from the driver's seat */
api.none = function(){ set("none"); S.off(); };

/* ---- the mood ---- */
api.moodHtml = function(){ return '<div class="moods" role="group" aria-label="When do you want to drive?">' + S.moods.map(function(m){ return '<button data-mood-pick="' + m + '" aria-pressed="' + (m === S.mood()) + '"><img src="street/stills/mood-' + m + '.webp" alt="" width="240" height="150"><span>' + S.names[m] + '</span></button>'; }).join("") + '</div>'; };
api.wireMoods = function(v, after){ $$("[data-mood-pick]", v).forEach(function(b){ b.addEventListener("click", function(){ var m = b.getAttribute("data-mood-pick"); b.setAttribute("aria-busy", "true"); S.setMood(m).then(function(ok){ b.removeAttribute("aria-busy"); $$("[data-mood-pick]", v).forEach(function(x){ x.setAttribute("aria-pressed", String(x.getAttribute("data-mood-pick") === S.mood())); }); if (after) after(ok, m); }); }); }); };
/* every picture that is made in advance (look/studio/stills.mjs): [name, what to draw]. The guided lesson adds its own */
api.stills = function(m){ return [["today", S.crossing(TODAY)], ["strip", S.crossing(STRIP)]].concat(window.KLAAR_GUIDE_LESSON ? KLAAR_GUIDE_LESSON.stills(m) : []); };
api.plate = plate; api.scene = function(){ return scene; }; api.set = set; api.LAMP = LAMP; api.calm = calm; api.esc = esc;
return api;
})();
window.KLAAR_ROAD = KLAAR_ROAD;
