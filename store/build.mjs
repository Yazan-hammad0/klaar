#!/usr/bin/env node
/* Builds store/www: the web app's own files plus the store layer in store/web.

     node build.mjs                 build from this repo
     node build.mjs --web ../other  build from another copy of the web files (a new look)
     node build.mjs --release       the same, but stop on anything that must not reach a store

   The web files stay the single source. Nothing here is edited by hand afterwards: a new look or new questions
   flow in by running this again. Every change made to a web file is listed below. If a web file changed so much
   that a rule no longer finds its place, the build stops and says which one. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { BANNED, drivingOnly } from "./driving.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const release = args.includes("--release");
const at = args.indexOf("--web");
const web = at >= 0 ? path.resolve(args[at + 1]) : path.dirname(here);
const out = path.join(here, "www");
const app = JSON.parse(fs.readFileSync(path.join(here, "app.json"), "utf8"));
const problems = [];
const stop = m => { console.error("store/build.mjs: " + m); process.exit(1); };

/* ---- what goes in ---- */
const COPY = ["index.html", "css", "js", "fonts", "icons", "privacy/index.html", "terms/index.html"];
const MAYBE = ["look", "img", "audio"];                       /* folders a new look may bring */
const NEVER = [/(^|\/)sw\.js$/, /manifest\.webmanifest$/, /icons\/og\.png$/, /icons\/icon-(192|512|maskable-512)\.png$/, /\.md$/, /\.DS_Store$/];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
function copy(rel) {
  const from = path.join(web, rel);
  if (fs.statSync(from).isDirectory()) { for (const f of fs.readdirSync(from)) copy(path.posix.join(rel, f)); return; }
  if (NEVER.some(r => r.test(rel))) return;
  const to = path.join(out, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}
for (const f of COPY) { if (!fs.existsSync(path.join(web, f))) stop("missing web file " + f); copy(f); }
for (const f of MAYBE) if (fs.existsSync(path.join(web, f))) copy(f);

/* ---- small, checked edits ---- */
const read = f => fs.readFileSync(path.join(out, f), "utf8");
const write = (f, s) => fs.writeFileSync(path.join(out, f), s);
function edit(f, rules) {
  let s = read(f);
  for (const [what, find, put, optional] of rules) {
    const next = s.replace(find, put);
    if (next === s) { if (optional) { console.warn("note: " + f + ": nothing to do for: " + what); continue; } stop(f + ": cannot find the place for: " + what); }
    s = next;
  }
  write(f, s);
}
/* cut the parts marked  web-only:start ... web-only:end  */
const webOnly = /[ \t]*\/\* web-only:start[\s\S]*?web-only:end \*\/\n?/g;

edit("index.html", [
  ["web page tags in the head", /^<(meta (property="og:|name="twitter:|name="apple-mobile|name="mobile-web|name="description")|link rel="(canonical|manifest|apple-touch-icon)").*\n/gm, ""],
  ["page icon", "icons/icon-192.png", "icons/icon-180.png"],
  ["content rules: only our own files, and two hosts the person can choose to use", /default-src 'self'; script-src 'self';/, "default-src 'self'; script-src 'self'; frame-src 'none';"],
  ["store style sheet", /(<link rel="stylesheet" href="css\/app\.css">\n)/, '$1<link rel="stylesheet" href="native/native.css">\n'],
  ["store script before every other script", /(<script src=)/, '<script src="native/config.js"></script>\n<script src="native/native.js"></script>\n$1'],
  ["languages: this app is English only", /^<script src="js\/i18n(-data)?\.js"><\/script>\n/gm, ""],
  ["switch to inburgering (not in this app)", /^.*id="mode-sw".*\n/m, "", true],
  ["its tip", /^<div class="ms-(tip|wipe)".*\n/gm, "", true]
]);
edit("js/shell.js", [["update card, service worker and install banner", webOnly, ""]]);
edit("js/onboard.js", [["install page", webOnly, ""]]);
edit("js/app.js", [
  ["share link", "location.origin + location.pathname.replace(/index\\.html$/, \"\")", "KLAAR_STORE.shareUrl"],
  ["share text", "The link shows how to install it.", "Send a friend the link."],
  ["Exams: a title that does not sound like the exam body's own tests", ">CBR mock exams<", ">Mock exams<"],
  ["name of the subject, without the exam body", /(var HOME_SUB = \{drive: )"Driving theory \(CBR\)"/, '$1"Driving theory"'],
  ["Confusing: no usage counts in this app", "It sends the name of this screen and your reason, also when you have anonymous counts switched off. Nothing about you.", "It sends the name of this screen and your reason. Not your name, and nothing you typed."],
  ["Confusing: a line for an app from a store", "Want to say more? Write a note and send it to the person who told you about Klaar.", "Need an explanation now? Write a note and ask a friend or your driving instructor."],
  ["name of the page that privacy and terms open in", '["install", "Install page"]', '["legal", "Privacy or terms"]']
]);
edit("js/app.js", [
  ["switch for counts: there are none in this app", /^  if \(window\.KLAAR_STATS && KLAAR_STATS\.ready\(\)\) html \+= .*Anonymous stats.*\n/m, ""],
  ["its button", /^  var stb = \$\('\[data-act="stats"\]', v\);.*\n/m, ""]
]);
edit("js/setup.js", [["question about counts", /^  return window\.KLAAR_STATS && KLAAR_STATS\.ready\(\) .*anonymous counts.*\n/m, '  return "";\n']]);
edit("js/app.js", [
  /* a running exam: app.js keeps it in memory, native.js keeps it on the phone and brings it back */
  ["exam: what native.js needs", "window.KLAAR = {back:goBack,", 'window.KLAAR = {exam:{now:function(){ return run && !run.done ? run : null; }, question:function(id){ return INDEX[id]; }, mode:function(id){ return modes("drive").filter(function(m){ return m.id === id; })[0]; },\n  go:function(r, late){ stopTimer(); run = r; if (late) return finishExam(true); tick = setInterval(updTimer, 1000); renderRun(); }}, back:goBack,'],
  ["exam: stops at Start from scratch", "function resetProgress(){ ", 'function dropRun(){ stopTimer(); run = null; native("mockend"); }\nfunction resetProgress(){ dropRun(); '],
  ["exam: stops at a new setup from zero", "  if (fresh){ var keep", "  if (fresh){ dropRun(); var keep"],
  ["exam: stops when the progress is replaced", "replace:function(raw){ S = ", "replace:function(raw){ dropRun(); S = "],
  ["shortcuts: also for someone who can exchange a licence", '  if (swapFirst()){ setView("home"); return true; }\n  if (what === "mock")', '  if (what === "mock")'],
  ["ten questions: someone who can exchange a licence can drive, so no lesson has to come first", "(!teachFirst() || !topicLesson(t, q.topic) || dn[", "(canSwap() || !teachFirst() || !topicLesson(t, q.topic) || dn["],
  ["exam: a new setup in the middle goes back to the exam, or to its result", '  cur = null; save(); view = "home"; renderAll(); setView("home");\n}', '  cur = null; save();\n  if (run || view === "exams"){ if (view !== "exams") setView("exams"); return; }\n  view = "home"; renderAll(); setView("home");\n}'],
  ["exam: when time runs out on another screen, the result is shown, not lost", "function finishExam(timedOut){\n", 'function finishExam(timedOut){\n  if (run && view !== "exams") setView("exams");   /* before the result is drawn: opening Exams without a running exam draws the list */\n'],
  ["exam: the result does not take the cursor out of a form", 'if (sc){ sc.setAttribute("tabindex", "-1"); sc.focus(', 'if (sc && !$("#setup") && !$("#ov")){ sc.setAttribute("tabindex", "-1"); sc.focus('],
  ["sheets: above the setup", '\'<div class="overlay" id="ov" role="dialog"', '\'<div class="overlay\' + ($("#setup") ? " front" : "") + \'" id="ov" role="dialog"'],
  ["progress from an account: widgets and reminders follow at once", "Object.assign(tr, m.t[t]); });\n  lsSet(LS, S);\n", 'Object.assign(tr, m.t[t]); });\n  lsSet(LS, S); native("save");\n'],
  ["exam date: only a real date is kept when progress is read", "  if (!isMap(s.prof)) delete s.prof;\n", "  if (!isMap(s.prof)) delete s.prof; else cleanExam(s.prof);\n"],
  ["exam date: the check", "function mergeState(raw){\n", `/* a date that is not a date would leave Today empty */
function realDate(x){ if (typeof x !== "string" || !/^\\d{4}-\\d\\d-\\d\\d$/.test(x)) return false; var p = x.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]); return d.getMonth() === +p[1] - 1 && d.getDate() === +p[2]; }
function cleanExam(p){
  if (!isMap(p.exam)){ delete p.exam; return; }
  Object.keys(p.exam).forEach(function(t){ var x = p.exam[t]; if (!isMap(x) || (x.when === "date" || x.date != null) && !realDate(x.date) || typeof x.when !== "string" && !realDate(x.date)) delete p.exam[t]; });
}
function mergeState(raw){
`],
  ["exam date on Today: not one that has passed", 'return toast("Pick a date first.");\n', 'return toast("Pick a date first.");\n    if (val < dayKey()) return toast("That date has passed. Pick today or a later date.");\n'],
  ["a new day: what native.js can redraw", "window.KLAAR = {exam:", `/* draws what depends on the day again, unless someone is in the middle of something. false: try again later */
function freshDay(){
  if ($("#ov") || $("#setup") || $("#onb")) return false;
  if (view === "home"){ var d = $("#plan-date", $("#v-home")); if (d && !d.hidden) return false; if (homeSub === "plan") renderLicencePlan(); else renderHome(); }
  else if (view === "learn") renderLearn();
  else if (view === "feed" && !lesson && !focus && !cur && !practiceMode) renderPicker();
  return true;
}
window.KLAAR = {freshDay:freshDay, exam:`],
  ["exam: leaving it without an answer ends it too (else the tab bar stays away)", "  if (!run || run.done || openCount() >= run.qs.length) return true;", "  if (!run || run.done) return true;\n  if (openCount() >= run.qs.length){ dropRun(); return true; }"],
  ["ten questions: a mix, not mistakes, from the first question on", 'practiseSet(t, "Ten questions", qs); focus.mix = true;', 'practiseSet(t, "Ten questions", qs, true);'],
  ["ten questions: how the set is marked", /function practiseSet\(t, name, qs\)\{([\s\S]*?)ids:\{\}, set:set\};/, "function practiseSet(t, name, qs, mix){$1ids:{}, set:set, mix:!!mix};"],
  ["report: say so when offline", "      if (window.KLAAR_STATS && KLAAR_STATS.report) KLAAR_STATS.report(rq,", '      if (navigator.onLine === false){ toast("You are offline, so it was not sent. Try again when you have internet."); return; }\n      if (window.KLAAR_STATS && KLAAR_STATS.report) KLAAR_STATS.report(rq,'],
  ["version: the app's own, no debug text", /^  var dg = \$\("#diag", v\);.*\n/m, '  $("#diag", v).textContent = "Version " + KLAAR_STORE.version;\n'],
  ["usage counts", /^ *if \((changed && )?window\.KLAAR_STATS\) KLAAR_STATS\.(lesson|answer|mock|view)\(.*\);\n/gm, ""],
  ["languages: names", 'window.I18N ? I18N.loc() : "en-GB"', '"en-GB"'],
  ["languages: lesson text", 'window.I18N && I18N.get() !== "en" ? esc(st.t) : mark(L.track, st.t)', "mark(L.track, st.t)"],
  ["languages: swipe", "rtl = window.I18N && I18N.rtl()", "rtl = false"],
  ["languages: tab", "window.I18N && I18N.rtl() ? -1 : 1", "1"],
  ["languages: choice in the profile", /^  if \(window\.I18N && Object[\s\S]*?^  \}\n/m, ""],
  ["languages: its buttons", /^  \$\$\("\[data-lang\]", v\).*\n/m, ""],
  ["languages: a change", /^(window\.)?addEventListener\("klaar-lang".*\n/m, ""]
]);
edit("js/setup.js", [
  ["languages: no first step", /window\.I18N && Object\.keys\(I18N\.langs\)\.length > 1 \? \["lang"\] : \[\]/, "[]"],
  ["languages: no screen", /^  lang:function\(\)\{[\s\S]*?^  \},\n/m, ""],
  ["usage counts: the answer", /^  var box = document\.getElementById\("su-stats"\).*\n/m, ""],
  ["usage counts: the question", /^function consent\(\)\{\n.*\n\}\n/m, ""],
  ["usage counts: where it stood", /^ +(\(last \? consent\(\) : ""\)|consent\(\)) \+\n/gm, ""],
  ["sign in first: the setup stays behind the form, so closing the form in any way leaves it there", /      try\{ sessionStorage\.setItem\("klaarSetupLater", "1"\); \}catch\(e\)\{\}\n      close\(\);\n      KLAAR_SYNC\.signInFirst\(.*\n/, "      KLAAR_SYNC.signInFirst(function(ok){ if (!ok) return; if (K.needsSetup()) open(false); else { close(); K.start(\"home\"); } });\n"],
  ["exam date: not one that has passed", 'okb.addEventListener("click", function(){ a[key] =', 'okb.addEventListener("click", function(){ var n = new Date(), pad = function(x){ return (x < 10 ? "0" : "") + x; };\n        if (d.value < n.getFullYear() + "-" + pad(n.getMonth() + 1) + "-" + pad(n.getDate())){ $("#su-date-err", el).textContent = "That date has passed. Pick today or a later date."; return; }\n        a[key] ='],
  ["exam date: where that is said", ">Continue</button></div>' +\n      (quick", ">Continue</button></div><p class=\"su-err\" id=\"su-date-err\" role=\"alert\"></p>' +\n      (quick"],
  ["exam date: today and tomorrow in words", '" exam: in " + Math.max(0, until) + " days"', '" exam: " + (until <= 0 ? "today" : until === 1 ? "tomorrow" : "in " + until + " days")'],
  ["name: where it is kept", "Only for this app. It stays on your phone.", "Only for this app. It stays on your phone, unless you make an account. Then it is saved in your account too."]
]);
edit("js/shell.js", [
  ["debug text", /^  window\.KLAAR_DIAG = .*\n/m, ""],
  ["news of the website", /, KLAAR_NEWS = "(?:[^"\\]|\\.)*"/, ""]
]);
/* parts that are switched off in the web app stay out of the package (store/driving.mjs) */
drivingOnly({ read, write, stop });
edit("js/sync.js", [
  ["signed in: no home screen app next to a website", " If Klaar is on your home screen, open it there and sign in.", ""],
  ["new password: the same", " If Klaar is on your home screen, open it there and sign in with the new password.", ""],
  ["links in account emails open the website, not a page inside the app", /location\.origin \+ location\.pathname/g, "KLAAR_STORE.accountUrl"]
]);
edit("js/stats.js", [
  ["reports a person sends themselves work from the app", /var LIVE = "[^"]*";/, 'var LIVE = "localhost";   /* the name of the page inside the app */'],
  ["comment about counts", /^\/\* Anonymous usage counts[\s\S]*?\*\/\n/, "/* Reports a person sends themselves (js/stats.js of the website, without its usage counts) */\n"],
  ["no switch for counts", /^function off\(\).*\n/m, ""],
  ["nothing is sent by itself", " || (off() && !asked)", " || !asked"],
  ["no usage counts", /^  ready: function[\s\S]*?(?=^  report: )/m, ""],
  ["no usage counts for lessons and exams", /,\n  lesson: function[\s\S]*?(?=\n\};)/, ""],
  ["no counts of errors and openings", /^\/\* a crash is counted[\s\S]*?(?=^\}\)\(\);)/m, ""]
]);
for (const f of ["js/i18n-data.js", "js/i18n.js"]) fs.rmSync(path.join(out, f), { force: true });   /* English only */
write("news.json", '{"items":[]}\n');                        /* no news from outside: nothing is fetched from the internet */
for (const p of ["privacy", "terms"]) edit(p + "/index.html", [
  ["web page tags", /^<(meta (property="og:|name="twitter:)|link rel="(canonical|icon)").*\n/gm, ""],
  ["website header", /<header>[\s\S]*?<\/header>\n?/, ""],
  ["website footer", /<footer[\s\S]*?<\/footer>\n?/, "", true]
]);

