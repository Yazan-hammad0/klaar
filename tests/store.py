"""The store app's web layer: python3 tests/store.py

Builds store/www (store/build.mjs) and opens it in headless Chrome with a pretend phone behind it: a stand-in for
Capacitor that writes down every call. Checks what is left out (home-screen banner, install page, service worker,
update card), that nothing outside the app is contacted, when permission is asked, which reminders are set and
cancelled, the order of the back button, shortcuts, the widget's data, the exam timer and the share sheet.
A pretend phone proves our side only: the real plugins are checked by the simulator and emulator runs in
.github/workflows/store.yml, and docs/STORE.md lists what still needs a real phone.
Needs Python, Google Chrome and Node (for the build). Without Node it says so and skips.
"""
import json, plistlib, re, shutil, subprocess, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser, ROOT
from smoke import STATE, check, click, failures

STORE, WWW = ROOT / "store", ROOT / "store/www"

BRIDGE = """
(function(){
  if (window.Capacitor) return;
  if (!sessionStorage.getItem('__seeded')){ localStorage.clear(); var seed = %s; Object.keys(seed).forEach(function(k){ localStorage.setItem(k, seed[k]); }); sessionStorage.setItem('__seeded', '1'); }
  var log = window.__calls = [], subs = window.__subs = {}, perm = localStorage.getItem('__perm') || 'prompt';
  var answers = {
    'LocalNotifications.checkPermissions': function(){ return {display: perm}; },
    'LocalNotifications.requestPermissions': function(){ perm = window.__deny ? 'denied' : 'granted'; localStorage.setItem('__perm', perm); return {display: perm}; },
    'Filesystem.writeFile': function(a){ if (a.directory === 'DATA') localStorage.setItem('__file', a.data); return {uri: 'file:///cache/' + a.path}; },
    'Filesystem.readFile': function(){ var f = localStorage.getItem('__file'); if (!f) throw new Error('no file'); return {data: f}; },
    'Filesystem.deleteFile': function(a){ if (a.directory === 'DATA') localStorage.removeItem('__file'); gone(a.directory + '/' + a.path); return {}; },
    'Filesystem.readdir': function(){ return {files: [{name: 'klaar-backup-2026-12-01.json'}, {name: 'someone-else.json'}]}; },
    'LocalNotifications.removeAllDeliveredNotifications': function(){ gone('delivered'); return {}; },
    'KlaarNative.clear': function(){ gone('widgets'); return {}; },
    'KlaarNative.textScale': function(){ return {scale: window.__scale || 1}; }
  };
  function gone(what){ sessionStorage.setItem('__gone', (sessionStorage.getItem('__gone') || '') + what + ' '); }   /* outlives the reload after "Delete everything" */
  function plugin(name){ return new Proxy({}, {get: function(_, m){
    if (m === 'then') return undefined;
    if (m === 'addListener') return function(ev, fn){ (subs[name + '.' + ev] = subs[name + '.' + ev] || []).push(fn); return {remove: function(){}}; };
    return function(arg){ log.push([name + '.' + m, arg === undefined ? null : JSON.parse(JSON.stringify(arg))]); var a = answers[name + '.' + m];
      return new Promise(function(ok, no){ try{ ok(a ? a(arg) : {}); }catch(e){ no(e); } }); };
  }}); }
  var P = {}; ['App', 'Browser', 'Filesystem', 'Haptics', 'KlaarNative', 'LocalNotifications', 'Share'].forEach(function(n){ P[n] = plugin(n); });
  window.Capacitor = {Plugins: P, getPlatform: function(){ return '%s'; }, isNativePlatform: function(){ return true; }};
  window.__fire = function(k, d){ (subs[k] || []).forEach(function(f){ f(d); }); };
})();
"""


def phone(b, platform="ios", storage=None, dark=False, size=None):
    """A page inside the built app, with the pretend phone, Dutch time, and a list of every address it asks for."""
    p = b.page(dark=dark)
    p.asked = []
    plain = p._event

    def event(msg):
        if msg.get("method") == "Network.requestWillBeSent":
            p.asked.append(msg["params"]["request"]["url"])
        plain(msg)
    p._event = event
    p.call("Emulation.setTimezoneOverride", timezoneId="Europe/Amsterdam")
    if size:
        p.call("Emulation.setDeviceMetricsOverride", width=size[0], height=size[1], deviceScaleFactor=2, mobile=True)
    p.call("Page.addScriptToEvaluateOnNewDocument", source=BRIDGE % (json.dumps(storage or {}), platform))
    p.open("store/www/")
    p.wait("!!window.KLAAR")
    return p


def calls(p, name):
    return p.js(f"window.__calls.filter(function(c){{return c[0]==={json.dumps(name)}}}).map(function(c){{return c[1]}})")


def outside(p, b):
    return [u for u in p.asked if not u.startswith(b.url) and not re.match(r"(data|blob|about|chrome):", u)]


def state(**prof):
    s = json.loads(STATE["klaarStateV1"])
    s["prof"].update(prof)
    return {"klaarStateV1": json.dumps(s)}


def built():
    """What must not be in the app, checked on the files themselves."""
    names = {str(f.relative_to(WWW)) for f in WWW.rglob("*") if f.is_file()}
    for bad in ("sw.js", "manifest.webmanifest", "CNAME", "welcome/index.html"):
        check(bad not in names, f"built app contains {bad}")
    text = {n: (WWW / n).read_text(encoding="utf-8") for n in names if n.endswith((".js", ".html", ".css"))}
    for n, s in text.items():
        for bad in ("serviceWorker.register", "beforeinstallprompt", "klaarInstallHint", 'u.id = "upd"', "Add to Home Screen", "web-only:"):
            check(bad not in s, f"built app: {n} still has {bad}")
        if n.endswith(".html"):
            check("Content-Security-Policy\" content=\"default-src 'self';" in s, f"built app: {n} has no Content Security Policy")
    html = text["index.html"]
    check('rel="manifest"' not in html, "built app: index.html links a web manifest")
    check(html.index("native/native.js") < html.index("js/content.js"), "built app: the store layer does not load first")
    check(not re.search(r'<script[^>]+src="(?!js/|native/|look/)', html), "built app: a script from an unknown place")
    csp = re.search(r'Content-Security-Policy" content="([^"]+)"', html).group(1)
    check("script-src 'self';" in csp, "built app: scripts are allowed from elsewhere: " + csp)
    # the settings Capacitor reads: the app must never point at a website
    cfg = (STORE / "capacitor.config.js").read_text()
    check(not re.search(r"^\s*server\s*:|url\s*:\s*[\"']http", cfg, re.M), "capacitor.config.js points the app at a server")
    app = json.loads((STORE / "app.json").read_text())
    r = subprocess.run(["node", str(STORE / "build.mjs"), "--release"], capture_output=True, text=True)
    waiting = app["appId"].startswith("com.example.") or 'class="ph"' in text["privacy/index.html"] + text["terms/index.html"]
    check((r.returncode != 0) == waiting, "--release does not stop on blanks and the placeholder app ID" if waiting else "--release fails: " + r.stderr)
    subprocess.run(["node", str(STORE / "build.mjs")], check=True, capture_output=True)
    styles = (ROOT / "store/android/app/src/main/res/values/styles.xml").read_text()
    check('name="AppTheme.NoActionBar" parent="AppTheme"' in styles, "Android: Capacitor's own always-dark style is used, so a phone in light mode shows the dark app")


