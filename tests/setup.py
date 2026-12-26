"""Setup, dates and small promises: python3 tests/setup.py

iPhone size. No network and no real accounts: the accounts server is faked inside the page,
and the clock is moved by overriding Date. Checks that a report is not "sent" offline, that
signing in from the setup never loses the setup, what the name screen promises, that a broken
or passed exam date does no harm, that a double tap counts once, and that an app left open
overnight starts a new day.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser, ROOT
from smoke import DONE

failures = []
PASSED = "That date has passed. Pick today or a later date."

# every request to the accounts server is answered here. __rows is what the account holds, __confirm = email not confirmed yet
FAKE = """
var real = window.fetch;
window.__rows = [];
window.fetch = function(u, o){
  u = String(u);
  if (u.indexOf('.supabase.co') < 0) return real.apply(this, arguments);
  var say = function(x, st){ return Promise.resolve(new Response(x == null ? null : JSON.stringify(x), {status: st || 200})); };
  var sess = {access_token: 'a', refresh_token: 'r', expires_in: 3600, user: {id: 'u1', email: 'test@example.com'}};
  if (u.indexOf('/auth/v1/token') > 0) return say(sess);
  if (u.indexOf('/auth/v1/signup') > 0) return say({id: 'u1'});
  if (u.indexOf('/rest/v1/progress') > 0 && (!o || !o.method || o.method === 'GET')) return say(window.__rows);
  return say(null, 204);
};
"""

# the clock starts where the test says, in local time, and __clock() moves it. The 30 s check runs every 0.2 s.
CLOCK = """
(function(){
  var R = Date, off = 0;
  window.__clock = function(y, m, d, h, mi){ off = new R(y, m - 1, d, h, mi).getTime() - R.now(); };
  function D(a, b, c, d, e, f, g){
    if (!(this instanceof D)) return new R(R.now() + off).toString();
    if (!arguments.length) return new R(R.now() + off);
    if (arguments.length === 1) return new R(a);
    return new R(a, b, c === undefined ? 1 : c, d || 0, e || 0, f || 0, g || 0);
  }
  D.prototype = R.prototype; D.parse = R.parse; D.UTC = R.UTC; D.now = function(){ return R.now() + off; };
  window.Date = D;
  var every = window.setInterval;
  window.setInterval = function(fn, ms){ return every.call(window, fn, ms >= 30000 ? 200 : ms); };
  __clock(%d, %d, %d, %d, %d);
})();
"""


def check(ok, what):
    if not ok:
        failures.append(what)


def state(prof=None, **drive):
    drive.setdefault("primers", DONE)
    s = {"v": 1, "onboarded": True, "track": "drive", "view": "home", "t": {"drive": drive}}
    s["prof"] = {"v": 2, "at": 1} if prof is None else prof
    return {"klaarStateV1": json.dumps(s)}


def exam(x):
    return {"v": 2, "at": 1, "drive": "new", "exam": x}


def open_app(b, storage=None, clock=None, dark=False):
    b.close_pages()
    p = b.page(dark=dark)
    p.open("privacy/")  # same address, no app: every check starts from exactly this storage
    p.js("localStorage.clear(); sessionStorage.clear();"
         + "".join(f"localStorage.setItem({json.dumps(k)}, {json.dumps(v)});" for k, v in (storage or {}).items()))
    p.call("Page.addScriptToEvaluateOnNewDocument", source=FAKE)
    if clock:
        p.call("Emulation.setTimezoneOverride", timezoneId="Europe/Amsterdam")
        p.call("Page.addScriptToEvaluateOnNewDocument", source=CLOCK % clock)
    p.open()
    p.wait("!!window.KLAAR")
    time.sleep(0.3)
    return p


def click(p, selector, wait=0.3):
    p.wait(f"!!document.querySelector({json.dumps(selector)})")
    p.js(f"document.querySelector({json.dumps(selector)}).click()")
    time.sleep(wait)


def has(p, selector):
    return p.js(f"!!document.querySelector({json.dumps(selector)})")


def text(p, selector):
    return p.js(f"(document.querySelector({json.dumps(selector)}) || {{}}).textContent || ''")


def saved(p):
    return p.js("JSON.parse(localStorage.getItem('klaarStateV1'))")


def pick(p, label):
    """Tap the setup's big option with this title."""
    find = "[...document.querySelectorAll('#setup .su-opt')].find(b => b.querySelector('b').textContent === %s)" % json.dumps(label)
    p.wait("!!" + find)
    p.js(find + ".click()")
    time.sleep(0.6)


