"""The test drive on look A2: python3 tests/drive.py

Plays look/a2/drive/ with a thumb, by tapping, with a keyboard and as still pictures, answers right and wrong, in all three
moods, on a small phone and without internet. Follows everybody through every moment and measures that nobody touches anybody,
that nothing jumps, and that the one with priority goes first. The clock is stepped where a test would only wait.
It runs in Chrome without a graphics card: it says nothing about how fast a real phone is.
"""
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

if "swiftshader" not in os.environ.get("CHROME_FLAGS", ""):
    root = getattr(os, "geteuid", lambda: 1)() == 0
    os.environ["CHROME_FLAGS"] = (os.environ.get("CHROME_FLAGS") or ("--no-sandbox" if root else "")) + " --use-angle=swiftshader --enable-unsafe-swiftshader"
sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser, ROOT

failures = []


def check(ok, what):
    if not ok:
        failures.append(what)


class Drive:
    def __init__(self, b, tag, query="", calm=False, width=390, height=844, text=None):
        self.p = p = b.page(); self.tag = tag; self.width, self.height = width, height
        p.call("Emulation.setDeviceMetricsOverride", width=width, height=height, deviceScaleFactor=1, mobile=True)
        p.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce" if calm else "no-preference"}])
        p.open("look/a2/drive/" + query); p.wait("window.ready === true", 60); p.js("KlaarDrive.pixels(.25); KlaarDrive.manual(true)")
        if text: p.js(f"document.documentElement.style.fontSize = document.body.style.fontSize = '{text}px'")
        first = p.js("!document.querySelector('#moods').hidden"); check(first or b.driven, f"{tag}: the first thing is not the choice of light"); b.driven = True
        if first:
            check(p.js("document.querySelector('#stage').inert && document.querySelectorAll('#moods [aria-pressed=true]').length === 0"), f"{tag}: a light is chosen before you choose"); self.light("evening")

    def now(self): return self.p.js("KlaarDrive.now()")
    def step(self, s): self.p.js(f"KlaarDrive.step({s})")

    def finger(self, down, x=None, y=None):
        self.p.call("Input.dispatchTouchEvent", type="touchStart" if down else "touchEnd", touchPoints=[{"x": x or self.width * .7, "y": y or self.height * .8}] if down else [])

    def soon(self, what, else_):
        """A machine without a graphics card draws a few pictures a second, so wait for the thing itself, not for a number of seconds."""
        try: self.p.wait(what, 20)
        except RuntimeError: check(False, f"{self.tag}: {else_}: {self.now()}")

    def tap(self, selector, n=0):
        self.soon("!document.getAnimations().some(a => a.playState === 'running')", f"{selector} never stops moving")
        at = self.p.js(f"""(() => {{ const e = document.querySelectorAll({json.dumps(selector)})[{n}]; if (!e) return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            const hit = document.elementFromPoint(x, y); return [x, y, r.width, r.height, !!hit && (hit === e || e.contains(hit)), r.top >= 0 && r.bottom <= innerHeight + 1] }})()""")
        if not at: return check(False, f"{self.tag}: nothing to tap at {selector}")
        check(at[4] and at[5], f"{self.tag}: {selector} {n} is covered or outside the screen"); check(at[2] >= 44 and at[3] >= 44, f"{self.tag}: {selector} is only {at[2]:.0f}x{at[3]:.0f}")
        self.finger(True, at[0], at[1]); self.finger(False); time.sleep(.05)

    def light(self, m):
        """One tap on a strip of the street."""
        self.tap(f"#moods [data-mood={m}] span"); self.soon(f"document.querySelector('#moods').hidden && !document.querySelector('#stage').inert && document.body.dataset.mood === '{m}'", f"one tap does not choose {m}")

    def until(self, state, limit=40):
        for _ in range(limit):
            if self.now()["state"] == state: return True
            self.step(.5)
        check(False, f"{self.tag}: never came to '{state}', it is {self.now()}"); return False

    def done(self):
        check(not self.p.errors, f"{self.tag}: page errors {self.p.errors[:3]}")
        check(not self.p.js("performance.getEntriesByType('resource').some(r => !r.name.startsWith(location.origin))"), f"{self.tag}: asks another server for something")


