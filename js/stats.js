/* Anonymous usage counts, so we can see which screens get used and which questions people get wrong.
   Sent to GoatCounter (no cookies, no IP addresses stored, nothing that identifies a person).
   Off until SITE is set, only on the live site, and and only after the person switches it on (setup or profile).
   What is counted: app opens, screens, answers (question id + right/wrong), finished lessons, mock results.
   A report on a question (question id + reason) and "Confusing?" (screen + reason) are sent when the user taps them, also with stats switched off: they asked for it. */
(function(){
"use strict";
var SITE = "klaar";  /* the GoatCounter code, e.g. "klaar" for https://klaar.goatcounter.com */
var LIVE = "yazan-hammad0.github.io";
function off(){ try{ return localStorage.getItem("klaarStats") !== "on"; }catch(e){ return true; } }
function slug(s){ return String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function send(path, title, asked){
  if (!SITE || location.hostname !== LIVE || (off() && !asked)) return;
  try{
    var u = "https://" + SITE + ".goatcounter.com/count?e=true&p=" + encodeURIComponent(path) + "&t=" + encodeURIComponent(title || path) +
      "&s=" + encodeURIComponent((screen.width || 0) + "," + (screen.height || 0)) + "&rnd=" + Math.random().toString(36).slice(2);
    if (!(navigator.sendBeacon && navigator.sendBeacon(u))) new Image().src = u;
  }catch(e){}
}
window.KLAAR_STATS = {
  ready: function(){ return !!SITE; },
  on: function(){ return !!SITE && !off(); },
  chosen: function(){ try{ return localStorage.getItem("klaarStats") !== null; }catch(e){ return true; } },
  set: function(v){ try{ localStorage.setItem("klaarStats", v ? "on" : "off"); }catch(e){} },
  view: function(v){ send("view/" + v, "Screen: " + v); },
  answer: function(q, ok){ if (!q) return;
    send("q/" + q.track + "/" + q.id + "/" + (ok ? "right" : "wrong"), (ok ? "Right: " : "Wrong: ") + (q.topic ? q.topic + " | " : "") + String(q.q || "").slice(0, 80));
    send("topic/" + q.track + "/" + slug(q.topic) + "/" + (ok ? "right" : "wrong"), (ok ? "Right: " : "Wrong: ") + q.track + " | " + q.topic); },
  report: function(q, why){ if (q) send("report/" + q.track + "/" + q.id + "/" + slug(why), "Report (" + slug(why) + "): " + (q.topic ? q.topic + " | " : "") + String(q.q || "").slice(0, 80), true); },
  confusing: function(where, name, why, words){ send("confusing/" + where + "/" + slug(why), "Confusing: " + name + " | " + words, true); },
  lesson: function(track, topic){ send("lesson/" + track + "/" + slug(topic), "Lesson finished: " + topic); },
  mock: function(track, id, s, n, ok){ send("mock/" + track + "/" + slug(id) + "/" + (ok ? "pass" : "fail"), "Mock " + id + ": " + (ok ? "pass" : "fail") + " (" + s + "/" + n + ")"); }
};
/* a crash is counted as file, line and app version, never the message (it could hold something typed), and only when counts are on */
var crashes = 0;
window.addEventListener("error", function(e){
  var file = String(e.filename || "").split("?")[0].split("/").pop();
  if (!/^[\w-]+\.js$/.test(file) || crashes++ >= 3) return;
  send("error/" + file + "/" + (e.lineno || 0) + "/" + (window.KLAAR_VERSION || ""), "Error in " + file);
});
var lang = ""; try{ lang = localStorage.getItem("klaarLang") || "en"; }catch(e){}
var standalone = !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
send("open/" + (standalone ? "app" : "browser") + "/" + slug(lang || "en"), "App opened (" + (standalone ? "home-screen app" : "browser") + ", " + (lang || "en") + ")");
})();
