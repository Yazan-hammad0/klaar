"""Look A, the road is the app: python3 tests/look.py

Taps through all seven screens of look/ at iPhone size, answers wrong and right, in light and dark, with and
without reduced motion, at 375 wide and with double-size text. Checks for page errors, requests to other
servers and sideways scrolling. Steps through both endings and measures that nobody touches anybody and that
your car stays on its own half. The clock is stepped, so nothing here waits for an animation.
"""
import json, os, sys, time
from pathlib import Path

if "swiftshader" not in os.environ.get("CHROME_FLAGS", ""):   # draw without a graphics card, as on a CI machine
    root = getattr(os, "geteuid", lambda: 1)() == 0
    os.environ["CHROME_FLAGS"] = (os.environ.get("CHROME_FLAGS") or ("--no-sandbox" if root else "")) + " --use-angle=swiftshader --enable-unsafe-swiftshader"
sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

failures = []


def check(ok, what):
    if not ok:
        failures.append(what)


class Look:
    def __init__(self, b, tag, dark=False, calm=False, width=390, height=844, text=None):
        self.p = p = b.page(dark=dark)
        self.tag = tag
        p.call("Emulation.setDeviceMetricsOverride", width=width, height=height, deviceScaleFactor=1, mobile=True)
        p.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"},
                                                       {"name": "prefers-reduced-motion", "value": "reduce" if calm else "no-preference"}])
        # the page may only talk to the folder it came from
        p.call("Page.addScriptToEvaluateOnNewDocument", source="window.buzz=[];navigator.vibrate=function(x){buzz.push(x);return true}")
        p.open("look/index.html")
        p.wait("!!window.look")
        p.js("look.manual(true); look.ratio(1); document.fonts.ready.then(() => true)")
        if text:
            p.js(f"document.documentElement.style.fontSize='{text}px'; dispatchEvent(new Event('resize')); look.show('today')")
        self.step(2)
        check(p.js("!document.body.classList.contains('nogl')"), f"{tag}: the town was not drawn (no WebGL)")

    def step(self, seconds):
        self.p.js(f"(() => {{ const n = {round(seconds * 20)}; for (let i = 0; i < n; i++) look.tick(1/20, i < n - 1) }})()")

    def tap(self, selector, seconds=2.0):
        """A real touch in the middle of the thing, so something lying on top of it is found."""
        p = self.p
        at = p.js(f"""(() => {{ const e = document.querySelector({json.dumps(selector)}); if (!e) return null;
            e.scrollIntoView({{block:'center'}}); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            const hit = document.elementFromPoint(x, y); return [x, y, r.width, r.height, !!hit && (hit === e || e.contains(hit))] }})()""")
        if not at:
            check(False, f"{self.tag}: nothing to tap at {selector}")
            return
        check(at[4], f"{self.tag}: {selector} is covered by something else")
        check(at[2] >= 44 and at[3] >= 44, f"{self.tag}: {selector} is only {at[2]:.0f}x{at[3]:.0f}")
        p.call("Input.dispatchTouchEvent", type="touchStart", touchPoints=[{"x": at[0], "y": at[1]}])
        p.call("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[])
        time.sleep(0.05)
        self.step(seconds)

    def at(self, name, words=""):
        p = self.p
        here = p.js("look.state.name")
        check(here == name, f"{self.tag}: expected the screen {name}, got {here}")
        check(p.js("document.querySelectorAll('h1').length") == 1, f"{self.tag} {name}: not exactly one heading")
        check(words.lower() in p.js("document.body.innerText").lower(), f"{self.tag} {name}: '{words}' is missing")
        wide = p.js("""(() => { const s = document.getElementById('screen'); s.scrollLeft = 50; const moved = s.scrollLeft; s.scrollLeft = 0;
            const out = [...document.querySelectorAll('#screen button, #screen h1, #screen p, #screen a, #screen .name, #screen .pick span, #screen .plate, #nav button')].filter(e => { const r = e.getBoundingClientRect(); return !e.closest('.sr') && r.width > 1 && (r.right > innerWidth + 1 || r.left < -1) }).map(e => e.textContent.slice(0, 30));
            return [moved, document.documentElement.scrollWidth - innerWidth, out] })()""")
        check(wide[0] == 0 and wide[1] <= 0 and not wide[2], f"{self.tag} {name}: runs off the side {wide}")
        small = p.js("[...document.querySelectorAll('#screen *, #nav button')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.textContent.slice(0, 20))")
        check(not small, f"{self.tag} {name}: text under 16px: {small}")
        check(all(n.strip() for n, _, _ in p.buttons()), f"{self.tag} {name}: a button without a name")

    def done(self):
        check(not self.p.errors, f"{self.tag}: page errors {self.p.errors[:3]}")
        names = self.p.js("performance.getEntriesByType('resource').map(e => e.name).filter(n => !n.startsWith(location.origin) && !n.startsWith('data:'))")
        check(not names, f"{self.tag}: asked another server for {names}")
        check(self.p.js("navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(r => r.length) : 0") == 0, f"{self.tag}: installed a service worker")
        check(self.p.js("Object.keys(localStorage).length") == 0, f"{self.tag}: wrote to storage the real app uses")


def walk(b, tag, **kw):
    """Today, Learn, lesson, question, wrong, right, not ready; then the missed one again, right, and the green light."""
    s = Look(b, tag, **kw)
    calm = kw.get("calm")
    s.at("today", "Go on with Priority")
    check("7 right, 1 to go" in s.p.js("document.querySelector('.plate').innerText"), f"{tag}: the lamps are not explained")
    s.p.js("look.show('words')")
    s.step(2)
    s.at("words", "When may you use your rear fog light?")
    check(s.p.js("document.querySelectorAll('.ways button').length === 4 && !document.querySelector('.ways .mark')"), f"{tag}: not four plain answers")
    check(s.p.js("look.state.fog") == 0, f"{tag}: fog before the answer gives it away")
    s.tap(".ways [data-k='1']")
    s.at("words", "Only when visibility is below 50 m")
    check(s.p.js("look.state.fog > 0"), f"{tag}: no fog after the answer")
    check(s.p.js("document.querySelector('.ways .yes').textContent") == "Fog or snow, under 50 m", f"{tag}: the right line is not marked")
    s.tap(".stop")
    s.at("today", "7 right, 1 to go")
    s.tap("[data-tab=learn]")
    s.at("learn", "You are here")
    check(s.p.js("document.querySelectorAll('.spot').length === LESSON_ORDER.drive.length"), f"{tag}: Learn does not show every lesson")
    check(s.p.js("[...document.querySelectorAll('.spot .name')].every((e, i) => e.textContent.startsWith(LESSON_ORDER.drive[i]))"), f"{tag}: Learn is not in lesson order")
    check(s.p.js("(() => { const t = [...document.querySelectorAll('.spot')].map(e => e.className); const n = t.findIndex(c => /next/.test(c)); return t.every((c, i) => /done/.test(c) === (i < n)) })()"), f"{tag}: a finished lesson lies ahead of you")
    s.tap(".spot.next button")
    s.at("lesson", "Traffic going straight on goes first")
    s.tap(".plank")
    s.at("question", "Who goes first?")
    check(s.p.js("!document.querySelector('.mark')"), f"{tag}: the question shows a mark before you answer")
    check(s.p.js("look.state.blinking === true"), f"{tag}: the indicator is dark while you think")
    s.tap(".pick[data-k='wrong']", 5)
    s.at("wrong", "She had to brake. For you.")
    check(s.p.js("document.querySelector('.mark').getAttribute('aria-label')") == "Wrong", f"{tag}: the cross has no name")
    check("Wrong" in s.p.js("new Promise(r => setTimeout(() => r(document.getElementById('say').textContent), 80))"), f"{tag}: a screen reader is not told it was wrong")
    check(s.p.js("[45,45,45].join() === buzz.map(String).find(x => x === '45,45,45')") or calm, f"{tag}: no buzz for a wrong answer")
    s.tap(".plank")
    s.tap(".pick[data-k='right']", 6)
    s.at("right", "She rode on. Nobody had to brake.")
    s.tap(".plank", 3)
    s.at("result", "Not klaar yet")
    check(s.p.js("look.state.light") == "red", f"{tag}: the light is not red at 7 out of 10")
    s.tap(".plank.go")
    s.tap(".pick[data-k='right']", 6)
    s.tap(".plank", 6)
    s.p.wait("document.getElementById('say').textContent.includes('8 out of 10')")
    s.at("result", "of 10 right")
    check(s.p.js("look.state.light") == "green", f"{tag}: the light is not green at 8 out of 10")
    check(s.p.js("[...document.querySelectorAll('.plate')].map(e => e.textContent).join()") == "klaar", f"{tag}: green has no word with it")
    s.tap(".plank.back")
    s.at("today", "Next lesson: roundabouts")
    s.tap("[data-tab=learn]")
    s.at("learn", "Done, 8 right")
    check(s.p.js("(() => { const r = document.querySelector('.spot.done .mark').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight })()") or kw.get("text"), f"{tag}: the finished lesson is out of sight")
    check(s.p.js("TownRoad.spots[1].stop + 2 < TownRoad.by.round.zh - 10.3"), f"{tag}: your car stands on or past the shark teeth")
    s.done()


def slow_phone(b):
    """a phone that cannot keep up: from the next screen on the pictures stand still, and it all still works"""
    s = Look(b, "slow phone")
    s.p.js("look.slow(); look.show('question')")
    s.step(.1)
    s.tap(".pick[data-k='right']", .2)
    s.at("right", "She rode on. Nobody had to brake.")
    s.done()


def nobody_touches(b):
    s = Look(b, "traffic")
    for kind in ("right", "wrong"):
        r = json.loads(s.p.js(f"JSON.stringify(Town.check('{kind}'))"))
        check(r["bike"] >= 1.5, f"{kind}: your car comes within {r['bike']:.2f} m of the cyclist")
        check(r["kerb"] == 0, f"{kind}: your car drives over the kerb")
        check(r["centre"] == 0 and r["over"] < 0, f"{kind}: your car crosses the middle of the road {r}")
    check(r["bikeEnd"] < -3, "wrong: the cyclist did not stop before the side street")
    # one arm out to the side is a turn signal, and she goes straight on: hands on the bars until she has crossed
    arms = json.loads(s.p.js("JSON.stringify(['right','wrong'].map(k => { let bad = 0, off = 0; for (let w = -1.7; w < look.plan[k].end; w += .05){ const q = look.turnState(k, w); if (k === 'right' && q.bike.up > 0 && q.bike.z < 5) bad++; if (!q.you.blink && q.you.dir < 1.2) off++; } return [bad, off] }))"))
    check(arms == [[0, 0], [0, 0]], f"a hand off the bars while crossing, or a turn without the indicator: {arms}")
    s.done()


with Browser(webgl=True) as b:
    walk(b, "light")
    walk(b, "dark, 375 wide", dark=True, width=375, height=667)
    walk(b, "reduced motion", calm=True, width=430, height=932)
    walk(b, "double text", text=32)
    slow_phone(b)
    nobody_touches(b)

if failures:
    print("\n".join("FAIL " + f for f in failures))
    sys.exit(1)
print("look A: seven screens, a question in words, both answers, a slow phone, light, dark, reduced motion, 375 wide and double text all fine")
