"""A running mock exam is never lost: python3 tests/exam.py

A phone may close the app during a mock exam. Opening it again goes on with the same exam, or shows the result when its
time is over. Also: time that runs out on another screen, a new setup in the middle, a damaged copy, an update that changed
a question, and the same exam open in two tabs. Needs only Python and Google Chrome.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser
from smoke import DONE, click

STATE = {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1, "drive": "new"},
                                     "t": {"drive": {"primers": DONE, "xp": 70, "ans": 7, "ok": 6}}})}
SAVED = "localStorage.getItem('klaarExam')"
RESULTS = "((JSON.parse(localStorage.getItem('klaarStateV1')).t.drive.mocks || {}).quick || []).length"
ANSWERS = "JSON.parse(localStorage.getItem('klaarStateV1')).t.drive.ans"
COUNT = "(document.querySelector('#v-exams .count') || {}).textContent"
TEXT = "(document.querySelector('#v-exams .qcard .qtext') || {}).textContent"
RUNNING = "!document.querySelector('#v-exams').hidden && !!document.querySelector('#x-timer')"
SCORE = "!!document.querySelector('#v-exams .score')"
LATER = "(function(){ var real = Date.now; Date.now = function(){ return real() + 13 * 60000; }; })()"
failures = []


def check(ok, what):
    if not ok:
        failures.append(what)


def soon(p, expr, what, seconds=6):
    try:
        p.wait(expr, seconds)
    except RuntimeError:
        failures.append(what)


def said(p, text, what):
    soon(p, f"(document.querySelector('.toast') || {{}}).textContent && document.querySelector('.toast').textContent.indexOf({json.dumps(text)}) >= 0", what)


def start(b, **kw):
    p = b.page(storage=STATE, **kw)
    p.open()
    p.js("localStorage.removeItem('klaarExam')")   # from the step before
    p.open()
    p.js("window.confirm = function(){ return true; }")
    click(p, ".tab[data-view=exams]")
    click(p, "#v-exams .row[data-m=quick]")
    return p


def answer(p, n):
    """Pick the first answer of n multiple-choice questions, going on to the next question each time."""
    done = p.js("""(function(n){ var d = 0; for (var i = 0; i < 19 && d < n; i++){
        var o = document.querySelector('#v-exams .opt[data-o]:not(.multi)');
        if (o && document.querySelectorAll('#v-exams .opt[data-o][aria-pressed]').length){ o.click(); d++; }
        document.querySelector('#v-exams [data-act=fwd]').click(); } return d; })(%d)""" % n)
    check(done == n, f"only {done} of {n} questions could be answered, so this test proves nothing")


def reopen(b, standalone=False):
    """Close every tab, as a phone does with an app in the background, and open Klaar again."""
    b.close_pages()
    p = b.page(standalone=standalone)
    p.open()
    return p


def kept(b, standalone):
    tag = "home screen" if standalone else "browser"
    p = start(b, standalone=standalone)
    answer(p, 3)
    click(p, "#v-exams [data-act=mark]")
    grid = "(document.querySelector('#v-exams .xgrid').hidden && document.querySelector('#v-exams [data-act=grid]').click(), [...document.querySelectorAll('#v-exams .xg')].map(b => b.getAttribute('aria-label')).join())"
    before = [p.js(COUNT), p.js(TEXT), p.js(grid)]
    check(p.errors == [], f"{tag}: page errors before closing: {p.errors}")
    p = reopen(b, standalone)
    soon(p, RUNNING, f"{tag}: the exam is gone after the app was closed")
    if not p.js(RUNNING):
        return
    check([p.js(COUNT), p.js(TEXT), p.js(grid)] == before, f"{tag}: the exam came back different")
    said(p, "Your mock exam goes on", f"{tag}: nothing says that the exam goes on")
    check(p.js(ANSWERS) == 7 and p.js(RESULTS) == 0, f"{tag}: an exam that is not handed in was counted")
    left = p.js("document.querySelector('#x-timer').textContent")
    check(left.startswith("11:"), f"{tag}: the clock did not go on: {left}")
    p.js("for (var i = 0; i < 20 && !document.querySelector('#v-exams .score'); i++) document.querySelector('#v-exams [data-act=fwd]').click()")
    check(p.js(SCORE) and p.js(RESULTS) == 1 and p.js(ANSWERS) == 10, f"{tag}: handing in after reopening: {p.js(RESULTS)} results, {p.js(ANSWERS)} answers")
    check(p.js(SAVED) is None, f"{tag}: the exam is still saved after handing in")
    check(p.errors == [], f"{tag}: page errors: {p.errors}")
    p.open()
    time.sleep(0.5)
    check(not p.js(RUNNING) and p.js(RESULTS) == 1, f"{tag}: an exam that was handed in comes back")


def ran_out_while_closed(b):
    p = start(b)
    answer(p, 2)
    p.js("(function(){ var x = JSON.parse(localStorage.getItem('klaarExam') || 'null'); if (x){ x.end = Date.now() - 1000; localStorage.setItem('klaarExam', JSON.stringify(x)); } })()")
    p = reopen(b)
    soon(p, SCORE, "time ran out while closed: no result")
    check(p.js(RESULTS) == 1 and p.js(ANSWERS) == 9 and p.js(SAVED) is None, f"time ran out while closed: {p.js(RESULTS)} results, {p.js(ANSWERS)} answers")
    said(p, "ran out while the app was closed", "time ran out while closed: nothing is said")
    p.open()
    time.sleep(0.5)
    check(p.js(RESULTS) == 1, "time ran out while closed: counted again at the next start")
    check(p.errors == [], f"time ran out while closed: {p.errors}")


def ran_out_elsewhere(b):
    """The Today tab does not stop the exam, so its time can run out there."""
    p = start(b)
    answer(p, 2)
    click(p, ".tab[data-view=home]")
    p.js(LATER)
    soon(p, f"{SCORE} && !document.querySelector('#v-exams').hidden", "time ran out on Today: the result is not shown")
    check(p.js(RESULTS) == 1, "time ran out on Today: not saved once")
    check(p.errors == [], f"time ran out on Today: {p.errors}")


def new_setup(b):
    """Going through the setup again during an exam leads back to the exam, not to Today with the exam running unseen."""
    def redo(p):
        click(p, "#prof-btn")
        p.js("document.querySelectorAll('#v-profile details').forEach(d => d.open = true); document.querySelector('[data-act=redo-prof]').click()")
        p.wait("!!document.querySelector('#setup')")

    def finish(p):
        p.js("KLAAR.applyProfile(Object.assign({}, KLAAR.profile()), false); document.querySelector('#setup').remove()")

    p = start(b)
    answer(p, 2)
    redo(p); finish(p)
    check(p.js(RUNNING), "new setup during an exam: the exam runs on unseen")
    redo(p)
    p.js(LATER)
    soon(p, SCORE, "new setup, time ran out: no result")
    check(p.js("!document.activeElement.matches('.score')"), "new setup, time ran out: the result takes the focus out of the setup")
    finish(p)
    check(p.js(f"{SCORE} && !document.querySelector('#v-exams').hidden") and p.js(RESULTS) == 1, "new setup, time ran out: the result is gone")
    check(p.errors == [], f"new setup: {p.errors}")


def ended(b):
    p = start(b)
    click(p, "#v-exams [data-act=quit]")
    check(p.js(SAVED) is None, "stopped without an answer: still saved")
    p = start(b)
    check(p.js(SAVED) is not None, "the exam is not saved from the first question")
    answer(p, 1)
    p.js("window.confirm = function(){ return false; }")
    click(p, "#v-exams [data-act=quit]")
    check(p.js(SAVED) is not None and p.js(RUNNING), "not stopping loses the exam")
    p.js("window.confirm = function(){ return true; }")
    click(p, "#v-exams [data-act=quit]")
    check(p.js(SAVED) is None and p.js(RESULTS) == 0, "stopped: still saved")
    p = start(b)
    answer(p, 1)
    click(p, "#prof-btn")
    p.js("document.querySelectorAll('#v-profile details').forEach(d => d.open = true); var r = document.querySelector('[data-act=reset]'); r.click(); (document.querySelector('[data-act=reset]') || r).click()")
    time.sleep(0.3)
    check(p.js(SAVED) is None, "start from scratch: the exam is still saved")
    check(p.errors == [], f"ended: {p.errors}")


def damaged(b):
    p = start(b)
    answer(p, 2)
    good = p.js(SAVED)
    if not good:
        return check(False, "nothing is saved, so a damaged copy cannot be tried")
    whole = p.js("localStorage.getItem('klaarStateV1')")

    def load(change):
        x = json.loads(good)
        new = change(x)
        p.js(f"localStorage.setItem('klaarStateV1', {json.dumps(whole)}); localStorage.setItem('klaarExam', {json.dumps(json.dumps(x) if new is None else new)})")
        p.open()
        time.sleep(0.2)

    for name, change in {"broken text": lambda x: "{", "null": lambda x: "null", "a list": lambda x: "[1,2]", "no order": lambda x: x.update(order=None),
                         "end is a word": lambda x: x.update(end="soon"), "unknown exam": lambda x: x.update(m="none"), "no questions": lambda x: x.update(q=[])}.items():
        load(change)
        check(not p.js(RUNNING) and p.js(RESULTS) == 0 and p.js(ANSWERS) == 7, f"damaged copy ({name}): used or counted")
        check(p.js("!!document.querySelector('.tab')") and p.js("document.querySelector('#v-home, #v-exams').innerText.length > 0"), f"damaged copy ({name}): the app does not open")
        check(p.js(SAVED) is None and p.js("localStorage.getItem('klaarExamBad') !== null"), f"damaged copy ({name}): not put aside")
    said(p, "could not be opened again", "damaged copy: nothing is said")

    # an update changed the first question and took out the second: the first is asked again, the rest stays
    def updated(x):
        x["q"][0][1] = "old"
        x["q"][1][0] = "gone"
    load(updated)
    check(p.js(RUNNING) and p.js(COUNT).endswith("/ 19"), f"changed question: the whole exam is lost ({p.js(COUNT)})")
    now = p.js(f"JSON.parse({SAVED})")
    was = json.loads(good)
    check(now["ans"] == [None] + was["ans"][2:], "changed question: the other answers moved or are lost")
    # wrong kinds of answers never reach the screen
    load(lambda x: x.update(ans=[{"a": 1}] * 20))
    check(p.js(RUNNING) and p.js(f"JSON.parse({SAVED}).ans.every(a => a === null || (Array.isArray(a) && !a.length))"), "answers of a wrong kind are used")
    # a clock that was set back gives no extra time
    load(lambda x: x.update(end=x["end"] + 9e7))
    check(p.js(f"JSON.parse({SAVED}).end - Date.now() <= 720000"), "a changed clock gives more time")
    check(p.errors == [], f"damaged copy: {p.errors}")


def two_tabs(b):
    p = start(b)
    answer(p, 2)
    q = b.page()
    q.open()
    soon(q, RUNNING, "second tab: the exam does not open")
    q.js("for (var i = 0; i < 20 && !document.querySelector('#v-exams .score'); i++) document.querySelector('#v-exams [data-act=fwd]').click()")
    soon(p, f"!({RUNNING})", "handed in in another tab: still running here, so it can count twice")
    check(q.js(RESULTS) == 1, "two tabs: not one result")
    # a new exam in one tab survives that the other tab has ended the old one
    click(q, "#v-exams [data-act=again]")
    time.sleep(0.5)
    check(q.js(RUNNING) and q.js(SAVED) is not None, "two tabs: a new exam is stopped by the other tab")
    check(p.errors + q.errors == [], f"two tabs: {p.errors + q.errors}")


def main():
    with Browser() as b:
        for name, step in {"kept, browser": lambda: kept(b, False), "kept, home screen": lambda: kept(b, True), "closed too long": lambda: ran_out_while_closed(b),
                           "time over elsewhere": lambda: ran_out_elsewhere(b), "new setup": lambda: new_setup(b), "ended": lambda: ended(b),
                           "damaged": lambda: damaged(b), "two tabs": lambda: two_tabs(b)}.items():
            try:
                step()
            except RuntimeError as e:
                failures.append(f"{name}: {e}")
            b.close_pages()
    for f in failures:
        print("FAIL", f)
    if failures:
        sys.exit(1)
    print("running exam: kept when the app closes, marked once when time is over, never counted twice")


if __name__ == "__main__":
    main()
