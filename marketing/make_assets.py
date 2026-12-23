"""Remake every marketing picture without Node: python3 marketing/make_assets.py

Same output as make_assets.js, which stays the source for the made-up learner and the
picture layouts: this reads both out of it and drives Chrome with tests/browser.py.
"""
import base64, json, re, sys, tempfile, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "tests"))
from browser import Browser

JS = (HERE / "make_assets.js").read_text()
def between(a, b):
    i = JS.index(a)
    return JS[i:JS.index(b, i)]

SEED = between("function seed(){", "async function appShots")
TEMPLATES = between("/* The \"Green light\" brand", "async function render(")
SITE = re.search(r"const SITE = '([^']+)'", JS).group(1)
SHOTS, SOCIAL, WEB = HERE / "screenshots", HERE / "social", ROOT / "welcome" / "img"


def size(p, w, h, scale=1, mobile=False):
    p.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=scale, mobile=mobile)


def click(p, sel, wait=0.8):
    p.wait(f"!!document.querySelector({json.dumps(sel)})")
    p.js(f"document.querySelector({json.dumps(sel)}).click()")
    time.sleep(wait)


def app_shots(b):
    p = b.page(standalone=True)
    size(p, 390, 844, 3, True)
    p.call("Network.setBypassServiceWorker", bypass=True)
    p.call("Network.setBlockedURLs", urls=["*news.json*"])
    p.open(); time.sleep(0.5)
    p.js("(function(){" + SEED + "seed(); var S=JSON.parse(localStorage.getItem('klaarStateV1')); "
         "S.prof.lic={from:'none', by:6, at:Date.now()-12*86400000}; S.onboarded=true; localStorage.setItem('klaarStateV1', JSON.stringify(S)); })()")

    def reload(wait=2.5):
        p.call("Page.reload"); time.sleep(0.5); p.wait("!!window.KLAAR"); time.sleep(wait)

    def shot(name):
        p.shot(SHOTS / f"{name}.png"); print("screenshot", name)

    def top(y=0):
        p.js(f"document.querySelector('main').scrollTop={y}")

    reload(3.5); top(); shot("1-plan")
    click(p, ".tab[data-view=learn]"); top(); shot("2-learn")
    click(p, "#v-learn [data-ln=Priority]"); click(p, "[data-act=ln-read]", 2.6); top(); shot("2b-lesson")

    def topic(name):
        reload(1.8); click(p, ".tab[data-view=feed]", 0.5)
        if not p.js("!!document.querySelector('#v-feed [data-pk-topic]')"):
            click(p, ".tab[data-view=feed]", 0.5)
        top(); click(p, f'#v-feed [data-pk-topic="{name}"]', 1.3); top()

    topic("Priority"); shot("3-question")
    for _ in range(10):  # options are shuffled: answer until one is wrong, so the picture shows the rule
        if not p.js("!!document.querySelector('#v-feed .opt')"):
            break
        click(p, "#v-feed .opt", 1.1)
        if p.js("!!document.querySelector('#v-feed .verdict.no')"):
            break
        if not p.js("!!document.querySelector('#v-feed [data-act=next], #v-feed [data-act=u-next]')"):
            break
        click(p, "#v-feed [data-act=next], #v-feed [data-act=u-next]", 1.3); top()
    p.js("(function(){var v=document.querySelector('#v-feed .verdict'), m=document.querySelector('main'); if(v) m.scrollTop+=v.getBoundingClientRect().top-420})()")
    time.sleep(0.5); shot("4-explained")
    topic("Hazard perception"); shot("5-hazard")
    reload(1.8); click(p, ".tab[data-view=exams]"); shot("6-mock-exams")
    reload(1.8); click(p, ".tab[data-view=home]", 0.5); click(p, "#v-home [data-act=your-plan]")
    p.js("(function(){var r=document.querySelector('.lp-card:nth-of-type(2)'), m=document.querySelector('main'); if(r) m.scrollTop+=r.getBoundingClientRect().top-110})()")
    time.sleep(0.5); shot("7-licence-plan")
    if p.errors:
        print("page errors:", p.errors[:3])


def render(p, html, w, h, path, jpeg=None, quality=None):
    size(p, w, h)
    frame = p.call("Page.getFrameTree")["frameTree"]["frame"]["id"]
    p.call("Page.setDocumentContent", frameId=frame, html=html)
    p.js("(async()=>{await document.fonts.load('700 40px \"Familjen Grotesk\"'); await document.fonts.load('500 40px \"Atkinson Hyperlegible Next\"'); "
         "await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))})()")
    time.sleep(0.3)
    args = {"format": "jpeg", "quality": quality} if jpeg else {"format": "png"}
    Path(path).write_bytes(base64.b64decode(p.call("Page.captureScreenshot", **args)["data"]))
    print("made", Path(path).relative_to(ROOT))


def pictures(b):
    data = lambda path, mime: f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()
    shots = {f.stem: data(f, "image/png") for f in SHOTS.glob("*.png")}
    fonts = {f.name: data(f, "font/woff2") for f in (ROOT / "fonts").glob("*.woff2")}
    p = b.page()
    out = p.js("(function(){var SHOTS=" + json.dumps(shots) + ", FONTS=" + json.dumps(fonts) + ", SITE=" + json.dumps(SITE) +
               "; var b64=function(f){return SHOTS[f]}, font=function(f){return FONTS[f]};" + TEMPLATES +
               "return {carousel:carousel(), story:story(), og:og()}})()")
    for i, html in enumerate(out["carousel"], 1):
        render(p, html, 1080, 1350, SOCIAL / f"carousel-{i}.png")
    render(p, out["story"], 1080, 1920, SOCIAL / "story.png")
    render(p, out["og"], 1200, 630, ROOT / "icons" / "og.png")
    for name, uri in sorted(shots.items()):
        render(p, f'<body style="margin:0"><img src="{uri}" style="display:block;width:600px">', 600, 1298, WEB / f"{name}.jpg", jpeg=True, quality=82)


with Browser() as b:
    if "--no-shots" not in sys.argv:
        app_shots(b)
    pictures(b)
