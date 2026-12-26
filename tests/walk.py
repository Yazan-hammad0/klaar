"""Walk through the app as three new people and save a picture of every screen: python3 tests/walk.py [folder]

iPhone size, light and dark. Each person goes through setup, the first thing on their plan (lesson and
questions), the licence plan, Learn, Practice, a mock exam, the profile and Words to know. Fails on a page error, a screen
that scrolls sideways, or a screen that does not come. The pictures (screenshots/ by default, not in git) are for a person to look at:
open index.html in that folder. KLAAR_URL=https://... walks a live site instead of this folder.
"""
import concurrent.futures, html, json, os, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import ROOT, Browser

# name: what they tap in setup, by the text on the button. A tuple is typed in the search first.
PEOPLE = {
    "india": ["Yes, in another country", ("indi", "India"), "None of these", "Continue", "In 1 to 3 months", "About 10 minutes", "Evening", "Start"],
    "germany": ["Yes, in another country", ("germ", "Germany"), "Keep these steps on Today"],
    "never": ["Never", "Not booked yet", "About 5 minutes", "Misty", "Start"],
}
failures = []


class Walk:
    def __init__(self, b, out, who, dark):
        self.out, self.who, self.mode, self.n = out, who, "dark" if dark else "light", 0
        self.p = b.page(dark=dark)
        self.p.call("Storage.clearDataForOrigin", origin="/".join(b.url.split("/")[:3]), storageTypes="all")
        self.p.call("Emulation.setEmulatedMedia", features=[
            {"name": "prefers-color-scheme", "value": self.mode}, {"name": "prefers-reduced-motion", "value": "reduce"}])

    def fail(self, what):
        failures.append(f"{self.who}, {self.mode}: {what}")

    def shot(self, name):
        p = self.p
        time.sleep(0.45)
        wide = p.js("document.documentElement.scrollWidth")
        if wide > 391:
            self.fail(f"{name} scrolls sideways ({wide}px)")
        self.n += 1
        # as tall as the screen's content, so one picture shows all of it
        tall = p.js("Math.max(document.documentElement.scrollHeight, (document.querySelector('.onb')||{}).scrollHeight||0)")
        size = lambda h: p.call("Emulation.setDeviceMetricsOverride", width=390, height=h, deviceScaleFactor=2, mobile=True)
        if tall > 850:
            size(min(tall, 2600))
            time.sleep(0.15)
        p.shot(self.out / f"{self.who}-{self.n:02d}-{name}-{self.mode}.png")
        if tall > 850:
            size(844)

    def tap(self, selector):
        self.p.wait(f"!!document.querySelector({json.dumps(selector)})")
        self.p.js(f"document.querySelector({json.dumps(selector)}).click()")
        time.sleep(0.3)

    def tap_text(self, text):
        find = ("[...document.querySelectorAll('#setup button')].find(b => !b.hidden && ((b.querySelector('b')||b).textContent.trim()) === %s)" % json.dumps(text))
        self.p.wait("!!" + find)
        self.p.js(find + ".click()")
        time.sleep(0.4)

    def setup(self):
        self.p.open()
        self.p.wait("!!document.querySelector('#setup')")
        time.sleep(1.6)  # the opening sign
        for i, step in enumerate(PEOPLE[self.who]):
            self.shot(f"setup{i + 1}")
            if isinstance(step, tuple):
                self.p.js("var q=document.querySelector('#su-cq'); q.value=%s; q.dispatchEvent(new Event('input'))" % json.dumps(step[0]))
                self.shot("country-search")
                step = step[1]
            self.tap_text(step)
        self.p.wait("!document.querySelector('#setup') && !!document.querySelector('#v-home .btn.pop')")
        if self.p.js("!!document.querySelector('#v-home .sw')"):   # a licence that can usually be exchanged
            self.shot("today-exchange")
            self.tap("#v-home [data-act=sw-anyway]")

    def first_unit(self):
        """What the plan says to do first: every lesson step, then its questions."""
        self.shot("today")
        self.tap("#v-home [data-act=plan-go]")
        for i in range(40):
            if not self.p.js("!!document.querySelector('#v-feed .primer')"):
                break
            self.shot(f"lesson{i + 1:02d}")
            self.tap("#v-feed [data-act=pr-next]")
        self.guide()
        for i in range(14):
            if self.p.js("!!document.querySelector('#v-feed .unit-done')"):
                self.shot("unit-done")
                return
            if self.p.js("!!document.querySelector('#v-feed .milestone')"):   # "10 today", between two questions
                self.shot("milestone")
                self.tap("#v-feed [data-act=m-next]")
                continue
            self.shot(f"question{i + 1:02d}")
            self.answer()
            if i < 3:
                self.shot(f"answered{i + 1:02d}")
            self.tap("#v-feed [data-act=next]")
            self.p.wait("!!document.querySelector('#v-feed .unit-done') || !document.querySelector('#v-feed [data-act=next]')")   # the old card slides away first
        self.fail("the first unit does not end")

    def guide(self):
        """The guided lesson (js/guide.js): its start, the first streets of Watch and Try, and the whole test. Without motion here; tests/guide.py drives it."""
        self.shot("guide-start")
        for ride, streets in (("watch", 2), ("try", 2), ("test", 10)):
            self.tap(f"#v-feed .gd [data-ride={ride}]")
            for i in range(streets):
                self.p.wait("(KLAAR_GUIDE_LESSON.state()||{}).ph === 'stop'")
                if i < 2:
                    self.shot(f"guide-{ride}{i + 1}")
                if ride != "watch" and i % 2:       # some right, some wrong
                    self.tap("#v-feed .gd [data-who]")
                self.p.js("document.querySelector('[data-act=gd-main]').click()")
                if self.p.js("(KLAAR_GUIDE_LESSON.state()||{}).ph === 'after'"):
                    self.shot(f"guide-{ride}{i + 1}-after")
                    self.tap("#v-feed .gd [data-act=gd-main]")
            if ride != "test":
                self.tap("#v-feed .gd [data-act=gd-leave]")
                self.tap("#v-learn .ln-drive")
                if self.p.js("!document.querySelector('#v-feed .gd')"):
                    self.tap(".sheet [data-act=ln-read]")
        self.p.wait("!!document.querySelector('.res')")
        self.shot("guide-result")
        self.tap("[data-act=res-cards]")

    def answer(self):
        """Right or wrong does not matter here, only that an answer can be given."""
        self.p.js(r"""(function(){
            var v = document.querySelector('#v-feed'), o = v.querySelector('.opt[data-o]');
            if (v.querySelector('.mp-spot')) v.querySelector('.mp-spot').dispatchEvent(new MouseEvent('click', {bubbles: true}));
            else if (v.querySelector('.mp-slot')) v.querySelectorAll('.mp-slot').forEach(function(s){ s.dispatchEvent(new MouseEvent('click', {bubbles: true})); });
            else if (v.querySelector('input.inp')) v.querySelector('input.inp').value = '50';
            else if (v.querySelector('.opt.multi')) v.querySelector('.opt.multi').click();
            else if (o) o.click();
            if (!v.querySelector('[data-act=next]')){ var c = v.querySelector('[data-act=check], [data-act=multi-check], [data-act=submit], .qcard .btn:not(.ghost)'); if (c) c.click(); }
        })()""")
        try:
            self.p.wait("!!document.querySelector('#v-feed [data-act=next]')", 4)
        except RuntimeError:
            self.fail("cannot answer: " + self.p.js("document.querySelector('#v-feed').innerText.slice(0, 200)"))
            raise

    def rest(self):
        self.tap(".tab[data-view=home]")
        self.shot("today-after")
        self.tap("#v-home [data-act=your-plan]")
        self.shot("licence-plan")
        self.tap(".tab[data-view=learn]")
        self.shot("learn")
        self.tap(".tab[data-view=feed]")
        self.shot("practice")
        self.tap(".tab[data-view=exams]")
        self.shot("exams")
        self.tap("#v-exams .row[data-m=quick]")
        self.shot("mock-question")
        self.tap("#v-exams [data-act=grid]")
        self.tap("#v-exams .xg[data-go='19']")
        self.tap("#v-exams [data-act=fwd]")
        self.shot("mock-result")
        self.tap("#prof-btn")
        self.shot("profile")
        self.tap(".tab[data-view=learn]")
        self.tap("#v-learn [data-act=glossary]")
        self.shot("words")

    def run(self):
        try:
            self.setup()
            self.first_unit()
            self.rest()
        except RuntimeError as e:
            self.fail(f"stopped after picture {self.n}: {e}")
        if self.p.errors:
            self.fail(f"page errors: {self.p.errors[:3]}")
        print(f"walked: {self.who}, {self.mode}, {self.n} pictures", flush=True)


