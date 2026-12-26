"""The street in the app: python3 tests/guide.py

The guided lesson (three rides: watch, try, test; its traffic is in tests/ride.py), the traffic light of a result, and that nothing saved gets lost. With a live street (WebGL).
 - lesson: hold to drive or drive for me, the world stops, a mistake, back one rule; the main button never moves
 - rides: all three rides to the end, with wrong and right choices. What you miss in Try comes back, Test says nothing until the end; your place is kept
 - result: the traffic light, a question card leads back to exactly its rule, a mock exam has no street
 - camera: it never swings
 - closed: the place in a ride survives closing the tab, closing the browser, and a browser that is stopped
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


def skip(p):
    """To just before the end of this piece of road: the drive itself is only longer, not different."""
    p.js("KLAAR_GUIDE_LESSON.skip()")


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


def ride(p):
    return text(p, ".gd-beats [aria-current]")


def main_button(p):
    return text(p, "[data-act=gd-main]")


def go(p):
    """The main button, as a keyboard or a screen reader presses it."""
    tap(p, "[data-act=gd-main]")


def street(p):
    """What there is to know about the street you are in: its name, who has priority, and what you can choose."""
    return p.js("(function(){ var g = KLAAR_GUIDE_LESSON.state(); return {k: g.k, ph: g.ph, first: g.b.first, ids: g.b.ids.filter(function(i){ return i !== 'you'; }), how: g.how, rule: g.b.m.rule, time: g.time}; })()")


def choose(p, right=True):
    """Tap whoever goes first and answer. Wrong: nobody goes first, or somebody who does not."""
    s = street(p)
    who = s["first"] if right else [] if s["first"] else s["ids"][:1]
    for i in who:
        tap(p, f"[data-who='{i}']")
    go(p)
    return s


def start(b, drive=None, still=False):
    p = small(b.page(storage=state(**(drive or {}))))
    p.open("?still" if still else "")
    if not still:
        p.wait(LIVE, 40)
    tap(p, "#v-home [data-act=plan-go]")
    p.wait("!!document.querySelector('.gd h1')")
    return p


def lesson(b):
    """With a live street: how the car drives and stops, and that the bar and its button never move."""
    p = start(b)
    check("Klaar's own test" in text(p, ".gd-panel") and "Exams" in text(p, ".gd-panel"), "start: does not say whose test this is")
    check(p.js("document.querySelectorAll('[data-ride]').length") == 3 and ride(p) == "Watch", "start: not three rides, or Watch is not first")
    tap(p, "[data-auto='0']")
    check(saved(p)["ride"]["auto"] == 0, "hold to drive is not remembered")
    spot = "(function(){ var r = document.querySelector('[data-act=gd-main]').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })()"
    time.sleep(1)       # the screen slides in once
    at = p.js(spot)
    go(p)
    phase(p, "pre")
    check(main_button(p) == "Hold to drive", f"hold to drive: the button says {main_button(p)!r}")
    # hold: it drives. let go: it stands still again
    t0 = street(p)["time"]
    time.sleep(0.5)
    p.js("document.querySelector('[data-act=gd-main]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}))")
    p.wait(f"KLAAR_GUIDE_LESSON.state().time > {t0} + .3 || KLAAR_GUIDE_LESSON.state().ph === 'stop'", 60)
    p.js("dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    let_go = street(p)["time"]
    # the car slows down in a few pictures, so on a slow computer that takes longer. After that nothing moves and nothing is drawn
    for _ in range(12):
        time.sleep(1.5)
        a, n = p.js("[KLAAR_GUIDE_LESSON.state().time, KLAAR_STREET.drawn]")
        time.sleep(1.5)
        c, m = p.js("[KLAAR_GUIDE_LESSON.state().time, KLAAR_STREET.drawn]")
        if n == m:
            break
    check(a - let_go < 0.8, f"after letting go it drives on for {a - let_go:.1f} s")
    check(a == c and street(p)["ph"] == "pre", f"letting go does not stop the drive: {a} to {c}")
    check(n == m, f"standing still, the street is drawn {m - n} times a second")
    go(p)   # keyboard and screen reader: once is enough
    skip(p)
    phase(p, "stop")
    panel = text(p, ".gd-panel")
    check("whoever comes from your right" in panel and "Why?" in panel and "Source" in panel, f"watch: rule, why or source is missing: {panel[:200]!r}")
    check(p.js("document.querySelectorAll('.gd-pts b').length") > 0, "watch: nothing is pointed at")
    settled(p)
    low = p.js("(function(){ var top = document.querySelector('.gd-panel').getBoundingClientRect().top; return [...document.querySelectorAll('.gd-pts b')].every(i => i.getBoundingClientRect().bottom < top); })()")
    check(low, "watch: the panel covers what the picture points at")
    check(p.js(spot) == at, f"the main button moved from {at} to {p.js(spot)}")
    tap(p, "[data-act=gd-bad]")
    check("brake" in text(p, ".gd-panel"), "watch: what goes wrong is not told")
    skip(p)
    phase(p, "stop")
    go(p)
    phase(p, "after")
    tap(p, "[data-act=gd-mode]")
    check(main_button(p) == "Stop the car" and saved(p)["ride"]["auto"] == 1, "you cannot change to Drive for me on the way")
    skip(p)
    p.wait("KLAAR_GUIDE_LESSON.state().k === 'bikeFirst' && KLAAR_GUIDE_LESSON.state().ph === 'pre'", 60)
    skip(p)     # it drives by itself now
    phase(p, "stop")
    go(p)       # and on to the next rule without another touch: nothing on the way asks for one
    p.wait("KLAAR_GUIDE_LESSON.state().ph === 'after'")
    skip(p)
    p.wait("KLAAR_GUIDE_LESSON.state().k === 'tramFirst' && KLAAR_GUIDE_LESSON.state().ph === 'pre'", 60)
    skip(p)
    phase(p, "stop")
    tap(p, "[data-act=gd-back]")
    p.wait("KLAAR_GUIDE_LESSON.state().k === 'bikeFirst' && KLAAR_GUIDE_LESSON.state().ph === 'pre'", 60)
    skip(p)
    phase(p, "stop")
    tap(p, "[data-act=gd-back]")
    p.wait("KLAAR_GUIDE_LESSON.state().k === 'rightFirst' && KLAAR_GUIDE_LESSON.state().ph === 'pre'", 60)
    skip(p)
    phase(p, "stop")
    check(p.js(spot) == at, f"the main button moved from {at} to {p.js(spot)}")
    check(not p.errors, f"lesson: page errors: {p.errors[:3]}")
    print("lesson: hold, let go, drive for me, a mistake, back one rule; the button stays where it is")


def rides(b):
    """All three rides from beginning to end, with wrong and right choices. Without a live street, so there is only what is asked."""
    p = start(b, still=True)
    go(p)
    seen = []
    for i in range(6):
        phase(p, "stop")
        seen.append(street(p)["k"])
        check(not p.js("!!document.querySelector('[data-who]')"), "watch: something is asked")
        go(p)
        if p.js("KLAAR_GUIDE_LESSON.state().ph") == "after":     # what happens then, standing still
            go(p)
        if i == 2:
            phase(p, "rest")
            check("Three rules" in text(p, ".gd-panel"), "watch: no rest after three")
            tap(p, "[data-act=gd-leave]")
            p.open("?still")     # away and back: the place is kept
            tap(p, "#v-home [data-act=plan-go]")
            p.wait("!!document.querySelector('.gd h1')")
            check("rule 4" in text(p, "[data-ride=watch]"), f"your place is lost: {text(p, '[data-ride=watch]')!r}")
            go(p)
    check(seen == RULES, f"watch: shows {seen}")
    p.wait("KLAAR_GUIDE_LESSON.state().ph === 'rest'")
    check(main_button(p) == "Start ride 2", f"after Watch the button says {main_button(p)!r}")

    # Try: two mistakes, and both come back later in the same ride
    go(p)
    order, missed = [], []
    for n in range(40):
        p.wait("['stop','rest'].includes(KLAAR_GUIDE_LESSON.state().ph)")
        if p.js("KLAAR_GUIDE_LESSON.state().ph") == "rest":
            break
        k = street(p)["k"]
        check(p.js("document.querySelector('.gd-hint').hidden"), "try: the rule is shown before it is asked for")
        if n == 0:
            tap(p, "[data-act=gd-hint]")
            names = p.js("(function(){ var G = KLAAR_GUIDE_LESSON, m = G.state().b.m; return [m.rule].concat(m.also || []).map(function(r){ return G.NAMES[r]; }); })()")
            check(names and all(n in text(p, ".gd-hint") for n in names), f"try: the hint does not name {names}: {text(p, '.gd-hint')!r}")
        right = n not in (1, 2)
        choose(p, right)
        said = text(p, ".gd-panel")
        check(("Correct" in said) if right else ("Not quite" in said), f"try {k}: {'right' if right else 'wrong'}, but it says {said[:80]!r}")
        if not right:
            missed.append(k)
        order.append(k)
        if n == 3:           # in the middle of the ride the page is closed
            now = saved(p)["ride"]["now"]
            p.open("?still")
            tap(p, "#v-home [data-act=plan-go]")
            p.wait("!!document.querySelector('.gd h1')")
            check(main_button(p) == "Go on with ride 2", f"try: your place is lost: {main_button(p)!r}")
            check(saved(p)["ride"]["now"]["ans"] == now["ans"] and now["ans"], "try: your answers are lost")
            go(p)
            if street(p)["k"] == k:      # the street you were in: answered already, so it is only driven again
                phase(p, "stop"); choose(p); order.append(k)
        go(p)
    for k in missed:
        first = order.index(k)
        check(k in order[first + 2:], f"try: {k} was wrong and never comes back: {order}")
    s = saved(p)
    check(s["ride"].get("tried") and "7 of 9" in text(p, ".gd-panel"), f"try: the end says {text(p, '.gd-panel')!r}")
    check(not s["ans"] and not s["seen"] and not s["wrong"] and not s["days"], f"try: counted as an answer: {s}")

    # Test: nothing is said on the way. Two wrong is still green, three is not
    def test(wrong):
        for n in range(20):
            p.wait("!KLAAR_GUIDE_LESSON.state() || KLAAR_GUIDE_LESSON.state().ph === 'stop'")
            if not p.js("!!KLAAR_GUIDE_LESSON.state()"):
                break
            check(not p.js("!!document.querySelector('[data-act=gd-hint], .gd-hint')"), "test: there is a hint")
            check("Not quite" not in text(p, ".gd-panel") and "Correct" not in text(p, ".gd-panel"), "test: right or wrong is told on the way")
            choose(p, n >= wrong)
        p.wait("!!document.querySelector('.res')")
        return text(p, ".res")
    check(main_button(p) == "Start the test ride", f"after Try the button says {main_button(p)!r}")
    go(p)
    time.sleep(0.4)     # the words of Try fade out
    said = test(3)
    check("Not klaar yet" in said and "7 of 10 right" in said and "own test" in said, f"result: {said[:160]!r}")
    check(p.js("document.querySelectorAll('.res [data-miss]').length") == 3 and not saved(p)["ride"].get("green"), "result: not every missed moment is listed, or it is green")
    tap(p, "[data-miss]")
    phase(p, "stop")
    check(main_button(p) == "Drive on" and not p.js("!!document.querySelector('[data-who]')"), "a missed moment is asked, not shown")
    tap(p, "[data-act=gd-back]")
    p.wait("!!document.querySelector('.res')")
    tap(p, "[data-act=res-go]")
    said = test(2)
    check("Priority is klaar" in said and "8 of 10 right" in said, f"result: {said[:160]!r}")
    check(saved(p)["ride"].get("green") and saved(p)["primers"], "a green light is not saved")
    tap(p, ".tab[data-view=learn]")
    check("Klaar" in text(p, "#v-learn .ln-drive") or p.js("!!document.querySelector('#v-learn .ln-drive.done')"), f"Learn does not show the green light: {text(p, '#v-learn .ln-drive')!r}")
    check(not p.errors, f"rides: page errors: {p.errors[:3]}")
    print("rides: Watch, Try with two mistakes that come back, 7 of 10 is red, 8 of 10 is green, the place is kept")


ANSWER = r"""
(function(ok){
  var v = document.querySelector('#v-feed'), id = document.querySelector('#qcard').getAttribute('data-qid'), t = v.querySelector('.qtext').textContent;
  var q = DRIVE.QUESTIONS.concat(EXTRA.drive).filter(function(x){ return x && x.q === t; })[0], b = [...v.querySelectorAll('.opt')];
  if (!q) return 'no question ' + t;
  if (q.kind === 'order'){ var a = q.ans.slice(); if (!ok) a.reverse(); a.forEach(function(i){ v.querySelector('[data-id="' + i + '"].ord-b').click(); }); v.querySelector('[data-act=ord-check]').click(); }
  else if (q.kind === 'multi'){ (ok ? q.cs : [q.o.findIndex(function(_, i){ return q.cs.indexOf(i) < 0; })]).forEach(function(i){ v.querySelector('.opt[data-m="' + i + '"]').click(); }); v.querySelector('[data-act=multi-check]').click(); }
  else v.querySelector('.opt[data-o="' + (ok ? q.c : (q.c + 1) % q.o.length) + '"]').click();
  return id;
})(OK)
"""


def result(b):
    """The light of a result in the street, a question card that leads back to its rule, and a mock exam without a street."""
    now = int(time.time() * 1000)
    k = "e-right"
    p = start(b, {"ride": {"at": now, "seen": now, "tried": now, "now": {"k": "test", "q": [k], "i": 0, "ans": {}, "back": {}}}})
    check(main_button(p) == "Go on with ride 3", f"the test is not next: {main_button(p)!r}")
    go(p); phase(p, "pre"); skip(p); phase(p, "stop")
    choose(p, False)
    p.wait("!!document.querySelector('.res')", 60)
    check(p.js("KLAAR_STREET.frame().light.on") == "red", "0 of 1 and the light is not red")
    tap(p, "[data-act=res-cards]")
    p.wait("!!document.querySelector('#v-feed #qcard') && !document.querySelector('#v-feed [data-act=next]')")
    needs = p.js("KLAAR_GUIDE_LESSON.NEEDS")
    time.sleep(0.3)
    q = p.js(ANSWER.replace("(OK)", "(false)"))
    if q in needs:
        tap(p, "[data-act=review]")
        p.wait("!!KLAAR_GUIDE_LESSON.state()")
        check(p.js("KLAAR_GUIDE_LESSON.state().only") == needs[q][0], f"{q}: another rule is shown")
        phase(p, "pre")
        tap(p, "[data-act=gd-leave]")
        p.wait("!!document.querySelector('#v-feed [data-act=next]')")
        check(p.js("document.querySelector('#qcard').getAttribute('data-qid')") == q, "after the rule you are not back at the question")
    else:
        check(False, f"{q}: practice about Priority starts with a question without a rule")
    # a mock exam: no street at all
    tap(p, ".tab[data-view=exams]")
    tap(p, "#v-exams .row[data-m=quick]")
    p.wait("!!document.querySelector('#v-exams .qtext')")
    check(p.js("document.querySelector('#street').hidden && document.body.getAttribute('data-scene') === 'none'"), "a mock exam shows the street")
    check(not p.errors, f"result: page errors: {p.errors[:3]}")
    print("result: a red light, back to the rule of a question, a mock exam has no street")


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


def closed(b):
    """The tab is closed, the browser is closed, the browser is stopped by the phone: the street you were in and your answers are there again."""
    def back(p):
        p.open("?still")
        tap(p, "#v-home [data-act=plan-go]")
        p.wait("!!document.querySelector('.gd h1')")
        return {k: v for k, v in saved(p)["ride"]["now"].items() if v}
    p = start(b, still=True)
    tap(p, "[data-ride=try]")
    phase(p, "stop")
    choose(p); go(p); phase(p, "stop")
    want = {k: v for k, v in saved(p)["ride"]["now"].items() if v}
    check(want["i"] >= 1 and len(want["ans"]) == 1, f"nothing to keep: {want}")
    b.close_pages()
    got = back(b.page())
    check(got == want, f"the tab was closed: your place is lost: {got} / {want}")
    for kill in (False, True):
        time.sleep(6)      # the browser writes to disk every few seconds
        b.restart(kill)
        check(back(b.page()) == want, f"the browser was {'stopped' if kill else 'closed'}: your place is lost")
    print("closed: tab closed, browser closed, browser stopped: the place in the ride is kept")


def camera(b):
    """The camera never swings: round the bend up to a question, and after a turn. Worked out at 30 pictures a second."""
    now = int(time.time() * 1000)
    for ride, k, most in (("try", "t-beside", 65), ("try", "t-three", 65), ("test", "e-ring", 20)):
        p = start(b, drive={"ride": {"at": now, "seen": now, "tried": now, "now": {"k": ride, "q": [k], "i": 0, "ans": {}, "back": {}}}})
        go(p)
        phase(p, "pre")
        turns = """(function(end){ var G = KLAAR_GUIDE_LESSON, g = G.state(), a0 = null, m = 0, n = 0;
          while (KLAAR_GUIDE_LESSON.state() === g && g.time < end - .05 && n++ < 900){ G.step(1 / 30); var c = G.frame().cam, a = Math.atan2(c.at[0] - c.eye[0], c.at[1] - c.eye[1]);
            if (a0 != null) m = Math.max(m, Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))) * 30 * 180 / Math.PI); a0 = a; } return n < 900 ? m : 999; })"""
        before = p.js(f"{turns}(0)")
        skip(p)
        phase(p, "stop")
        after = 0
        if ride == "try":
            choose(p)
            after = p.js(f"{turns}(KLAAR_GUIDE_LESSON.state().b.runs.good.T)")
        check(before <= 20, f"{k}: the camera turns {before:.0f} degrees a second on the way to the question")
        check(after <= most, f"{k}: the camera turns {after:.0f} degrees a second after the question")
        check(not p.errors, f"{k}: page errors: {p.errors[:3]}")
        b.close_pages()
    print("camera: no swing on the way to a question, a calm turn after it")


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
        def reach(step):
            p.wait(f"!!document.querySelector({json.dumps(step)})")
            r = p.js("""(function(s){ var e = document.querySelector(s); e.scrollIntoView({block:'nearest'}); var r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 30));
                return [r.left >= 0 && r.right <= innerWidth + 1 && !!x && (e === x || e.contains(x)), Math.round(r.top), Math.round(r.bottom), x && x.className]; })(%s)""" % json.dumps(step))
            check(r[0], f"large letters at {w}x{h}: {step} cannot be reached: {r[1:]}")
            return step
        reach("[data-ride=watch]"); reach("[data-auto='0']"); reach("[data-ride=try]"); reach("[data-act=gd-main]")
        tap(p, "[data-ride=try]"); phase(p, "stop")
        reach("[data-who]"); reach("[data-act=gd-hint]"); tap(p, "[data-act=gd-hint]"); reach(".gd-hint")
        go(p); reach("[data-act=gd-main]"); reach(".gd-panel h2")
        check(not p.errors, f"large letters: page errors: {p.errors[:3]}")
    print("big: every button can be reached with letters twice as large")


LIVE_PARTS = ("camera", "lesson", "result", "offline")


def main():
    want = sys.argv[1:] or ["rides", "kept", "closed", "camera", "big", "lesson", "result", "offline"]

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
