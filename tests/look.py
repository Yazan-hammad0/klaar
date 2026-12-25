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
  const left = sc.classList.contains('is-lesson'), pick = q => [...svg.querySelectorAll(q)], roads = pick('.tar,.red'), verge = pick('.verge'), n = car.getTotalLength();
  const pts = Array.from({length:60}, (_, i) => car.getPointAtLength(i / 60 * n));
  const inside = (els, p) => els.some(e => e.isPointInFill(p));
  const bad = []; let closest = 1e9, her = 1e9, side = 0;
  for (const mode of left ? ['left'] : ['right', 'wrong']) for (let ms = 0; ms <= SCENE.LEN[mode]; ms += 40) {
    const s = SCENE.pose(mode, ms), c = SCENE.carAt(s.car, left), a = c[2] * Math.PI / 180;
    for (const p of pts) {
      const x = c[0] + p.x * Math.cos(a) - p.y * Math.sin(a), y = c[1] + p.x * Math.sin(a) + p.y * Math.cos(a);
      const q = svg.createSVGPoint(); q.x = x; q.y = y;
      if (x < 420 && x > -90 && !inside(roads, q)) bad.push(mode + ' ' + ms + ': car off the road at ' + x.toFixed(0) + ',' + y.toFixed(0));
      if (inside(verge, q)) bad.push(mode + ' ' + ms + ': car on the verge at ' + x.toFixed(0) + ',' + y.toFixed(0));
      if (left ? x < 164 && y > 176 : x > 250 && y < 176) bad.push(mode + ' ' + ms + ': car on the wrong side of the side street');
      if (left ? s.car < 90 && x < 240 : x < 96) bad.push(mode + ' ' + ms + ': car over the centre line');
      /* the bike: 28 wide, 64 long, on x = 220. In the lesson the oncoming car: 44 by 104, on x = 204 */
      if (!left) side = Math.max(side, mode === 'right' ? x : 0);
      if (left) { const d = Math.hypot(Math.max(0, Math.abs(x - 122) - 14), Math.max(0, Math.abs(y - s.bike) - 36)); her = Math.min(her, d); }
      const dx = Math.max(0, Math.abs(x - (left ? 204 : 220)) - (left ? 22 : 14)), dy = Math.max(0, Math.abs(y - (left ? s.van : s.bike)) - (left ? 52 : 36));
      closest = Math.min(closest, Math.hypot(dx, dy));
    }
    if (mode === 'right' && s.thanks && s.bike + 34 > 108) bad.push(ms + ': she lets go of the bars before she has crossed');
  }
  return JSON.stringify({bad:bad.slice(0, 6), closest:closest / 24, her:her / 24, red:(190 - side) / 24});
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
        small = p.js("[...document.querySelectorAll('button, a')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43.5 || r.width < 43.5); }).map(e => e.textContent.trim()).join('; ')")
        check(not small, f"{tag}: {name} has small tap targets: {small}")
        check(p.js("[...document.querySelectorAll('.scr p, .scr small, .scr button, .row b')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)"), f"{tag}: {name} has text under 16px")
        check(all(n.strip() for n, _, _ in p.buttons()), f"{tag}: {name} has a button without a name")

    def tap(selector):
        """a real tap, in the middle of what is there, so something lying on top of a button fails the test"""
        x, y = json.loads(p.js(f"(() => {{ const e = document.querySelector({json.dumps(selector)}); e.scrollIntoView({{block:'nearest'}}); const r = e.getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); }})()"))
        for kind in ("touchStart", "touchEnd"):
            p.call("Input.dispatchTouchEvent", type=kind, touchPoints=[{"x": x, "y": y}] if kind == "touchStart" else [])
        time.sleep(0.05)

    def moves(name):
        t = json.loads(p.js(TRAFFIC))
        check(not t["bad"], f"traffic, {name}: {t['bad']}")
        # beside a cyclist and in front of her: 1.75 m of road, at every moment
        need = 1.75 if name == "question" else 0.9
        check(t["closest"] > need and t["her"] > 1.75, f"traffic, {name}: they come within {t['closest']:.2f} m, she within {t['her']:.2f} m")
        check(name == "lesson" or t["red"] > 0.75, f"traffic: the car waits {t['red']:.2f} m before the red")
        print(f"      {name}: the two are never closer than {t['closest']:.2f} m")

    at("today")
    check(p.js("document.querySelector('.exam').textContent.includes('23 days') && document.querySelectorAll('.zebra .off').length === 1"), f"{tag}: Today misses the days or today's progress")
    tap(".tabs [data-lane=learn]"); at("learn")
    check(p.js("document.querySelectorAll('.learn li').length === LESSON_ORDER.drive.length + 1 && !!document.querySelector('.learn .now') && !!document.querySelector('.learn .read')"), f"{tag}: Learn misses lessons or their state")
    tap(".stop"); at("lesson")
    if traffic:
        moves("lesson")
    elif calm:
        check(p.js("(() => { const s = SCENE.pose('left', SCENE.STILL.left); return document.querySelector('.scene').shown.ms === SCENE.STILL.left && s.car <= 45 && s.van > 80 && s.van < 140 && s.bike > 60 && s.bike < 130; })()"), f"{tag}: the lesson does not rest on you waiting and them coming")
    check(p.js("document.querySelector('.step h1').textContent === LESSONS.drive.Priority[4].h && document.querySelector('.step a').href.includes('BWBR0004825') && document.querySelector('#full p').textContent === LESSONS.drive.Priority[4].t"), f"{tag}: the lesson is not the app's own")
    tap(".stop"); at("question")
    check(p.js("[...document.querySelectorAll('.opts button')].map(b => b.getAttribute('aria-label')).join('|')") == "You go first|The cyclist goes first", f"{tag}: the answers changed")
    check(p.js("getComputedStyle(document.querySelector('.hey')).opacity === '0' && getComputedStyle(document.querySelector('.thanks')).opacity === '0' && !document.querySelector('.scene .routes')"), f"{tag}: the picture gives the answer away")
    if traffic:
        moves("question")

    # wrong first, by tapping your own lane; then the missed one again, right, by tapping her in the picture
    for opt, word, state, score in (("[data-opt='0']", "No.", "wrong", "7 out of 10"), (".mv.bike .hit", "Yes.", "right", "8 out of 10")):
        start = time.time()
        tap(opt)
        p.wait("!!document.querySelector('.verdict')")
        time.sleep(0.1)
        check(not calm or time.time() - start < 2.5, f"{tag}: reduced motion still plays the scene")
        check(p.js("document.querySelector('.verdict h1').textContent") == word, f"{tag}: {state} does not say {word}")
        check(p.js("document.querySelector('.scene').shown.mode") == state, f"{tag}: the scene did not play {state}")
        check(p.js("getComputedStyle(document.querySelector('.hey')).opacity") == ("1" if state == "wrong" else "0"), f"{tag}: {state}: wrong picture at the end")
        check(p.js("getComputedStyle(document.querySelector('.thanks')).opacity") == ("0" if state == "wrong" else "1"), f"{tag}: {state}: she says the wrong thing")
        check(p.js("document.querySelector('.scene').leek === " + ("1" if state == "wrong" else "0")), f"{tag}: {state}: the leek is in the wrong place")
        check(p.js("document.querySelector('.said').textContent") == ("You went first." if state == "wrong" else "You let her go first."), f"{tag}: {state} does not show what you picked")
        check(p.js("document.querySelector('.verdict a').href.endsWith('#page=26')"), f"{tag}: no source link")
        check("cyclists going straight on" in p.js("document.querySelector('#live').textContent"), f"{tag}: {state} is not announced")
        time.sleep(0 if calm else 0.5)
        tap(".foot .stop"); at("result")
        check(p.js("document.querySelector('.score h1').getAttribute('aria-label')") == score, f"{tag}: the score is not {score}")
        n = (7, 3) if state == "wrong" else (8, 2)
        check(p.js("[document.querySelectorAll('.zebra .p').length, document.querySelectorAll('.zebra .miss').length].join()") == f"{n[0]},{n[1]}", f"{tag}: the stripes do not show what was missed")
        check(p.js("document.querySelectorAll('.lost li').length") == n[1] and p.js("document.querySelectorAll('.dropped').length") == (1 if state == "wrong" else 0), f"{tag}: {state}: the score does not name what was missed, or the leek is wrong")
        if state == "wrong":
            # the leek stays, on every screen, until the question is right
            tap(".row .back"); at("today")
            check(p.js("!!document.querySelector('.dropped') && document.querySelector('.stop').dataset.go === 'retry'"), f"{tag}: Today forgot the leek")
            tap(".stop"); at("question")
            check(p.js("document.querySelector('.scene').leek") == 1, f"{tag}: the leek is not on the road at the second try")
    # an ordinary question with four worded answers
    p.js("LOOK.go('four')"); at("four")
    check(p.js("document.querySelectorAll('.turns button').length") == 4, f"{tag}: not four answers")
    tap("[data-row='0']")
    p.wait("!!document.querySelector('.quad .verdict')")
    check(p.js("document.querySelector('.turns .shut').textContent.includes('Closed. You picked this') && document.querySelector('.turns .best').textContent.includes('This is the one') && !!document.querySelector('.alarm') && !!document.querySelector('.stands') && !document.querySelector('.quad .because').textContent.includes(document.querySelector('.best .to').textContent) && document.querySelector('.quad .verdict h1').textContent === 'No.'"), f"{tag}: four answers: picked and right are not both shown in words")
    check(not p.errors, f"{tag}: page errors {p.errors}")
    out = [u for u in seen if not u.startswith((b.url, "data:"))]
    check(not out, f"{tag}: asked the internet for {out}")
    check(p.js("navigator.serviceWorker.getRegistrations().then(r => r.length)") == 0 and p.js("localStorage.length") == 0, f"{tag}: something was registered or stored")

    # text at 200%: nothing falls off the side
    p.js("document.documentElement.style.fontSize = '32px'")
    for name in ("today", "learn", "lesson", "question", "four", "result"):
        p.js(f"LOOK.go('{name}')"); at(name)


if __name__ == "__main__":
    with browser.Browser() as b:
        run(b, traffic=True)
        run(b, dark=True, calm=True)
        run(b, calm=True, width=375, height=667)
        run(b, calm=True, width=430, height=932)
    print("look: ok" if not failures else f"look: {len(failures)} failed")
    sys.exit(1 if failures else 0)