def left_out():
    """Strict review, round 1: switched-off parts, the paid plan, the policy of the apps, and what the forms and notes say."""
    text = {str(f.relative_to(WWW)): f.read_text(encoding="utf-8") for f in WWW.rglob("*") if f.suffix in (".js", ".html")}
    for n, s in text.items():
        for bad in (r"inburger", r"\bKNM\b", r"integration exam", r"citizenship", r"claude", r"fresh questions", r"coming soon", r"paid plan", r"CBR mock", r"anonymous (stats|counts)",
                    r"person who told you", r"home screen, open it there", r"(?-i:\bCIVIC)", r"if \(false\)"):
            m = re.search(bad, s, re.I)
            check(not m, f"built app: {n} still has {bad}: {s[max(0, m.start() - 30):m.end() + 40] if m else ''}")
    check('civic:freshTrack()' in text["js/app.js"], "built app: the key for older saved progress is gone")
    check("STATIC[t].concat" not in text["js/app.js"] and len(re.findall(r"\bB1\b", text["js/content.js"])) > 0, "built app: written questions still in, or the traffic sign B1 cut by mistake")

    second_round(text)

    # the guard itself: a web copy with such a text must stop the build
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        for part in ("index.html", "css", "js", "fonts", "icons", "privacy", "terms"):
            (shutil.copytree if (ROOT / part).is_dir() else shutil.copy)(ROOT / part, Path(d) / part)
        f = Path(d) / "js/view.js"
        for bad in ('var x1 = "Integration exams";', 'var x1 = "Let Claude write new ones";', 'var x1 = "Inburgering";'):
            f.write_text((ROOT / "js/view.js").read_text(encoding="utf-8") + "\n" + bad + "\n", encoding="utf-8")
            r = subprocess.run(["node", str(STORE / "build.mjs"), "--web", d], capture_output=True, text=True)
            check(r.returncode != 0 and "js/view.js still has" in r.stderr, f"build: does not stop on {bad}")
    subprocess.run(["node", str(STORE / "build.mjs")], check=True, capture_output=True)

    # the policy: true for this app, the website's blanks plus three open facts, never filled in
    own, site = text["privacy/index.html"], (ROOT / "privacy/index.html").read_text(encoding="utf-8")
    blanks = lambda s: set(re.findall(r'class="ph">([^<]+)<', s))
    new = {b for b in blanks(own) if re.match(r"\[(Data processing agreement|Backups at Supabase|GoatCounter's settings)", b)}
    check(len(new) == 3, f"privacy: the open facts are not blanks: {new}")
    check(blanks(own) - new <= blanks(site) and {"[Company name]", "[KVK number]", "[business address]", "[contact email]", "[2 years]"} <= blanks(own), f"privacy: blanks differ from the website's: {blanks(own) - new}")
    plain = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", re.sub(r'<span class="ph">.*?</span>', "", own)))
    for bad in ("processing agreement", "GitHub", "in your browser", "browser settings", "Turn off", "switch it on", "backups are overwritten"):
        check(bad not in plain, f"privacy: says {bad!r}, which is not true for the app")
    for good in ("iCloud", "IP address", "The app does not count or follow what you do"):
        check(good in plain, f"privacy: does not say {good!r}")
    check(re.search(r'id="delete-account">\s*<h2>Delete your Klaar Drive account</h2>', own), "privacy: no heading of its own for deleting an account")

    # forms and notes
    docs = {n: (ROOT / "docs/store" / n).read_text(encoding="utf-8") for n in ("SUBMISSION.md", "PRIVACY.md", "TEXTS.md")}
    check("Coarse Location" in docs["PRIVACY.md"] and "Approximate location" in docs["PRIVACY.md"], "PRIVACY.md: location missing in a form")
    check("CoarseLocation" in (STORE / "ios/App/App/PrivacyInfo.xcprivacy").read_text(), "PrivacyInfo.xcprivacy: location missing")
    notes = docs["SUBMISSION.md"].split("```")[1]
    for bad in ("Every feature works", "loads no website", "skip it"):
        check(bad not in notes, f"review notes: still say {bad!r}")
    check("Time is up" in notes and "Three things need internet" in notes, "review notes: timer or internet missing")
    check("#delete-account" in docs["SUBMISSION.md"] and "`shareUrl`" in docs["SUBMISSION.md"], "SUBMISSION.md: deletion address or share link missing")
    check("Works fully without internet" not in docs["TEXTS.md"] and "iCloud" in docs["TEXTS.md"], "TEXTS.md: internet or backup claim")
    check("Strict review, round 1" in (ROOT / "docs/STORE.md").read_text(encoding="utf-8"), "STORE.md: the review round is not logged")


def second_round(text):
    """Strict review, round 2: what the files must say."""
    everything = "\n".join(text.values())
    for bad in (r"google play", r"app store", r"on github", r"github\.com", r"KLAAR_DIAG", r"I18N\b", r"[\u0600-\u06FF]", r"speechSynthesis", r"KLAAR_STATS\.(view|answer|lesson|mock|set)", r"klaarStats"):
        m = re.search(bad, everything, re.I)
        check(not m, f"built app: still has {bad}: {everything[max(0, m.start() - 40):m.end() + 40] if m else ''}")
    check(not (WWW / "js/i18n.js").exists(), "built app: the language switch is still in")
    check(sorted(re.findall(r'send\("(\w+)/', text["js/stats.js"])) == ["confusing", "report"], "stats.js: sends more than the two reports")
    reasons = lambda f: {a["NSPrivacyAccessedAPIType"]: a["NSPrivacyAccessedAPITypeReasons"] for a in plistlib.loads((STORE / f).read_bytes())["NSPrivacyAccessedAPITypes"]}
    defaults, files = "NSPrivacyAccessedAPICategoryUserDefaults", "NSPrivacyAccessedAPICategoryFileTimestamp"
    check(reasons("ios/App/App/PrivacyInfo.xcprivacy") == {defaults: ["1C8F.1"], files: ["C617.1"]}, "PrivacyInfo.xcprivacy: reasons for the app")
    check(reasons("ios/App/Widgets/PrivacyInfo.xcprivacy") == {defaults: ["1C8F.1"]}, "PrivacyInfo.xcprivacy: reasons for the widgets")
    check("we tell you in the app" not in text["terms/index.html"] and "open an issue" not in text["terms/index.html"], "terms: a notice we do not give, or the project page")
    for f in list((STORE / "ios/App").rglob("*.swift")):
        check(not re.search(r'"[^"\n]*(android|google)[^"\n]*"', f.read_text(encoding="utf-8"), re.I) or "Tests" in str(f), f"{f.name}: names another platform")
    age = (ROOT / "docs/store/AGE.md").read_text(encoding="utf-8")
    check("founder" in age.lower() and "Ages 16-17" in age and "13+" in age, "AGE.md: the two drafts")
    check("Strict review, round 2" in (ROOT / "docs/STORE.md").read_text(encoding="utf-8"), "STORE.md: round 2 is not logged")


SAVED = "localStorage.getItem('klaarExam')"
RESULTS = "(KLAAR.state().t.drive.mocks.full || []).length"


