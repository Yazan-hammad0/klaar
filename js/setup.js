/* Step-by-step setup: one question per screen, big buttons, then your plan.
   New users get the short version (driven before, exam date, daily time, plan); the placement check is offered on the plan screen.
   Someone who has driven in another country is also asked where the licence is from and told whether it can usually be exchanged (js/exchange.js).
   The full version (name, driven before, check, time of day, style) opens from the profile, and once for users from before profile v2. */
(function(){
"use strict";
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
var ICON = '<img src="icons/icon-180.png" alt="">';
var K = null, a = {}, hist = [], el = null, existing = false, quick = false, fromProf = false, licDone = null;

function overlay(){
  var o = document.getElementById("setup");
  if (o) return o;
  o = document.createElement("div"); o.className = "onb setup"; o.id = "setup"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
  o.innerHTML = '<div class="onb-in"></div>'; document.body.appendChild(o); document.body.style.overflow = "hidden";
  return o;
}
function close(){ var o = document.getElementById("setup"); if (o) o.remove(); document.body.style.overflow = ""; }

/* ---- the steps, worked out from the answers so far ---- */
function steps(){
  if (licDone) return licence();   /* only the licence questions, from the licence plan page */
  var s = window.I18N && Object.keys(I18N.langs).length > 1 ? ["lang"] : [];
  /* a licence that can usually be exchanged needs no exam: no exam date, no plan. Today shows the exchange steps. */
  if (quick && has("drive") && !has("civic")) return s.concat("drive", licence(), swaps() ? [] : ["examDrive", "time", "mood", "plan"]);
  s.push("name");
  if (has("drive")) s = s.concat("drive", licence(), swaps() ? [] : ["examDrive", "placeDrive"]);
  if (has("civic")) s.push("examCivic", "placeCivic");
  if (has("civic") && a.civicSkipped) s.splice(s.indexOf("placeCivic") + 1, 0, "nl");
  s.push("time", "when", "style", "mood", "plan");
  return s;
}
function has(t){ return (a.goals || []).indexOf(t) >= 0; }
/* the licence can usually be exchanged, and the person has not chosen to practise for the exam anyway */
function swaps(){ var X = window.KLAAR_EXCHANGE; return !!X && a.drive === "abroad" && !!a.country && X.decide(a).can && !X.anyway(); }
/* driven in another country: where the licence is from, the questions that country needs, then the answer */
var ASK = {days:"licDays", extra:"licExtra"};
function licence(){
  var X = window.KLAAR_EXCHANGE;
  if (a.drive !== "abroad" || !X) return [];
  return a.country ? ["country"].concat(X.questions(a).map(function(q){ return ASK[q]; }), "licResult") : ["country"];
}
function go(id, back){
  if (!back && hist[hist.length - 1] !== id) hist.push(id);
  var list = steps(), i = list.indexOf(id), pct = Math.round((i + 1) / list.length * 100);
  el = overlay();
  var head = '<div class="su-top"><button class="su-back" aria-label="Back"' + (hist.length > 1 || licDone ? "" : " hidden") + '>&larr;</button><div class="su-bar"><i style="width:' + pct + '%"></i></div><span class="su-brand">' + ICON + '</span></div>';
  el.setAttribute("data-step", id);   /* "This is confusing" sends this name, never what is on the screen (it can hold a name or a country) */
  var r = SCREENS[id]();
  el.querySelector(".onb-in").innerHTML = head + '<div class="su-body' + (reduce ? "" : (back ? " su-in-back" : " su-in")) + '">' + r.html + '</div>';
  $(".su-back", el).addEventListener("click", function(){ hist.pop(); if (hist.length) go(hist[hist.length - 1], true); else { licDone = null; close(); } });
  if (r.wire) r.wire(el);
  /* coming from another phone or the old web address: sign in first, and skip setup if the account already has it */
  if (hist.length === 1 && !fromProf && window.KLAAR_SYNC && KLAAR_SYNC.on() && !KLAAR_SYNC.signedIn()){
    var hb = document.createElement("button"); hb.className = "onb-link su-have"; hb.textContent = "I already have an account";
    $(".su-body", el).appendChild(hb);
    /* the setup stays behind the sign-in form, so closing the form, or reloading with it open, leaves it there */
    hb.addEventListener("click", function(){
      KLAAR_SYNC.signInFirst(function(ok){ if (!ok) return; if (K.needsSetup()) open(false); else { close(); K.today(); } });
    });
  }
  el.scrollTop = 0;
}
function next(cur){ var list = steps(), i = list.indexOf(cur); go(i < 0 ? "plan" : list[i + 1]); }
/* a list of big options; tapping one saves it and moves on */
function choice(title, sub, opts, key, cur, multi){
  return {html:'<h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : "") + '<div class="su-opts">' + opts.map(function(o, i){
      var on = JSON.stringify(a[key]) === JSON.stringify(o[2]);
      return '<button class="su-opt" data-i="' + i + '" aria-pressed="' + on + '">' + '<span><b>' + o[0] + '</b>' + (o[1] ? '<small>' + o[1] + '</small>' : "") + '</span></button>'; }).join("") + '</div>',
    wire:function(el){ $$(".su-opt", el).forEach(function(b){ b.addEventListener("click", function(){
      var o = opts[+b.getAttribute("data-i")]; a[key] = o[2];
      $$(".su-opt", el).forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); });
      setTimeout(function(){ next(cur); }, reduce ? 0 : 180);
    }); }); }};
}
var EXAM = [["Within 4 weeks", "", "4w"], ["In 1 to 3 months", "", "3m"], ["Later than that", "", "later"], ["Not booked yet", "", "none"]];
function examScreen(t, cur){
  var key = t === "drive" ? "examDrive" : "examCivic", v = a[key] || {};
  return {html:'<h1>' + (t === "drive" ? "When is your driving theory exam?" : "When is your inburgering exam?") + '</h1><p class="sub">Your plan and daily pace follow from this. A guess is fine.</p><div class="su-opts">' +
      EXAM.map(function(o, i){ return '<button class="su-opt" data-i="' + i + '" aria-pressed="' + (v.when === o[2]) + '"><span><b>' + o[0] + '</b></span></button>'; }).join("") +
      '</div><div class="su-date"><label for="su-date">I know the date</label><input type="date" class="inp" id="su-date" value="' + esc(v.date || "") + '"><p class="su-err" id="su-date-err" role="alert"></p><button class="btn" id="su-date-ok"' + (v.date ? "" : " disabled") + '>Continue</button></div>' +
      (quick && t === "drive" ? '<button class="onb-link su-new" id="su-new">New to Dutch driving exams? See the steps first</button>' : ""),
    wire:function(el){
      var nw = $("#su-new", el); if (nw) nw.addEventListener("click", function(){ go("about"); });
      $$(".su-opt", el).forEach(function(b){ b.addEventListener("click", function(){ a[key] = {when:EXAM[+b.getAttribute("data-i")][2]}; $$(".su-opt", el).forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); }); setTimeout(function(){ next(cur); }, reduce ? 0 : 180); }); });
      var d = $("#su-date", el), okb = $("#su-date-ok", el), err = $("#su-date-err", el);
      d.addEventListener("input", function(){ err.textContent = ""; okb.disabled = !/^\d{4}-\d{2}-\d{2}$/.test(d.value); });
      okb.addEventListener("click", function(){
        if (d.value < K.dayKey()){ err.textContent = "That date has passed. Pick today or a later date."; return; }
        a[key] = {when:"date", date:d.value}; next(cur); });
    }};
}