def type_date(p, selector, value):
    p.js("var d = document.querySelector(%s); d.value = %s; d.dispatchEvent(new Event('input', {bubbles: true}))"
         % (json.dumps(selector), json.dumps(value)))


def report_offline(b):
    p = open_app(b, state())
    for _ in range(25):  # the mix is random and may open on another kind of question
        for _ in range(3):
            click(p, ".tab[data-view=feed]", 0.1)
            if has(p, "#v-feed [data-pk=mix]"):
                break
        click(p, "#v-feed [data-pk=mix]", 0.1)
        if has(p, "#v-feed .opt[data-o]:not([disabled])"):
            break
    click(p, "#v-feed .opt[data-o]")
    p.js("window.__sent = 0; KLAAR_STATS.report = function(){ __sent++; }; window.__on = false;"
         "Object.defineProperty(navigator, 'onLine', {get: function(){ return __on; }})")
    click(p, "#v-feed [data-act=report]")
    click(p, "#v-feed [data-rep=answer]")
    check(p.js("__sent") == 0, "report offline: it was sent anyway")
    check("Thank you" not in text(p, "#rep"), "report offline: says Reported. Thank you.")
    check("offline, so it was not sent" in text(p, ".toast"), "report offline: does not say it was not sent")
    check(has(p, "#v-feed [data-rep=answer]"), "report offline: no button left to try again")
    p.js("__on = true")
    if has(p, "#v-feed [data-rep=answer]"):
        click(p, "#v-feed [data-rep=answer]")
    check(p.js("__sent") == 1 and "Reported. Thank you." in text(p, "#rep"), "report online: not sent or not thanked")
    check(not p.errors, f"report: page errors: {p.errors[:3]}")


def form_on_top(p, tag):
    check(has(p, "#setup"), f"{tag}: the setup is gone behind the form")
    check(p.js("var i = document.querySelector('#ov input, #ov button'), r = i && i.getBoundingClientRect();"
               "!!i && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === i"), f"{tag}: the form is not on top")
    check(p.js("!!document.activeElement.closest('#ov')"), f"{tag}: keyboard focus is not in the form")


def closed_to_setup(p, tag):
    time.sleep(0.6)
    check(not has(p, "#ov"), f"{tag}: the form does not close")
    check(has(p, "#setup") and p.js("!document.querySelector('#setup').inert"), f"{tag}: the setup is not there afterwards")


def open_sign_in(p):
    click(p, "#setup .su-have", 0.6)


def submit(p):
    p.js("document.querySelector('#acct-email').value = 'test@example.com'; document.querySelector('#acct-pw').value = 'a long pass phrase 9';"
         "document.querySelector('#acct-go').click()")
    time.sleep(1.2)