def thumb(b):
    """The whole drive with a thumb: first answer wrong, the others right."""
    d = Drive(b, "thumb"); p = d.p; p.js("KlaarDrive.manual(false)"); d.finger(True); d.soon("KlaarDrive.now().t > .2", "holding does not drive")
    d.finger(False); d.soon("KlaarDrive.now().speed === 0", "letting go does not stop the world"); a = d.now(); time.sleep(.5); check(a["speed"] == 0 and d.now()["t"] == a["t"], "letting go does not stop the world"); p.js("KlaarDrive.manual(true)")
    d.finger(True); d.until("ask"); q = p.js("[document.querySelector('#ask h2').textContent, document.activeElement.id, document.querySelectorAll('#answers button').length]")
    check(q[1] == "asked", "a screen reader is not taken to the question"); check(q[2] == 4, "not four answers")
    d.step(1); time.sleep(.45); d.finger(False); time.sleep(.45); check(d.now()["state"] == "ask", "letting go chose an answer")
    top = p.js("Math.min(...[...document.querySelectorAll('#answers button')].map(b => b.getBoundingClientRect().top))"); check(top > d.height * .5, f"the answers start at {top}, not in the lower half")
    d.tap("#answers button", 0); s = d.now(); check(s["part"] == "bad0", f"the wrong answer leads to {s}"); check(p.js("!document.querySelector('#why').classList.contains('on')"), "the result shows before it happened")
    d.finger(True); d.step(5); time.sleep(.4); s = d.now(); check(s["part"] == "on0" and s["speed"] == 0, f"after a mistake it should stop by itself: {s}"); w = p.js("document.querySelector('#why').innerText"); check("Not right" in w and "brake" in w and "Turning drivers" in w, "the mistake is not explained: " + w); check(p.js("document.querySelector('#why a').href").endswith("page=26"), "no official rule"); d.finger(False)
    check("Not right" in p.js("document.querySelector('#say').textContent"), "a screen reader does not hear the result")
    for k, right in ((1, 1), (2, 0)):
        d.finger(True); d.until("ask"); d.finger(False); time.sleep(.45); d.tap("#answers button", right); check(d.now()["part"] == f"ok{k}", f"the right answer leads to {d.now()}"); check("Right." in p.js("document.querySelector('#why').innerText"), "no 'Right'")
    d.finger(True); d.until("end"); d.finger(False); check(d.now()["results"] == [False, True, True], "wrong count"); check("2 of 3" in p.js("document.querySelector('#end').innerText"), "the end does not say 2 of 3"); whole_car(d)
    d.tap("#more"); check(d.now()["state"] == "drive" and d.now()["n"] == 0, "cannot drive again"); d.done()


def other_ways(b):
    """Tap to drive, a keyboard, the pause button, and nothing that gets in the way of a thumb."""
    d = Drive(b, "tap"); p = d.p; d.tap("#pause"); check(p.js("!document.querySelector('#menu').hidden && document.querySelector('#stage').inert"), "no pause menu"); d.tap("[data-way=tap]"); d.tap("#on")
    d.finger(True); d.finger(False); d.step(1); a = d.now()["t"]; check(a > .3, "one tap does not drive"); d.finger(True); d.finger(False); d.step(1); a = d.now()["t"]; d.step(1); check(d.now()["t"] == a, "a second tap does not stop")
    p.js("document.querySelector('#go').focus()"); key = lambda: [p.call("Input.dispatchKeyEvent", type=k, key="Enter", code="Enter", windowsVirtualKeyCode=13, text="\r") for k in ("keyDown", "keyUp")]
    key(); d.step(1); check(d.now()["t"] > a, "Enter does not drive"); check(p.js("document.querySelector('#go').getAttribute('aria-pressed')") == "true", "the button does not say that it drives"); d.tap("#pause"); a = d.now()["t"]; d.step(2); check(d.now()["t"] - a < .3, "pause does not stop"); d.tap("#on")
    css = p.js("(s => [s.webkitUserSelect || s.userSelect, s.touchAction])(getComputedStyle(document.body))"); check(css == ["none", "none"], f"text can be selected or the page can zoom: {css}")
    check(p.js("['contextmenu', 'selectstart', 'gesturestart'].every(k => !document.querySelector('#view').dispatchEvent(new Event(k, {bubbles:true, cancelable:true})))"), "the long-press menu or selection is not blocked")
    names = [n for n, s, r in p.buttons()]; check(all(names) and "Drive" in names, f"buttons without a name: {names}"); d.done()