/* ---- placement check ---- */
function placeIntro(t, cur){
  var drive = t === "drive";
  return {html:'<h1>' + (drive ? "Quick check: what do you already know?" : "Quick check: how is your Dutch?") + '</h1><p class="sub">' +
      (drive ? "Up to 8 questions, about 2 minutes. Lessons on what you already know are skipped." : "Up to 8 short questions, getting harder. It stops as soon as it knows your level.") + '</p>' +
      '<div class="su-note">' + (drive ? "Not sure? Pick your best guess. Guessing is fine here." : "Not sure? Pick your best guess. Getting it wrong just means we start lower.") + '</div>' +
      '<div class="su-foot"><button class="btn su-main" id="su-go">Start the check</button><button class="onb-link" id="su-skip">Skip</button></div>',
    wire:function(el){
      $("#su-go", el).addEventListener("click", function(){ runPlacement(t, cur); });
      $("#su-skip", el).addEventListener("click", function(){ if (!drive) a.civicSkipped = true; a["place_" + t] = null; next(cur); });
    }};
}
function runPlacement(t, cur){
  var pool = K.placementPool(t), qs = [], res = [], i = 0;
  if (t === "drive") qs = pool; else { a.rungs = pool; qs = pool.length ? pool[0].qs.slice() : []; }
  var rung = 0;
  function finish(){
    if (t === "drive"){
      var known = res.filter(function(r){ return r.ok; }).map(function(r){ return r.topic; });
      a.place_drive = {res:res, known:known, score:known.length, n:res.length};
    } else {
      var passed = -1;
      a.rungs.forEach(function(r, k){ var rr = res.filter(function(x){ return x.rung === r.rung; }); if (rr.length === r.qs.length && rr.length && rr.every(function(x){ return x.ok; }) && passed === k - 1) passed = k; });
      var lvl = ["a1", "a2", "b1", "b2"][passed] || "";
      a.nl = {"": "none", a1:"a1", a2:"a2", b1:"b1", b2:"b1"}[lvl];
      a.civicLevel = lvl === "b2" ? 3 : (lvl === "b1" ? 2 : 0);
      a.place_civic = {res:res, level:lvl};
      a.civicSkipped = false;
    }
    showResult(t, cur);
  }
  function ask(){
    if (i >= qs.length){
      if (t === "civic" && rung < a.rungs.length - 1){
        var rr = res.filter(function(x){ return x.rung === a.rungs[rung].rung; });
        if (rr.length && rr.every(function(x){ return x.ok; })){ rung++; qs = qs.concat(a.rungs[rung].qs); return ask(); }
      }
      return finish();
    }
    if (t === "drive" && res.length === 4 && res.filter(function(r){ return r.ok; }).length <= 1) return finish();   /* clearly new: stop early */
    var q = qs[i], order = q.o.map(function(_, k){ return k; }).sort(function(){ return Math.random() - .5; });
    el = overlay();
    el.setAttribute("data-step", "check");
    var total = t === "drive" ? qs.length : 8;
    el.querySelector(".onb-in").innerHTML = '<div class="su-top"><span></span><div class="su-bar"><i style="width:' + Math.round(res.length / total * 100) + '%"></i></div><span class="su-count tabular">' + (res.length + 1) + '</span></div>' +
      '<div class="su-body' + (reduce ? "" : " su-in") + '"><p class="su-kicker">' + (t === "drive" ? "Quick check" : "Dutch check") + '</p>' +
      (q.sign && window.DRIVE && DRIVE.signSvg ? '<div class="visual" role="img" aria-label="Picture for this question">' + DRIVE.signSvg(q.sign).replace("<svg ", '<svg aria-hidden="true" ') + '</div>' : "") +
      (q.p ? '<div class="passage" translate="no">' + esc(q.p) + '</div>' : "") +
      '<p class="qtext" translate="no">' + esc(q.q) + '</p><div class="opts">' + order.map(function(k, n){ return '<button class="opt" data-o="' + k + '"><span class="k">' + String.fromCharCode(65 + n) + '</span><span translate="no">' + esc(q.o[k]) + '</span></button>'; }).join("") + '</div>' +
      '<button class="onb-link su-idk" id="su-idk">I don\'t know</button></div>';
    var picked = false;
    function pick(k){
      if (picked) return;   /* a double tap counts once */
      picked = true; $("#su-idk", el).disabled = true;
      var ok = k === q.c;
      res.push({id:q.id, ok:ok, topic:q.topic, rung:rung < (a.rungs || []).length ? a.rungs[rung].rung : null});
      $$(".opt", el).forEach(function(b){ b.disabled = true; var o = +b.getAttribute("data-o"); if (o === q.c) b.classList.add("right"); else if (o === k) b.classList.add("wrong"); });
      i++; setTimeout(ask, reduce ? 150 : 650);
    }
    $$(".opt", el).forEach(function(b){ b.addEventListener("click", function(){ pick(+b.getAttribute("data-o")); }); });
    $("#su-idk", el).addEventListener("click", function(){ pick(-1); });
  }
  ask();
}
var LEVEL_TXT = {"": "Starting from zero", a1:"Around A1: you know everyday words", a2:"Around A2: the level of the inburgering exam", b1:"Around B1: past the exam level", b2:"Around B2: you read Dutch well"};
function showResult(t, cur){
  var html;
  if (t === "drive"){
    var r = a.place_drive;
    html = '<h1>' + r.score + ' of ' + r.n + ' right</h1><p class="sub">' + (r.known.length ? "You already know these topics, so their lessons are skipped. You can still open them on Home:" : "No problem. Every topic starts with a short animated lesson, so you learn it before you're asked.") + '</p>' +
      (r.known.length ? '<div class="su-tags">' + r.known.map(function(k){ return '<span class="su-tag">' + esc(k) + '</span>'; }).join("") + '</div>' : "");
  } else {
    var lvl = a.place_civic.level;
    html = '<h1>' + esc(LEVEL_TXT[lvl]) + '</h1><p class="sub">' + (lvl === "" || lvl === "a1" ? "We start with how the Netherlands works, in English, and bring in Dutch step by step." : (lvl === "a2" ? "You're near exam level. Practice covers KNM, reading, listening and writing, like the real exam." : "You're past the exam level, so harder Dutch reading is open from the start.")) + '</p>';
  }
  el = overlay(); el.setAttribute("data-step", "check-result");
  el.querySelector(".onb-in").innerHTML = '<div class="su-top"><span></span><div class="su-bar"><i style="width:100%"></i></div><span class="su-brand">' + ICON + '</span></div><div class="su-body' + (reduce ? "" : " su-in") + '">' + html + '<div class="su-foot"><button class="btn su-main" id="su-next">Continue</button></div></div>';
  $("#su-next", el).addEventListener("click", function(){ next(cur); });
}