def gallery(out):
    """One page with every picture, light above dark."""
    rows = ""
    for who in PEOPLE:
        rows += f"<h2>{who}</h2>"
        for mode in ("light", "dark"):
            rows += "<div>" + "".join(f'<figure><img loading="lazy" src="{html.escape(f.name)}"><figcaption>{html.escape(f.stem)}</figcaption></figure>'
                                      for f in sorted(out.glob(f"{who}-*-{mode}.png"))) + "</div>"
    (out / "index.html").write_text("<!doctype html><meta charset=utf-8><title>Klaar screens</title><style>body{font:14px sans-serif}div{display:flex;gap:12px;overflow-x:auto;align-items:flex-start}"
                                    "figure{margin:0}img{width:260px;border:1px solid #ccc}</style>" + rows)


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "screenshots").resolve()
    out.mkdir(parents=True, exist_ok=True)
    for f in out.glob("*-light.png"):
        f.unlink()
    for f in out.glob("*-dark.png"):
        f.unlink()
    def go(job):
        with Browser() as b:  # a new browser each time: a new, empty phone
            b.url = os.environ.get("KLAAR_URL", b.url)
            Walk(b, out, *job).run()
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        list(pool.map(go, [(who, dark) for who in PEOPLE for dark in (False, True)]))
    gallery(out)
    for f in failures:
        print("FAIL", f)
    print(f"pictures in {out}")
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