def as_stills(b):
    """Reduced motion: pictures instead of movement, right and wrong."""
    d = Drive(b, "stills", calm=True); p = d.p; p.js("KlaarDrive.manual(false)"); d.finger(True); time.sleep(.6); d.finger(False); check(d.now()["t"] == 0, "it moves although less movement is asked for"); check(p.js("document.querySelector('#go').textContent") == "Next", "no Next button")
    for k, a in ((0, 1), (1, 0), (2, 0)):
        d.tap("#go"); check(d.now()["state"] == "ask", f"Next does not lead to question {k + 1}: {d.now()}"); time.sleep(.45); d.tap("#answers button", a); w = p.js("document.querySelector('#why').innerText"); check(("Not right" in w) == (k == 1) and "ight" in w, f"no result at {k + 1}: {w}")
    d.tap("#go"); check(d.now()["state"] == "end", f"no end: {d.now()}"); check(d.now()["speed"] == 0, "something moves"); d.done()


def small(b):
    for w, h, text in ((320, 568, None), (375, 667, None), (390, 844, 23), (844, 390, None)):
        d = Drive(b, f"{w}x{h}" + (" large text" if text else ""), width=w, height=h, text=text); p = d.p
        d.tap("#mood"); d.soon("!document.querySelector('#moods').hidden", "the light cannot be chosen")
        check(p.js("[...document.querySelectorAll('#moods span')].every(s => { const t = document.createRange(); t.selectNodeContents(s.lastChild); const q = t.getBoundingClientRect(), r = s.getBoundingClientRect(); return s.scrollWidth <= s.clientWidth && q.left >= r.left && q.right <= r.right && r.left >= 0 && r.right <= innerWidth })"), f"{d.tag}: the name of a light does not fit its strip"); d.light("evening")
        for k in range(3):
            d.finger(True); d.until("ask"); d.finger(False); time.sleep(.4); check(d.now()["state"] == "ask", f"{d.tag}: a short hold that ends on an answer chose it")
            p.wait("!document.getAnimations().some(a => a.playState === 'running')", 20)
            o = p.js("(() => { const a = document.querySelector('#ask').getBoundingClientRect(), r = [...document.querySelectorAll('#answers button')].map(b => b.getBoundingClientRect()); return [r.every(q => q.bottom <= innerHeight && q.top >= 0 && q.height >= 44), innerWidth > innerHeight || a.bottom <= r[0].top, document.documentElement.scrollWidth <= innerWidth] })()")
            check(all(o), f"{d.tag}: question {k + 1} does not fit (answers on the screen, question clear of them, not too wide): {o}"); p.js(f"document.querySelectorAll('#answers button')[{[1, 1, 0][k]}].click()")
        d.finger(True); d.until("end"); d.finger(False); whole_car(d); check(p.js("(r => r.top >= 0 && r.bottom <= innerHeight + 1)(document.querySelector('#more').getBoundingClientRect())"), f"{d.tag}: Drive again is outside the screen"); check(p.js("(b => b.every((r, i) => !i || r.left >= b[i - 1].right) && b[2].right <= innerWidth)([...document.querySelectorAll('.top > :not(#bar)')].map(e => e.getBoundingClientRect()))"), f"{d.tag}: the top row does not fit")
        d.done()


