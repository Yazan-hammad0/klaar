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
  ["no usage counts in this app", /function off\(\)\{.*\}\n/, "function off(){ return true; }   /* the store app counts nothing */\n"],
  ["no switch for counts", /ready: function\(\)\{ return !!SITE; \}/, "ready: function(){ return false; }"],
  ["counts stay off", /on: function\(\)\{ return !!SITE && !off\(\); \}/, "on: function(){ return false; }"]
]);
write("js/i18n-data.js", "/* English only */\nwindow.I18N_DATA = {rows:[], pats:[], parts:[]};\n");
write("news.json", '{"items":[]}\n');                        /* no news from outside: nothing is fetched from the internet */
for (const p of ["privacy", "terms"]) edit(p + "/index.html", [
  ["web page tags", /^<(meta (property="og:|name="twitter:)|link rel="(canonical|icon)").*\n/gm, ""],
  ["website header", /<header>[\s\S]*?<\/header>\n?/, ""],
  ["website footer", /<footer[\s\S]*?<\/footer>\n?/, "", true]
]);

/* the apps have their own policy text: the website's one is about the website (counts you can switch on, a browser, a web host) */
edit("privacy/index.html", [["the policy of the apps", /<main[\s\S]*<\/main>/, () => fs.readFileSync(path.join(here, "web/privacy.html"), "utf8").trim()]]);
/* nothing is sold in the apps, so no terms for a plan that does not exist */
edit("terms/index.html", [
  ["paid plan", /  <div class="card">\n    <h2>Paid plan<\/h2>[\s\S]*?\n  <\/div>\n\n/, ""],
  ["paid plan under Changes", "We may change these terms, for example when the paid plan starts.", "We may change these terms."]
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
  for (const bad of [/coming soon/i, /paid plan/i, /anonymous (stats|counts)/i, /CBR mock exam/i, /person who told you about/i, /on your home screen, open it there/i]) {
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