def sign_in_from_setup(b):
    p = open_app(b)
    open_sign_in(p)
    form_on_top(p, "sign in")
    check(not p.js("sessionStorage.getItem('klaarSetupLater')"), "sign in: the setup is put off")
    p.open()  # reload with the form open
    p.wait("!!window.KLAAR")
    time.sleep(0.5)
    check(has(p, "#setup"), "sign in: after a reload with the form open a new person has no setup")
    if not has(p, "#setup"):
        return
    open_sign_in(p)
    p.call("Input.dispatchKeyEvent", type="keyDown", key="Escape", code="Escape")
    closed_to_setup(p, "Escape")
    open_sign_in(p)
    p.js("document.querySelector('#ov').click()")
    closed_to_setup(p, "tap outside")
    open_sign_in(p)
    click(p, "#ov [data-act=acct-later]")
    closed_to_setup(p, "Not now")
    open_sign_in(p)
    click(p, "#ov [data-act=acct-forgot]")
    form_on_top(p, "forgotten password")
    click(p, "#ov [data-act=acct-back]")
    click(p, "#ov [data-act=acct-swap]")
    form_on_top(p, "new account")
    submit(p)
    check("Check your email" in text(p, "#ov h2"), "new account: no check your email sheet")
    form_on_top(p, "check your email")
    click(p, "#ov [data-act=acct-later]")
    closed_to_setup(p, "check your email, Close")
    # signed in, the account is empty: the setup starts again
    open_sign_in(p)
    submit(p)
    check(p.js("KLAAR_SYNC.signedIn()"), "sign in: not signed in")
    check(has(p, "#setup") and not has(p, "#setup .su-have") and not has(p, "#ov"), "sign in, empty account: the setup is not open again")
    check(not p.errors, f"sign in: page errors: {p.errors[:3]}")
    # signed in, the account has a setup: straight to Today
    p = open_app(b)
    p.js("__rows = [{data: %s}]" % state(prof={"v": 2, "at": 5, "name": "Zanzibar"})["klaarStateV1"])
    open_sign_in(p)
    submit(p)
    check(not has(p, "#setup") and not has(p, "#ov"), "sign in, account with a setup: the setup is still open")
    check("Zanzibar" in text(p, "#v-home"), "sign in, account with a setup: Today is not shown with the account's name")
    check(not p.errors, f"sign in: page errors: {p.errors[:3]}")


def name_promise(b):
    p = open_app(b, state())
    p.js("KLAAR_SETUP.open(true)")
    time.sleep(0.4)
    said = text(p, "#setup .sub")
    want = "Only for this app. It stays on your phone, unless you make an account. Then it is saved in your account too."
    check(said == want, f"name screen says: {said!r}")
    check(f'["{want}",' in (ROOT / "js/i18n-data.js").read_text(), "name screen: no Arabic row for the new text")


def broken_dates(b):
    for bad in (20261231, "2026-02-31", "abc"):
        stored = exam({"drive": {"when": "date", "date": bad}})
        for how in ("saved", "replace"):
            p = open_app(b, state(prof=stored) if how == "saved" else state())
            if how == "replace":
                p.js("KLAAR.replace(%s)" % state(prof=stored)["klaarStateV1"])
                time.sleep(0.3)
            tag = f"exam date {bad!r} ({how})"
            check(has(p, "#v-home .rl") and has(p, "#v-home [data-act=plan-date-edit]"), f"{tag}: Today is empty")
            got = (saved(p).get("prof", {}).get("exam") or {}).get("drive")
            check(got == {"when": "date"}, f"{tag}: saved as {got}")
            check(not p.errors, f"{tag}: page errors: {p.errors[:2]}")
    for odd in ("abc", 7, {"drive": "abc"}, {"drive": 7}):
        p = open_app(b, state(prof=exam(odd)))
        tag = f"exam {odd!r}"
        check(has(p, "#v-home .rl"), f"{tag}: Today is empty")
        click(p, "#v-home [data-act=plan-date-edit]")
        type_date(p, "#plan-date-in", "2099-05-05")
        click(p, "#v-home [data-act=plan-date-ok]")
        got = (saved(p)["prof"].get("exam") or {})
        check(isinstance(got, dict) and got.get("drive") == {"when": "date", "date": "2099-05-05"}, f"{tag}: a new date is not saved: {got}")
        check(not p.errors, f"{tag}: page errors: {p.errors[:2]}")
    # a date that has passed is real: it stays
    old = {"drive": {"when": "date", "date": "2020-02-29"}}
    p = open_app(b, state(prof=exam(old)))
    click(p, ".tab[data-view=learn]")
    check(saved(p)["prof"]["exam"] == old, f"a passed exam date is not kept: {saved(p)['prof']['exam']}")
    # the date screen with "date" and no date
    p = open_app(b, state(prof=exam({"drive": {"when": "date", "date": "abc"}})))
    p.js("KLAAR_SETUP.open(true)")
    time.sleep(0.3)
    click(p, "#su-skip")
    pick(p, "Never")
    check(p.js("var d = document.querySelector('#su-date'); !!d && d.value === '' && !document.querySelector('#setup .su-opt[aria-pressed=true]')"),
          "setup: the date screen does not cope with a missing date")
    check(not p.errors, f"setup without a date: page errors: {p.errors[:2]}")