def exam_kept(b):
    """A running mock exam survives a closed app: it goes on, or is marked once when the time is over."""
    def fresh():
        p = phone(b, storage=state())
        check(p.js("KLAAR.start('mock')"), "exam: does not start")
        return p
    answer = """(function(n){ for (var done = 0, i = 0; done < n && i < 50; i++){ var o = document.querySelector('#v-exams .opt[data-o]'); if (o){ o.click(); done++; }
      if (done < n) document.querySelector('#v-exams [data-act=fwd]').click(); } return done; })(%d)"""
    now = "(function(){ var r = KLAAR.exam.now(); return r && {q:r.qs.map(function(q){return q.id}), i:r.i, ans:r.ans, mark:r.mark, order:r.order, end:r.end}; })()"

    p = fresh()
    check(p.js(answer % 3) == 3, "exam: could not answer")
    click(p, "#v-exams [data-act=mark]")
    was = p.js(now)
    p.open("store/www/"); p.wait("!!KLAAR.exam.now()", 5)
    check(p.js(now) == was, "exam: not the same after closing the app")
    check(p.js("document.body.getAttribute('data-view')") == "exams" and p.js("!!document.querySelector('#x-timer')"), "exam: not on screen after closing the app")
    check(len(calls(p, "KlaarNative.mockStart")) == 1 and not calls(p, "KlaarNative.mockEnd"), "exam: the timer on the lock screen does not go on")
    check(p.js(RESULTS) == 0 and p.js("KLAAR.state().t.drive.ans") == 0, "exam: counted before it was handed in")

    # the time runs out while the app is closed: marked once, with the answers given in time
    right = p.js("(function(){ var r = KLAAR.exam.now(); return r.qs.filter(function(q, k){ return r.ans[k] !== null && r.ans[k] === q.c; }).length; })()")
    p.js("(function(){ var x = JSON.parse(localStorage.getItem('klaarExam')); x.end = Date.now() - 5000; localStorage.setItem('klaarExam', JSON.stringify(x)); })()")
    p.open("store/www/"); p.wait("!!document.querySelector('#v-exams .score')", 5)
    check(p.js(RESULTS) == 1 and p.js("KLAAR.state().t.drive.mocks.full[0].s") == right and p.js("KLAAR.state().t.drive.ans") == 3, "exam: late result " + p.js("JSON.stringify(KLAAR.state().t.drive.mocks.full)"))
    check("Time's up" in p.js("document.querySelector('#v-exams').innerText") and p.js(SAVED) is None, "exam: late result does not say so, or the copy stays")
    p.open("store/www/")
    check(p.js(RESULTS) == 1 and p.js("KLAAR.state().t.drive.ans") == 3 and not p.js("!!KLAAR.exam.now()"), "exam: counted twice")
    check(p.errors == [], f"exam: {p.errors}")

    # a phone that wakes up after the end: the answer that is tapped first does not count
    p = fresh()
    p.js(answer % 2)
    p.js("document.querySelector('#v-exams [data-act=fwd]').click()")
    p.js("(function(){ var real = Date.now; Date.now = function(){ return real() + 31 * 60000; }; for (var i = 0; i < 40; i++){ var o = document.querySelector('#v-exams .opt[data-o]'); if (o){ o.click(); break; } document.querySelector('#v-exams [data-act=fwd]').click(); } })()")
    p.wait("!!document.querySelector('#v-exams .score')", 5)
    time.sleep(1.2)
    check(p.js("KLAAR.state().t.drive.ans") == 2 and p.js(RESULTS) == 1, f"exam: an answer after the end counts: {p.js('KLAAR.state().t.drive.ans')}")
    check(p.errors == [], f"exam, late answer: {p.errors}")

    # left for Today before the first answer, by a widget or a reminder: the exam ends, and the tab bar is back
    p = fresh()
    check(calls(p, "KlaarNative.tabs")[-1]["hidden"] is True, "exam: the tab bar is shown during an exam")
    check(p.js("KLAAR.start('home')"), "exam: Today does not open")
    time.sleep(0.3)
    last = calls(p, "KlaarNative.tabs")[-1]
    check(last == {"selected": "home", "hidden": False}, f"exam: left without an answer, but the tab bar is {last}")
    check(not p.js("!!KLAAR.exam.now()") and p.js(SAVED) is None and p.js(RESULTS) == 0, "exam: left without an answer, but it still runs")

    # ten questions from a widget are a mix, also the first one
    p = phone(b, storage=state())
    check(p.js("KLAAR.start('practice')") and "Mistakes" not in p.js("document.querySelector('#v-feed .eyebrow').innerText"), "ten questions: the first one is marked as a mistake")

    # handed in, stopped, start from scratch, delete everything: nothing stays
    p = fresh()
    check(p.js(SAVED) is not None, "exam: not kept from the first question")
    p.js("window.confirm = function(){ return true; }")
    click(p, "#v-exams [data-act=quit]")
    check(p.js(SAVED) is None, "exam: kept after stopping")
    for act in ("reset", "wipe"):
        p = fresh()
        p.js("window.confirm = function(){ return true; }")
        click(p, "#prof-btn")
        p.js("document.querySelector('#v-profile .more').open = true; document.querySelector('[data-act=%s]').click()" % act)
        if act == "reset":
            p.js("document.querySelector('[data-act=reset]').click()")
        time.sleep(1.2)
        check(p.js(SAVED) is None and not p.js("!!KLAAR.exam.now()"), f"exam: kept after {act}")
        if act == "wipe":
            gone = p.js("sessionStorage.getItem('__gone')") or ""
            check("CACHE/klaar-backup-2026-12-01.json" in gone and "someone-else" not in gone, f"delete everything: the shared backup stays: {gone}")
            check("delivered" in gone and "widgets" in gone and "DATA/klaar-progress.json" in gone, f"delete everything: something stays: {gone}")

    # a damaged copy: the app opens as always, says so, and nothing is counted
    p = fresh()
    p.js(answer % 2)
    for how in ("'{'", "'null'", "'{}'", "'[1,2]'", "bad(function(x){ x.q[3][1] = 1; })", "bad(function(x){ x.q[1] = x.q[0]; })", "bad(function(x){ x.q[0][0] = '__proto__'; })", "bad(function(x){ x.ans[0] = {a:1}; })",
                "bad(function(x){ x.i = 99; })", "bad(function(x){ x.end = 'soon'; })", "bad(function(x){ x.order = null; })", "bad(function(x){ x.m = 'none'; })"):
        p.js("(function(){ var ok = window.name || localStorage.getItem('klaarExam'); window.name = ok; function bad(f){ var x = JSON.parse(ok); f(x); return JSON.stringify(x); } localStorage.setItem('klaarExam', %s); })()" % how)
        p.open("store/www/"); time.sleep(0.2)
        check(not p.js("!!KLAAR.exam.now()") and p.js(SAVED) is None and p.js(RESULTS) == 0, f"exam: damaged copy {how} is used")
        check("could not be opened again" in p.js("document.body.innerText"), f"exam: damaged copy {how}: nothing is said")
    check(p.errors == [], f"exam, damaged copy: {p.errors}")

    # a clock that was set back gives no extra time
    p.js("(function(){ var x = JSON.parse(window.name); x.end = Date.now() + 9e7; localStorage.setItem('klaarExam', JSON.stringify(x)); })()")
    p.open("store/www/")
    check(p.js("KLAAR.exam.now().end - Date.now() <= 1800000"), "exam: a changed clock gives more time")


def second_screens(b):
    """Round 2 on the screens: reports offline, the version, the name, and the exam shortcut for someone who can exchange."""
    p = phone(b, storage=state())
    p.js("window.__sent = []; navigator.sendBeacon = function(u){ __sent.push(u); return true; }; Object.defineProperty(navigator, 'onLine', {configurable:true, get:function(){ return !window.__off; }}); window.__off = true")
    p.js("(function(){ for (var i = 0; i < 30; i++){ KLAAR.start('practice'); var o = document.querySelector('#v-feed .opt[data-o]:not([disabled])'); if (o){ o.click(); return; } } })()")
    rep = "document.querySelector('#rep').innerText"
    click(p, "#v-feed [data-act=report]"); click(p, "#rep [data-rep]")
    check("Thank you" not in p.js(rep) and "You are offline, so it was not sent" in p.js("document.body.innerText") and p.js("__sent") == [], "report offline: says it was sent")
    p.js("window.__off = false")
    click(p, "#rep [data-rep]")
    check("Thank you" in p.js(rep) and len(p.js("__sent")) == 1 and "report" in p.js("__sent")[0], "report online: not sent")
    click(p, "#prof-btn")
    p.js("document.querySelector('#v-profile .more').open = true; document.querySelector('#diag').click()")
    check(p.js("document.querySelector('#diag').textContent") == "Version " + json.loads((STORE / "app.json").read_text())["version"], "version: " + p.js("document.querySelector('#diag').textContent"))
    click(p, "[data-act=redo-prof]")
    p.wait("!!document.querySelector('#su-name')", 5)
    p.js("KLAAR.isProfiled()")
    check("stays on your phone." not in p.js("document.querySelector('#setup').innerText"), "name: says it always stays on the phone")
    check("Then it is saved in your account too" in (WWW / "js/setup.js").read_text(encoding="utf-8"), "name: does not mention the account")
    check(p.errors == [], f"round 2: {p.errors}")

    p = phone(b, storage=dict(state(drive="abroad"), klaarLicenceCountry="Germany", klaarLicenceSwap="eu"))
    check(p.js("KLAAR.start('home'), !!document.querySelector('[data-act=sw-anyway]')"), "exchange: Today does not show the steps, so this test proves nothing")
    p.js("__fire('KlaarNative.route', {place:'practice'})")
    check(p.js("!!document.querySelector('#v-feed #qcard .opt, #v-feed #qcard [data-spot], #v-feed #qcard .ord-b, #v-feed #qcard .inp') && !document.querySelector('#v-feed [data-act=pr-next]')"), "exchange: the shortcut does not start ten questions")
    p.js("__fire('KlaarNative.route', {place:'mock'})")
    check(p.js("!!document.querySelector('#x-timer')"), "exchange: the shortcut does not start the exam")
    check(p.errors == [], f"exchange: {p.errors}")


