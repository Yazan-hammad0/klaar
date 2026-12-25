"""Licence from another country: python3 tests/exchange.py

The rules that decide "can usually exchange" (js/exchange.js), and the setup screens around them:
old saved answers, the country search, and that the country stays on the phone and is not part of
the saved progress. Needs only Python and Google Chrome.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

failures = []
KEY = "klaarLicenceCountry"


def check(ok, what):
    if not ok:
        failures.append(what)


def click(p, selector):
    p.wait(f"!!document.querySelector({json.dumps(selector)})")
    p.js(f"document.querySelector({json.dumps(selector)}).click()")
    time.sleep(0.35)  # an option moves on after a short pause


def title(p):
    return p.js("(document.querySelector('#setup h1')||{}).textContent || ''")


def pick(p, label):
    """Tap the option or country whose name is exactly this."""
    found = p.js("""(function(){ var b = [...document.querySelectorAll('#setup .su-opt, #setup .su-country')]
        .find(x => ((x.querySelector('b') || x).textContent) === %s); if (b) b.click(); return !!b; })()""" % json.dumps(label))
    check(found, f"no option {label!r} on {title(p)!r}")
    time.sleep(0.35)


def shown(p):
    return p.js("[...document.querySelectorAll('#setup .su-country')].filter(b => !b.hidden).map(b => b.textContent)")


def type_in_search(p, text):
    p.js("var q=document.querySelector('#su-cq'); q.value=%s; q.dispatchEvent(new Event('input'))" % json.dumps(text))


def fresh_page(b, **kw):
    """Tabs share storage, so each person starts from an empty phone, with the earlier tabs closed.
    Clearing storage also removes the service worker. The next page installs a new one, every open tab
    reloads for it (js/shell.js), and an older tab then saves its own state over this person's."""
    b.close_pages()
    p = b.page(**kw)
    p.call("Storage.clearDataForOrigin", origin=b.url.rstrip("/"), storageTypes="all")
    return p


def new_user(b, **kw):
    p = fresh_page(b, **kw)
    p.open()
    p.wait("!!window.KLAAR && !!document.querySelector('#setup')")
    return p


def finish(p):
    """From the exam date to the app."""
    check(title(p) == "When is your driving theory exam?", f"after the licence screens: {title(p)!r}")
    pick(p, "In 1 to 3 months")
    pick(p, "About 10 minutes")
    click(p, "#setup [data-mood-pick=night]")
    time.sleep(0.6)
    click(p, "#su-start")
    check(not p.js("!!document.querySelector('#setup')"), "setup does not close")