/* the apps have their own policy text: the website's one is about the website (counts you can switch on, a browser, a web host) */
edit("privacy/index.html", [["the policy of the apps", /<main[\s\S]*<\/main>/, () => fs.readFileSync(path.join(here, "web/privacy.html"), "utf8").replace(/<!--[\s\S]*?-->\s*/g, "").trim()]]);
/* nothing is sold in the apps, so no terms for a plan that does not exist */
edit("terms/index.html", [
  ["paid plan", /  <div class="card">\n    <h2>Paid plan<\/h2>[\s\S]*?\n  <\/div>\n\n/, ""],
  ["paid plan under Changes", "We may change these terms, for example when the paid plan starts.", "We may change these terms."],
  ["Changes: no notice in the app, because the app shows no news", " If a change matters to you, we tell you in the app before it applies. The date at the bottom shows the latest version.", " A new version comes with an update of the app. The date at the bottom shows when they last changed."],
  ["no link to the project page: a mistake", / For mistakes in a question you can also open an issue on <a [^>]*>the project page on GitHub<\/a>\./, " For a mistake in a question, tap <b>Report a problem with this question</b> under the answer."],
  ["no link to the project page: the code", "The source code is public on GitHub; that lets you read it, not reuse the content.", "The source code can be read online. That does not let you reuse the content."],
  ["date of these terms", "Last updated: 24 December 2026.", "Last updated: 25 December 2026."]
]);

