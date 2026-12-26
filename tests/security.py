"""Security behaviour: python3 tests/security.py

No network and no real accounts: the accounts server is faked inside the page. Checks that
every page has a Content Security Policy, that progress leaving a phone takes the hidden
copies with it, that a second tab follows a sign-out, and that restoring a backup after
"Start again" is not undone by the next sync.
"""
import json, re, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser, ROOT

failures = []

# every request to the accounts server is answered here, so nothing leaves the machine
FAKE = """
var real = window.fetch;
window.fetch = function(u, o){
  if (String(u).indexOf('.supabase.co') < 0) return real.apply(this, arguments);
  var get = !o || !o.method || o.method === 'GET';
  return Promise.resolve(new Response(get ? '[]' : null, {status: get ? 200 : 204}));
};
"""


def check(ok, what):
    if not ok:
        failures.append(what)


def state(**more):
    s = {"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1, "name": "Zanzibar"}, "t": {"drive": {}}}
    s.update(more)
    return json.dumps(s)


SIGNED_IN = {
    "klaarAuthV1": json.dumps({"access": "x", "refresh": "y", "uid": "u1", "email": "test@example.com", "exp": 4102444800000}),
    "klaarOwnerV1": json.dumps("u1"),
}


def open_page(b, storage):
    p = b.page(storage=storage)
    p.call("Page.addScriptToEvaluateOnNewDocument", source=FAKE)
    p.open()
    p.wait("!!window.KLAAR && !document.getElementById('setup')")
    return p


def click(p, selector):
    p.wait(f"!!document.querySelector({json.dumps(selector)})")
    p.js(f"document.querySelector({json.dumps(selector)}).click()")
    time.sleep(0.2)


def pages():
    for f in sorted(f for f in ROOT.rglob("*.html") if f.relative_to(ROOT).parts[0] != "screenshots"):  # made by walk.py, not part of the site
        if ".git" not in f.parts:
            check(re.search(r'http-equiv="Content-Security-Policy" content="default-src \'self\';', f.read_text()),
                  f"{f.relative_to(ROOT)}: no Content Security Policy")


def sign_out_and_remove():
    with Browser() as b:
        copy = state()
        p = open_page(b, dict(SIGNED_IN, klaarStateV1=copy, klaarStateBeforeRestore=copy, klaarStateBad=copy, klaarLicenceCountry="Japan"))
        click(p, ".tab[data-view=exams]")
        click(p, "#v-exams .row[data-m=quick]")
        check(p.js("!!localStorage.getItem('klaarExam')"), "a running exam is not saved, so removing it proves nothing")
        p.js("localStorage.setItem('klaarExamBad', '{')")
        click(p, "#prof-btn")
        click(p, "[data-act=acct-out]")
        click(p, "[data-out=clear]")
        p.wait("!localStorage.getItem('klaarAuthV1')")
        left = p.js("Object.keys(localStorage).filter(k => localStorage.getItem(k).includes('Zanzibar')).join()")
        check(not left, f"sign out and remove leaves personal data in: {left}")
        check(not p.js("localStorage.getItem('klaarLicenceCountry')"), "sign out and remove keeps the licence country")
        click(p, ".tab[data-view=exams]")
        check(not p.js("localStorage.getItem('klaarExam') || localStorage.getItem('klaarExamBad') || document.querySelector('#x-timer')"),
              "sign out and remove leaves the running exam for the next person")
        check(not p.errors, f"sign out: page errors: {p.errors[:3]}")


def second_tab():
    with Browser() as b:
        first = open_page(b, dict(SIGNED_IN, klaarStateV1=state()))
        first.js("window.STALE = 1")
        other = open_page(b, None)
        other.js("localStorage.removeItem('klaarAuthV1')")
        time.sleep(1)
        first.wait("document.readyState === 'complete' && !!window.KLAAR")
        check(not first.js("!!window.STALE"), "a tab stays signed in after another tab signed out")
        check(not first.js("!!localStorage.getItem('klaarAuthV1')"), "a stale tab wrote the sign-in back")


def restore_after_reset():
    with Browser() as b:
        p = open_page(b, {"klaarStateV1": state(wiped=1000)})
        click(p, "#prof-btn")
        backup = json.dumps({"app": "klaar", "v": 1, "at": 1, "state": json.loads(state())})
        p.js("window.confirm = () => true; var d = new DataTransfer(); d.items.add(new File([%s], 'b.json'));"
             "var i = document.querySelector('#bk-file'); i.files = d.files; i.dispatchEvent(new Event('change'))" % json.dumps(backup))
        p.wait("!!localStorage.getItem('klaarStateBeforeRestore')")
        check(p.js("window.KLAAR.state().wiped > 1000"), "a restore after Start again would be undone by the next sync")


def main():
    pages()
    sign_out_and_remove()
    second_tab()
    restore_after_reset()
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