def rules(b):
    p = b.page()
    p.open()
    p.wait("!!window.KLAAR_EXCHANGE")
    # (answers, follow-up questions, can, route)
    cases = [
        ({"country": "Germany"}, [], True, "eu"),
        ({"country": "Switzerland"}, [], True, "eu"),
        ({"country": "none"}, [], False, "nolicence"),
        ({"country": "Japan", "days": "yes"}, ["days"], True, "listed"),
        ({"country": "Japan", "days": "no", "extra": "no"}, ["days", "extra"], False, "days"),
        ({"country": "Japan", "days": "no", "extra": "dutch"}, ["days", "extra"], True, "dutch"),
        ({"country": "Japan", "days": "no", "extra": "ruling"}, ["days", "extra"], False, "days"),
        ({"country": "United Kingdom", "days": "yes"}, ["days"], True, "listed"),
        ({"country": "Curaçao", "days": "yes"}, ["days"], True, "listed"),
        ({"country": "India", "extra": "no"}, ["extra"], False, "country"),
        ({"country": "India", "extra": "dutch"}, ["extra"], True, "dutch"),
        ({"country": "India", "extra": "ruling", "days": "yes"}, ["extra", "days"], True, "ruling"),
        ({"country": "India", "extra": "family", "days": "yes"}, ["extra", "days"], True, "family"),
        ({"country": "India", "extra": "family", "days": "no"}, ["extra", "days"], False, "days"),
        ({"country": "United States", "extra": "no"}, ["extra"], False, "country"),
        ({"country": "Canada: another province or territory", "extra": "no"}, ["extra"], False, "country"),
        ({"country": "Ukraine", "extra": "no"}, ["extra"], False, "country"),
        ({"country": "My country isn't in the list", "extra": "no"}, ["extra"], False, "country"),
    ]
    for a, qs, can, route in cases:
        got = p.js("(function(a){ var X=KLAAR_EXCHANGE, r=X.result(a); return {q:X.questions(a), can:r.can, route:r.route, "
                   "text:[r.why].concat(r.steps, r.notes).join(' '), links:r.links.map(l=>l[0]), steps:r.steps.length} })(%s)" % json.dumps(a))
        check((got["q"], got["can"], got["route"]) == (qs, can, route), f"rules {a}: {got['q']} {got['can']} {got['route']}")
        check(bool(got["steps"]) == can, f"rules {a}: steps only when it can be exchanged")
        check(any("rdw.nl" in u for u in got["links"]) == (route != "nolicence"), f"rules {a}: RDW link only when there is a licence")
        check("usually" in got["text"] or route == "nolicence", f"rules {a}: must say usually")
        for promise in ("guarantee", "you will get a Dutch", "always", "definitely"):
            check(promise not in got["text"].lower(), f"rules {a}: promises too much ({promise})")
    ua = p.js("KLAAR_EXCHANGE.result({country:'Ukraine', extra:'no'}).notes.join(' ')")
    check("temporary protection" in ua and "even if it has expired" in ua and "first 185 days" in ua, "Ukraine: protection, and the rule without it, not explained")
    jp = p.js("KLAAR_EXCHANGE.result({country:'India', extra:'no'}).notes.join(' ')")
    check("first 185 days" in jp, "185 days of driving not mentioned outside the EU")
    n = p.js("KLAAR_EXCHANGE.countries.length")
    check(n == p.js("new Set(KLAAR_EXCHANGE.countries).size") and n > 200, f"country list: {n}, or has doubles")
    check(p.js("KLAAR_EXCHANGE.eu.length") == 30, "EU and EFTA: 26 other EU countries and 4 EFTA")
    check(not p.errors, f"rules: page errors: {p.errors[:3]}")
    print("checked the rules")