function consent(){
  return window.KLAAR_STATS && KLAAR_STATS.ready() && !KLAAR_STATS.chosen() ? '<label class="su-consent"><input type="checkbox" id="su-stats"><span>Help improve Klaar: share anonymous counts, like which questions people get wrong. No name, no email, no cookies. <a href="privacy/" target="_blank" rel="noopener">Privacy</a></span></label>' : "";
}
/* ---- the plan ---- */
function planLines(){
  var L = [], goal = a.goal || 30;
  ["drive", "civic"].forEach(function(t){
    if (!has(t)) return;
    var left = Math.max(0, K.poolSize(t) - K.seenCount(t)), days = Math.max(1, Math.ceil(left / goal)), ex = a[t === "drive" ? "examDrive" : "examCivic"] || {};
    var label = t === "drive" ? "Driving" : "Inburgering";
    L.push(label + ": " + days + " days to see every question, then mock exams.");
    var until = null;
    if (ex.when === "date" && ex.date){ var p = ex.date.split("-"); until = Math.ceil((new Date(+p[0], +p[1] - 1, +p[2]) - new Date()) / 86400000); L.push(label + " exam: in " + Math.max(0, until) + " days"); }
    else { var said = {"4w":"within 4 weeks", "3m":"in 1 to 3 months", later:"later than that", none:"not booked yet"}[ex.when]; if (said) L.push(label + " exam: " + said); }
    if (ex.when === "4w") until = 28;
    if (until != null && days + 7 > until) L.push(goal < 50 ? "That's tight. Going up to " + (goal === 15 ? 30 : 50) + " a day gives you a week of mock exams before the real one." : "That's tight. Do a full mock exam every day in the last week.");
  });
  L.push(a.style === "test" ? "Questions only: you learn from the explanation after each answer." : "Lessons first: each new topic starts with a short animated lesson, then questions on it. Mock exams are always the real test.");
  return L;
}