/* ---- the store layer ---- */
fs.mkdirSync(path.join(out, "native"));
for (const f of ["native.js", "native.css"]) fs.copyFileSync(path.join(here, "web", f), path.join(out, "native", f));
const ver = (read("js/shell.js").match(/KLAAR_VERSION = "([^"]*)"/) || [])[1] || "";
write("native/config.js", "/* written by store/build.mjs from store/app.json */\nwindow.KLAAR_STORE = " +
  JSON.stringify({ version: app.version, web: ver, scheme: app.scheme, shareUrl: app.shareUrl, accountUrl: app.accountUrl }) + ";\n");
fs.writeFileSync(path.join(here, "ios/App/Klaar.xcconfig"), `// written by store/build.mjs from store/app.json
KLAAR_APP_ID = ${app.appId}
KLAAR_APP_GROUP = group.${app.appId}
KLAAR_NAME = ${app.name}
KLAAR_SCHEME = ${app.scheme}
MARKETING_VERSION = ${app.version}
CURRENT_PROJECT_VERSION = ${app.build}
`);

/* Capacitor reads the lowest iOS version from the Xcode project, which XcodeGen makes later (and which writes over this). */
const pbx = path.join(here, "ios/App/App.xcodeproj/project.pbxproj");
if (!fs.existsSync(pbx)) { fs.mkdirSync(path.dirname(pbx), { recursive: true }); fs.writeFileSync(pbx, "IPHONEOS_DEPLOYMENT_TARGET = 17.0;\n"); }