def flows(b):
    # can exchange, without exams
    p = new_user(b)
    check(title(p) == "Have you driven before?", f"first question: {title(p)!r}")
    names = p.js("[...document.querySelectorAll('#setup .su-opt b')].map(e => e.textContent)")
    check(names == ["Yes, in another country", "I've had lessons here", "Never"], f"answers: {names}")
    pick(p, "Yes, in another country")
    check(title(p) == "Where is your licence from?", f"country screen: {title(p)!r}")
    for typed, must, mustnt in (("uk", "United Kingdom", "Germany"), ("us", "United States", "Austria"), ("england", "United Kingdom", "Ireland"),
                                ("cote", "Côte d’Ivoire", "Egypt"), ("korea", "South Korea", "Japan"), ("canada", "Canada: Alberta", "Cambodia")):
        type_in_search(p, typed)
        got = shown(p)
        check(must in got and mustnt not in got, f"search {typed!r}: {got[:6]}")
    type_in_search(p, "zzzz")
    check(not shown(p) and p.js("!document.querySelector('.su-nomatch').hidden"), "no way on when nothing matches")
    type_in_search(p, "germ")
    check(shown(p) == ["Germany"] and p.js("document.querySelector('.su-nomatch').hidden"), f"search 'germ': {shown(p)}")
    pick(p, "Germany")
    check(title(p) == "You can usually exchange your licence", f"Germany: {title(p)!r}")
    check(p.js("document.querySelectorAll('#setup .su-guide li').length") >= 3, "Germany: no steps")
    check(p.js("!!document.querySelector('#setup a[href*=\"rdw.nl/en/driving-licence\"]')"), "Germany: no RDW link")
    click(p, "#su-next")
    check(not p.js("!!document.querySelector('#setup')"), f"Germany: setup goes on after the answer: {title(p)!r}")
    home = lambda: p.js("document.querySelector('#v-home').innerText")
    check("You can usually exchange your licence" in home() and p.js("document.querySelectorAll('#v-home .sw-steps li').length") >= 3, f"Germany: Today does not start with the steps: {home()[:200]!r}")
    check(p.js("document.querySelectorAll('#v-home button').length") == 1, "Germany: more than one choice on Today")
    exam = ("exam date", "days to your", "Licence around", "Practical")
    check(not [w for w in exam if w in home()] and p.js("!KLAAR.profile().exam.drive"), f"Germany: Today shows an exam plan: {home()[:300]!r}")
    click(p, "#v-home [data-act=sw-anyway]")
    check("What's different here" in home() and not [w for w in exam[1:] if w in home()], f"Germany, practising anyway: {home()[:400]!r}")
    p.open()
    p.wait("!!document.querySelector('#v-home .rl')")
    check("You can usually swap your licence" in home(), "Germany: 'practise anyway' is forgotten after reopening")
    check(p.js(f"localStorage.getItem('{KEY}')") == "Germany", "country not saved on the phone")
    state = p.js("localStorage.getItem('klaarStateV1')")
    check("Germany" not in state, "the country is in the saved progress, which is synced and backed up")
    check(json.loads(state)["prof"]["drive"] == "abroad", "driven-before answer not saved")
    check(not p.errors, f"Germany: page errors: {p.errors[:3]}")
    print("checked: can exchange")

    # cannot exchange; back changes the country and forgets the old follow-up answers
    p = new_user(b)
    pick(p, "Yes, in another country")
    pick(p, "Japan")
    check("185 days" in title(p) and "Japan" in title(p), f"Japan: {title(p)!r}")
    pick(p, "No")
    check(title(p) == "Does one of these apply to you?", f"Japan, under 185 days: {title(p)!r}")
    click(p, "#setup .su-back")
    click(p, "#setup .su-back")
    pick(p, "India")
    check(title(p) == "Does one of these apply to you?", f"India: {title(p)!r}")
    check(not p.js("!!document.querySelector('#setup .su-opt[aria-pressed=true]')"), "an old answer is still picked")
    pick(p, "None of these")
    check(title(p) == "You need the Dutch exams.", f"India: {title(p)!r}")
    check("Let's start with what's different here." in p.js("document.querySelector('#setup').innerText"), "India: the next step is not said")
    check(not p.js("!!document.querySelector('#setup .su-guide')"), "India: shows exchange steps")
    click(p, "#su-next")
    finish(p)
    check(not p.errors, f"India: page errors: {p.errors[:3]}")
    print("checked: cannot exchange")

    # the 30% ruling in the family, and no licence
    p = new_user(b)
    pick(p, "Yes, in another country")
    pick(p, "United States")
    pick(p, "Someone I live with has the 30% ruling")
    check("in the United States" in title(p), f"family route: {title(p)!r}")
    pick(p, "Yes")
    check(title(p) == "You can usually exchange your licence", f"family route: {title(p)!r}")
    check(p.js("!!document.querySelector('#setup a[href*=\"BWBR0008041\"]')"), "family route: the regulation is not linked")
    click(p, "#su-next")
    text = p.js("document.querySelector('#v-home').innerText")
    check("household" in text and "Decision" in text.replace("decision", "Decision") and "from the United States can usually not" not in text, f"family route on Today: {text[:300]!r}")
    check("family" not in p.js("localStorage.getItem('klaarStateV1')"), "the family route is in the saved progress")
    check(not p.errors, f"family: page errors: {p.errors[:3]}")
    p = new_user(b)
    pick(p, "Yes, in another country")
    click(p, "#setup .su-nolic")
    check(title(p) == "You need the Dutch exams.", f"no licence: {title(p)!r}")
    check(not p.errors, f"no licence: page errors: {p.errors[:3]}")
    print("checked: family and no licence")

    # never driven: no licence questions, and nothing kept
    p = new_user(b, storage={KEY: "Japan"})
    pick(p, "Never")
    finish(p)
    check(p.js(f"localStorage.getItem('{KEY}')") is None, "a country is still kept after answering Never")
    check(not p.errors, f"never: page errors: {p.errors[:3]}")
    print("checked: never driven")