/* The road to a licence for someone new here, checked on cbr.nl and rdw.nl on 23 Dec 2026. Also shown on the licence plan page. */
function src(u, label){ return '<a href="' + u + '" target="_blank" rel="noopener">' + label + '</a>'; }
function stepsGuide(){
  var CBR = "https://www.cbr.nl/nl/", RDW = "https://www.rdw.nl/en/driving-licence/foreign-driving-licence/";
  var L = [
    ["Pick a driving school", "Ask if they teach in English.", src(CBR + "rijbewijs-halen/auto/je-autorijbewijs-halen/stappenplan", "The CBR's steps (Dutch)")],
    ["Send in your health declaration", "A form about your health, the Gezondheidsverklaring. Do it when you start lessons, so it does not hold you up later.", src(CBR + "rijbewijs-halen/auto/gezondheidsverklaring-autorijbewijs", "Health declaration")],
    ["Pass the theory exam", "On a computer: 50 questions, 30 minutes, 44 right to pass. You can take it from age 16. Book it in Mijn CBR with your DigiD and choose the English exam (Theorie-examen Engels auto). A pass is valid for 1.5 years.", src(CBR + "rijbewijs-halen/auto/theorie-examen-auto/je-theorie-examen-auto-aanvragen", "Booking") + src(CBR + "veelgestelde-vragen/kan-ik-het-theorie-examen-in-een-andere-taal-doen", "English exam") + src(CBR + "veelgestelde-vragen/hoe-lang-is-het-positieve-resultaat-van-mijn-theorie-examen-geldig", "How long a pass lasts")],
    ["Take lessons, then the practical exam", "You drive with an examiner. Your driving school books it. You can take it from age 17, and drive on your own from 18.", src(CBR + "rijbewijs-halen/auto/praktijkexamen-auto", "Practical exam") + src(CBR + "rijbewijs-halen/auto/je-autorijbewijs-halen/stappenplan-rijden-voor-je-18e", "Ages")],
    ["Get your licence", "After you pass, apply for it at your town hall (gemeente).", src(CBR + "rijbewijs-halen/auto/rijbewijs-aanvragen", "Applying")]
  ];
  return '<ol class="guide">' + L.map(function(x){ return '<li><b>' + x[0] + '</b><p>' + x[1] + '</p><div class="guide-src">' + x[2] + '</div></li>'; }).join("") + '</ol>' +
    '<p class="guide-note"><b>Already have a licence from another country?</b> You may not need all of this. From outside the EU or EFTA you can usually drive on it for 185 days after you move here, and some licences can be exchanged.</p>' +
    '<div class="guide-src">' + src(RDW + "driving-with-a-foreign-driving-licence", "Driving on a foreign licence (rdw.nl)") + src(RDW + "exchanging-a-foreign-driving-licence", "Exchanging it (rdw.nl)") + '</div>';
}
window.KLAAR_STEPS = stepsGuide;