def exam_ways_out(b):
    """Round 4: no way out of a running exam leaves it running where nobody can reach it, and a result is never lost."""
    p = None
    tabs, view = lambda: (time.sleep(0.35), calls(p, "KlaarNative.tabs")[-1]["hidden"])[1], "document.body.getAttribute('data-view')"
    timer = "!!document.querySelector('#v-exams #x-timer') && !document.querySelector('#v-exams').hidden"
    one = "(function(){ for (var i = 0; i < 50; i++){ var o = document.querySelector('#v-exams .opt[data-o]'); if (o) return o.click(); document.querySelector('#v-exams [data-act=fwd]').click(); } })()"
    walk = """new Promise(function(ok){ var n = 0; (function step(){ var s = document.querySelector('#setup'); if (!s || n++ > 40) return ok(!s);
      var o = [...s.querySelectorAll('.su-opt')].filter(function(b){return b.offsetParent}), t = [...s.querySelectorAll('.btn.pop, .btn')].filter(function(b){return b.offsetParent && !b.disabled});
      var skip = s.querySelector('#su-skip'), pick = skip || (o.length && !s.querySelector('[aria-pressed=true]') ? o[o.length - 1] : t[0] || o[0]); if (pick) pick.click(); setTimeout(step, 300); })(); })"""

    def running(**prof):
        q = phone(b, storage=state(**prof))
        q.js("window.__say = false; window.confirm = function(){ window.__asked = 1; return window.__say; }; KLAAR.start('mock')")
        q.js(one)
        return q

    # the way the reviewer took: profile, new setup, finish
    p = running()
    check(tabs() is True, "exam: the tab bar is there during an exam")
    click(p, "#prof-btn")
    check(tabs() is False, "exam, profile: no tab bar")
    click(p, "[data-act=redo-prof]")
    check(p.js(walk), "exam: setup did not finish")
    check(p.js(view) == "exams" and p.js(timer), f"exam: after a new setup the app shows {p.js(view)}, and the exam runs unseen")
    p.js("KLAAR_NATIVE.back()")
    check(p.js("window.__asked") == 1 and p.js(timer), "exam: back does nothing after a new setup")

    # every tab, and back again through Exams
    for v in ("home", "learn", "feed"):
        click(p, "#prof-btn") if p.js(view) == "exams" else None
        p.js(f"__fire('KlaarNative.tab', {{id:'{v}'}})")
        check(p.js(view) == v and tabs() is False, f"exam, {v}: no tab bar")
        p.js("__fire('KlaarNative.tab', {id:'exams'})")
        check(p.js(timer) and tabs() is True, f"exam: not reachable from {v}")
    # glossary, Confusing? and the sign-in form
    click(p, "#prof-btn")
    p.js("__fire('KlaarNative.tab', {id:'learn'}); document.querySelector('#v-learn [data-act=glossary]').click()")
    check(p.js(view) == "glossary" and tabs() is False, "exam, words to know: no tab bar")
    p.js("__fire('KlaarNative.tab', {id:'exams'})")
    click(p, "#confusing"); p.js("KLAAR_NATIVE.back()"); time.sleep(0.4)
    check(p.js(timer), "exam: gone after Confusing?")
    click(p, "#prof-btn"); click(p, "[data-act=acct-in]"); p.js("KLAAR_NATIVE.back()"); time.sleep(0.4); p.js("KLAAR_NATIVE.back()")
    check(p.js(timer), "exam: back from the profile does not lead to it")
    # a reminder, a widget and a shortcut: "no" keeps the exam in reach, the exam shortcut goes to it, "yes" ends it
    click(p, "#prof-btn")
    ids = "KLAAR.exam.now().qs.map(function(q){ return q.id; }).join()"
    was = p.js(ids)
    p.js("__fire('LocalNotifications.localNotificationActionPerformed', {notification:{extra:{go:'practice'}}})")
    check(p.js("!!KLAAR.exam.now()") and tabs() is False, "exam: a reminder ends it, or takes the tab bar, after No")
    p.js("__fire('KlaarNative.route', {place:'mock'})")
    check(p.js(timer) and p.js(ids) == was, "exam: the shortcut does not go to the running one")
    p.js("window.__say = true; __fire('KlaarNative.route', {place:'today'})")
    check(p.js("!KLAAR.exam.now()") and p.js(view) == "home" and tabs() is False, "exam: the widget leaves it running after Yes")
    check(p.errors == [], f"exam, ways out: {p.errors}")

    # time runs out on another screen, and in the setup: the result is there
    for where in ("profile", "setup"):
        p = running()
        click(p, "#prof-btn")
        if where == "setup":
            click(p, "[data-act=redo-prof]")
        p.js("KLAAR.exam.now().end = Date.now() - 1")
        time.sleep(1.4)
        if where == "setup":
            check(p.js("!!document.querySelector('#setup')") and p.js(walk), "exam over during setup: the setup is gone")
        check(p.js("!!document.querySelector('#v-exams .score') && !document.querySelector('#v-exams').hidden") and p.js(RESULTS) == 1, f"exam over during {where}: the result is not shown")
        check(tabs() is False and p.errors == [], f"exam over during {where}: {p.errors}")


FAKE_ACCOUNT = """(function(){ var sn = {uid:'u1', email:'a@example.com', access:'x', refresh:'y', exp:Date.now() + 9e6, at:Date.now()}, s = JSON.parse(%s); s.goal = 50; s.updated = Date.now();
  Backend.signIn = function(){ return Promise.resolve(sn); }; Backend.fresh = function(){ return Promise.resolve(sn); }; Backend.whoIs = function(){ return Promise.resolve(sn); };
  Backend.loadProgress = function(){ return Promise.resolve(s); }; Backend.saveProgress = function(){ return Promise.resolve(); };
  document.querySelector('#acct-email').value = 'a@example.com'; document.querySelector('#acct-pw').value = 'long enough 1'; document.querySelector('#acct-go').click(); })()"""


