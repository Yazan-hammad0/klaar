"""Smoke test: python3 tests/smoke.py

iPhone size, light and dark, in the browser and as a home-screen app: every tab, a quick
mock from start to hand in, no page errors. Also checks what a screen reader is told in
the mock exam. Needs only Python and Google Chrome.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

STATE = {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive",
                                     "prof": {"v": 2, "at": 1}})}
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


def main():
    with Browser() as b:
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
                    check(p.js("document.documentElement.scrollWidth <= 390"), f"{tag}: {view} scrolls sideways")
                mock_exam(p, tag)
                check(not p.errors, f"{tag}: page errors: {p.errors[:5]}")
                print("checked", tag)
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