var SCREENS = {
  about:function(){
    return {html:'<h1>How you get a Dutch car licence</h1><p class="sub">The CBR runs the exams. There are two: theory and practical. Klaar is a practice app for the theory exam and is not part of the CBR.</p>' + stepsGuide() +
        '<div class="su-foot"><button class="btn su-main" id="su-next">Back to the questions</button></div>',
      wire:function(el){ $("#su-next", el).addEventListener("click", function(){ hist.pop(); go(hist[hist.length - 1], true); }); }};
  },
  lang:function(){
    var ls = window.I18N ? I18N.langs : {en:{label:"English"}}, cur = window.I18N ? I18N.get() : "en";
    return {html:(existing ? '<p class="su-kicker">New setup</p>' : "") + '<h1 translate="no">Language · اللغة</h1><p class="sub" translate="no">English · العربية</p><div class="su-opts">' +
        Object.keys(ls).map(function(l){ return '<button class="su-opt" data-l="' + l + '" lang="' + l + '" translate="no" aria-pressed="' + (cur === l) + '"><span><b>' + ls[l].label + '</b></span></button>'; }).join("") + '</div>' + (existing ? '<div class="su-foot"><button class="onb-link" id="su-later">Later</button></div>' : ""),
      wire:function(el){ $$("[data-l]", el).forEach(function(b){ b.addEventListener("click", function(){ if (window.I18N) I18N.set(b.getAttribute("data-l")); setTimeout(function(){ next("lang"); }, reduce ? 0 : 180); }); });
        var lt = $("#su-later", el); if (lt) lt.addEventListener("click", function(){ try{ sessionStorage.setItem("klaarSetupLater", "1"); }catch(e){} close(); }); }};
  },
  name:function(){
    return {html:'<h1>' + (existing ? "Two minutes, and Klaar fits you better" : "Hi, I'm Klaar. What should I call you?") + '</h1>' + (existing ? '<p class="sub">Your progress stays. First, what should I call you?</p>' : '<p class="sub">Only for this app. It stays on your phone, unless you make an account. Then it is saved in your account too.</p>') +
        '<input class="inp su-name" id="su-name" maxlength="30" autocomplete="given-name" placeholder="Your name" aria-label="Your name" value="' + esc(a.name || "") + '">' +
        '<div class="su-foot"><button class="btn su-main" id="su-next">Continue</button><button class="onb-link" id="su-skip">Skip</button></div>',
      wire:function(el){
        var n = $("#su-name", el);
        function done(){ a.name = n.value.trim().slice(0, 30); next("name"); }
        $("#su-next", el).addEventListener("click", done);
        n.addEventListener("keydown", function(e){ if (e.key === "Enter") done(); });
        $("#su-skip", el).addEventListener("click", function(){ next("name"); });
      }};
  },
  goals:function(){ return choice((a.name ? "Nice to meet you, " + esc(a.name) + "." : "Let's set things up.") + " What are you working on first?", "One goal at a time. You can switch in your profile and your progress is kept.", [
    ["Driving licence", "The CBR theory exam, in English", ["drive"], "🚗"], ["Inburgering and Dutch", "KNM and A2, then beyond", ["civic"], "🇳🇱"]], "goals", "goals"); },
  drive:function(){
    /* the saved values ("new", "abroad", "lessons") are the ones older versions saved, so old answers stay picked */
    var s = choice("Have you driven before?", "This decides where we put the extra focus.", [
      ["Yes, in another country", "We check if you can swap your licence", "abroad"], ["I've had lessons here", "The full mix, like the CBR exam", "lessons"], ["Never", "Rules and signs first", "new"]], "drive", "drive");
    if (quick) s.html = '<p class="su-kicker">A few questions, then your plan</p>' + s.html;
    return s;
  },
  country:function(){
    var X = window.KLAAR_EXCHANGE;
    function on(c){ return ' aria-pressed="' + (a.country === c) + '" data-c="' + esc(c) + '"'; }
    return {html:'<h1>Where is your licence from?</h1><p class="sub">Your answer stays on this phone.</p>' +
        '<input class="inp su-name" type="search" id="su-cq" placeholder="Search countries" aria-label="Search countries" autocomplete="off" autocorrect="off">' +
        '<button class="su-opt su-nolic"' + on(X.NONE) + '><span><b>I don\'t have a licence</b></span></button>' +
        '<div class="su-countries">' + X.countries.map(function(c){ return '<button class="su-country" translate="no"' + on(c) + '>' + esc(c) + '</button>'; }).join("") + '</div>' +
        '<div class="su-nomatch" role="status" hidden><p class="sub">No country matches.</p><button class="btn ghost"' + on(X.UNLISTED) + '>' + X.UNLISTED + '</button></div>',
      wire:function(el){
        var q = $("#su-cq", el), rows = $$(".su-country", el);
        q.addEventListener("input", function(){
          var found = 0;
          rows.forEach(function(b){ var ok = X.matches(b.getAttribute("data-c"), q.value); b.hidden = !ok; if (ok) found++; });
          $(".su-nomatch", el).hidden = found > 0;
        });
        $$("[data-c]", el).forEach(function(b){ b.addEventListener("click", function(){
          var c = b.getAttribute("data-c");
          if (c !== a.country){ delete a.days; delete a.extra; }
          a.country = c; next("country");
        }); });
      }};
  },
  licDays:function(){
    return choice("Did you live in " + esc(window.KLAAR_EXCHANGE.from(a.country)) + " for at least 185 days in the year you got your licence?", "About six months. It does not have to be in one stretch.", [
      ["Yes", "", "yes"], ["No", "", "no"]], "days", "licDays");
  },
  licExtra:function(){
    return choice("Does one of these apply to you?", "Each can make it possible to swap a licence.", [
      ["I had a Dutch licence before", "One that was valid after 30 June 1985", "dutch"],
      ["I have the 30% ruling", "A tax benefit for people who came here to work", "ruling"],
      ["Someone I live with has the 30% ruling", "A family member in your household here", "family"],
      ["None of these", "", "no"]], "extra", "licExtra");
  },
  licResult:function(){
    var X = window.KLAAR_EXCHANGE, r = X.result(a), last = quick && swaps();   /* nothing left to ask: the steps go to Today */
    function p(x){ return '<p>' + esc(x) + '</p>'; }
    return {html:(r.can ? '<h1>You can usually exchange your licence</h1>' : '<h1>You need the Dutch exams.</h1><p class="su-lead">Let\'s start with what\'s different here.</p>') +
        '<p class="sub">' + esc(r.why) + '</p>' +
        (r.steps.length ? '<ol class="guide su-guide">' + r.steps.map(function(x){ return '<li>' + p(x) + '</li>'; }).join("") + '</ol>' : "") +
        (r.notes.length ? '<div class="su-note">' + r.notes.map(p).join("") + '</div>' : "") +
        (r.links.length ? '<div class="guide-src">' + r.links.map(function(l){ return src(l[0], l[1]); }).join("") + '</div>' : "") +
        '<p class="su-fine">Rules read on ' + X.checked + '. The RDW and your town hall decide.</p>' +
        (last ? consent() : "") +
        '<div class="su-foot"><button class="btn su-main' + (last ? " pop" : "") + '" id="su-next">' + (licDone ? "Back to your plan" : (last ? "Keep these steps on Today" : "Continue")) + '</button></div>',
      wire:function(el){ $("#su-next", el).addEventListener("click", function(){
        if (last) return finish();
        if (!licDone) return next("licResult");
        var done = licDone; X.save(a); licDone = null; close(); done();
      }); }};
  },
  examDrive:function(){ return examScreen("drive", "examDrive"); },
  placeDrive:function(){ return placeIntro("drive", "placeDrive"); },
  examCivic:function(){ return examScreen("civic", "examCivic"); },
  placeCivic:function(){ return placeIntro("civic", "placeCivic"); },
  nl:function(){ return choice("How's your Dutch right now?", "Pick what sounds most like you.", [
    ["I know almost no Dutch", "", "none"], ["I can say hello and read simple signs", "", "a1"], ["I can have a short, simple chat", "", "a2"], ["I follow most conversations", "", "b1"]], "nl", "nl"); },
  time:function(){ return choice("How much time do you have on most days?", "Small and daily beats long and rare.", [
    ["About 5 minutes", "15 questions", 15, "☕"], ["About 10 minutes", "30 questions", 30, "🚌"], ["20 minutes or more", "50 questions", 50, "🔥"]], "goal", "time"); },
  when:function(){ return choice("When do you usually have time?", "So your plan fits your day.", [
    ["Morning", "", "morning", "🌅"], ["During the day", "", "day", "☀️"], ["Evening", "", "evening", "🌙"], ["It changes", "", "varies", "🔀"]], "when", "when"); },
  style:function(){ return choice("How do you like to learn?", "", [
    ["Teach me first, then test me", "A short animated lesson, then questions", "learn", "🎬"], ["Test me straight away", "I learn from the answers", "test", "⚡"]], "style", "style"); },
  mood:function(){ return {html:'<h1>When do you want to drive?</h1><p class="sub">This is the street you learn in. You can change it on Today.</p>' + KLAAR_ROAD.moodHtml(), wire:function(el){
    var on = false; $$("[data-mood-pick]", el).forEach(function(b){ b.addEventListener("click", function(){ if (on) return; on = true; setTimeout(function(){ next("mood"); }, reduce ? 0 : 260); }); }); KLAAR_ROAD.wireMoods(el); }}; },
  plan:function(){
    var L = planLines();
    return {html:'<h1>' + (a.name ? "Your plan, " + esc(a.name) : "Your plan") + '</h1><ul class="su-plan">' + L.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join("") + '</ul><p class="sub">You can change all of this in your profile, top right.</p>' +
        consent() +
        '<div class="su-foot"><button class="btn su-main pop" id="su-start">Start</button>' + (quick && has("drive") && a.drive !== "new" && !a.place_drive ? '<button class="onb-link" id="su-check">Driven before? Take a 2-minute check and skip what you know</button>' : "") + '</div>',
      wire:function(el){ $("#su-start", el).addEventListener("click", finish);
        var ck = $("#su-check", el); if (ck) ck.addEventListener("click", function(){ runPlacement("drive", "placeDrive"); }); }};
  }
};