def fourth_screens(b):
    """Round 4: sign in first, a new day, dates that are no dates or have passed, and the widget after signing in."""
    # "I already have an account" and back: the setup is still there
    p = phone(b)
    for way in ("KLAAR_NATIVE.back()", "document.querySelector('#ov').click()", "document.querySelector('[data-act=acct-later]').click()"):
        click(p, ".su-have")
        check(p.js("(function(){ var r = document.querySelector('#acct-email').getBoundingClientRect(); return document.elementFromPoint(r.left + 20, r.top + 10).id; })()") == "acct-email", "sign in first: the form is under the setup")
        p.js(way); time.sleep(0.6)
        check(p.js("!!document.querySelector('#setup .su-opt') && !document.querySelector('#ov')"), f"sign in first: after {way} the setup is gone")
    p.open("store/www/")
    check(p.js("!!document.querySelector('#setup')"), "sign in first: the setup does not come back")
    # really signing in: setup closes, Today opens, the widget gets the goal from the account
    click(p, ".su-have")
    p.js(FAKE_ACCOUNT % json.dumps(state()["klaarStateV1"]))
    p.wait("!document.querySelector('#setup') && document.body.getAttribute('data-view') === 'home'", 6)
    p.wait("window.__calls.some(function(c){ return c[0] === 'KlaarNative.widget' && c[1].goal === 50; })", 4)
    check(len(p.js("document.querySelector('#v-home').innerText")) > 80, "signed in: Today is empty")
    check(p.errors == [], f"sign in first: {p.errors}")
    # progress that comes in later from an account reaches the widget too, without another save
    p = phone(b, storage=state())
    p.wait("window.__calls.some(function(c){ return c[0] === 'KlaarNative.widget'; })", 5)
    p.js("(function(){ var s = JSON.parse(JSON.stringify(KLAAR.state())); s.goal = 15; KLAAR.adopt(s); })()"); time.sleep(1)
    check(calls(p, "KlaarNative.widget")[-1]["goal"] == 15, "account: the widget waits for the next save")

    # a new day while the app is open
    day = lambda n: time.strftime("%Y-%m-%d", time.localtime(time.time() + n * 86400))
    p = phone(b, storage=state(exam={"drive": {"when": "date", "date": day(3)}}))
    home = "document.querySelector('#v-home').innerText.replace(/\\s+/g, ' ')"
    later = "(function(){ var R = Date, off = %d * 864e5; function D(a){ var x = arguments.length ? new (Function.prototype.bind.apply(R, [null].concat([].slice.call(arguments)))) : new R(R.now() + off); return x; } D.now = function(){ return R.now() + off; }; D.parse = R.parse; D.UTC = R.UTC; D.prototype = R.prototype; window.Date = D; })()"
    back = "document.dispatchEvent(new Event('visibilitychange'))"
    check("3 days" in p.js(home), "new day: this test does not see the days: " + p.js(home)[:200])
    p.js("KLAAR.sheet('<h2>Test</h2>')"); p.js(later % 1); p.js(back)
    check(p.js("!!document.querySelector('#ov h2')") and "3 days" in p.js(home), "new day: an open sheet is disturbed")
    p.js("KLAAR.closeSheet()"); time.sleep(0.4); p.js(back)
    check("2 days" in p.js(home), "new day: Today still shows yesterday's days")
    click(p, "[data-act=plan-date-edit]"); p.js(back)
    check(p.js("!document.querySelector('#plan-date').hidden"), "new day: takes away the date someone is filling in")
    p.js("KLAAR.start('practice'); window.__q = document.querySelector('#v-feed #qcard')"); p.js(back)
    check(p.js("window.__q && window.__q.isConnected"), "new day: disturbs a question")
    p.js("KLAAR.start('mock'); window.__q = document.querySelector('#v-exams .qcard')"); p.js(back)
    check(p.js("window.__q && window.__q.isConnected && !!KLAAR.exam.now()"), "new day: disturbs an exam")
    check("setInterval(function(){ newDay(false); }" in (WWW / "native/native.js").read_text(), "new day: only seen when someone comes back")
    check(p.errors == [], f"new day: {p.errors}")

    # exam dates that are no dates, in saved progress and in a backup
    for bad in (20270101, {"a": 1}, "2027-02-31", "soon", ["2027-01-01"]):
        p = phone(b, storage=state(exam={"drive": {"when": "date", "date": bad}}))
        check(len(p.js("document.querySelector('#v-home').innerText")) > 80 and p.errors == [], f"exam date {bad}: Today is empty, {p.errors}")
    p = phone(b, storage=state())
    p.js("(function(){ var s = JSON.parse(JSON.stringify(KLAAR.state())); s.prof.exam = {drive:{when:'date', date:20270101}}; KLAAR.replace(s); KLAAR.start('home'); })()")
    check(p.js("KLAAR.plan('drive').exam") is None and len(p.js("document.querySelector('#v-home').innerText")) > 80, "backup with a number as exam date: Today is empty")
    p.js("(function(){ var s = JSON.parse(JSON.stringify(KLAAR.state())); s.prof.exam = {drive:{when:'date', date:'2099-01-02'}}; KLAAR.replace(s); })()")
    check(p.js("KLAAR.plan('drive').exam.exact"), "a good exam date is thrown away")

    # a date that has passed: refused in the setup and on Today
    p = phone(b)
    p.js("[...document.querySelectorAll('#setup .su-opt')].pop().click()"); p.wait("!!document.querySelector('#su-date')", 4)
    fill = "(function(){ var d = document.querySelector('#su-date'); d.value = '%s'; d.dispatchEvent(new Event('input')); document.querySelector('#su-date-ok').click(); })()"
    p.js(fill % day(-1))
    check("That date has passed" in p.js("document.querySelector('#setup').innerText"), "setup: takes a date that has passed")
    p.js(fill % day(0))
    check(p.js("!document.querySelector('#su-date')"), "setup: does not take today")
    p = phone(b, storage=state())
    click(p, "[data-act=plan-date-edit]")
    p.js("document.querySelector('#plan-date-in').value = '%s'" % day(-1)); click(p, "[data-act=plan-date-ok]")
    check(p.js("!(KLAAR.profile().exam || {}).drive") and "That date has passed" in p.js("document.body.innerText"), "Today: takes a date that has passed")

    java = (STORE / "android/app/src/main/java/klaar/drive/MainActivity.java").read_text()
    check(re.search(r"savedInstanceState != null \|\| [^\n]*LAUNCHED_FROM_HISTORY[\s\S]*if \(again\) setIntent\([^\n]*setData\(null\)\);\s*super\.onCreate\(savedInstanceState\);[^\n]*\s*setIntent\(opened\);", java), "Android: an old shortcut is used again")
    notes = (ROOT / "docs/store/SUBMISSION.md").read_text(encoding="utf-8")
    check("under Profile, and today" not in notes and '"Add exam date"' in notes, "review notes: the wrong place for the exam date")


def reviewed(b):
    """The same review, on the screens: Exams, Confusing, the policy, and older progress with the other goal in it."""
    seed = json.loads(STATE["klaarStateV1"])
    old = {"seen": {"c1": 1}, "ans": 7, "right": {"2026-12-01": 3}, "days": {"2026-12-01": 7}, "level": 2}
    seed["track"], seed["t"]["civic"] = "civic", dict(seed["t"].get("civic") or {}, **old)
    seed["prof"].update(nl="a2", exam={"drive": {"when": "4w"}, "civic": {"when": "3m"}})
    b.url = b.url.replace("127.0.0.1", "localhost")   # the app's own address on a phone: reports are only sent from there
    p = phone(b, storage={"klaarStateV1": json.dumps(seed), "klaarStats": "on"})
    p.js("window.__sent = []; navigator.sendBeacon = function(u){ __sent.push(u); return true; }")
    check(p.js("KLAAR.state().track") == "drive", "older progress: does not open on driving")
    for v in ("learn", "feed", "exams", "home"):
        click(p, f".tab[data-view={v}]")
        seen = p.js("document.querySelector('#main').innerText")
        check(len(seen) > 80 and not re.search(r"undefined|NaN|\[object|inburger|KNM|integration", seen, re.I), f"{v}: empty or odd text: {seen[:120]}")
        if v == "exams":
            check("Mock exams" in seen and "CBR mock" not in seen, "Exams: title " + seen[:60])
    p.js("KLAAR.finish('drive', 30)"); time.sleep(0.6)
    kept = json.loads(p.js("localStorage.getItem('klaarStateV1')"))["t"]["civic"]
    check(all(kept.get(k) == v for k, v in old.items() if k != "seen") and "c1" in kept.get("seen", {}), f"older progress: lost {json.dumps(kept)[:200]}")

    click(p, "#confusing")
    check("counts" not in p.js("document.querySelector('#ov').innerText"), "Confusing: speaks of counts this app does not have")
    p.js("document.querySelector('[data-cf]').click()")
    said = p.js("document.querySelector('#ov').innerText")
    check("driving instructor" in said and "told you" not in said and p.js("!!document.querySelector('[data-act=cf-note]')"), "Confusing: " + said)
    sent = p.js("__sent")
    check(len(sent) == 1 and "/count?" in sent[0] and "confusing" in sent[0], f"Confusing: sent {sent}")
    p.js("KLAAR.closeSheet()"); time.sleep(0.4)

    click(p, "#prof-btn")
    p.js("document.querySelector('#v-profile .more').open = true; document.querySelector('.prof-links a[href=\"privacy/\"]').click()")
    p.wait("!!document.querySelector('#onb.legal #delete-account')", 5)
    p.js("document.querySelector('.legal-back').click(); document.querySelector('.prof-links a[href=\"terms/\"]').click()")
    p.wait("/Terms of use/.test((document.querySelector('#onb.legal') || {}).innerText)", 5)
    check("Paid" not in p.js("document.querySelector('#onb').innerText"), "terms: paid plan still there")
    check(outside(p, b) == [], f"review: contacted {outside(p, b)[:3]}")
    check(p.errors == [], f"review: {p.errors}")


