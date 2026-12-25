"""The street in the app: python3 tests/guide.py

The guided lesson (watch, try, test), the traffic light of a result, and that nothing saved gets lost. With a live street (WebGL).
 - drives: at every moment of every drive nobody comes closer than 70 cm to anybody
 - lesson: hold to drive, the world stops, a wrong and a right try. Nothing of it counts as an answer; your place is kept
 - result: ten questions that cover all rules, right answers turn the light green, a mistake leads back to exactly that rule
 - saved: progress saved by the live version (tests/data/live-progress.json, made with version b221c196fe) opens unchanged
 - still: when nothing moves nothing is drawn, a mock exam shows no street, and the street starts without internet
 - big: with letters twice as large the main button can still be reached
"""
import concurrent.futures, json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

failures = []
LIVE = "window.KLAAR_STREET && KLAAR_STREET.live()"
RULES = ["rightFirst", "bikeFirst", "tramFirst", "signsWin", "turnStraight", "leftWaits"]


def check(ok, what):
    if not ok:
        failures.append(what)
    return ok


def state(**drive):
    return {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": int(time.time() * 1000), "drive": "new"}, "t": {"drive": drive}}),
            "klaarInstallHint": "no"}


def small(p):
    """Far fewer pixels, the same layout: without a graphics card the live street is slow to draw (GitHub: one or two pictures a second)."""
    p.call("Emulation.setDeviceMetricsOverride", width=390, height=844, deviceScaleFactor=0.4, mobile=True)
    return p


def saved(p):
    return json.loads(p.js("localStorage.klaarStateV1"))["t"]["drive"]


def tap(p, sel, seconds=20):
    q = json.dumps(sel)
    p.wait(f"!!document.querySelector({q})", seconds)
    p.js(f"document.querySelector({q}).click()")


def text(p, sel):
    return p.js(f"(document.querySelector({json.dumps(sel)})||{{innerText:''}}).innerText")


GAPS = r"""
(function(){
  function box(q){ var s = Math.sin(q.turn), c = Math.cos(q.turn); return [[1,1],[1,-1],[-1,-1],[-1,1]].map(function(k){ return [q.x + k[0]*q.half*c + k[1]*q.len*s, q.y - k[0]*q.half*s + k[1]*q.len*c]; }); }
  function seg(p, a, b){ var dx = b[0]-a[0], dy = b[1]-a[1], k = Math.max(0, Math.min(1, ((p[0]-a[0])*dx + (p[1]-a[1])*dy) / (dx*dx + dy*dy))); return Math.hypot(p[0]-a[0]-k*dx, p[1]-a[1]-k*dy); }
  function inside(p, B){ var s = 0; for (var i = 0; i < 4; i++){ var a = B[i], b = B[(i+1)%4]; s += (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]) > 0 ? 1 : -1; } return Math.abs(s) === 4; }
  function gap(A, B){ var m = 1e9; [[A, B], [B, A]].forEach(function(x){ x[0].forEach(function(p){ if (inside(p, x[1])) m = 0; for (var i = 0; i < 4; i++) m = Math.min(m, seg(p, x[1][i], x[1][(i+1)%4])); }); }); return m; }
  var out = [], G = KLAAR_GUIDE_LESSON;
  ["WATCH", "TRY"].forEach(function(b){ G.ORDER.forEach(function(r){ var sc = G[b][r]; Object.keys(sc.run).forEach(function(h){
    var m = 1e9, at = 0, jump = 0, last = null;
    for (var t = -sc.pre; t <= sc.run[h].T; t += .05){ var l = sc.at(h, t), B = l.map(box);
      for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++){ var g = gap(B[i], B[j]); if (g < m){ m = g; at = t; } }
      if (last) l.forEach(function(q, i){ jump = Math.max(jump, Math.hypot(q.x - last[i].x, q.y - last[i].y) / .05); }); last = l; }
    out.push([b + " " + r + " " + h, m, at, jump]); }); }); });
  return out;
})()
"""


def drives(b):
    p = b.page()
    p.open("?still")
    rows = p.js(GAPS)
    check(len(rows) >= 24, f"only {len(rows)} drives")
    for name, gap, at, fast in rows:
        check(gap >= 0.7, f"{name}: somebody comes within {gap:.2f} m at {at:.1f} s")
        check(fast <= 12.6, f"{name}: somebody moves at {fast * 3.6:.0f} km/h")
    print(f"drives: {len(rows)}, nobody closer than {min(r[1] for r in rows):.2f} m")


