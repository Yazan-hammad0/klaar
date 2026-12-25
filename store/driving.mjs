/* Leaves out what the web app keeps switched off: the inburgering goal, its exams, and question writing by an AI.
   Used by build.mjs on the copies in store/www. The web files themselves are not touched.

   Apple 2.5.19: "Don't include any hidden, dormant, or undocumented features in your app."

   What stays, on purpose: the key `civic` in saved progress (state.t.civic and the like). Someone's saved copy, backup file
   or account can hold it. Dropping it would delete their progress on the website at the next sync.

   A rule that finds nothing only gives a note, because a new look may have removed the place itself. What decides is the end:
   build.mjs stops if a word from BANNED is still in the package, if a name that was cut is still used, or if a file does not parse. */

export const BANNED = [
  [/inburger/i, "inburgering"], [/\bKNM\b/i, "KNM"], [/integration (exam|question)|"integration"|civic integration/i, "integration exams"],
  [/citizenship|\bnaturali[sz]ation/i, "citizenship"], [/\bA2 (Lezen|Luisteren|Schrijven|exam)|\b[BC][12] Lezen|a2-lezen|\bSpreken\b/i, "Dutch language exams"],
  [/\bDUO\b/, "DUO"], [/claude/i, "Claude"], [/\bsampling_disabled\b|questions written for you|fresh questions|Writing questions/i, "question writing by an AI"]
];