def past_dates(b):
    # half past midnight in the Netherlands: in UTC it is still the day before
    night = (2027, 3, 10, 0, 30)
    today, yesterday = "2027-03-10", "2027-03-09"
    p = open_app(b, clock=night)
    pick(p, "Never")
    p.wait("!!document.querySelector('#su-date')")
    type_date(p, "#su-date", yesterday)
    click(p, "#su-date-ok", 0.6)
    check(has(p, "#su-date"), "setup: a date that has passed is accepted")
    check(p.js("var e = document.querySelector('#setup .su-err[role=alert]'); !!e && e.offsetHeight > 0 && e.textContent") == PASSED,
          "setup: a passed date is not explained under the field")
    if not has(p, "#su-date"):
        click(p, "#setup .su-back", 0.6)
    type_date(p, "#su-date", today)
    check(text(p, "#setup .su-err") == "", "setup: the message stays after picking another date")
    click(p, "#su-date-ok", 0.6)
    check(not has(p, "#su-date"), "setup: today is refused")
    check(not p.errors, f"setup date: page errors: {p.errors[:3]}")

    old = {"drive": {"when": "date", "date": "2020-01-01"}}
    p = open_app(b, state(prof=exam(old)), clock=night)
    click(p, "#v-home [data-act=plan-date-edit]")
    type_date(p, "#plan-date-in", yesterday)
    click(p, "#v-home [data-act=plan-date-ok]")
    check(saved(p)["prof"]["exam"] == old, f"Today: a passed date is saved: {saved(p)['prof']['exam']}")
    check(text(p, ".toast") == PASSED, "Today: a passed date is not explained")
    if not has(p, "#v-home #plan-date-in"):
        return
    click(p, "#v-home [data-act=plan-date-edit]") if p.js("document.querySelector('#plan-date').hidden") else None
    type_date(p, "#plan-date-in", today)
    click(p, "#v-home [data-act=plan-date-ok]")
    check(saved(p)["prof"]["exam"]["drive"] == {"when": "date", "date": today}, "Today: today is refused")
    check(not p.errors, f"Today date: page errors: {p.errors[:3]}")


def double_tap(b):
    p = open_app(b)
    pick(p, "I've had lessons here")
    pick(p, "Not booked yet")
    pick(p, "About 10 minutes")
    click(p, "#setup [data-mood-pick=morning]", 0.6)
    click(p, "#su-check", 0.6)
    count = lambda: text(p, "#setup .su-count")
    p.js("var x = document.querySelector('#su-idk'); x.click(); x.click()")
    check(p.js("document.querySelector('#su-idk').disabled"), "check: I don't know stays enabled after the tap")
    time.sleep(1.2)
    check(count() == "2", f"check: a double tap on I don't know counts twice, now at question {count()}")
    p.js("document.querySelector('#setup .opt').click(); document.querySelector('#su-idk').click()")
    time.sleep(1.2)
    check(count() == "3", f"check: an answer and then I don't know counts twice, now at question {count()}")
    click(p, "#su-idk", 1.2)
    check(count() == "4", f"check: later questions do not work, at question {count()}")
    check(not p.errors, f"check: page errors: {p.errors[:3]}")