def whole_car(d):
    """The end panel leaves the whole car in view: its corners in the last picture, against the edges of the panel."""
    q = d.p.js("""(() => { const s = KlaarDrive.now(), f = KlaarDrive.frame(s.part, 999), c = f.cam, m = f.things[0], sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n = a => a.map(x => x / Math.hypot(...a));
        const z = n(sub(c.at, c.eye)), x = n(cr(z, [0, 0, 1])), y = cr(x, z), k = 1 / Math.tan(c.fov * Math.PI / 360), out = [];
        for (const u of [-1, 1]) for (const v of [-1, 1]) for (const h of [0, 1.6]) { const p = sub([m.x + Math.cos(m.turn) * u * m.half + Math.sin(m.turn) * v * m.len, m.y - Math.sin(m.turn) * u * m.half + Math.cos(m.turn) * v * m.len, h], c.eye), w = dot(p, z); out.push([(k * innerHeight / innerWidth * dot(p, x) / w - 2 * (c.side || 0) + 1) / 2 * innerWidth, (1 - k * dot(p, y) / w - 2 * c.shift) / 2 * innerHeight]) }
        const r = document.querySelector('#end').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect(); return [out, r.left, r.top, t.bottom] })()""")
    out, left, top, bar = q; check(all(bar < y and (y < top or x < left) for x, y in out), f"{d.tag}: the end panel (from {left:.0f}, {top:.0f}) or the top row hides part of the car: {[[round(x), round(y)] for x, y in out]}")


def moods_offline(b):
    """The light is chosen in one tap, easy to change on the way, remembered, and all four work without internet."""
    d = Drive(b, "moods"); p = d.p
    p.js("navigator.serviceWorker.ready.then(() => true)"); time.sleep(1); p.open("look/a2/drive/"); p.wait("window.ready === true", 60); check(p.js("document.querySelector('#moods').hidden && document.body.dataset.mood") == "evening", "it asks again although you chose"); p.js("KlaarDrive.pixels(.25); KlaarDrive.manual(true)")
    seen = {}; look = "(() => { KlaarDrive.paint(); const c = document.createElement('canvas'); c.width = 39; c.height = 84; const x = c.getContext('2d'); x.drawImage(document.querySelector('#view'), 0, 0, 39, 84); const q = x.getImageData(0, 0, 39, 84).data; let s = 0; for (let i = 0; i < q.length; i += 4) s += q[i] + q[i + 1] + q[i + 2]; return s / q.length })()"
    d.finger(True); d.step(4); d.finger(False); at = d.now()
    for m in ("night", "morning", "misty", "evening"):
        check(p.js("document.querySelector('#mood').innerText.trim()").lower() == p.js("document.body.dataset.mood"), "the button on the road does not name the light"); d.tap("#mood"); d.soon("!document.querySelector('#moods').hidden", "the button on the road does not open the choice"); d.light(m); seen[m] = p.js(look)
    check(abs(d.now()["t"] - at["t"]) < .5 and d.now()["part"] == at["part"], "changing the light changes where you are"); check(seen["night"] < seen["evening"] * .8, f"night is not darker than evening: {seen}"); check(seen["night"] > 5, f"nothing is drawn: {seen}")
    d.tap("#pause"); d.tap("#light"); d.soon("!document.querySelector('#moods').hidden", "the pause screen does not lead to the light"); d.light("night")
    p.call("Network.emulateNetworkConditions", offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1); b.httpd.shutdown(); b.httpd.server_close()
    p.errors.clear(); p.call("Page.reload"); time.sleep(.5); p.wait("window.ready === true", 40); check(p.js("document.body.dataset.mood") == "night", "the light is not remembered"); p.js("KlaarDrive.manual(true)")
    d.tap("#mood"); d.soon("!document.querySelector('#moods').hidden", "no choice without internet"); d.light("misty"); d.finger(True); check(d.until("ask"), "does not drive without internet")
    check(not [e for e in p.errors if "ERR_" not in e and "Failed to load" not in e], f"offline: {p.errors[:3]}")