/* `X === "drive" ? A : B` where the whole condition is that one test: keep A. The other way round for "civic". */
function endOf(s, i, stops) {
  let depth = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'" || c === "`") { const q = c; for (i++; s[i] !== q; i++) if (s[i] === "\\") i++; continue; }
    if ("([{".includes(c)) { depth++; continue; }
    if (")]}".includes(c)) { if (!depth) return i; depth--; continue; }
    if (!depth && stops.includes(c)) return i;
    if (!depth && c === "?") { i = endOf(s, i + 1, ":"); }      /* a conditional inside: step over its own colon */
  }
  return -1;
}
export function fold(s) {
  const test = /(^|[(=,:?+\[{]|return)(\s*)(?:([\w.]+|other\(\)) === "(drive|civic)"|CIVIC_ON) \? /m;
  let from = 0;
  for (;;) {
    const m = test.exec(s.slice(from)); if (!m) return s;
    const start = from + m.index + m[1].length + m[2].length, a = from + m.index + m[0].length;
    const colon = endOf(s, a, ":"), end = endOf(s, colon + 1, ",;:");
    if (colon < 0 || end < 0) { from = a; continue; }
    const keep = m[4] === "drive" ? s.slice(a, colon) : s.slice(colon + 1, end);
    s = s.slice(0, start) + keep.trim() + s.slice(end);
    from = start;
  }
}

export function drivingOnly({ read, write, stop }) {
  const names = [];
  function change(file, rules) {
    let s = read(file);
    for (const [what, find, put] of rules) {
      const next = s.replace(find, put);
      if (next === s) console.warn("note: " + file + ": nothing to leave out for: " + what);
      s = next;
    }
    write(file, s);
  }
  /* a function or variable at the start of a line, up to its closing line */
  const drop = (...list) => list.map(n => {
    names.push(n);
    return [n, new RegExp("^(?:function " + n + "\\((?:.*\\}|[\\s\\S]*?^\\})|var " + n + " = (?:.*;|[\\s\\S]*?^[\\]}];))[ \\t]*(?:/\\*.*\\*/)?\\n", "m"), ""];
  });

  change("js/app.js", [
    /* question writing, and the storage that came with it */
    ...drop("aiAvailable", "initSample", "stems", "weakTopics", "promptFor", "validate", "generate", "maybeAutoGen", "refreshAiBits", "explain",
      "statePath", "genPath", "saveGen", "initCloud", "flush", "renderSync", "genSaving", "ai", "DRIVE_TOPICS"),
    ["its names", /^var SAMPLE = null, aiOff = false;\n/m, ""],
    ["its storage", /^var DB = null, UID = null.*\n/m, ""],
    ["saving to it", /^  if \(DB\)\{ dbDirty = true;.*\n/m, ""],
    ["starting it", /^renderSync\(\);\n/m, ""],
    ["starting it", /^initSample\(\);\ninitCloud\(\);\n/m, ""],
    ["written questions", /^\(function\(\)\{ var g = lsGet\(LSG\);.*\n/m, "reindex();\n"],
    ["written questions", '["drive", "civic"].forEach(function(t){ STATIC[t].concat(GEN[t]).forEach(function(q){ INDEX[q.id] = q; }); });', "STATIC.drive.forEach(function(q){ INDEX[q.id] = q; });"],
    ["written questions", "return STATIC[t].concat(GEN[t]);", "return STATIC[t];"],
    ["written questions", /^var GEN = .*\n/m, ""],
    ["written questions", 'var LS = "klaarStateV1", LSG = "klaarGenV1";', 'var LS = "klaarStateV1";'],
    ["writing more by itself", /^  if \(unseen\.length <= 8\) maybeAutoGen\(t\);\n/m, ""],
    ["asking for more", /^    if \(!tr\.aiOk && aiAvailable\(\)\) return null;\n/m, ""],
    ["the empty screen", ', busy = ai[t] === "busy";', ";"],
    ["the empty screen", /^    if \(busy\) html \+= [\s\S]*?^    else html \+= /m, "    html += "],
    ["its button", /^ *var g = \$\('\[data-act="gen"\]', v\);.*\n/gm, ""],
    ["its explanations", /^    if \(cur\.explain\) html2 \+= .*\n/m, ""],
    ["its explanations", / \+ \(aiAvailable\(\) && !cur\.explaining && !cur\.explain \? '<button[^']*'[^']*'<\/button>' : ""\)| \+ \(aiAvailable\(\) && [^;]*?: ""\)/, ""],
    ["its explanations", /^.*\[data-act="explain"\].*\n/gm, ""],
    ["its block on Today", /^  if \(!aiOff && SAMPLE\)\{[\s\S]*?^  \}\n/m, ""],

    /* the other goal */
    ["its Today screen", /^var civEdit = false;\n[\s\S]*?(?=^\/\* Today's one main action \*\/)/m, ""],
    ["its route", /^function wireCivic\(v\)\{\n[\s\S]*?(?=^\/\* -+ news:)/m, ""],
    ["advert for the other goal", /^  if \(false\) html \+= [\s\S]*?<\/div>';\n/m, ""],
    ["its button", /^  var og = \$\('\[data-act="other-goal"\]', v\);.*\n/m, ""],
    ["its questions", /^if \(CIVIC_ON\)\{\n[\s\S]*?^\}\n/m, ""],
    ["its questions", /^\(XB\.civic \|\| \[\]\)\.forEach[\s\S]*?^\}\);\n/m, ""],
    ["class for the page", 'classList.toggle("no-civic", !CIVIC_ON)', 'classList.add("no-civic")'],
    ["which goal is on", 'if (!CIVIC_ON || s.track !== "civic") s.track = "drive";', 's.track = "drive";'],
    ["goal buttons in the profile", /^  if \(CIVIC_ON\) html \+= .*\n/m, ""],
    ["goal buttons in the profile", /^  \$\$\("\[data-goal-t\]", v\).*\n/m, ""],
    ["goal from the setup", '(CIVIC_ON || p.goals[0] === "drive")', 'p.goals[0] === "drive"'],
    ...drop("CIVIC_ON", "CIVIC_LV", "SEC_LVL", "citizenDates", "civicHero", "civicUnlocked", "CIVIC_MODES", "PARTS", "SEC_PART", "TOPIC_PART", "partOf", "partName", "practisePart", "helpEN"),
    ["pairs with a second value", /^(var \w+ = \{drive: .*?), civic: .*\};$/gm, "$1};"],
    ["pairs with a second value", "EXTRA : {drive: [], civic: []}", "EXTRA : {drive: []}"],
    ["its icon", /,\n  civic: '<svg.*\n\};/, "\n};"],
    ["pictures", /^  if \(q\.icon && CIVIC\.topicIcon\).*\n/m, ""],
    ["English help", /^  if \(!run && helpEN\(q\).*\n/m, ""],
    ["level", /^    if \(!\(q\.track === "civic" && [^{]*\)\)\{ (.*) \}\n/m, "    $1\n"],
    ["fitting questions", /^  if \(q\.track === "civic"\)\{\n[\s\S]*?^  \}\n/m, ""],
    ["exam parts", '(focus.part ? q.track === "civic" && partOf(q) === focus.part : lessonKey(q.track, q.topic) === focus.topic)', "lessonKey(q.track, q.topic) === focus.topic"],
    ["weights", ' + ((q.lvl || 1) === cap && t === "civic" ? 1.5 : 0)', ""],
    ["exam part names", / \+ \(q\.sec && q\.sec !== "basics" && SEC_NAME.*?: ""\)/, ""],
    ...drop("SEC_NAME"),
    ["exam list", /^  \} else \{\n    html = '<h2 class="h2">Integration exams[\s\S]*?^  \}\n/m, "  }\n"],
    ["exam list", /^    if \(t === "civic" && i === 4\).*\n/m, ""],
    ["exam list", 'var open = t === "drive" || civicUnlocked(i);', "var open = true;"],
    ["exam order", /^  if \(m\.sec && m\.sec !== "knm"\).*\n/m, ""],
    ["exam order", /^  if \(m\.sec === "knm"\).*\n/m, ""],
    ["exam result", /^  if \(t === "civic" && ok && [\s\S]*?practice\."\); \}\n/m, ""],
    ["road", /^  else \{\n    var a2 = [\s\S]*?^  \}\n/m, ""],
    ["Today", 'if (t === "drive") html += driveHomeHtml(t, plan(t));\n  else html += civicHomeHtml(t, plan(t));', "html += driveHomeHtml(t, plan(t));"],
    ["Today", /^  if \(homeSub === "route" && S\.track === "civic"\).*\n/m, ""],
    ["Today", /^  if \(t === "civic"\) wireCivic\(v\);\n/m, ""],
    ["Practice", /^  if \(t === "civic"\)\{\n    html \+= '<h2 class="pk-h">One exam part[\s\S]*?^  \} else \{\n([\s\S]*?)^  \}\n/m, "$1"],
    ["Practice", /^  \$\$\("\[data-part\]", v\).*\n/m, ""],
    ["Learn", /^  if \(t === "civic"\)\{\n    var i = 0;[\s\S]*?^  \} else \{\n([\s\S]*?)^  \}\n/m, "$1"],
    ["switch between goals", /^\(function\(\)\{\n  var b = \$\("#mode-sw"\)[\s\S]*?^\}\)\(\);\n/m, ""],
    ["switch between goals", /^  var mn = \$\("#ms-name"\).*\n  var ms = \$\("#mode-sw"\).*\n/m, ""],
    ["sound files", /^  if \(S\.track === "civic" && window\.KLAAR_AUDIO.*\n/m, ""],
    ["profile line", /^  var NL = \{none:.*\n/m, ""],
    ["profile line", /^  if \(goals\(\)\.indexOf\("civic"\).*\n/m, ""],
    ["Dutch level", /^  if \(p\.civicLevel && [\s\S]*?S\.t\.civic\.level = 2;\n/m, ""],
    ["Dutch check", /^  if \(t === "drive"\) (return PLACE_DRIVE.*\n)  var rungs = .*\n  return rungs.*\n/m, "  $1"],
    /* Dutch speech: only inburgering questions and lessons used it */
    ...drop("CLIP", "SPEAKER", "PLAY", "stopSound", "speak", "ttsSpeak", "wireAudio"),
    ["speech in questions", /^  if \(q\.audio\) h \+= .*\n/m, ""],
    ["speech in answers", /^    if \(q\.audio\) html2 \+= .*\n/m, ""],
    ["speech in lessons", /^    \(st\.say \? .*\n/m, ""],
    ["speech in lessons, buttons", /^  \$\$\("\[data-say\]", v\).*\n/m, ""],
    ["speech, wiring", /^  (if \(cur\) )?wireAudio\(.*\n/gm, ""],
    ["speech, stopping", /^  stopSound\(\);\n/gm, ""],
    ["one choice left", fold]
  ].map(r => typeof r[1] === "function" ? [r[0], /^[\s\S]*$/, r[1]] : r));

  change("js/setup.js", [
    ["steps", ' && !has("civic")', ""],
    ["steps", /^  if \(has\("civic"\)\) s\.push.*\n  if \(has\("civic"\) && a\.civicSkipped\).*\n/m, ""],
    ["Dutch check", " if (!drive) a.civicSkipped = true;", ""],
    ["Dutch check", /^    \} else \{\n      var passed = -1;[\s\S]*?^    \}\n/m, "    }\n"],
    ["Dutch check", /^      if \(t === "civic" && rung[\s\S]*?^      \}\n/m, ""],
    ["Dutch check", ' else { a.rungs = pool; qs = pool.length ? pool[0].qs.slice() : []; }', ""],
    ["Dutch check", /, rung:rung < \(a\.rungs \|\| \[\]\)\.length \? a\.rungs\[rung\]\.rung : null/, ""],
    ["Dutch check", /^  var rung = 0;\n/m, ""],
    ["Dutch check", /^  \} else \{\n    var lvl = a\.place_civic\.level;[\s\S]*?^  \}\n/m, "  }\n"],
    ["Dutch check", /^var LEVEL_TXT = .*\n/m, ""],
    ["Dutch check", 'var drive = t === "drive";\n', ""],
    ["Dutch check", /\(drive \? ("[^"]*") : "[^"]*"\)/g, "$1"],
    ["goal choice", /^  goals:function\(\)\{[\s\S]*?"goals", "goals"\); \},\n/m, ""],
    ["exam date", /^  examCivic:function.*\n  placeCivic:function.*\n/m, ""],
    ["Dutch level", /^  nl:function\(\)\{[\s\S]*?"nl", "nl"\); \},\n/m, ""],
    ["plan", '["drive", "civic"].forEach(function(t){\n    if (!has(t)) return;', '["drive"].forEach(function(t){\n    if (!has(t)) return;'],
    ["the check's answers", '["drive", "civic"].forEach(function(t){ var r = a["place_" + t];', '["drive"].forEach(function(t){ var r = a["place_" + t];'],
    ["one choice left", /^[\s\S]*$/, fold]
  ]);
  change("js/glossary.js", [["words", /^[\s\S]*$/, s => fold(s)]]);
  change("js/untaught.js", [["its questions", /,\n  civic: \{[\s\S]*?^  \}\n/m, "\n"]]);

  /* comments that talk about it, in every script and style sheet */
  for (const f of ["js/app.js", "js/setup.js", "js/glossary.js", "js/untaught.js", "js/lessons.js", "js/content.js", "js/i18n.js", "js/shell.js", "js/onboard.js", "js/sync.js", "js/stats.js", "css/app.css"])
    write(f, read(f).replace(/[ \t]*\/\*(?:(?!\*\/)[\s\S])*\*\//g, c => BANNED.some(([r]) => r.test(c)) || /\bcivic\b|\bAI\b/.test(c) ? "" : c));

  const code = f => read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const n of names) if (new RegExp("(?<![\\w.\"'-])" + n + "\\b(?!:)").test(code("js/app.js").replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""'))) stop("js/app.js: " + n + " was left out but is still used");
}