def store_texts():
    """docs/store/TEXTS.md: every text inside its limit, and nothing we may not say."""
    s = (ROOT / "docs/store/TEXTS.md").read_text(encoding="utf-8")
    found = re.findall(r"^### (.+?) \((\d+)\)\n```\n(.*?)\n```", s, re.M | re.S)
    check(len(found) == 9, f"store texts: found {len(found)} blocks, not 9")
    for name, limit, text in found:
        size = len(text.encode()) if name == "Keywords" else len(text)
        check(size <= int(limit), f"store texts: {name} is {size}, the limit is {limit}")
        low = text.lower()
        for bad in ("guarantee", "pass the first time", "you will pass", "official app", "real exam questions.", "\u2014", "#1", "best app", "free"):
            check(bad not in low.replace("are not real exam questions.", ""), f"store texts: {name} says {bad!r}")
        if "escription" in name and int(limit) == 4000:
            check("Klaar is independent" in text, f"store texts: {name} does not say Klaar is independent")
    apple = "".join(t for n, l, t in found[:6]).lower()
    check("android" not in apple and "google" not in apple, "store texts: the App Store texts name another platform")
    check("cbr" not in found[3][2].lower(), "store texts: another organisation's name in the keywords")


def first_topic(b):
    """A new person: no permission question, no install page, nothing asked outside; after the first topic we explain, then the phone asks."""
    p = phone(b)
    tag = "new person"
    p.wait("!!document.querySelector('#setup')")
    check(p.js("!document.querySelector('.install, #upd')"), f"{tag}: banner or update card shown")
    check(not p.js("document.querySelector('#setup').innerText.includes('anonymous counts')"), f"{tag}: setup asks about counts, which this app never sends")
    # through setup by its own buttons
    p.js("""new Promise(function(ok){ var n = 0; (function step(){ var s = document.querySelector('#setup'); if (!s || n++ > 40) return ok(n);
      var o = [...s.querySelectorAll('.su-opt')].filter(function(b){return b.offsetParent}), t = [...s.querySelectorAll('.btn.pop, .btn')].filter(function(b){return b.offsetParent && !b.disabled});
      var pick = o.length && !s.querySelector('[aria-pressed=true]') ? o[o.length - 1] : t[0] || o[0]; if (pick) pick.click(); setTimeout(step, 350); })(); })""")
    check(p.js("!document.querySelector('#setup')"), f"{tag}: setup did not finish")
    check(not calls(p, "LocalNotifications.requestPermissions") and not calls(p, "LocalNotifications.schedule"), f"{tag}: permission asked or a reminder set before the first topic")
    ok = finish_topic(p)
    check(ok, f"{tag}: could not finish a topic: " + p.js("document.querySelector('#v-feed').innerText.slice(-300) + document.querySelector('#v-feed').innerHTML.slice(-900)"))
    p.wait("!!document.querySelector('#nt-yes')", 5)
    check(not calls(p, "LocalNotifications.requestPermissions"), f"{tag}: the phone asked before our explanation was answered")
    p.js("document.querySelector('#nt-time').value='20:15'")
    click(p, "#nt-yes")
    p.wait("window.__calls.some(function(c){return c[0]==='LocalNotifications.schedule'})", 5)
    order = p.js("window.__calls.map(function(c){return c[0]}).filter(function(n){return /requestPermissions|schedule/.test(n)})")
    check(order[0].endswith("requestPermissions"), f"{tag}: a reminder was set before permission: {order}")
    check(len(calls(p, "LocalNotifications.requestPermissions")) == 1, f"{tag}: permission asked more than once")
    check(outside(p, b) == [], f"{tag}: contacted {outside(p, b)[:3]}")
    check(p.js("!navigator.serviceWorker.controller") and p.js("navigator.serviceWorker.getRegistrations().then(function(r){return r.length})") == 0, f"{tag}: a service worker is registered")
    check(p.errors == [], f"{tag}: {p.errors}")

    # "No, thanks" means the phone never asks
    q = phone(b, storage=state())
    finish_topic(q, "Speed limits")
    q.wait("!!document.querySelector('#nt-no')", 5)
    click(q, "#nt-no")
    time.sleep(1)
    check(not calls(q, "LocalNotifications.requestPermissions"), "no thanks: the phone asked anyway")
    finish_topic(q, "Signs")
    time.sleep(1.6)
    check(q.js("!document.querySelector('#nt-yes')"), "no thanks: we ask again after the next topic")


def finish_topic(p, topic=None):
    """Lesson and questions of one topic, answered through the app's own buttons."""
    if topic:
        click(p, ".tab[data-view=feed]")
        p.js(f"document.querySelector('[data-pk-topic=\"{topic}\"]').click()")
    else:
        click(p, ".tab[data-view=home]")
        click(p, "#v-home .btn.pop")
    return p.js("""new Promise(function(ok){ var n = 0; (function step(){ var v = document.querySelector('#v-feed'); if (v.querySelector('.unit-done')) return ok(true); if (n++ > 160) return ok(false);
      var b = v.querySelector('[data-act=pr-next]') || v.querySelector('.nextbar .btn') || v.querySelector('.milestone [data-act=m-next]');
      if (!b){ var o = v.querySelector('.opt[data-o]:not([disabled]), .opt[data-m]:not([disabled])'), s = v.querySelector('.spot-b, .mp-spot'), i = v.querySelector('input.inp');
        if (v.querySelector('.ord-b')) [...v.querySelectorAll('.ord-b')].forEach(function(x){ x.dispatchEvent(new MouseEvent('click', {bubbles:true})); });
        if (i){ i.value = '1'; i.dispatchEvent(new Event('input', {bubbles:true})); }
        if (o) o.click(); else if (s) s.dispatchEvent(new MouseEvent('click', {bubbles:true}));
        b = [...v.querySelectorAll('.qcard .btn')].filter(function(x){ return !x.disabled && x.offsetParent && /check|answer/i.test(x.textContent); })[0]; }
      if (b) b.click(); setTimeout(step, 60); })(); })""")


