"""Smoke test: python3 tests/smoke.py

iPhone size, light and dark, in the browser and as a home-screen app: every tab, a quick
mock from start to hand in, no page errors. Also checks what a screen reader is told in
the mock exam, the question list and marking in a mock, "Practise what you missed", the
steps to a licence and what the readiness number means. Needs only Python and Google Chrome.
"""
import json, re, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

# lessons marked done, so Practice goes straight to questions
DONE = {t: -1 for t in ("Priority", "Hazard perception", "Distances", "Lane use", "Railway crossings",
                        "Alcohol limit", "Mobile phones", "Seatbelts", "Vehicle condition", "Dashboard lights",
                        "Convoys and processions", "Traffic controllers", "Eco driving",
                        "Driver-assist systems", "Safety", "Road markings", "Speed limits",
                        "Stopping & parking", "Lights & visibility", "Signs", "Ban and order signs",
                        "Warning and road signs", "Bikes, plates and bridges", "Motorway")}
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


def mock_grid(p, tag):
    """Mark a question, jump around with the question list, hand in empty, practise what was missed."""
    click(p, ".tab[data-view=exams]")
    click(p, "#v-exams .row[data-m=quick]")
    check(p.js("document.querySelector('#v-exams .xgrid').hidden"), f"{tag}: question list open before asking")
    click(p, "#v-exams [data-act=mark]")
    check(p.js("var m=document.querySelector('#v-exams [data-act=mark]'); m.getAttribute('aria-pressed')+' '+m.textContent") == "true Marked",
          f"{tag}: marking is not shown or announced")
    click(p, "#v-exams [data-act=grid]")
    cells = p.js("[...document.querySelectorAll('#v-exams .xg')].map(b => b.getAttribute('aria-label'))")
    check(len(cells) == 20 and cells[0] == "Question 1, not answered, marked" and cells[1] == "Question 2, not answered",
          f"{tag}: question list wrong: {len(cells)} {cells[:2]}")
    click(p, "#v-exams .xg[data-go='19']")
    check(p.js("document.querySelector('#v-exams .count').textContent") == "20 / 20", f"{tag}: question list does not jump")
    check("1 marked to check" in p.js("document.querySelector('#v-exams .hint').textContent"), f"{tag}: marked question not counted")
    click(p, "#v-exams [data-act=fwd]")
    check(p.js("document.querySelector('#v-exams .score b').textContent") == "0/20", f"{tag}: empty mock not scored 0")
    check(p.js("!!document.querySelector('#v-exams [data-act=missed]')"), f"{tag}: no Practise what you missed")
    missed = p.js("[...document.querySelectorAll('#v-exams .rv.bad .rq')].map(e => e.textContent)")
    p.js("document.querySelector('#v-feed').innerHTML = ''")  # drop the earlier practice card, the new one may draw late
    click(p, "#v-exams [data-act=missed]")
    p.wait("!!document.querySelector('#v-feed #qcard')")
    check(p.js("!document.querySelector('#v-feed').hidden && !!document.querySelector('#v-feed #qcard')"),
          f"{tag}: practising missed questions shows no question")
    asked = p.js("(document.querySelector('#v-feed #qcard .scenario') || document.querySelector('#v-feed #qcard .qtext') || {}).textContent")
    missed = [re.sub(r" \([A-L]\d{1,2}\)|(?<=), [A-L]\d{1,2}(?=\))", "", m) for m in missed]  # practice hides sign codes
    check(asked in missed, f"{tag}: practice after the mock asks something that was not missed: {asked!r}")


def today_help(p, tag):
    """The two things that explain the app to someone new: the readiness number and the steps to a licence."""
    click(p, ".tab[data-view=home]")
    ready = p.js("window.KLAAR.plan('drive').ready")
    click(p, "#v-home [data-act=ready-what]")
    sheet = p.js("(document.querySelector('#overlay-root [role=dialog]')||{}).innerText||''")
    check(f"What {ready}% ready means" in sheet and "not seen yet" in sheet, f"{tag}: readiness not explained: {sheet[:120]!r}")
    click(p, "#sheet-close")
    time.sleep(0.3)
    check(not p.js("!!document.querySelector('#overlay-root [role=dialog]')"), f"{tag}: readiness sheet does not close")
    click(p, "#v-home [data-act=your-plan]")
    click(p, "#v-home .lp-steps summary")
    check(p.js("var d=document.querySelector('#v-home .lp-steps'); d.open && d.querySelectorAll('.guide li').length >= 3"),
          f"{tag}: steps to a licence missing from the plan")
    check(p.js("var a=[...document.querySelectorAll('#v-home .lp-steps .guide-src a')]; a.length > 0 && a.every(x => x.href.startsWith('https://'))"),
          f"{tag}: steps to a licence have no sources")
    click(p, "#v-home [data-act=lp-back]")