def traffic(b):
    """Everybody through every moment: distances, no jumps, and who goes first."""
    d = Drive(b, "traffic"); p = d.p
    film = p.js("""(() => { const out = {}; for (const name of [...Object.keys(KlaarDrive.parts), 'ok2 late']) { const k = name.split(' ')[0]; KlaarDrive.late(/late|bad2|on2/.test(name)); const T = KlaarDrive.parts[k].T, l = []; for (let t = 0; t < T; t += .05) l.push([t, KlaarDrive.frame(k, t)]); l.push([T, KlaarDrive.frame(k, T)]);
        out[name] = l.map(([t, f]) => [t, f.cam.eye, f.things.map(q => [q.mesh.slice(0, 4), q.x, q.y, q.turn, q.half, q.len, q.part ? 1 : 0])]) } KlaarDrive.late(false); return out })()""")
    import math
    def corners(q, n=9):
        _, x, y, a, h, l = q[:6]; s, c = math.sin(a), math.cos(a); return [(x + c * u * h + s * v * l, y - s * u * h + c * v * l) for u in (-1, -.33, .33, 1) for v in [i / (n - 1) * 2 - 1 for i in range(n)]]
    def gap(a, b):       # how far the points of a are outside b
        _, x, y, t, h, l = b[:6]; s, c = math.sin(t), math.cos(t); best = 99
        for px, py in corners(a): dx, dy = px - x, py - y; u, v = abs(dx * c - dy * s) - h, abs(dx * s + dy * c) - l; best = min(best, math.hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0))
        return best
    least = {}; street = p.js("KlaarDrive.street()"); still = [("parked", x, y, t, .97 if k == "van" else .92, 2.65 if k == "van" else 2.05) for k in ("car", "van") for x, y, _, t, *_ in street["props"][k]]
    for k, l in film.items():
        for t, eye, th in l:
            me = th[0]
            for q in th[1:] + still:
                if abs(q[1] - me[1]) + abs(q[2] - me[2]) < 24: g = min(gap(me, q), gap(q, me)); least[k, q[0]] = min(least.get((k, q[0]), 99), g)
    for (k, who), g in least.items(): check(g > {"bike": .55, "tram": .55}.get(who, .5), f"{k}: your car and the {who} come within {g:.2f} m")
    others(film, still, street, gap)
    people(p, street)
    for a, z in (("start", "ok0"), ("start", "bad0"), ("bad0", "on0"), ("ok0", "ok1"), ("on0", "bad1"), ("bad1", "on1"), ("ok1", "ok2"), ("on1", "ok2 late"), ("on1", "bad2"), ("bad2", "on2")):
        e, s = film[a][-1], film[z][0]; check(math.dist(e[1], s[1]) < .15, f"the camera jumps {math.dist(e[1], s[1]):.2f} m from {a} to {z}")
        for x, there in [(x, s[2]) for x in e[2]] + [(x, e[2]) for x in s[2]]:              # nobody appears or disappears where you can see it
            ahead = (x[1] - e[1][0]) * math.sin(e[2][0][3]) + (x[2] - e[1][1]) * math.cos(e[2][0][3])
            if 0 < ahead < 75 and abs(x[1] - e[1][0]) + abs(x[2] - e[1][1]) < 80: j = min([math.dist(x[1:3], y[1:3]) for y in there if y[0] == x[0]] or [99]); check(j < .15 or j == 99 and ahead > 60, f"the {x[0]} at {x[1]:.0f}, {x[2]:.0f} jumps {j:.2f} m from {a} to {z}")
    for k, l in film.items():
        for (t, eye, a), (_, eye2, c) in zip(l, l[1:]): check(math.dist(a[0][1:3], c[0][1:3]) < .75 and math.dist(eye, eye2) < 1.1, f"{k}: a jump at {t:.2f} s"); 
    on_path = lambda q: any(5 <= x <= 7.2 and abs(y) < 4.4 for x, y in corners(q)); first = next(t for t, _, th in film["ok0"] if on_path(th[0])); her = next(t for t, _, th in film["ok0"] if min(y for _, y in corners([q for q in th if q[0] == "bike"][0])) > 0)
    check(her < first, f"you are on her path at {first:.1f} s, before she has passed at {her:.1f} s"); in_way = lambda q: any(109.1 <= x <= 111.6 for x, _ in corners(q)); first = next(t for t, _, th in film["ok2"] if in_way(th[0])); past = next(t for t, _, th in film["ok2"] if all(q[0] != "tram" or q[2] + q[5] < -2.4 for q in th)); check(past < first, f"you are on the rails at {first:.1f} s, the tram has passed at {past:.1f} s")
    check(any(on_path(th[0]) for _, _, th in film["bad0"]) and any(in_way(th[0]) for _, _, th in film["bad2"]), "a mistake has no effect"); check(any(min(y for _, y in corners(th[0])) < -3.6 for _, _, th in film["bad1"]), "stopping on the cycle lane does not reach it")
    check(all(max(y for x, y in corners(th[0]) if x > 14) < .0 for k, l in film.items() for _, _, th in l if min(x for x, _ in corners(th[0])) > 14), "your car crosses to the other half"); T = sum(film[k][-1][0] for k in ("start", "ok0", "ok1", "ok2")); check(45 < T <= 57.2, f"the drive takes {T:.1f} s, it was 57"); speeds(p, film, math); d.done(); return T, min(least.values())


