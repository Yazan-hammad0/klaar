/* The store layer: what the Klaar app does on a phone that a website cannot.
   Loaded first, only inside the store app (store/build.mjs puts it there). The web app never sees this file.
   Everything here talks to the phone through Capacitor's plugins and to the app through window.KLAAR and window.KLAAR_NATIVE.on. */
(function(){
"use strict";
var C = window.Capacitor || {}, P = C.Plugins || {}, CFG = window.KLAAR_STORE || {}, root = document.documentElement;
var platform = C.getPlatform ? C.getPlatform() : "web", ios = platform === "ios", android = platform === "android";
function $(s, r){ return (r || document).querySelector(s); }
function quiet(p){ if (p && p.catch) p.catch(function(){}); return p; }
function call(plugin, method, arg){ try{ return P[plugin] && P[plugin][method] ? Promise.resolve(P[plugin][method](arg)) : Promise.reject(new Error(plugin + " is missing")); }catch(e){ return Promise.reject(e); } }
function listen(plugin, name, fn){ try{ if (P[plugin] && P[plugin].addListener) P[plugin].addListener(name, fn); }catch(e){} }
function get(k){ try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } }
function put(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function dayKey(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
var STATE = "klaarStateV1", REMIND = "klaarRemind";

/* the app lays itself out as one screen-tall block when it is not in a browser */
try{ Object.defineProperty(navigator, "standalone", {configurable:true, get:function(){ return true; }}); }catch(e){}
root.classList.add("native", platform);

/* ---- share: the phone's own share sheet, for links and for the backup file ---- */
function toBase64(file){ return new Promise(function(ok, no){ var r = new FileReader(); r.onload = function(){ ok(String(r.result).split(",")[1]); }; r.onerror = no; r.readAsDataURL(file); }); }
/* files handed to the share sheet wait in the app's cache. They are removed at the next start, and by "Delete everything on this phone" */
var shared = [];
function dropShared(name){ quiet(call("Filesystem", "deleteFile", {path:name, directory:"CACHE"})); }
function sweepShared(){
  call("Filesystem", "readdir", {path:"", directory:"CACHE"}).then(function(r){
    ((r && r.files) || []).forEach(function(f){ var n = f && f.name || f; if (/^klaar-backup-[\w-]*\.json$/.test(n) && shared.indexOf(n) < 0) dropShared(n); });
  }).catch(function(){});
}
function share(d){
  d = d || {};
  if (!d.files || !d.files.length) return call("Share", "share", {title:d.title, text:d.text, url:d.url});
  return Promise.all([].map.call(d.files, function(f){
    shared.push(f.name);
    return toBase64(f).then(function(b){ return call("Filesystem", "writeFile", {path:f.name, data:b, directory:"CACHE"}); }).then(function(r){ return r.uri; });
  })).then(function(uris){ return call("Share", "share", {title:d.title, files:uris}); });
}
try{
  Object.defineProperty(navigator, "share", {configurable:true, value:share});
  Object.defineProperty(navigator, "canShare", {configurable:true, value:function(){ return true; }});
}catch(e){}

/* ---- links: websites open in the phone's in-app browser with its own Done button; privacy and terms are pages in the app ---- */
var stash = null;
function closePage(){
  var p = $("#onb.legal"); if (!p) return false;
  p.remove(); document.body.style.overflow = $("#setup") ? "hidden" : "";
  if (stash){ $("#overlay-root").appendChild(stash); stash = null; }
  return true;
}
function openPage(name){
  return fetch(name + "/index.html").then(function(r){ return r.text(); }).then(function(t){
    var main = new DOMParser().parseFromString(t, "text/html").querySelector("main"); if (!main) return;
    closePage();
    var ov = $("#ov"); if (ov){ stash = ov; ov.remove(); }   /* an open form keeps what was typed and comes back afterwards */
    var el = document.createElement("div"); el.className = "onb legal"; el.id = "onb"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = '<div class="onb-in"><button class="link legal-back">&larr; Back</button></div>';
    [].slice.call(main.childNodes).forEach(function(n){ el.firstChild.appendChild(document.importNode(n, true)); });
    document.body.appendChild(el); document.body.style.overflow = "hidden";
    $(".legal-back", el).addEventListener("click", closePage);
  });
}
document.addEventListener("click", function(e){
  var a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
  var h = a.getAttribute("href"), page = /^(?:\.\.\/)?(privacy|terms)\/?$/.exec(h);
  if (page){ e.preventDefault(); quiet(openPage(page[1])); return; }
  if (/^https:\/\//.test(h)){ e.preventDefault(); quiet(call("Browser", "open", {url:h})); return; }
  if (/^(\.\.?\/|\/)/.test(h)) e.preventDefault();   /* a link to the website's own pages goes nowhere in the app */
}, true);

/* ---- haptics ---- */
function buzz(ok){ if (ok) quiet(call("Haptics", "notification", {type:"SUCCESS"})); else quiet(call("Haptics", "impact", {style:"MEDIUM"})); }

/* ---- reminders ----
   Each one is scheduled on the phone for a moment on its own, two weeks ahead, and the list is made again when the app is used.
   So a day whose goal is done stays quiet, and someone who stops using the app stops getting reminders.
   The phone's own permission question only comes after we have explained why, and that only after the first finished topic. */
var DAYS = 14, DAILY = 7100, EXAM_EVE = 7201, EXAM_DAY = 7202;
function remind(){ var r = get(REMIND) || {}; return {on:r.on === true, asked:r.asked === true, time:/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) ? r.time : "19:00"}; }
function setRemind(v){ var r = remind(); Object.keys(v).forEach(function(k){ r[k] = v[k]; }); put(REMIND, r); return r; }
/* the exam date, only if the person typed one that is still to come (the app leaves it out for people who can exchange) */
function examDate(){
  var ex = null; try{ ex = KLAAR.plan("drive").exam; }catch(e){}
  var typed = ex && ex.exact && KLAAR.profile() && (KLAAR.profile().exam || {}).drive;
  return typed && /^\d{4}-\d\d-\d\d$/.test(typed.date || "") ? typed.date : null;
}
function atDay(d, add, time){ var t = time.split(":"); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, +t[0], +t[1], 0, 0); }
function reminders(now){
  var r = remind(), list = [];
  if (!r.on) return list;
  var key = examDate(), p = key ? key.split("-") : null, exam = p ? new Date(+p[0], +p[1] - 1, +p[2]) : null, goal = KLAAR.goal();
  for (var i = 0; i < DAYS; i++){
    var at = atDay(now, i, r.time);
    if (at <= now || (i === 0 && KLAAR.today() >= goal) || (key && dayKey(at) >= key)) continue;
    var left = exam ? Math.round((atDay(at, 0, "00:00") - exam) / -86400000) : 0;
    list.push({id:DAILY + i, at:at, go:"practice",
      title: i === DAYS - 1 ? "Still learning?" : "Time for some questions",
      body: i === DAYS - 1 ? "You have not opened Klaar for a while. This is the last reminder until you do." :
        (left > 1 ? left + " days to your exam. " : left === 1 ? "Your exam is tomorrow. " : "") + "Your goal: " + goal + " right answers today."});
  }
  if (exam){
    var eve = atDay(exam, -1, "18:00"), day = atDay(exam, 0, "07:30");
    if (eve > now) list.push({id:EXAM_EVE, at:eve, go:"home", title:"Your theory exam is tomorrow", body:"Check the time and the address in your booking. A short round, then sleep."});
    if (day > now) list.push({id:EXAM_DAY, at:day, go:"home", title:"Today is your theory exam", body:"Leave early and read every question to the end. You have practised for this."});
  }
  return list;
}
var shown = null, queue = Promise.resolve();
function allIds(){ var ids = [{id:EXAM_EVE}, {id:EXAM_DAY}]; for (var i = 0; i < DAYS; i++) ids.push({id:DAILY + i}); return ids; }
function applyReminders(){
  queue = queue.then(function(){
    var list = reminders(new Date()), sign = JSON.stringify(list);
    if (sign === shown) return;
    return (list.length ? call("LocalNotifications", "checkPermissions") : Promise.resolve({display:"none"})).then(function(s){
      return call("LocalNotifications", "cancel", {notifications:allIds()}).then(function(){
        shown = sign;
        if (!list.length || s.display !== "granted") return;
        return call("LocalNotifications", "schedule", {notifications:list.map(function(n){
          return {id:n.id, title:n.title, body:n.body, channelId:"reminders", threadIdentifier:"reminders", extra:{go:n.go},
            isExactNotification:false,   /* Android: without this the plugin sends people to a settings screen for exact alarms, which we do not ask for */
             schedule:{at:n.at, allowWhileIdle:false}};
        })});
      });
    });
  }).catch(function(){ shown = null; });
  return queue;
}
/* the person said yes in the app: now, and only now, the phone may ask */
function turnOn(time){
  return call("LocalNotifications", "requestPermissions").then(function(s){
    var ok = s.display === "granted"; shown = null;
    setRemind({on:ok, asked:true, time:time || remind().time});
    return applyReminders().then(function(){ return ok; });
  }, function(){ setRemind({asked:true}); return false; });
}
function askSheet(){
  if ($("#ov") || $("#setup") || $("#onb")) return;
  KLAAR.sheet('<h2>First topic done. Want a reminder?</h2><p>One a day, at a time you pick, and only if you have not reached your goal yet. If you filled in an exam date, also the evening before and that morning.</p>' +
    '<label class="nt-time"><span>Remind me at</span><input type="time" class="inp" id="nt-time" value="' + remind().time + '"></label>' +
    '<div class="nt-act"><button class="btn pop" id="nt-yes">Remind me</button><button class="btn ghost" id="nt-no">No, thanks</button></div><p class="note">You can change this in your profile.</p>', true);
  setRemind({asked:true});
  $("#nt-no").addEventListener("click", function(){ KLAAR.closeSheet(); });
  $("#nt-yes").addEventListener("click", function(){
    var t = $("#nt-time").value; KLAAR.closeSheet();
    turnOn(t).then(function(ok){ KLAAR.toast(ok ? "Reminder set for " + remind().time + "." : "Reminders are off. You can allow them in your phone's settings."); });
  });
}
function profileReminders(v){
  var more = $(".more", v); if (!more) return;
  var box = document.createElement("section"), r = remind(); box.className = "nt"; box.id = "nt";
  box.innerHTML = '<div class="label" id="nt-l">Reminders</div><div class="pair" role="group" aria-labelledby="nt-l"><button class="btn' + (r.on ? "" : " ghost") + '" data-nt="on" aria-pressed="' + r.on + '">On</button><button class="btn' + (r.on ? " ghost" : "") + '" data-nt="off" aria-pressed="' + !r.on + '">Off</button></div>' +
    (r.on ? '<label class="nt-time"><span>Every day at</span><input type="time" class="inp" id="nt-at" value="' + r.time + '"></label>' : "") +
    '<p class="note" id="nt-note">' + (r.on ? "Not on days you already reached your goal." + (examDate() ? " Also the evening before your exam and that morning." : "") : "One a day, only if you have not reached your goal yet.") + '</p>';
  more.parentNode.insertBefore(box, more);
  function again(){ var old = $("#nt"); if (old){ var at = old.parentNode; old.remove(); profileReminders(at); } }
  function blocked(){ $("#nt-note").innerHTML = 'Your phone does not allow notifications from Klaar yet. <button class="link" id="nt-open">Open settings</button>'; $("#nt-open").addEventListener("click", function(){ quiet(call("KlaarNative", "openSettings")); }); }
  $('[data-nt="on"]', box).addEventListener("click", function(){ if (!remind().on) turnOn().then(function(ok){ again(); if (!ok) blocked(); }); });
  $('[data-nt="off"]', box).addEventListener("click", function(){ setRemind({on:false, asked:true}); applyReminders().then(again); });
  var t = $("#nt-at", box); if (t) t.addEventListener("change", function(){ if (t.value){ setRemind({time:t.value}); applyReminders(); } });
  if (r.on) call("LocalNotifications", "checkPermissions").then(function(s){ if (s.display !== "granted" && $("#nt-note")) blocked(); }, function(){});
}

/* ---- widgets, the exam timer on the lock screen, and the native tab bar (iPhone and iPad) ---- */
var lastWidget = "", mock = null, lastTabs = "", view = "home";
function widget(){
  if (!KLAAR.isProfiled || KLAAR.needsSetup()) return;
  var P0 = KLAAR.plan("drive"), d = {day:dayKey(new Date()), right:KLAAR.today(), goal:KLAAR.goal(), exam:examDate() || "", next:P0.next ? P0.next.title : ""}, s = JSON.stringify(d);
  if (s === lastWidget) return;
  lastWidget = s; quiet(call("KlaarNative", "widget", d));
}
function tabs(){
  if (!ios) return;
  var d = {selected:view, hidden:!!((mock && view === "exams") || $("#setup") || $("#onb") || $("#overlay-root .overlay:not(.out)"))}, s = JSON.stringify(d);
  if (s === lastTabs) return;
  lastTabs = s; quiet(call("KlaarNative", "tabs", d));
}
function onMock(d){
  keepExam();
  if (!d.end) { mock = {}; tabs(); return; }
  var first = !mock || mock.end !== d.end, s = JSON.stringify(d);
  if (!first && mock.sent === s) return;
  mock = {end:d.end, sent:s}; tabs();
  quiet(call("KlaarNative", first ? "mockStart" : "mockUpdate", {title:d.title, at:d.at, total:d.n, answered:d.n - d.open, end:d.end}));
}
function endMock(){ if (!mock) return; mock = null; tabs(); quiet(call("KlaarNative", "mockEnd")); }

/* ---- the exam that is running, kept on the phone: a phone may close an app that is in the background ----
   app.js keeps it only in memory. Every answer is written down here, so opening the app again goes on with the exam, or marks it
   when its time is over. Only one exam is kept, in its own key: it is not in the progress, a backup file or an account. */
var EXAM = "klaarExam", noted = null;
/* what a question looked like: after an app update an answer may belong to another question */
function print(q){ var t = JSON.stringify([q.q, q.o, q.c, q.cs, q.a, q.ans]), h = 5381; for (var i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h; }
function keepExam(){
  var r = KLAAR.exam.now(); if (!r) return;
  if (r.end && Date.now() >= r.end){   /* an answer after the end, before the clock could tick: it does not count */
    if (noted) setTimeout(function(){ var now = KLAAR.exam.now(); if (now && now.end === r.end) markLate(); }, 0);
    return;
  }
  noted = {m:r.m.id, q:r.qs.map(function(q){ return [q.id, print(q)]; }), i:r.i, ans:r.ans, mark:r.mark, order:r.order, end:r.end};
  noted = JSON.parse(JSON.stringify(noted));   /* a copy: the lists in it go on changing */
  put(EXAM, noted);
}
function forgetExam(){ noted = null; try{ localStorage.removeItem(EXAM); }catch(e){} }
function whole(n, max){ return typeof n === "number" && n % 1 === 0 && n >= 0 && n < max; }
function each(a, ok){ return Array.isArray(a) && a.every(function(x, i){ return ok(x) && a.indexOf(x) === i; }); }
function fits(q, a){
  if (a === null) return true;
  if (q.kind === "multi") return each(a, function(x){ return whole(x, q.o.length); });
  if (q.kind === "order"){ var ids = ((q.map && q.map.items) || []).map(function(x){ return x.id; }); return each(a, function(x){ return typeof x === "string" && ids.indexOf(x) >= 0; }); }
  if (q.kind === "num" || q.kind === "type") return typeof a === "string" && a.length < 200;
  return whole(a, q.o ? q.o.length : 26);
}
/* back to the exam as app.js knows it, or null if anything in the saved copy is not right */
function readExam(x){
  try{
    var m = KLAAR.exam.mode(x.m), n = x.q.length, seen = {};
    if (!m || !n || n > m.n || !whole(x.i, n) || x.ans.length !== n || x.mark.length !== n || x.order.length !== n || !(x.end > 0)) return null;
    var qs = x.q.map(function(p){ var q = KLAAR.exam.question(p[0]); if (!q || seen[p[0]] || print(q) !== p[1]) throw new Error("question"); seen[p[0]] = 1; return q; });
    if (!qs.every(function(q, k){ return fits(q, x.ans[k]) && (q.o ? each(x.order[k], function(o){ return whole(o, q.o.length); }) && x.order[k].length === q.o.length : true); })) return null;
    /* a phone whose clock was set back must not give more time than the exam has */
    return {t:"drive", m:m, qs:qs, i:x.i, ans:x.ans, mark:x.mark.map(Boolean), order:x.order.map(function(o){ return o || null; }), grid:false, end:Math.min(x.end, Date.now() + m.mins * 60000)};
  }catch(e){ return null; }
}
function markLate(){ var r = readExam(noted); forgetExam(); if (r){ showExams(); KLAAR.exam.go(r, true); } }
function showExams(){ if (view !== "exams") $('.tab[data-view="exams"]').click(); }
/* at the start of the app: "on" goes on, "late" has just been marked, "" there was none */
function resumeExam(){
  var raw = null; try{ raw = localStorage.getItem(EXAM); }catch(e){}
  if (!raw) return "";
  var r = KLAAR.needsSetup() ? null : readExam(get(EXAM));
  if (!r){ forgetExam(); if (!KLAAR.needsSetup()) KLAAR.toast("Your last mock exam could not be opened again. It was not counted."); return ""; }
  noted = get(EXAM);
  if (Date.now() >= r.end){ markLate(); KLAAR.toast("The time of your mock exam ran out while the app was closed. This is your result."); return "late"; }
  showExams(); KLAAR.exam.go(r, false);
  KLAAR.toast("Your mock exam goes on. The clock kept running.");
  return "on";
}

/* ---- a second copy of the progress in the app's own files: a phone that runs low on space may clear a web view's storage ---- */
var COPY = {path:"klaar-progress.json", directory:"DATA", encoding:"utf8"};
function keepCopy(){ var s = localStorage.getItem(STATE); if (s) quiet(call("Filesystem", "writeFile", {path:COPY.path, directory:COPY.directory, encoding:COPY.encoding, data:s})); }
var had = !!localStorage.getItem(STATE);   /* looked at before the app starts, which writes an empty one */
function restoreCopy(){
  if (had || sessionStorage.getItem("klaarWiped")) return;
  call("Filesystem", "readFile", COPY).then(function(r){
    var s = JSON.parse(r.data); if (!s || !s.t || (get(STATE) || {}).onboarded) return;
    localStorage.setItem(STATE, r.data); location.reload();
  }).catch(function(){});
}

/* ---- what the app tells us (native() in js/app.js) ---- */
var timer = null;
function settle(){ clearTimeout(timer); timer = setTimeout(function(){ if (!window.KLAAR) return; widget(); applyReminders(); keepCopy(); }, 600); }
window.KLAAR_NATIVE = {
  platform: platform,
  reminders: reminders,
  back: function(){ return !!back(); },
  on: function(what, d){
    if (what === "save") settle();
    else if (what === "answer") buzz(d.ok);
    else if (what === "unit"){ if (d.lesson && !remind().asked && !remind().on) setTimeout(askSheet, 1200); }
    else if (what === "mock") onMock(d);
    else if (what === "mockend"){ forgetExam(); endMock(); }
    else if (what === "view"){ view = d === "glossary" || d === "profile" ? "" : d; tabs(); }
    else if (what === "profile") profileReminders(d);
    else if (what === "wipe"){
      sessionStorage.setItem("klaarWiped", "1"); clearTimeout(timer);
      forgetExam(); shared.forEach(dropShared);
      quiet(call("LocalNotifications", "cancel", {notifications:allIds()})); quiet(call("LocalNotifications", "removeAllDeliveredNotifications")); quiet(call("Filesystem", "deleteFile", {path:COPY.path, directory:COPY.directory})); quiet(call("KlaarNative", "clear"));
    }
  }
};

/* ---- going back: one order for the Android back button and the iPhone edge swipe (which calls KLAAR_NATIVE.back) ---- */
function back(){ return closePage() || (window.KLAAR && KLAAR.back()); }
listen("App", "backButton", function(){ if (!back()) quiet(call("App", "minimizeApp")); });

/* ---- opening the app at a place: shortcuts, widgets, reminders ---- */
var PLACES = {practice:"practice", mock:"mock", today:"home", home:"home", learn:"learn", exams:"exams"}, waiting = null, ready = false;
function go(place){
  if (!Object.prototype.hasOwnProperty.call(PLACES, place)) return;
  if (!ready){ waiting = place; return; }
  closePage();
  if (mock && (place === "mock" || place === "exams")){ KLAAR.closeSheet(); if (view !== "exams") $('.tab[data-view="exams"]').click(); return; }   /* the exam that is running, not a new one */
  KLAAR.start(PLACES[place]);
}
function goUrl(u){ var m = /^([a-z]+):\/\/([a-z]+)\/?$/.exec(String(u || "")); if (m && m[1] === CFG.scheme) go(m[2]); }
listen("App", "appUrlOpen", function(e){ goUrl(e && e.url); });
listen("KlaarNative", "route", function(e){ go(e && e.place); });
listen("KlaarNative", "tab", function(e){ var b = $('.tab[data-view="' + String((e && e.id) || "").replace(/[^a-z]/g, "") + '"]'); if (b) b.click(); lastTabs = ""; tabs(); });
listen("LocalNotifications", "localNotificationActionPerformed", function(e){ go(((e && e.notification && e.notification.extra) || {}).go); });

/* ---- text size from the phone's settings (iPhone; Android does this itself) ---- */
function textSize(e){ var s = Math.min(1.6, Math.max(0.85, +(e && e.scale) || 1)); root.style.webkitTextSizeAdjust = Math.round(s * 100) + "%"; root.classList.toggle("big-text", s > 1.25); }
listen("KlaarNative", "textScale", textSize);

/* ---- start ---- */
window.addEventListener("load", function(){
  ready = true;
  var exam = resumeExam();
  if (exam !== "on") quiet(call("KlaarNative", "mockEnd"));   /* a timer left over from an app that was closed during a mock. Going on starts a new one, which ends the old one */
  if (ios) call("KlaarNative", "textScale").then(textSize, function(){});
  if (android) quiet(call("LocalNotifications", "createChannel", {id:"reminders", name:"Reminders", description:"Your daily reminder and the ones around your exam", importance:3}));
  new MutationObserver(tabs).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:["class"]});
  tabs(); restoreCopy(); sweepShared(); settle();
  if (waiting){ var w = waiting; waiting = null; if (exam !== "late") go(w); }   /* a result that was never seen comes first */
});
/* An app can stay open for days. Today is drawn again when someone comes back, and when a new day starts while it is open. */
var drawn = dayKey(new Date());
function newDay(back){
  var d = dayKey(new Date());
  if (!window.KLAAR || document.hidden || (d === drawn && !(back && view === "home"))) return;
  if (d !== drawn) settle();
  if (KLAAR.freshDay()) drawn = d;
}
setInterval(function(){ newDay(false); }, 20000);
document.addEventListener("visibilitychange", function(){ if (!document.hidden){ shown = null; settle(); newDay(true); } });
})();