def after_answer(b):
    """Right after answering, Next is on screen without scrolling, with the verdict and explanation above it.
    Two iPhone sizes, in the browser and as a home-screen app, on a question with a picture and four answers."""
    qid = "x-d-p9mx7v"
    saved = {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1},
                                         "t": {"drive": {"primers": DONE, "seen": {qid: 1}, "last": {qid: 0}}}})}
    for w, h in ((390, 844), (375, 667)):
        for standalone in (False, True):
            tag = f"{w}x{h}{', home screen' if standalone else ''}"
            p = b.page(standalone=standalone, storage=saved)
            p.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=2, mobile=True)
            p.open()
            p.wait("!!window.KLAAR && !document.getElementById('setup')")
            click(p, ".tab[data-view=feed]")
            click(p, "#v-feed [data-pk=mistakes]")
            click(p, "#v-feed .opt[data-o]")
            time.sleep(1.2)  # the scroll to the explanation is animated
            at = p.js("""(function(){ function r(s){ return document.querySelector(s).getBoundingClientRect(); }
              return {head: r('.top').bottom, tabs: r('.tabbar').top, next: r('#v-feed [data-act=next]').top, nextEnd: r('#v-feed [data-act=next]').bottom,
                      bar: r('#v-feed .nextbar').top, verdict: r('#v-feed .verdict').top, why: r('#v-feed .fb .ex').bottom}; })()""")
            check(at["next"] >= at["head"] and at["nextEnd"] <= at["tabs"], f"{tag}: Next is not fully on screen: {at}")
            check(at["verdict"] >= at["head"] and at["why"] <= at["bar"], f"{tag}: verdict or explanation hidden: {at}")
            click(p, "#v-feed [data-act=next]")
            time.sleep(0.4)
            check(not p.js("!!document.querySelector('#v-feed .nextbar')"), f"{tag}: the Next bar stays after moving on")
            check(not p.errors, f"{tag}: page errors: {p.errors[:3]}")
            print("checked Next at", tag)


def topic_ends(b):
    """After the last question of a set comes one result card, not the "right today" card first. Practice then opens on its picker."""
    qid = "x-d-p9mx7v"
    p = b.page(storage={"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1}, "view": "home",
                                                    "t": {"drive": {"primers": DONE, "seen": {qid: 1}, "last": {qid: 0}}}})})
    p.open()
    p.wait("!!window.KLAAR && !document.getElementById('setup')")
    for i in range(4):  # any of the four answers can be the right one: the card for every 10th answer is due either way
        click(p, ".tab[data-view=feed]")
        if not p.js("!!document.querySelector('#v-feed [data-pk=mistakes]')"):
            break
        click(p, "#v-feed [data-pk=mistakes]")
        p.js("var o = [...document.querySelectorAll('#v-feed .opt[data-o]')].sort((a, b) => a.dataset.o - b.dataset.o)[%d], s = KLAAR.state().t.drive, d = new Date();"
             "s.days[[d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')] = 9; o.click()" % i)
        time.sleep(0.3)
        right = p.js("document.querySelector('#v-feed .verdict').innerText.startsWith('Correct')")
        click(p, "#v-feed [data-act=next]")
        time.sleep(0.4)
        check(p.js("!!document.querySelector('#v-feed .unit-done')"), f"end of a set, {'right' if right else 'wrong'}: no result card: " + p.js("document.querySelector('#v-feed').innerText.slice(0,120)"))
        click(p, ".tab[data-view=home]")
        click(p, ".tab[data-view=feed]")
        check(p.js("!!document.querySelector('#v-feed .pk')"), "after a finished set, Practice does not open on the picker")
        if right:
            break
    check(not p.errors, f"end of a set: page errors: {p.errors[:3]}")
    print("checked the end of a set")