def others(film, still, street, gap):
    """Everybody else keeps the rules too: own half of the road, never in each other's way, no car on the rails before a tram, people on the pavement, parked cars in their bays and away from the junctions."""
    import math
    for k, l in film.items():
        for t, eye, th in l[::4]:
            cars = [q for q in th if q[0] in ("othe", "van")]; tram = [q for q in th if q[0] == "tram" and q[1] > 50]; owner = None; own = set()
            for q in th[1:]:                                    # what somebody has with them comes right after them, and stays in the same place beside them
                if len(q) < 7 or not q[6]: owner = q; continue
                dx, dy = q[1] - owner[1], q[2] - owner[2]; s, c = math.sin(owner[3]), math.cos(owner[3]); right, ahead = dx * c - dy * s, dx * s + dy * c; side, fwd = {"chil": (0, 0), "cour": (0, 0), "bakf": (0, .43), "roll": (0, .55), "dog": (.55, .6)}[q[0]]
                check(abs(right - side) < .01 and abs(ahead - fwd) < .01 and abs(q[3] - owner[3]) < .01, f"{k} at {t:.1f} s: the {q[0]} does not follow its {owner[0]}"); own.add((id(owner), id(q)))
            ride = [q for q in th[1:] if q[0] not in ("who", "roll", "dog", "chil", "cour")]
            for i, a in enumerate(ride):
                for b in ride[i + 1:] + still:
                    if (id(a), id(b)) not in own and abs(a[1] - b[1]) + abs(a[2] - b[2]) < 26: g = min(gap(a, b), gap(b, a)); check(g > .3, f"{k} at {t:.1f} s: {a[0]} and {b[0]} come within {g:.2f} m at {a[1]:.0f}, {a[2]:.0f}")
            for q in cars:
                right = q[1] * math.cos(q[3]) - q[2] * math.sin(q[3]); check(right - q[4] > .3, f"{k} at {t:.1f} s: a car is on the wrong half at {q[1]:.1f}, {q[2]:.1f}")
                if tram and abs(q[1] - 112) < 5.5: check(abs(tram[0][2] - q[2]) - 11.8 > 18, f"{k} at {t:.1f} s: a car crosses the rails just before the tram")
            for q in th:
                if q[0] in ("who", "dog", "roll"): x, y = q[1:3]; check(7.2 < x < 9.4 and abs(y) > 9 or x > 15 and 6.6 < abs(y) < 9.1 and abs(x - 112) > 6 or 86 < x < 105 and 9 < y < 24 or -13.9 < x < -10.7, f"{k}: somebody walks on the road at {x:.1f}, {y:.1f}")
    bays = street["bays"]
    for _, x, y, t, h, l in still:
        check(any(a + .3 < x - l and x + l < e - .3 and y * s > 0 for a, e, s in bays) and 4.4 < abs(y) - h and abs(y) + h < 6.55, f"a car is parked outside its bay at {x:.1f}, {y:.1f}"); check(x - l > 7.2 + 5 and min(abs(x - l - 115.4), abs(x + l - 108.6), abs(x - l - 108.6), abs(x + l - 115.4)) > 5, f"a car is parked within 5 m of a junction at {x:.1f}")