def skip(p):
    """To just before the end of this piece of road: the drive itself is only longer, not different."""
    p.js("(function(){ var G = KLAAR_GUIDE_LESSON, g = G.state(); g.time = g.ph === 'pre' ? -.1 : G[g.beat === 'try' ? 'TRY' : 'WATCH'][g.rule].run[g.how].T - .1; })()")


def phase(p, ph):
    p.wait(f"(KLAAR_GUIDE_LESSON.state()||{{}}).ph === '{ph}'", 60)


def settled(p):
    """Until the picture stands still: it slides up to make room for a panel, which takes seconds on a slow computer."""
    for _ in range(30):
        n = p.js("KLAAR_STREET.drawn")
        time.sleep(1.5)
        if p.js("KLAAR_STREET.drawn") == n:
            return
    check(False, "the picture never stands still")


def beat(p):
    return text(p, ".gd-beats [aria-current]")


def lesson(b):
    p = small(b.page(storage=state()))
    p.open()
    p.wait(LIVE, 40)
    tap(p, "#v-home [data-act=plan-go]")
    p.wait("!!document.querySelector('.gd h1')")
    check("Only the test at the end counts" in text(p, ".gd-p"), "intro: does not say what counts")
    tap(p, "[data-act=gd-start]")
    check(beat(p) == "Watch" and not p.js("!!document.querySelector('.gd [data-try]')"), "watch: something is asked before the rule is shown")
    # hold: it drives. let go: it stands still again
    p.wait("!!document.querySelector('[data-act=gd-go]')")
    ev = "document.querySelector('[data-act=gd-go]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}))"
    t0 = p.js("KLAAR_GUIDE_LESSON.state().time")
    p.js(ev)
    time.sleep(0.5)
    p.wait(f"KLAAR_GUIDE_LESSON.state().time > {t0} + .3 || KLAAR_GUIDE_LESSON.state().ph === 'stop'", 60)
    p.js("dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    let_go = p.js("KLAAR_GUIDE_LESSON.state().time")
    # the car slows down in a few pictures, so on a slow computer that takes longer. After that nothing moves and nothing is drawn
    for _ in range(12):
        time.sleep(1.5)
        a, n = p.js("[KLAAR_GUIDE_LESSON.state().time, KLAAR_STREET.drawn]")
        time.sleep(1.5)
        c, m = p.js("[KLAAR_GUIDE_LESSON.state().time, KLAAR_STREET.drawn]")
        if n == m:
            break
    check(a - let_go < 0.8, f"after letting go it drives on for {a - let_go:.1f} s")
    check(a == c and p.js("KLAAR_GUIDE_LESSON.state().ph") == "pre", f"letting go does not stop the drive: {a} to {c}")
    check(n == m, f"standing still, the street is drawn {m - n} times a second")
    p.js("document.querySelector('[data-act=gd-go]').click()")   # keyboard and screen reader: once is enough
    skip(p)
    phase(p, "stop")
    panel = text(p, ".gd-p")
    check("whoever comes from your right" in panel and "Why?" in panel and "Source" in panel, f"watch: rule, why or source is missing: {panel[:200]!r}")
    check(p.js("document.querySelectorAll('.gd-pts b').length") > 0, "watch: nothing is pointed at")
    settled(p)
    low = p.js("(function(){ var top = document.querySelector('.gd-p').getBoundingClientRect().top; return [...document.querySelectorAll('.gd-pts i')].every(i => i.getBoundingClientRect().bottom < top); })()")
    check(low, "watch: the panel covers what the picture points at")
    tap(p, "[data-act=gd-on]"); skip(p); phase(p, "end")
    tap(p, "[data-act=gd-bad]"); skip(p); phase(p, "end")
    check("brake" in text(p, ".gd-p"), "watch: what goes wrong is not told")
    tap(p, "[data-act=gd-try]")
    check(beat(p) == "Try" and "does not count" in text(p, ".gd-note"), "try: does not say it is practice")
    p.js("document.querySelector('[data-act=gd-go]').click()"); skip(p); phase(p, "stop")
    check(p.js("document.querySelector('.gd-hint').hidden"), "try: the rule is shown before it is asked for")
    tap(p, "[data-act=gd-hint]")
    check("No signs, no lines" in text(p, ".gd-hint"), "try: the hint is not the rule")
    tap(p, "[data-try='1']"); skip(p); phase(p, "end")
    check("Not quite" in text(p, ".gd-p") and not saved(p).get("tried"), "try: a wrong answer is not told, or saved as tried")
    tap(p, "[data-act=gd-retry]"); tap(p, "[data-try='0']"); skip(p); phase(p, "end")
    s = saved(p)
    check(list(s.get("tried", {})) == ["rightFirst"], f"try: not saved as a tried step: {s.get('tried')}")
    check(not s["ans"] and not s["seen"] and not s["wrong"] and not s["days"], f"try: counted as an answer: {s}")
    # away and back: the place is kept
    tap(p, "[data-act=gd-next]"); tap(p, "[data-act=gd-leave]")
    p.open()
    p.wait(LIVE, 40)
    tap(p, "#v-home [data-act=plan-go]")
    p.wait("!!document.querySelector('.gd h1')")
    check(text(p, "[data-act=gd-start]") == "Go on with rule 2", f"your place is lost: {text(p, '[data-act=gd-start]')!r}")
    check(not p.errors, f"lesson: page errors: {p.errors[:3]}")
    print("lesson: watch, wrong, try, hint, kept")


ANSWER = r"""
(function(ok){
  var v = document.querySelector('#v-feed'), id = document.querySelector('#qcard').getAttribute('data-qid'), t = v.querySelector('.qtext').textContent;
  var q = DRIVE.QUESTIONS.concat(EXTRA.drive).filter(function(x){ return x && x.q === t; })[0], b = [...v.querySelectorAll('.opt')];
  if (!q) return 'no question ' + t;
  if (q.kind === 'order'){ var a = q.ans.slice(); if (!ok) a.reverse(); a.forEach(function(i){ var n = q.map.items.filter(function(m){ return m.id === i; })[0]; v.querySelector('[data-id="' + i + '"].ord-b').click(); }); v.querySelector('[data-act=ord-check]').click(); }
  else if (q.kind === 'multi'){ (ok ? q.cs : [q.o.findIndex(function(_, i){ return q.cs.indexOf(i) < 0; })]).forEach(function(i){ v.querySelector('.opt[data-m="' + i + '"]').click(); }); v.querySelector('[data-act=multi-check]').click(); }
  else v.querySelector('.opt[data-o="' + (ok ? q.c : (q.c + 1) % q.o.length) + '"]').click();
  return id;
})(OK)
"""


def ten(p, wrong=()):
    ids = []
    for i in range(10):
        p.wait("!!document.querySelector('#v-feed #qcard') && !document.querySelector('#v-feed [data-act=next]')")
        time.sleep(0.25)
        ids.append(p.js(ANSWER.replace("(OK)", "(false)" if i in wrong else "(true)")))
        p.wait("!!document.querySelector('#v-feed [data-act=next]')", 5)
        yield i, ids
        tap(p, "#v-feed [data-act=next]")
    p.wait("!!document.querySelector('.unit-done')")


def result(b):
    now = int(time.time() * 1000)
    p = small(b.page(storage=state(tried={r: now for r in RULES})))
    p.open()
    p.wait(LIVE, 40)
    tap(p, "#v-home [data-act=plan-go]")
    p.wait("!!document.querySelector('.gd h1')")
    check(beat(p) == "Test", "all rules tried, but the test is not next")
    tap(p, "[data-act=gd-start]")
    needs = p.js("KLAAR_GUIDE_LESSON.NEEDS")
    for i, ids in ten(p, wrong=(0, 1, 2)):
        if i == 0:
            check(p.js("document.querySelectorAll('.lamps i').length") == 10 and "0 right" in p.js("document.querySelector('.lamps').getAttribute('aria-label')"), "the ten lamps are wrong")
            tap(p, "[data-act=review]")   # a mistake: that rule, and back to the question
            p.wait("!!KLAAR_GUIDE_LESSON.state()")
            check(p.js("KLAAR_GUIDE_LESSON.state().rule") == needs[ids[0]][0], f"{ids[0]}: another rule is shown")
            tap(p, "[data-act=gd-leave]")
            p.wait("!!document.querySelector('#v-feed [data-act=next]')")
            check(p.js("document.querySelector('#qcard').getAttribute('data-qid')") == ids[0], "after the rule you are not back at the question")
    check(set(RULES) <= {needs[i][0] for i in ids}, f"the test does not cover every rule: {ids}")
    check(text(p, ".res h2") == "Not klaar yet" and "7 of 10 right" in text(p, ".res"), f"result: {text(p, '.res')[:120]!r}")
    check(p.js("KLAAR_STREET.frame().light.on") == "red", "7 of 10 and the light is not red")
    check(p.js("document.querySelectorAll('.res [data-rule]').length") == len({needs[i][0] for i in ids[:3]}), "the missed rules are not listed")
    # only the missed ones again, now right: green
    p.js("window.__n = document.querySelector('.res')")
    tap(p, "[data-act=u-next]")
    for _ in range(3):
        p.wait("!!document.querySelector('#v-feed #qcard') && !document.querySelector('#v-feed [data-act=next]')")
        time.sleep(0.25)
        p.js(ANSWER.replace("(OK)", "(true)"))
        tap(p, "#v-feed [data-act=next]")
    p.wait("!!document.querySelector('.unit-done')")
    check(text(p, ".res h2") == "Priority is klaar", f"all right in the end, but: {text(p, '.res h2')!r}")
    p.wait("KLAAR_STREET.frame().light.on === 'green'", 15)
    check(saved(p)["ans"] == 13, f"the test does not count: {saved(p)['ans']} answers")
    # a mock exam: no street at all
    tap(p, ".tab[data-view=exams]")
    tap(p, "#v-exams .row[data-m=quick]")
    p.wait("!!document.querySelector('#v-exams .qtext')")
    check(p.js("document.querySelector('#street').hidden && document.body.getAttribute('data-scene') === 'none'"), "a mock exam shows the street")
    check(not p.errors, f"result: page errors: {p.errors[:3]}")
    print("result: seven of ten is red, the missed ones again is green, a mock exam has no street")


def kept(b):
    old = json.loads((Path(__file__).parent / "data/live-progress.json").read_text())
    before = json.loads(old["klaarStateV1"])
    p = b.page(storage=old)
    p.open()
    p.wait("!!document.querySelector('#v-home .rl')", 30)
    for v in ("learn", "feed", "exams", "home"):
        p.js(f"document.querySelector('.tab[data-view={v}]').click()")
        time.sleep(0.4)
    after = json.loads(p.js("localStorage.klaarStateV1"))
    for k, v in before["t"]["drive"].items():
        got = after["t"]["drive"].get(k)
        same = all(got.get(x) == y for x, y in v.items()) if isinstance(v, dict) and isinstance(got, dict) else got == v
        check(same, f"saved by the live version, changed here: {k}: {v} is now {got}")
    for k in ("prof", "goal", "streak", "days", "onboarded"):
        check(before.get(k) == after.get(k), f"saved by the live version, changed here: {k}")
    check(not p.js("!!document.querySelector('#setup, #onb')"), "somebody with progress gets the setup again")
    check(not p.errors, f"saved: page errors: {p.errors[:3]}")
    print("saved: progress of the live version is all there")


def offline(b):
    p = small(b.page(storage=state()))
    p.open()
    p.wait(LIVE, 40)
    p.wait("caches.open('x').then(async () => { for (const k of await caches.keys()) if (k.startsWith('klaar-street-') && (await (await caches.open(k)).keys()).length >= 10) return true; return false; })", 40)
    b.httpd.shutdown(); b.httpd.server_close()
    p.call("Page.reload")
    time.sleep(1)
    p.wait("document.readyState === 'complete' && !!window.KLAAR", 20)
    p.wait("KLAAR_STREET.state() === 'live' || KLAAR_STREET.state() === 'still'", 40)
    check(p.js("KLAAR_STREET.live()"), "without internet the street does not start")
    print("still: the street starts without internet")


def big(b):
    for w, h in ((390, 844), (320, 568)):
        p = b.page(storage=state())
        p.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=True)
        p.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
        p.open("?still")
        p.js("document.documentElement.style.fontSize = '32px'")
        tap(p, "#v-home [data-act=plan-go]")
        for step in ("[data-act=gd-start]", "[data-act=gd-on]", "[data-act=gd-try]", "[data-try='1']", "[data-act=gd-retry]"):
            p.wait(f"!!document.querySelector({json.dumps(step)})")
            reach = p.js("""(function(s){ var e = document.querySelector(s); e.scrollIntoView({block:'nearest'}); var r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 30));
                return [r.left >= 0 && r.right <= innerWidth + 1 && !!x && (e === x || e.contains(x)), Math.round(r.top), Math.round(r.bottom), x && x.className]; })(%s)""" % json.dumps(step))
            check(reach[0], f"large letters at {w}x{h}: {step} cannot be reached: {reach[1:]}")
            tap(p, step)
        check(not p.errors, f"large letters: page errors: {p.errors[:3]}")
    print("big: every main button can be reached with letters twice as large")


LIVE_PARTS = ("lesson", "result", "offline")


def main():
    want = sys.argv[1:] or ["drives", "kept", "big", "lesson", "result", "offline"]

    def one(name):
        try:
            with Browser(webgl=name in LIVE_PARTS) as b:
                globals()[name](b)
        except Exception as e:
            failures.append(f"{name}: stopped: {type(e).__name__}: {str(e)[:400]}")

    live = [n for n in want if n in LIVE_PARTS]
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        list(pool.map(one, [n for n in want if n not in LIVE_PARTS]))
    for n in live:      # the live street needs the whole computer
        one(n)
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