def old_answers(b):
    """Answers saved by earlier versions stay picked, and nothing asks for them again."""
    for saved, label in (("abroad", "Yes, in another country"), ("lessons", "I've had lessons here"), ("new", "Never")):
        state = {"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1, "name": "Sam", "drive": saved}}
        p = fresh_page(b, storage={"klaarStateV1": json.dumps(state)})
        p.open()
        p.wait("!!window.KLAAR && !document.getElementById('setup')")
        p.js("KLAAR_PROFILE()")
        click(p, "#su-next")  # the name
        got = p.js("(document.querySelector('#setup .su-opt[aria-pressed=true] b')||{}).textContent")
        check(title(p) == "Have you driven before?" and got == label, f"saved {saved!r}: picked {got!r}")
        check(not p.errors, f"saved {saved!r}: page errors: {p.errors[:3]}")
    print("checked old saved answers")


def plan_page(b):
    """The licence plan page uses the country from setup and asks nothing of its own."""
    def plan(drive, country=None, lic=None, more=None):
        prof = {"v": 2, "at": 1, "name": "Sam", "drive": drive, "lic": lic or {}}
        store = {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive", "view": "home", "prof": prof})}
        if country:
            store[KEY] = country
            store["klaarPractiseAnyway"] = "1"
        store.update(more or {})
        p = fresh_page(b, storage=store)
        p.open()
        click(p, "#v-home [data-act=your-plan]")
        return p, p.js("document.querySelector('#v-home').innerText")

    for country, must, mustnt, dates in (
            ("Germany", "A licence from Germany can usually be swapped", "185 days in the year", False),
            ("Japan", "at least 185 days in the year you got it", "usually not", True),
            ("India", "A licence from India can usually not be exchanged", "without exams", True),
            ("none", "You have no licence from another country", "rdw.nl/en/driving", True)):
        p, text = plan("abroad", country)
        check(must in text and mustnt not in text, f"plan page, {country}: {text[:300]!r}")
        check(not p.js("!!document.querySelector('#v-home [data-lic=from]')"), f"plan page, {country}: still asks its own question")
        check(p.js("!!document.querySelector('#v-home [data-lic=by]')") == dates, f"plan page, {country}: exam dates shown is not {dates}")
        check(not p.errors, f"plan page, {country}: page errors: {p.errors[:3]}")
    # the way it can be swapped is known: that answer and its steps, not what the country alone says
    p, text = plan("abroad", "India", None, {"klaarLicenceSwap": "ruling"})
    check("With the 30% ruling you can usually swap" in text and "usually not" not in text and p.js("document.querySelectorAll('#v-home .sw-steps li').length") >= 3, f"plan page, ruling: {text[:300]!r}")
    # someone from Germany who was already practising before this screen existed keeps their Today, without a guessed countdown
    old = {"v": 1, "onboarded": True, "track": "drive", "view": "home", "prof": {"v": 2, "at": int(time.time() * 1000), "drive": "abroad", "exam": {"drive": {"when": "3m"}}}, "t": {"drive": {"ans": 12}}}
    p = fresh_page(b, storage={"klaarStateV1": json.dumps(old), KEY: "Germany"})
    p.open()
    p.wait("!!document.querySelector('#v-home .rl')")
    check(p.js("window.KLAAR.plan('drive').exam") is None, "Germany, already practising: a guessed exam date still counts down")
    for drive in ("new", "lessons"):
        p, text = plan(drive)
        check("licence from another country?" not in text and "When do you want your licence?" in text, f"plan page, {drive}: {text[:200]!r}")
    # the answer people gave this page before the country was asked still counts
    p, text = plan("abroad", None, {"from": "eu"})
    check(not p.js("!!document.querySelector('#v-home [data-lic=by]')"), "plan page: an earlier 'EU' answer is forgotten")

    # no country yet: the same questions as setup, then back on this page
    p, text = plan("abroad")
    click(p, "[data-act=lp-country]")
    check(title(p) == "Where is your licence from?", f"plan page: opens {title(p)!r}")
    click(p, "#setup .su-back")
    check(not p.js("!!document.querySelector('#setup')"), "plan page: back does not close the licence questions")
    click(p, "[data-act=lp-country]")
    pick(p, "India")
    pick(p, "None of these")
    click(p, "#su-next")
    check(not p.js("!!document.querySelector('#setup')"), "plan page: the licence questions do not close")
    check("A licence from India can usually not be exchanged" in p.js("document.querySelector('#v-home').innerText"), "plan page: the new country is not shown")
    check(p.js(f"localStorage.getItem('{KEY}')") == "India", "plan page: the country is not saved")
    check("India" not in p.js("localStorage.getItem('klaarStateV1')"), "plan page: the country is in the saved progress")
    check(not p.errors, f"plan page: page errors: {p.errors[:3]}")
    print("checked: licence plan page")


def main():
    with Browser() as b:
        plan_page(b)
        rules(b)
        flows(b)
        old_answers(b)
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