def people(p, street):
    """People through two minutes of walking: on the pavement, not through each other, and at a question nobody new between you and what it is about."""
    import math
    sweep = p.js("(() => { const out = []; for (let c = 0; c <= 120; c += .25) { KlaarDrive.clock(c); out.push(KlaarDrive.frame('start', 0).things.filter(q => ['who', 'dog', 'rollator'].includes(q.mesh)).map(q => [q.mesh, q.x, q.y, q.turn, q.group || 0])) } return out })()")
    stands = [["who", x, y, t, 0] for x, y, z, t, *_ in street["props"]["stands"]]; run = {}; longest = {}
    def walk(x, y): return 7.2 < x < 9.4 and abs(y) > 9 or x > 15 and 6.6 < abs(y) < 9.1 and abs(x - 112) > 6 or 86 < x < 105 and 9 < y < 24 or -13.9 < x < -10.7
    for i, now in enumerate(sweep):
        whole = []; group = None
        for n, q in enumerate(now):                              # a dog and a rollator belong to whoever is listed just before them
            if q[0] == "who": group = q[4] or f"w{n}"
            whole.append((q, group))
            check(walk(q[1], q[2]), f"somebody or their {q[0]} is on the road at {q[1]:.1f}, {q[2]:.1f}")
            for _, x, y, *_ in street["props"]["pbike"]: check(math.dist((x, y), q[1:3]) > .25, f"somebody walks through a parked bike at {x:.1f}, {y:.1f}")
        whole += [(q, f"s{n}") for n, q in enumerate(stands)]; close = set()
        for n, (a, ga) in enumerate(whole):
            for m, (b, gb) in enumerate(whole[n + 1:], n + 1):
                if ga != gb and math.dist(a[1:3], b[1:3]) < .25: close.add((n, m))
        run = {k: run.get(k, 0) + .25 for k in close}
        for k, v in run.items(): longest[k] = max(longest.get(k, 0), v)
    stuck = {k: v for k, v in longest.items() if v > 1.25}; check(not stuck, f"people walk in each other for {stuck} s (numbers: place in the list)")
    seen = p.js("""(() => { const P = KlaarDrive.parts, out = []; for (const [k, before] of [['start', 0], ['ok0', P.start.T], ['ok0', P.start.T], ['ok1', P.start.T + P.ok0.T], ['ok1', P.start.T + P.bad0.T + P.on0.T]]) for (const d of [-1, 0, 1]) { KlaarDrive.clock(before + P[k].T + d); const f = KlaarDrive.frame(k, P[k].T); out.push([k, f.cam.eye, f.things.map(q => [q.mesh.slice(0, 4), q.x, q.y, q.turn, q.half, q.len])]) } return out })()""")
    for k, eye, th in seen:
        if k == "ok1": t = next(q for q in th if q[0] == "tram"); goal = (t[1], t[2] - t[5])
        else: goal = min((q for q in th if q[0] == "bike"), key=lambda q: math.dist(q[1:3], (6.1, -10.6) if k == "start" else (54.4, -3.72)))[1:3]
        ax, ay = goal[0] - eye[0], goal[1] - eye[1]; far = math.hypot(ax, ay)
        for q in th[1:] + [["who", x, y, t, .16, .12] for _, x, y, t, _ in stands]:
            if q[0] == "tram" or math.dist(q[1:3], goal) < .5: continue
            u = ((q[1] - eye[0]) * ax + (q[2] - eye[1]) * ay) / far ** 2
            if 0 < u < 1: off = abs((q[1] - eye[0]) * ay - (q[2] - eye[1]) * ax) / far; check(off > .6 + q[4], f"{k}: a {q[0]} at {q[1]:.1f}, {q[2]:.1f} is between you and what the question is about")