function finish(){
  var box = document.getElementById("su-stats"); if (box) KLAAR_STATS.set(box.checked);
  ["drive", "civic"].forEach(function(t){ var r = a["place_" + t]; if (r && r.res && r.res.length) K.placementSave(t, r.res); });
  var old = K.profile() || {};
  /* the country stays on this phone: it is not part of the profile, so it is never synced or backed up */
  if (window.KLAAR_EXCHANGE && a.drive){ if (a.drive !== "abroad") KLAAR_EXCHANGE.save(null); else if (a.country && (a.country !== KLAAR_EXCHANGE.saved() || a.days || a.extra)) KLAAR_EXCHANGE.save(a); }
  K.applyProfile({v:2, name:a.name || "", goals:a.goals, drive:a.drive || old.drive, nl:a.nl || old.nl, civicLevel:a.civicLevel || 0,
    exam:{drive:a.examDrive || null, civic:a.examCivic || null}, goal:a.goal || 30, when:a.when || "", style:a.style || "learn"}, false);
  try{ sessionStorage.removeItem("klaarSetupLater"); }catch(e){}
  close();
}
function open(fromProfile){
  if (!window.KLAAR) return;
  K = window.KLAAR; hist = []; fromProf = !!fromProfile; licDone = null;
  var old = K.profile() || {};
  existing = !fromProfile && K.hasProgress() > 0;
  quick = !fromProfile && !existing;
  a = {name:old.name || "", goals:[K.track()], drive:old.drive, nl:old.nl, goal:old.goal || K.goal() || 30, style:old.style || "learn", when:old.when,
       examDrive:(old.exam || {}).drive || null, examCivic:(old.exam || {}).civic || null};
  if (window.KLAAR_EXCHANGE) a.country = KLAAR_EXCHANGE.saved() || undefined;
  go(steps()[0]);
}
/* the licence questions on their own; done runs after the answer is saved */
function openLicence(done){
  if (!window.KLAAR || !window.KLAAR_EXCHANGE) return;
  K = window.KLAAR; hist = []; fromProf = true; quick = existing = false; licDone = done;
  a = {goals:["drive"], drive:"abroad", country:KLAAR_EXCHANGE.saved() || undefined};
  go("country");
}
window.KLAAR_SETUP = {
  open:open, licence:openLicence,
  needed:function(){ if (!window.KLAAR || !KLAAR.needsSetup()) return false; try{ if (sessionStorage.getItem("klaarSetupLater")) return false; }catch(e){} return true; }
};
})();