def chip_fade(b):
    """The streak and level chips fade at their end only when some are hidden past it, in both directions."""
    saved = {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive",
                                         "prof": {"v": 2, "at": int(time.time() * 1000), "exam": {"drive": {"when": "3m"}}},
                                         "t": {"drive": {"primers": DONE, "combo": 4}}})}
    faded = """(function(){var r=document.querySelector('#v-feed .chips');
      return {over: r.scrollWidth - r.clientWidth > 1, fade: getComputedStyle(r).maskImage !== 'none'}})()"""
    for rtl in (False, True):
        for w, over in ((430, False), (300, True)):
            tag = f"chips at {w}px{', right to left' if rtl else ''}"
            p = b.page(storage=saved)
            p.call("Emulation.setDeviceMetricsOverride", width=w, height=844, deviceScaleFactor=2, mobile=True)
            p.open()
            p.wait("!!window.KLAAR && !document.getElementById('setup')")
            if rtl:
                p.js("document.documentElement.dir = 'rtl'")
            click(p, ".tab[data-view=feed]")
            time.sleep(0.4)
            got = p.js(faded)
            check(got == {"over": over, "fade": over}, f"{tag}: {got}")
            if over:  # scrolled to the end, nothing is hidden past it any more
                p.js("var r=document.querySelector('#v-feed .chips'); r.scrollLeft = %d" % (-999 if rtl else 999))
                time.sleep(0.3)
                check(not p.js(faded)["fade"], f"{tag}: still faded at the end of the row")
    print("checked chip fade")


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


def confusing(b):
    """"Confusing?" works on every screen without an account, and sends a screen name and a reason only."""
    sent = "window.__sent"
    spy = sent + "=[]; KLAAR_STATS.confusing=function(){" + sent + ".push([].slice.call(arguments))}"

    def tell(p, button, where):
        click(p, button)
        p.wait("!!document.querySelector('[data-cf]')")
        click(p, "[data-cf='1']")
        got = p.js(sent + ".pop()")
        check(got and got[0].startswith(where) and got[2] == "next", f"confusing: on {where!r} sent {got}")
        check(not any(x in json.dumps(got) for x in ("Zanzibar", "Japan")), f"confusing: sends personal data: {got}")
        click(p, "[data-act=cf-ok]")
        p.wait("!document.querySelector('#ov')")

    p = b.page()
    p.open()
    p.wait("!!document.querySelector('#setup .cf-strip button')")
    p.js(spy)
    tell(p, ".cf-strip button", "setup/drive")
    click(p, "#setup .su-opt")
    p.wait("!!document.querySelector('#setup [data-c=Japan]')")
    click(p, "#setup [data-c=Japan]")
    p.wait("document.querySelector('#setup h1').textContent.includes('Japan')")
    tell(p, ".cf-strip button", "setup/licdays")
    check(p.js("document.querySelector('#setup h1').textContent.includes('Japan')"), "confusing: setup is gone after sending")
    check(not p.errors, f"confusing: page errors {p.errors[:3]}")

    prof = {"v": 2, "at": 1, "name": "Zanzibar", "drive": "new"}
    p.js("localStorage.setItem('klaarStateV1', %s)" % json.dumps(json.dumps({"v": 1, "onboarded": True, "track": "drive", "view": "home", "prof": prof})))
    p.open()
    p.wait("!!document.querySelector('#v-home [data-act=your-plan]')")
    p.js(spy)
    check(p.js("document.querySelector('#prof-btn').getBoundingClientRect().right") <= 390, "confusing: the header does not fit")
    tell(p, "#confusing", "today")
    click(p, "#v-home [data-act=your-plan]")
    tell(p, "#confusing", "licence-plan")
    click(p, "#prof-btn")
    tell(p, "#confusing", "profile")
    click(p, ".tab[data-view=learn]")
    tell(p, "#confusing", "learn")
    click(p, "#v-learn [data-ln]")
    tell(p, "#confusing", "lesson/priority/1")
    click(p, ".tab[data-view=exams]")
    tell(p, "#confusing", "exams")
    click(p, "#v-exams .row[data-m=quick]")
    tell(p, "#confusing", "mock-question/")
    # offline: says so instead of pretending
    p.js("Object.defineProperty(navigator, 'onLine', {get: function(){ return false; }})")
    click(p, "#confusing")
    click(p, "[data-cf='1']")
    check(p.js(sent + ".length") == 0 and "offline" in p.js("(document.querySelector('.toast')||{}).textContent || ''"), "confusing: offline is not said")
    check(not p.errors, f"confusing: page errors {p.errors[:3]}")
    print("checked: confusing")


def main():
    with Browser() as b:   # its own empty phone
        confusing(b)
    with Browser() as b:
        hostile_state(b)
        after_answer(b)
        topic_ends(b)
        chip_fade(b)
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
                p.js("window.KLAAR_GUIDE()")
                check(p.js("!!document.querySelector('#onb h1') && !document.querySelector('#onb .langrow')"), f"{tag}: install page offers a language choice with one language")
                click(p, "#onb-later")
                time.sleep(0.4)
                mock_exam(p, tag)
                practice(p, tag)
                today_help(p, tag)
                mock_grid(p, tag)
                check(not p.errors, f"{tag}: page errors: {p.errors[:5]}")
                print("checked", tag)
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