def speeds(p, film, math):
    """The speed on the screen is the speed in the picture, within the limit of the street, and the car speeds up and brakes like a car."""
    pace = p.js("(() => { const o = {}; for (const k in KlaarDrive.parts) { const T = KlaarDrive.parts[k].T; o[k] = []; for (let t = 0; t <= T; t += .05) o[k].push([t, KlaarDrive.pace(k, t), KlaarDrive.limit(k, t)]) } return o })()"); top = {50: 0, 30: 0}
    for k, l in pace.items():
        for (t, v, lim), (_, _, now), (_, _, then) in zip(l[1:], film[k], film[k][2:]):
            real = math.dist(now[0][1:3], then[0][1:3]) / .1; top[lim] = max(top[lim], v * 3.6)
            check(abs(v - real) < .25 or t > l[-1][0] - .1, f"{k}: it says {v * 3.6:.0f} km/h at {t:.1f} s, the car does {real * 3.6:.0f}"); check(v * 3.6 < lim + .5, f"{k}: {v * 3.6:.1f} km/h where {lim} is the limit"); check(lim == (50 if now[0][1] < 17 else 30) or abs(now[0][1] - 17) < 1, f"{k}: the wrong limit at x {now[0][1]:.1f}")
        for (t, a, _), (_, b, _) in zip(l, l[10:]): check(-(2.9 if k[:3] != "bad" else 5.2) < (b - a) / .5 < 3, f"{k}: {(b - a) / .5:.1f} m/s2 at {t:.1f} s")
    check(top[50] > 49 and top[30] > 29, f"it never drives as fast as the street allows: {top}")
    said = p.js("(() => { const out = []; for (const [k, t] of [['start', 9], ['ok0', 12], ['start', 99], ['ok2', 9]]) { KlaarDrive.show(k, t); KlaarDrive.roll(1); out.push([+document.querySelector('#kmh').textContent, Math.round(KlaarDrive.pace(k, Math.min(t, KlaarDrive.parts[k].T)) * 3.6), document.querySelector('#limit text').textContent, String(KlaarDrive.limit(k, t))]); KlaarDrive.roll(0); out.push([+document.querySelector('#kmh').textContent, 0, '', '']) } return out })()")
    for a, b, c, e in said: check(a == b and c == e, f"the speedometer shows {a} and {c}, it should be {b} and {e}")


def main():
    want = subprocess.run(["node", str(ROOT / "look/studio/questions.mjs")], capture_output=True, text=True); check(want.returncode == 0 and want.stdout == (ROOT / "look/a2/drive/questions.js").read_text(), "the questions are no longer the ones in js/content.js")
    size = sum(f.stat().st_size for f in (ROOT / "look/a2/drive").rglob("*") if f.is_file() and "night" not in f.name and "morning" not in f.name and "misty" not in f.name); check(size < 1.8e6, f"the first download is {size / 1e6:.2f} MB"); said = {}
    def run(f):
        with Browser(webgl=True) as b:
            b.driven = False
            try: said[f.__name__] = f(b)
            except Exception as e: failures.append(f"{f.__name__}: {type(e).__name__} {e}")
    with ThreadPoolExecutor(2) as pool: list(pool.map(run, [thumb, small, traffic, other_ways, as_stills, moods_offline]))
    if failures: print("\n".join("FAIL " + f for f in dict.fromkeys(failures))); sys.exit(1)
    T, g = said["traffic"]; print(f"test drive: thumb, tap, keyboard, stills, small phones, four moods and offline all fine; {T:.0f} s without mistakes, nobody closer than {g:.1f} m, first download {size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