def reminders(b):
    """Dates and times on the Dutch clock, across the change to summer time, around the exam and the daily goal."""
    seed = state(exam={"drive": {"when": "date", "date": "2027-03-30"}})
    seed["klaarRemind"] = json.dumps({"on": True, "asked": True, "time": "19:00"})
    p = phone(b, storage=dict(seed, __perm="granted"))
    # stand still at noon on 25 March 2027: the clock goes forward on the 28th, the exam is on the 30th
    p.call("Page.addScriptToEvaluateOnNewDocument", source="""(function(){ var R = Date, off = new R(2027, 2, 25, 12).getTime() - R.now();
      function D(a){ if (!(this instanceof D)) return new R(R.now() + off).toString(); var x = arguments.length ? new (Function.prototype.bind.apply(R, [null].concat([].slice.call(arguments)))) : new R(R.now() + off); Object.setPrototypeOf(x, D.prototype); return x; }
      D.prototype = Object.create(R.prototype); D.prototype.constructor = D; D.now = function(){ return R.now() + off; }; D.UTC = R.UTC; D.parse = R.parse; window.Date = D; })();""")
    p.open("store/www/")
    p.wait("window.__calls.some(function(c){return c[0]==='LocalNotifications.schedule'})", 6)
    got = {n["id"]: n for n in calls(p, "LocalNotifications.schedule")[-1]["notifications"]}
    at = {k: v["schedule"]["at"] for k, v in got.items()}
    check(at.get(7100) == "2027-03-25T18:00:00.000Z", f"reminders: today at 19:00 is {at.get(7100)}")
    check(at.get(7103) == "2027-03-28T17:00:00.000Z", f"reminders: 19:00 after the clock change is {at.get(7103)}")
    check(sorted(k for k in at if k < 7200) == [7100, 7101, 7102, 7103, 7104], f"reminders: daily ones do not stop before the exam: {sorted(at)}")
    check(at.get(7201) == "2027-03-29T16:00:00.000Z" and at.get(7202) == "2027-03-30T05:30:00.000Z", f"reminders: exam ones at {at.get(7201)} and {at.get(7202)}")
    check("5 days to your exam" in got[7100]["body"], "reminders: days to the exam: " + got[7100]["body"])
    check("tomorrow" in got[7104]["body"], "reminders: the evening before says " + got[7104]["body"])
    check(all(n.get("isExactNotification") is False for n in got.values()), "reminders: an Android phone would open the settings for exact alarms instead of planning them")
    first = calls(p, "LocalNotifications.cancel")
    check(first and {7100, 7113, 7201, 7202} <= {x["id"] for x in first[-1]["notifications"]}, "reminders: old ones are not cancelled first")

    # goal reached: no reminder left for today
    n = p.js("(function(){ var s = KLAAR.state(), k = new Date(), d = k.getFullYear() + '-0' + (k.getMonth() + 1) + '-' + k.getDate(); s.t.drive.right[d] = 30; return KLAAR_NATIVE.reminders(new Date()).map(function(x){return x.id}); })()")
    check(7100 not in n and 7101 in n, f"reminders: goal reached, but the list is {n}")

    # another time, then off, from the profile
    click(p, "#prof-btn")
    p.js("var t = document.querySelector('#nt-at'); t.value = '08:30'; t.dispatchEvent(new Event('change'))")
    time.sleep(1)
    last = {x["id"]: x["schedule"]["at"] for x in calls(p, "LocalNotifications.schedule")[-1]["notifications"]}
    check(last.get(7101) == "2027-03-26T07:30:00.000Z", f"reminders: after changing the time: {last.get(7101)}")
    done, cancelled = len(calls(p, "LocalNotifications.schedule")), len(calls(p, "LocalNotifications.cancel"))
    click(p, "[data-nt=off]")
    time.sleep(1)
    check(len(calls(p, "LocalNotifications.cancel")) > cancelled and len(calls(p, "LocalNotifications.schedule")) == done, "reminders: switching off does not cancel them")
    check(p.js("document.querySelector('[data-nt=off]').getAttribute('aria-pressed')") == "true", "reminders: profile does not show Off")
    check(p.errors == [], f"reminders: {p.errors}")

    # a rough date ("in 4 weeks") is not an exam day, and a licence that can be exchanged gets none without a typed date
    for what, prof, want in (("rough date", {"at": int(time.time() * 1000), "exam": {"drive": {"when": "4w"}}}, []),
                             ("exchange, no date", {"drive": "abroad", "lic": {"from": "eu"}}, []),
                             ("exchange, typed date", {"drive": "abroad", "lic": {"from": "eu"}, "exam": {"drive": {"when": "date", "date": "2099-01-02"}}}, [7201, 7202])):
        q = phone(b, storage=dict(state(**prof), klaarRemind=seed["klaarRemind"]))
        ids = q.js("KLAAR_NATIVE.reminders(new Date()).map(function(x){return x.id}).filter(function(x){return x > 7200})")
        check(ids == want, f"reminders, {what}: exam ones are {ids}")

    # the phone says no
    q = phone(b, storage=state())
    q.js("window.__deny = true")
    click(q, "#prof-btn")
    click(q, "[data-nt=on]")
    q.wait("!!document.querySelector('#nt-open')", 5)
    check(not calls(q, "LocalNotifications.schedule"), "permission refused: a reminder was set anyway")
    click(q, "#nt-open")
    check(len(calls(q, "KlaarNative.openSettings")) == 1, "permission refused: no way to the phone's settings")


def going_back(b):
    """Android back: dialog, sub-screen, Today, out."""
    p = phone(b, "android", storage=state())
    back, view = "__fire('App.backButton', {})", "document.body.getAttribute('data-view')"
    left = lambda: len(calls(p, "App.minimizeApp"))
    click(p, ".tab[data-view=learn]")
    click(p, "#prof-btn")
    p.js("KLAAR.sheet('<h2>Test</h2>')")
    p.js(back); time.sleep(0.4)
    check(p.js("!document.querySelector('#ov')") and p.js(view) == "profile", "back: does not close the sheet first")
    p.js(back)
    check(p.js(view) == "learn", f"back: from the profile to {p.js(view)}")
    p.js(back)
    check(p.js(view) == "home" and left() == 0, "back: a tab does not go to Today")
    p.js(back)
    check(left() == 1, "back: on Today the app does not close")
    # in a topic: to the choices, then Today. In a mock with answers: asks first
    click(p, ".tab[data-view=feed]")
    click(p, "#v-feed [data-pk=mix]")
    p.js(back)
    check(p.js("!!document.querySelector('#v-feed [data-pk=mix]')") and p.js(view) == "feed", "back: a question does not go to the choices")
    p.js("KLAAR.start('mock'); window.confirm = function(m){ window.__asked = m; return false; }; document.querySelector('#v-exams .opt[data-o]') && document.querySelector('#v-exams .opt[data-o]').click()")
    p.js("(function(){ for (var i = 0; i < 6 && !window.__got; i++){ var o = document.querySelector('#v-exams .opt[data-o]'); if (o){ o.click(); window.__got = 1; } else document.querySelector('#v-exams [data-act=fwd]').click(); } })()")
    p.js(back)
    check(p.js("!!window.__asked && !!document.querySelector('#x-timer')"), "back: a mock with answers stops without asking")
    # privacy opens in the app, above an open form that is still there afterwards
    p.js("window.confirm = function(){ return true; }"); p.js(back)
    click(p, "#prof-btn")
    p.js("document.querySelector('#v-profile .more').open = true; document.querySelector('.prof-links a[href=\"privacy/\"]').click()")
    p.wait("!!document.querySelector('#onb.legal h1')", 5)
    check("In this app" in p.js("document.querySelector('#onb').innerText"), "privacy: the part about this app is missing")
    p.js(back)
    check(p.js("!document.querySelector('#onb')") and p.js(view) == "profile", "back: does not close the privacy page")
    check(p.errors == [], f"back: {p.errors}")


