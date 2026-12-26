"""Learning logic: python3 tests/learning.py

Readiness, what to do next, retries and mock recording, driven through the real app
(docs/LEARNING.md). Also checks that progress saved by an earlier version loads whole.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

DAY = 86400000
failures = []


def check(ok, what):
    if not ok:
        failures.append(what)


def state(track):
    return json.dumps({"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1},
                       "t": {"drive": track}})


def answered(ids, days_old, right=1, last=True):
    at = int(time.time() * 1000) - days_old * DAY
    t = {"seen": {i: at for i in ids}, "ans": len(ids), "ok": len(ids) if right else 0}
    if last:
        t["last"] = {i: right for i in ids}
    return t


def load(p, track):
    p.js("window.KLAAR.replace(%s)" % state(track))


def ready(p):
    return p.js("window.KLAAR.plan('drive').ready")


def path(b):
    """"What's different here": first for someone who drove abroad, its steps then its own questions, and not again after that."""
    def person(drive, track):
        return json.dumps({"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1, "drive": drive}, "t": {"drive": track}})
    p = b.page(storage={"klaarStateV1": person("new", {})})
    p.open()
    p.wait("!!window.KLAAR && !document.getElementById('setup')")
    check(p.js("window.KLAAR.plan('drive').next.kind") != "path", "someone who never drove gets the path for drivers from abroad")
    p.js("window.KLAAR.replace(%s)" % person("abroad", {}))
    # a lesson with a drive comes first, for everybody, also when the quick check says you know it
    for primers in ({}, {"Priority": -1, "Priority in parts": -1}):
        p.js("window.KLAAR.replace(%s)" % person("abroad", {"primers": primers}))
        p.js("document.querySelector('.tab[data-view=home]').click()")
        check(p.js("document.querySelector('#v-home [data-act=plan-go]').textContent.trim()") == "Drive this lesson", f"{primers}: Today does not start with the drive")
        p.js("document.querySelector('.tab[data-view=learn]').click()")
        sign = p.js("(function(){ var l = [...document.querySelectorAll('#v-learn .ln')], d = l.findIndex(x => x.dataset.ln === 'Priority'); return [d, l[d].classList.contains('now'), !!l[d].querySelector('.ln-wheel'), l[d].innerText, document.querySelectorAll('#v-learn .ln-wheel').length, document.querySelector('[data-act=ln-on]').textContent]; })()")
        check(sign[0] == 0 and sign[1] and sign[2] and "Skipped" not in sign[3] and sign[4] == 1 and sign[5] == "Drive this lesson", f"{primers}: the sign of the drive on Learn: {sign}")
        p.js("document.querySelector('[data-act=ln-on]').click()")
        check(p.js("!!KLAAR_GUIDE_LESSON.state()"), f"{primers}: the button on Learn does not open the drive")
    p.js("window.KLAAR.replace(%s)" % person("abroad", {"primers": {"Priority": int(time.time() * 1000), "Priority in parts": 1}}))
    check(p.js("window.KLAAR.plan('drive').next.kind") == "path", "after the drive, the path is not next for someone who drove abroad")
    p.js("document.querySelector('.tab[data-view=home]').click()")
    p.js("document.querySelector('#v-home [data-act=plan-go]').click()")
    steps = p.js("LESSON_PATHS.drive.steps().length")
    where = "(function(){ var r = document.querySelector('#v-feed [data-act=pr-next]').getBoundingClientRect(), m = document.documentElement.classList.contains('shell') ? document.getElementById('main') : document.scrollingElement; return [Math.round(r.left), Math.round(r.top), m.scrollTop]; })()"
    p.js("(document.documentElement.classList.contains('shell') ? document.getElementById('main') : document.scrollingElement).scrollTop = 120")
    time.sleep(0.4)
    spot = p.js(where)
    for i in range(steps):
        now = p.js(where)
        check(abs(now[0] - spot[0]) <= 1 and abs(now[1] - spot[1]) <= 1 and now[2] >= 100, f"path step {i + 1}: Next jumps from {spot[:2]} to {now[:2]}, or the page jumps to the top ({now[2]})")
        check(p.js("!!document.querySelector('#v-feed .primer .scene svg, #v-feed .primer svg')"), f"path step {i + 1} has no picture")
        check(p.js("!!document.querySelector('#v-feed .primer a[href^=https]')"), f"path step {i + 1} has no source")
        p.js("document.querySelector('#v-feed [data-act=pr-next]').click()")
    # each of its questions once, also when every answer is wrong
    ids, asked = p.js("LESSON_PATHS.drive.ids"), []
    for _ in ids:
        i = p.js("document.querySelector('#v-feed #qcard') && document.querySelector('#v-feed #qcard').getAttribute('data-qid')")
        asked.append(i)
        if not i:
            break
        check("Mistakes" not in p.js("document.querySelector('#v-feed .eyebrow').textContent"), f"{i}: a path question is labelled as a mistake")
        c = p.js("DRIVE.QUESTIONS[+%s.slice(1)].c" % json.dumps(i)) if i[0] == "d" else -1
        p.js("[...document.querySelectorAll('#v-feed .opt[data-o]')].find(o => +o.dataset.o !== %d).click()" % c)
        p.js("document.querySelector('#v-feed [data-act=next]').click()")
        time.sleep(0.4)
        if p.js("!!document.querySelector('#v-feed [data-act=m-next]')"):
            p.js("document.querySelector('#v-feed [data-act=m-next]').click()")
    check(sorted(map(str, asked)) == sorted(ids), f"the path does not ask each of its questions once: {asked}")
    done = p.js("window.KLAAR.state().t.drive.primers")
    check("What's different here" in done and "Bikes, plates and bridges" in done and "Signs" not in done, f"wrong lessons marked done after the path: {list(done)}")
    check(p.js("window.KLAAR.plan('drive').next.kind") != "path", "the path is offered again after it is done")
    check(not p.errors, f"path: page errors {p.errors[:3]}")


def lessons(b):
    """Priority comes in parts, and Learn says Done only after 8 of 10 right."""
    p = b.page(storage={"klaarStateV1": state({})})
    p.open()
    p.wait("!!window.KLAAR && !document.getElementById('setup')")
    parts = p.js("LESSON_ORDER.drive.filter(k => k.indexOf('Priority') === 0)")
    steps = p.js("LESSON_ORDER.drive.filter(k => k.indexOf('Priority') === 0).map(k => LESSONS.drive[k].length)")
    check(len(parts) == 4 and p.js("LESSON_ORDER.drive.slice(0, 4)") == parts and sum(steps) == 18 and max(steps) <= 6, f"Priority parts: {dict(zip(parts, steps))}")
    primers = lambda: p.js("window.KLAAR.state().t.drive.primers")
    load(p, {"primers": {"Priority": 1700000000000}})
    check(all(k in primers() for k in parts), "someone who finished the old 18-step lesson gets its parts again")
    load(p, {"primers": {"Priority": 1800000000000, "Priority in parts": 1800000000000}})
    check(not [k for k in parts[1:] if k in primers()], "reading the first part marks the others as read")

    ids = p.js("window.KLAAR.poolIds('drive').filter(id => window.KLAAR.topicOf(id) === 'Priority')")
    def word(right, wrong, older_wrong=0):
        now = int(time.time() * 1000)
        t = {"primers": {"Priority": now, "Priority in parts": now}, "seen": {}, "last": {}, "ans": right + wrong + older_wrong}
        for k, i in enumerate(ids[:right + wrong + older_wrong]):
            t["seen"][i] = now - k * 1000
            t["last"][i] = 1 if k < right else 0
        load(p, t)
        p.js("document.querySelector('.tab[data-view=learn]').click()")
        return p.js("document.querySelector('#v-learn [data-ln=Priority] .ln-st').textContent")
    for args, want in (((8, 2), "Done"), ((7, 3), "Drive this lesson"), ((8, 0), "Drive this lesson"), ((0, 0), "Drive this lesson"), ((10, 0, 5), "Done")):   # Priority: green before the rides came stays green
        got = word(*args)
        check(got == want, f"{args} right, wrong, older wrong: Learn says {got!r}, want {want!r}")
    word(2, 8)
    p.js("document.querySelector('#v-learn [data-ln=Priority]').click()")
    check(p.js("document.querySelector('.tsh .btn.pop').textContent") == "Drive this lesson", "a driven lesson does not offer the drive again")
    p.js("document.querySelector('[data-act=ln-x]').click()")
    now = int(time.time() * 1000)
    other = [i for i in p.js("window.KLAAR.poolIds('drive').filter(id => window.KLAAR.topicOf(id) === 'Lane use')")]
    need = min(10, len(other))
    load(p, {"primers": {"Lane use": now}, "seen": {i: now for i in other[:need]}, "last": {i: 0 for i in other[:need]}, "ans": need})
    p.js("document.querySelector('.tab[data-view=learn]').click()")
    p.js("document.querySelector('#v-learn [data-ln=\"Lane use\"]').click()")
    check(f"{-(-need * 8 // 10)} of {need}" in p.js("document.querySelector('.tsh').innerText"), f"a read lesson does not say what finishes it: {p.js('document.querySelector(`.tsh`).innerText')!r}")
    p.js("document.querySelector('[data-act=ln-go]').click()")
    time.sleep(0.3)
    check(p.js("document.querySelector('#v-feed .pr-count').textContent") == f"1 / {need}", "a read lesson does not offer its questions again")
    check(not p.errors, f"lessons: page errors {p.errors[:3]}")


def main():
    with Browser() as b:
        p = b.page(storage={"klaarStateV1": state({})})
        p.open()
        p.wait("!!window.KLAAR && !document.getElementById('setup')")
        ids = p.js("window.KLAAR.poolIds('drive')")
        n = len(ids)

        load(p, {})
        check(ready(p) == 0, "empty progress is not 0% ready")
        load(p, answered(ids[:10], 0))
        check(ready(p) <= 100 * 10 // n, f"10 right answers out of {n} give {ready(p)}% ready")

        # old answers fade, to half at most, and nothing is removed
        for days, want in ((0, 100), (14, 100), (37, 75), (60, 50), (400, 50)):
            load(p, answered(ids, days))
            got = ready(p)
            check(abs(got - want) <= 1, f"all right {days} days ago: {got}% ready, want {want}%")
        check(p.js("Object.keys(window.KLAAR.state().t.drive.seen).length") == n, "fading removed answers")
        load(p, dict(answered(ids, 400), primers={"Priority": 1700000000000}))   # the drive is done
        check(p.js("window.KLAAR.plan('drive').next.title") == "Refresh older answers", "old answers are not offered again")

        # never rounds up to the pass mark
        most = int(n * 0.88)
        if most / n < 0.88:
            share = answered(ids, 0)
            share["last"] = {i: (1 if k < most else 0) for k, i in enumerate(ids)}
            load(p, share)
            check(ready(p) == int(100 * most / n) and ready(p) < 88, f"{most}/{n} right shows as {ready(p)}%")

        # progress from before per-question results (no last, drill, right), loaded from the phone at start
        signs = p.js("window.KLAAR.poolIds('drive').filter(id => id[0] === 'd' && DRIVE.QUESTIONS[+id.slice(1)].t === 'Signs')")
        old = {"xp": 120, "ans": 40, "ok": 30, "level": 2, "seen": {i: int(time.time() * 1000) for i in signs},
               "topics": {"Signs": {"a": 40, "ok": 30}}, "wrong": [{"id": ids[0], "due": 3}],
               "mocks": {"full": [{"s": 40, "n": 50, "p": False, "at": 5}]}}
        q = b.page(storage={"klaarStateV1": state(old)})
        q.open()
        q.wait("!!window.KLAAR")
        q.js("document.querySelector('.tab[data-view=exams]').click()")  # saves
        kept = q.js("JSON.parse(localStorage.klaarStateV1).t.drive")
        check(len(kept["seen"]) == len(signs) and kept["xp"] == 120 and kept["mocks"]["full"][0]["s"] == 40
              and kept["wrong"] == old["wrong"], "old saved progress did not load whole")
        got = q.js("window.KLAAR.plan('drive').ready")
        check(abs(got - 75 * len(signs) / n) <= 1, f"old saved progress: {got}% ready")
        check(not q.errors, f"old state: page errors {q.errors[:3]}")

        # the same through account sync (adopt), with ids this version does not know
        ghost = answered(["x-d-gone", "d9999"], 0)
        ghost.update(topics={"A removed topic": {"a": 9, "ok": 0}}, wrong=[{"id": "d9999", "due": 0}, {"id": "x-d-gone", "due": 0}])
        p.js("window.KLAAR.adopt(%s)" % state(ghost))
        check(ready(p) == 0, "unknown ids change readiness")

        # a topic is judged on the latest answers, not on every mistake ever made
        topic_ids = signs
        check(len(topic_ids) >= 3, "not enough sign questions for the test")
        got_right = answered(topic_ids, 0)
        got_right["topics"] = {"Signs": {"a": 100, "ok": 20}}
        load(p, got_right)
        x = p.js("window.KLAAR.plan('drive').topics.find(t => t.name === 'Signs')")
        check(x["state"] != "weak", f"topic stays weak after getting it right: {x}")
        got_wrong = answered(topic_ids, 0, right=0)
        got_wrong["topics"] = {"Signs": {"a": 100, "ok": 80}}
        load(p, got_wrong)
        x = p.js("window.KLAAR.plan('drive').topics.find(t => t.name === 'Signs')")
        check(x["state"] == "weak", f"topic with only wrong latest answers is not weak: {x}")

        # a retry that cannot be asked stays on the list
        load(p, {"wrong": [{"id": "d9999", "due": 0}], "ans": 5})
        p.js("document.querySelector('.tab[data-view=feed]').click()")
        p.js("document.querySelector('#v-feed [data-pk=mix]').click()")
        check("d9999" in p.js("window.KLAAR.state().t.drive.wrong.map(w => w.id)"), "unknown retry was thrown away")

        # an empty mock scores 0 and records nothing as studied; marking and jumping work
        load(p, {})
        p.js("document.querySelector('.tab[data-view=exams]').click()")
        p.js("document.querySelector('#v-exams .row[data-m=quick]').click()")
        p.js("document.querySelector('#v-exams [data-act=mark]').click()")
        p.js("document.querySelector('#v-exams [data-act=grid]').click()")
        check(p.js("document.querySelectorAll('#v-exams .xg').length") == 20, "question list is not 20 long")
        p.js("document.querySelector('#v-exams .xg[data-go=\"19\"]').click()")
        check("1 marked" in p.js("document.querySelector('#v-exams .hint').textContent"), "marked question not counted")
        p.js("document.querySelector('#v-exams [data-act=fwd]').click()")
        t = p.js("window.KLAAR.state().t.drive")
        check(t["ans"] == 0 and not t["seen"] and not t["wrong"], f"empty answers recorded as studied: {t['ans']}")
        check(t["mocks"]["quick"][-1]["s"] == 0, "empty mock not scored 0")
        check(p.js("!!document.querySelector('#v-exams [data-act=missed]')"), "no button to practise what was missed")
        p.js("document.querySelector('#v-exams [data-act=missed]').click()")
        check(p.js("!!document.querySelector('#v-feed #qcard')"), "practising missed questions shows nothing")
        # what you missed is about Priority and you have not driven yet: the question, not the whole drive
        load(p, {"wrong": p.js("window.KLAAR.poolIds('drive').filter(id => window.KLAAR.topicOf(id) === 'Priority').slice(0, 3).map(id => ({id: id, due: 0}))"), "last": p.js("Object.fromEntries(window.KLAAR.poolIds('drive').filter(id => window.KLAAR.topicOf(id) === 'Priority').slice(0, 3).map(id => [id, 0]))")})
        p.js("document.querySelector('.tab[data-view=feed]').click()")
        p.js("document.querySelector('#v-feed [data-pk=mistakes]').click()")
        check(p.js("!!document.querySelector('#v-feed #qcard') && !document.querySelector('.gd')"), "practising mistakes starts a whole drive")
        check(not p.errors, f"page errors {p.errors[:5]}")

        path(b)
        lessons(b)

    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
