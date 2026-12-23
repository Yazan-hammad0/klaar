"""Smoke test: python3 tests/smoke.py

iPhone size, light and dark, in the browser and as a home-screen app: every tab, a quick
mock from start to hand in, no page errors. Also checks what a screen reader is told in
the mock exam. Needs only Python and Google Chrome.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

# lessons marked done, so Practice goes straight to questions
DONE = {t: -1 for t in ("Priority", "Hazard perception", "Distances", "Lane use", "Railway crossings",
                        "Alcohol limit", "Mobile phones", "Seatbelts", "Vehicle condition", "Dashboard lights",
                        "Convoys and processions", "Traffic controllers", "Eco driving",
                        "Driver-assist systems", "Safety", "Road markings", "Speed limits",
                        "Stopping & parking", "Lights & visibility", "Signs", "Motorway")}
STATE = {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive",
                                     "prof": {"v": 2, "at": 1}, "t": {"drive": {"primers": DONE}}})}
failures = []


def check(ok, what):
    if not ok:
        failures.append(what)


def click(p, selector):
    p.js(f"document.querySelector({json.dumps(selector)}).click()")
    time.sleep(0.15)


def mock_exam(p, tag):
    click(p, ".tab[data-view=exams]")
    click(p, "#v-exams .row[data-m=quick]")
    seen_mc = False
    for i in range(20):
        has_mc = p.js("!!document.querySelector('#v-exams .opt[data-o]')")
        if has_mc and not seen_mc:
            seen_mc = True
            names = [(n, s) for n, s, r in p.buttons() if n[:2] in ("A ", "B ", "C ", "D ")]
            check(len(names) >= 2 and all(len(n) > 2 for n, _ in names), f"{tag}: answers have no name: {names}")
            check(all(s.get("pressed") == "false" for _, s in names), f"{tag}: unpicked answers not announced as not pressed")
            p.js("var o=document.querySelectorAll('#v-exams .opt[data-o]')[1]; o.focus(); o.click()")
            check(p.js("document.activeElement.matches('.opt[data-o]')"), f"{tag}: focus lost after picking an answer")
            pressed = p.js("[...document.querySelectorAll('#v-exams .opt[data-o]')].map(b=>b.getAttribute('aria-pressed')).join()")
            check(pressed.split(",")[1] == "true" and pressed.count("true") == 1, f"{tag}: picked answer not announced: {pressed}")
        click(p, "#v-exams [data-act=fwd]")
        if i < 19:
            check(p.js("document.activeElement.matches('.qtext, .scenario')"), f"{tag}: focus not on question {i + 2}")
    check(seen_mc, f"{tag}: no multiple-choice question in the quick mock")
    check(p.js("!!document.querySelector('#v-exams .score')"), f"{tag}: no score after hand in")
    check(p.js("document.activeElement.matches('.score')"), f"{tag}: focus not on the score after hand in")
    check(p.js("document.querySelectorAll('#v-exams .rv .src a').length > 0"), f"{tag}: mock review shows no source links")


def practice(p, tag):
    ready = False
    for _ in range(25):  # the mix is random and may open on a picture question; draw again
        for _ in range(3):  # tapping Practice again goes back to the picker
            click(p, ".tab[data-view=feed]")
            if p.js("!!document.querySelector('#v-feed [data-pk=mix]')"):
                break
        else:
            check(False, f"{tag}: practice picker not reachable: " + p.js("document.querySelector('#v-feed').innerText.slice(0,200)"))
            return
        click(p, "#v-feed [data-pk=mix]")
        ready = p.js("!!document.querySelector('#v-feed .opt[data-o]:not([disabled])')")
        if ready:
            break
    check(ready, f"{tag}: practice mix did not reach a multiple-choice question")
    if not ready:
        return
    p.js("document.querySelector('#v-feed .opt[data-o]').click()")
    time.sleep(0.3)
    check(p.js("document.activeElement.matches('.verdict')"), f"{tag}: focus not on the verdict after answering")
    said = [n for n, _, _ in p.buttons() if "correct" in n.lower() or "wrong" in n.lower()]
    check(said, f"{tag}: right and wrong answers not announced in practice")


def hostile_state(b):
    """A backup file or account record full of markup must never become part of the page."""
    x = '"><img src=x onerror="window.PWN=1">'
    bad = {"v": 1, "onboarded": True, "goal": x, "prof": {"v": 2, "at": 1, "name": x},
           "t": {"drive": {"xp": x, "topics": None, "mocks": {"full": [{"s": x, "n": x}]}, "primers": {"Priority": -1}}}}
    p = b.page(storage={"klaarStateV1": json.dumps(bad)})
    p.open()
    p.wait("!!window.KLAAR")
    for view in ("home", "exams", "feed"):
        click(p, f".tab[data-view={view}]")
    check(not p.js("!!window.PWN || !!document.querySelector('img[src=x]')"), "saved state can inject markup")
    check(not p.errors, f"hostile saved state: page errors: {p.errors[:3]}")
    print("checked hostile saved state")


def main():
    with Browser() as b:
        hostile_state(b)
        for dark in (False, True):
            for standalone in (False, True):
                tag = f"{'dark' if dark else 'light'}{', home screen' if standalone else ''}"
                p = b.page(dark=dark, standalone=standalone, storage=STATE)
                p.open()
                p.wait("!!window.KLAAR && !document.getElementById('setup')")
                if standalone:
                    check(p.js("document.documentElement.classList.contains('shell')"), f"{tag}: shell layout off")
                for view in ("home", "learn", "feed", "exams"):
                    click(p, f".tab[data-view={view}]")
                    check(p.js(f"document.querySelector('#v-{view}').innerText.trim().length > 20"), f"{tag}: {view} is empty")
                    wide = p.js("document.documentElement.scrollWidth <= 390 ? '' : document.documentElement.scrollWidth + ' ' + "
                                "[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>391).slice(0,4)"
                                ".map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)).join('; ')")
                    check(not wide, f"{tag}: {view} scrolls sideways: {wide}")
                mock_exam(p, tag)
                practice(p, tag)
                check(not p.errors, f"{tag}: page errors: {p.errors[:5]}")
                print("checked", tag)
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