def native_side(b):
    """Tabs, widgets, the exam timer, shortcuts, haptics, links, sharing."""
    exam = time.strftime("%Y-%m-%d", time.localtime(time.time() + 12 * 86400))
    p = phone(b, storage=state(name="Test Person", exam={"drive": {"when": "date", "date": exam}}))
    p.wait("window.__calls.some(function(c){return c[0]==='KlaarNative.widget'})", 5)
    w = calls(p, "KlaarNative.widget")[-1]
    check(w["exam"] == exam and w["goal"] == 30 and w["right"] == 0 and w["next"], f"widget data: {w}")
    check("Test" not in json.dumps(w), "widget data holds the person's name")
    check(p.js("getComputedStyle(document.querySelector('.tabbar')).display") == "none", "iPhone: the web tab bar is still shown under the native one")
    check(calls(p, "KlaarNative.tabs")[-1] == {"selected": "home", "hidden": False}, "tabs at start: " + json.dumps(calls(p, "KlaarNative.tabs")[-1]))
    p.js("__fire('KlaarNative.tab', {id:'learn'})")
    check(p.js("document.body.getAttribute('data-view')") == "learn", "native tab does not change the screen")
    time.sleep(0.1)
    check(calls(p, "KlaarNative.tabs")[-1]["selected"] == "learn", "tabs: the native bar is not told")
    p.js("KLAAR.sheet('<h2>Test</h2>')"); time.sleep(0.2)
    check(calls(p, "KlaarNative.tabs")[-1]["hidden"] is True, "tabs: still shown over a dialog")
    p.js("KLAAR.closeSheet()"); time.sleep(0.5)
    check(calls(p, "KlaarNative.tabs")[-1]["hidden"] is False, "tabs: do not come back after a dialog")

    # a shortcut, a widget tap and a web address all end in the same few places
    p.js("__fire('KlaarNative.route', {place:'practice'})")
    check(p.js("!!document.querySelector('#v-feed #qcard') && KLAAR.today() === 0"), "shortcut: ten questions does not start")
    n = len(calls(p, "Haptics.impact")) + len(calls(p, "Haptics.notification"))
    check(p.js("KLAAR.start('nonsense')") is False, "start: takes an unknown place")
    p.js("__fire('App.appUrlOpen', {url:'klaardrive://evil/../x'}); __fire('App.appUrlOpen', {url:'https://example.com/mock'})")
    check(p.js("document.body.getAttribute('data-view')") == "feed", "an unknown address moves the app")
    p.js("(function(){ for (var i = 0; i < 30; i++){ var o = document.querySelector('#v-feed .opt[data-o]:not([disabled])'); if (o){ o.click(); return; } KLAAR.start('practice'); } })()")
    check(len(calls(p, "Haptics.impact")) + len(calls(p, "Haptics.notification")) == n + 1, "haptics: an answer is not felt")
    p.js("__fire('App.appUrlOpen', {url:'klaardrive://mock'})")
    check(p.js("!!document.querySelector('#x-timer')"), "address: the mock does not start")
    m = calls(p, "KlaarNative.mockStart")
    check(len(m) == 1 and m[0]["total"] == 50 and m[0]["at"] == 1 and 1700e3 < m[0]["end"] - time.time() * 1000 <= 1801e3, f"exam timer: {m}")
    check(calls(p, "KlaarNative.tabs")[-1]["hidden"] is True, "mock: tabs still shown")
    click(p, "#v-exams [data-act=fwd]")
    check(calls(p, "KlaarNative.mockUpdate")[-1]["at"] == 2, "exam timer: not told about question 2")
    p.js("__fire('KlaarNative.route', {place:'mock'})")
    check(len(calls(p, "KlaarNative.mockStart")) == 1, "shortcut during a mock starts another one")
    ends = len(calls(p, "KlaarNative.mockEnd"))
    click(p, "#v-exams [data-act=quit]")
    check(len(calls(p, "KlaarNative.mockEnd")) == ends + 1, "exam timer: goes on after stopping")

    # links and sharing
    p.js("(function(){ var a = document.createElement('a'); a.href = 'https://www.rdw.nl/en'; a.target = '_blank'; a.textContent = 'x'; document.querySelector('#main').appendChild(a); a.click(); a.remove(); })()")
    check(calls(p, "Browser.open") == [{"url": "https://www.rdw.nl/en"}], "links: do not open in the in-app browser")
    click(p, "#prof-btn")
    p.js("document.querySelector('#v-profile .more').open = true")
    click(p, "[data-act=share-app]")
    share = calls(p, "Share.share")[-1]
    check(share["url"] == json.loads((STORE / "app.json").read_text())["shareUrl"], f"share: {share}")
    click(p, "[data-act=bk-save]")
    p.wait("window.__calls.filter(function(c){return c[0]==='Share.share'}).length > 1", 5)
    check(calls(p, "Share.share")[-1]["files"][0].startswith("file:///cache/klaar-backup-"), "backup: not shared as a file")
    check(not p.js("document.querySelector('#v-profile').innerText.includes('Anonymous stats')"), "profile: a switch for counts that do not exist")

    # progress survives a cleared web view, but not "Delete everything"
    p.js("KLAAR.finish('drive', 50)"); time.sleep(1)
    p.js("localStorage.removeItem('klaarStateV1')"); p.open("store/www/")
    p.wait("KLAAR.goal() === 50", 6)
    p.js("window.confirm = function(){ return true; }")
    click(p, "#prof-btn")
    p.js("document.querySelector('#v-profile .more').open = true; document.querySelector('[data-act=wipe]').click()")
    time.sleep(1.5)
    check(p.js("KLAAR.needsSetup() && KLAAR.goal() !== 50"), "delete everything: the copy brings the progress back")
    check(outside(p, b) == [], f"contacted {outside(p, b)[:3]}")
    check(p.errors == [], f"native side: {p.errors}")


def layout(b):
    """iPhone, small iPhone with large text, iPad both ways: nothing wider than the screen, no errors."""
    for tag, size, scale in (("iPhone", (390, 844), 1), ("small iPhone, large text", (375, 667), 1.6), ("iPad", (820, 1180), 1), ("iPad on its side", (1180, 820), 1), ("iPad split view", (507, 1180), 1)):
        p = phone(b, storage=state(), size=size, dark="small" in tag)
        p.js(f"__fire('KlaarNative.textScale', {{scale:{scale}}})")
        p.wait("!document.querySelector('#intro')", 5)
        time.sleep(1)
        for v in ("home", "learn", "feed", "exams"):
            click(p, f".tab[data-view={v}]")
            wide = p.js("(function(){ var m = document.querySelector('#main'); return m.scrollWidth - m.clientWidth; })()")
            check(wide <= 0, f"{tag}, {v}: {wide}px wider than the screen")
        check(p.js("document.documentElement.classList.contains('shell') && document.querySelector('#main').getBoundingClientRect().bottom <= innerHeight + 1"), f"{tag}: the app is taller than the screen")
        check(p.errors == [], f"{tag}: {p.errors}")

    # Android lets text grow to twice its size: the way to the profile (privacy, delete account) must stay on the screen
    p = phone(b, storage=state(), size=(360, 740))
    p.wait("!document.querySelector('#intro')", 5)
    p.js("document.querySelectorAll('.brand-word, .cf-btn').forEach(function(e){ e.style.fontSize = 2 * parseFloat(getComputedStyle(e).fontSize) + 'px'; })")
    for what in ("#prof-btn", "#confusing"):
        x = p.js(f"(function(){{ var r = document.querySelector('{what}').getBoundingClientRect(); return [r.left, r.right]; }})()")
        check(x[0] >= 0 and x[1] <= 360, f"text at 200%: {what} is off the screen, {x}")


if __name__ == "__main__":
    if not shutil.which("node"):
        print("skipped: store/build.mjs needs Node (nodejs.org). The web app does not.")
        sys.exit(0)
    r = subprocess.run(["node", str(STORE / "build.mjs")], capture_output=True, text=True)
    if r.returncode:
        sys.exit("store build failed: " + r.stderr)
    built()
    left_out()
    store_texts()
    with Browser() as b:
        for part in (first_topic, reviewed, second_screens, exam_kept, exam_ways_out, fourth_screens, reminders, going_back, native_side, layout):
            try:
                part(b)
            except Exception as e:
                failures.append(f"{part.__name__}: {e}")
            b.close_pages()
    print("\n".join("FAIL " + f for f in failures) or "store: all good")
    sys.exit(1 if failures else 0)