def new_day(b):
    evening, night = (2027, 3, 10, 23, 59), "__clock(2027, 3, 11, 0, 1)"
    saved_state = state(prof=exam({"drive": {"when": "date", "date": "2027-04-01"}}), right={"2027-03-10": 5})
    count = lambda p: text(p, "#v-home .rc-today")
    shown = lambda p: p.js("document.dispatchEvent(new Event('visibilitychange'))") or time.sleep(0.4)

    def fresh():
        p = open_app(b, saved_state, clock=evening)
        check(count(p).startswith("5 of"), f"new day: the test starts wrong: {count(p)!r}")
        return p

    p = fresh()
    p.call("Emulation.setDeviceMetricsOverride", width=390, height=500, deviceScaleFactor=2, mobile=True)
    time.sleep(0.3)
    p.js("var s = scroller = document.documentElement.classList.contains('shell') ? document.getElementById('main') : document.scrollingElement;"
         "s.scrollTop = 120; document.querySelector('#prof-btn').focus({preventScroll: true})")
    at = p.js("scroller.scrollTop")
    check(at > 0, "new day: the test page does not scroll")
    p.js(night)
    shown(p)
    check(count(p).startswith("0 of"), f"new day, back to the app: still {count(p)!r}")
    check(p.js("scroller.scrollTop") == at, "new day: the scroll position moves")
    check(p.js("document.activeElement.id") == "prof-btn", "new day: focus is taken")

    p = fresh()
    p.js(night)
    time.sleep(0.8)
    check(count(p).startswith("0 of"), f"new day, app left open: still {count(p)!r}")

    p = fresh()
    click(p, "#v-home [data-act=plan-date-edit]")
    type_date(p, "#plan-date-in", "2027-05-05")
    p.js(night)
    shown(p)
    time.sleep(0.6)
    check(p.js("var d = document.querySelector('#plan-date-in'); !!d && d.value === '2027-05-05' && !document.querySelector('#plan-date').hidden"),
          "new day: the date being filled in is lost")
    click(p, "#v-home [data-act=plan-date-ok]", 0.8)
    check(count(p).startswith("0 of"), f"new day, after saving a date: still {count(p)!r}")

    # news that arrives while the date is being filled in waits too
    p = fresh()
    time.sleep(1.8)  # the app's own first look at the news
    click(p, "#v-home [data-act=plan-date-edit]")
    type_date(p, "#plan-date-in", "2027-05-05")
    p.js("localStorage.removeItem('klaarNews')")
    shown(p)
    time.sleep(0.8)
    check(p.js("var d = document.querySelector('#plan-date-in'); !!d && d.value === '2027-05-05'"), "news: the date being filled in is lost")

    for name, open_it, close_it in (("a sheet", "document.querySelector('#confusing').click()", "document.querySelector('[data-act=cf-x]').click()"),
                                    ("the setup", "KLAAR_SETUP.open(true)", "document.querySelector('#setup').remove()")):
        p = fresh()
        p.js(open_it)
        time.sleep(0.3)
        p.js(night)
        shown(p)
        time.sleep(0.6)
        check(count(p).startswith("5 of"), f"new day: Today is redrawn under {name}")
        p.js(close_it)
        time.sleep(1.0)
        check(count(p).startswith("0 of"), f"new day, after {name}: still {count(p)!r}")

    p = fresh()
    click(p, "#v-home [data-act=your-plan]")
    p.js("document.querySelector('#v-home .lp-steps').open = true; document.querySelector('#v-home h1').setAttribute('data-old', '1')")
    p.js(night)
    time.sleep(0.8)
    check(text(p, "#v-home h1") == "Your licence plan" and not has(p, "#v-home h1[data-old]"), "new day: the licence plan page is not redrawn")
    check(has(p, "#v-home .lp-steps[open]"), "new day: the opened steps are folded up again")
    check(not p.errors, f"new day: page errors: {p.errors[:3]}")


CHECKS = (report_offline, sign_in_from_setup, name_promise, broken_dates, past_dates, double_tap, new_day)


def main():
    with Browser() as b:
        for f in CHECKS:
            if sys.argv[1:] and f.__name__ not in sys.argv[1:]:
                continue
            try:
                f(b)
            except Exception as e:  # one broken flow must not hide the others
                failures.append(f"{f.__name__}: stopped: {str(e).splitlines()[0][:200]}")
            print("checked", f.__name__.replace("_", " "), flush=True)
    for x in failures:
        print("FAIL", x)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
