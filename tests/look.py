"""Look B, the seven screens in look/: python3 tests/look.py

Taps from Today to the score, answers right and wrong, in light, dark and with reduced motion, and checks that
nothing leaves the phone. It also measures the junction itself: at every moment of both outcomes the car stays on
the road surface, keeps to its half of the side street, and never comes near the cyclist.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import browser

failures = []


def check(ok, what):
    if not ok:
        failures.append(what)
        print("FAIL", what)


# points on the outline of the car, against the painted surfaces and the outline of the bike
TRAFFIC = """(() => {
  const sc = document.querySelector('.scene'), svg = sc.querySelector('.gnd'), traffic = sc.querySelector('.traffic');
  const car = traffic.querySelector('.car .body:nth-of-type(2)') || traffic.querySelectorAll('.car .body')[1];
  const pick = q => [...svg.querySelectorAll(q)], roads = pick('.tar,.red'), verge = pick('.verge'), n = car.getTotalLength();
  const pts = Array.from({length:60}, (_, i) => car.getPointAtLength(i / 60 * n));
  const inside = (els, p) => els.some(e => e.isPointInFill(p));
  const bad = []; let closest = 1e9, stoppedAt = 1e9;
  for (const mode of ['right', 'wrong']) for (let ms = 0; ms <= SCENE.LEN[mode]; ms += 40) {
    const s = SCENE.pose(mode, ms), c = SCENE.carAt(s.car), a = c[2] * Math.PI / 180;
    for (const p of pts) {
      const x = c[0] + p.x * Math.cos(a) - p.y * Math.sin(a), y = c[1] + p.x * Math.sin(a) + p.y * Math.cos(a);
      const q = svg.createSVGPoint(); q.x = x; q.y = y;
      if (x < 400 && !inside(roads, q)) bad.push(mode + ' ' + ms + ': car off the road at ' + x.toFixed(0) + ',' + y.toFixed(0));
      if (inside(verge, q)) bad.push(mode + ' ' + ms + ': car on the verge at ' + x.toFixed(0) + ',' + y.toFixed(0));
      if (x > 250 && y < 176) bad.push(mode + ' ' + ms + ': car on the wrong side of the side street');
      if (x < 96) bad.push(mode + ' ' + ms + ': car over the centre line');
      /* the bike: 26 wide, 64 long, on x = 215 */
      const dx = Math.max(0, Math.abs(x - 215) - 14), dy = Math.max(0, Math.abs(y - s.bike) - 32);
      closest = Math.min(closest, Math.hypot(dx, dy));
    }
    if (mode === 'right' && s.car > 90 && s.bike > 176 - 32) bad.push(ms + ': the car goes before the cyclist has crossed');
  }
  return JSON.stringify({bad:bad.slice(0, 6), closest:closest / 24});
})()"""


def run(b, dark=False, calm=False, width=390, height=844, traffic=False):
    tag = f"{'dark' if dark else 'light'}{' reduced motion' if calm else ''} {width}"
    p = b.page(dark=dark)
    p.call("Emulation.setDeviceMetricsOverride", width=width, height=height, deviceScaleFactor=1, mobile=True)
    if calm:
        p.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"},
                                                       {"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
    seen = []
    real = p._event
    def event(msg):
        if msg.get("method") == "Network.requestWillBeSent":
            seen.append(msg["params"]["request"]["url"])
        real(msg)
    p._event = event
    p.open("look/index.html")
    p.wait("document.documentElement.dataset.ready === '1'")

    def at(name):
        p.wait(f"!!document.querySelector('#s-{name}') && document.querySelectorAll('.scr').length === 1 && !document.querySelector('.moving')")
        check(p.js("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.wrap')].every(w => w.scrollWidth <= w.clientWidth)"), f"{tag}: {name} scrolls sideways")
        small = p.js("[...document.querySelectorAll('button, a')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map(e => e.textContent.trim()).join('; ')")
        check(not small, f"{tag}: {name} has small tap targets: {small}")
        check(p.js("[...document.querySelectorAll('.scr p, .scr small, .scr button, .sign span, .sign b')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)"), f"{tag}: {name} has text under 16px")
        check(all(n.strip() for n, _, _ in p.buttons()), f"{tag}: {name} has a button without a name")

    def tap(selector):
        """a real tap, in the middle of what is there, so something lying on top of a button fails the test"""
        x, y = json.loads(p.js(f"(() => {{ const e = document.querySelector({json.dumps(selector)}); e.scrollIntoView({{block:'nearest'}}); const r = e.getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); }})()"))
        for kind in ("touchStart", "touchEnd"):
            p.call("Input.dispatchTouchEvent", type=kind, touchPoints=[{"x": x, "y": y}] if kind == "touchStart" else [])
        time.sleep(0.05)

    at("today")
    check(p.js("document.querySelector('.sign').textContent.includes('23 days') && document.querySelectorAll('.zebra .off').length === 1"), f"{tag}: Today misses the days or today's progress")
    tap(".lanes [data-lane=learn]"); at("learn")
    check(p.js("document.querySelectorAll('.learn li').length === LESSON_ORDER.drive.length + 1 && !!document.querySelector('.learn .now') && !!document.querySelector('.learn .read')"), f"{tag}: Learn misses lessons or their state")
    tap(".stop"); at("lesson")
    check(p.js("document.querySelector('.step h1').textContent === LESSONS.drive.Priority[4].h && document.querySelector('.step a').href.includes('BWBR0004825')"), f"{tag}: the lesson is not the app's own")
    tap(".stop"); at("question")
    check(p.js("[...document.querySelectorAll('.opts button')].map(b => b.getAttribute('aria-label')).join('|')") == "You, the path is separate|The cyclist|You, if you indicated early|Whoever is in front", f"{tag}: the answers changed")
    check(p.js("getComputedStyle(document.querySelector('.hey')).opacity === '0' && !document.querySelector('.scene .routes')"), f"{tag}: the picture gives the answer away")
    if traffic:
        t = json.loads(p.js(TRAFFIC))
        check(not t["bad"], f"traffic: {t['bad']}")
        check(t["closest"] > 0.35, f"traffic: car and cyclist come within {t['closest']:.2f} m")
        print(f"      car and cyclist never closer than {t['closest']:.2f} m")

    # wrong first, then the last question again, right
    for opt, word, state, score in (("2", "No.", "wrong", "7 out of 10"), ("1", "Yes.", "right", "8 out of 10")):
        start = time.time()
        tap(f"[data-opt='{opt}']")
        p.wait("!!document.querySelector('.verdict')")
        time.sleep(0.1)
        check(not calm or time.time() - start < 2, f"{tag}: reduced motion still plays the scene")
        check(p.js("document.querySelector('.verdict h1').textContent") == word, f"{tag}: {state} does not say {word}")
        check(p.js("document.querySelector('.scene').shown.mode") == state, f"{tag}: the scene did not play {state}")
        check(p.js("getComputedStyle(document.querySelector('.hey')).opacity") == ("1" if state == "wrong" else "0"), f"{tag}: {state}: wrong picture at the end")
        check(p.js("document.querySelector('.verdict a').href.endsWith('#page=26')"), f"{tag}: no source link")
        check("cyclists going straight on" in p.js("document.querySelector('#live').textContent"), f"{tag}: {state} is not announced")
        time.sleep(0 if calm else 0.5)
        tap(".foot .stop"); at("result")
        check(p.js("document.querySelector('.score h1').getAttribute('aria-label')") == score, f"{tag}: the score is not {score}")
        if state == "wrong":
            tap(".stop"); at("question")
    check(not p.errors, f"{tag}: page errors {p.errors}")
    out = [u for u in seen if not u.startswith((b.url, "data:"))]
    check(not out, f"{tag}: asked the internet for {out}")
    check(p.js("navigator.serviceWorker.getRegistrations().then(r => r.length)") == 0 and p.js("localStorage.length") == 0, f"{tag}: something was registered or stored")

    # text at 200%: nothing falls off the side
    p.js("document.documentElement.style.fontSize = '32px'")
    for name in ("today", "learn", "lesson", "question", "result"):
        p.js(f"LOOK.go('{name}')"); at(name)


if __name__ == "__main__":
    with browser.Browser() as b:
        run(b, traffic=True)
        run(b, dark=True, calm=True)
        run(b, calm=True, width=375, height=667)
        run(b, calm=True, width=430, height=932)
    print("look: ok" if not failures else f"look: {len(failures)} failed")
    sys.exit(1 if failures else 0)