/* ---- check the result ---- */
const files = [];
(function walk(d) { for (const f of fs.readdirSync(path.join(out, d))) { const r = path.posix.join(d, f); fs.statSync(path.join(out, r)).isDirectory() ? walk(r) : files.push(r); } })("");
for (const m of read("index.html").matchAll(/(?:src|href)="([^"#]+)"/g))
  if (!fs.existsSync(path.join(out, m[1]))) problems.push("index.html needs " + m[1] + ", which is not in the app");
for (const f of files.filter(f => /\.(js|html)$/.test(f))) {
  const s = read(f);
  for (const bad of ["serviceWorker.register", "beforeinstallprompt", "klaarInstallHint", "web-only:", 'id="upd"', "Add to Home Screen"])
    if (s.includes(bad)) problems.push(f + " still has " + bad);
  if (/<script[^>]+src="https?:/.test(s) || /\bimport\(|\beval\(|new Function\(/.test(s)) problems.push(f + " can load or run outside code");
  for (const bad of [/coming soon/i, /paid plan/i, /anonymous (stats|counts)/i, /CBR mock exam/i, /person who told you about/i, /on your home screen, open it there/i, /google play|app store|on github|github\.com/i, /[\u0600-\u06FF]/, /KLAAR_DIAG|I18N\b/, /goatcounter\.com\/count[\s\S]*send\("(open|view|q|topic|lesson|mock|error)\//]) {
    const m = s.match(bad); if (m) problems.push(f + " still says: " + m[0]);
  }
  for (const [word, what] of BANNED) { const m = s.match(word); if (m) problems.push(f + " still has " + what + ": " + s.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, " ")); }
  if (f.endsWith(".js")) try { new vm.Script(s, { filename: f }); } catch (e) { problems.push(f + " does not parse: " + e.message + " " + String(e.stack).split("\n")[0]); }
}
const wait = [];
for (const p of ["privacy", "terms"]) { const n = (read(p + "/index.html").match(/class="ph"/g) || []).length; if (n) wait.push(p + " still has " + n + " blanks to fill in"); }
if (/^com\.example\./.test(app.appId)) wait.push("app.json still has the placeholder app ID " + app.appId);
if (wait.length) (release ? problems : { push: m => console.warn("before a store release: " + m) }).push(...(release ? wait : [wait.join("; ")]));
if (problems.length) stop("\n  " + problems.join("\n  "));
const size = files.reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0);
console.log(`store/www: ${files.length} files, ${(size / 1024).toFixed(0)} kB, web version ${ver}`);
