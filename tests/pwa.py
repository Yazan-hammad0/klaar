"""Offline start and update test: python3 tests/pwa.py
Load time and bytes sent: python3 tests/pwa.py --measure

Serves a copy of the app under /klaar/ (as GitHub Pages does) from a small server that
compresses text, revalidates and can go offline or slow. The copy is edited to play a new
release, so the repo is never touched. Chrome, not Safari: a real phone still has to confirm.
"""
import functools, gzip, hashlib, json, mimetypes, re, shutil, sys, tempfile, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import browser
from smoke import STATE, check, click, failures

REPO = browser.ROOT
NET = {"offline": False, "delay": 0.0, "rate": 0, "sent": 0, "log": []}
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("font/woff2", ".woff2")


browser._Server.handle_error = lambda *a: None  # Chrome drops requests when a page goes away


class Handler(browser._Quiet):
    protocol_version = "HTTP/1.1"  # Chrome only revalidates by ETag from 1.1 on
    def do_GET(self):
        if NET["offline"]:
            self.close_connection = True
            return
        time.sleep(NET["delay"])
        path = Path(self.translate_path(self.path))
        if path.is_dir():
            path = path / "index.html"
        if not path.is_file():
            self.send_error(404)
            return
        body = path.read_bytes()
        kind = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
        tag = '"%s"' % hashlib.sha1(body).hexdigest()
        same = self.headers.get("If-None-Match") in (tag, "W/" + tag)
        zipped = not same and re.search("text|javascript|json|xml", kind)
        if zipped:
            body = gzip.compress(body, 6, mtime=0)
        self.send_response(304 if same else 200)
        self.send_header("Content-Type", kind)
        self.send_header("ETag", tag)
        self.send_header("Cache-Control", "max-age=600")
        if zipped:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", "0" if same else str(len(body)))
        self.end_headers()
        sent = 0 if same else len(body)
        NET["sent"] += sent
        NET["log"].append((self.path, 304 if same else 200, sent))
        if NET["rate"]:
            time.sleep(sent / NET["rate"])
        if not same:
            self.wfile.write(body)


def shell_list(root):
    return json.loads(re.search(r"const SHELL = (\[.*?\]);", (root / "sw.js").read_text()).group(1))


def static_checks(root):
    """Everything the page asks for must be on the offline list, and everything on it must exist."""
    shell = {u[2:] for u in shell_list(root)}
    for u in shell:
        check((root / (u or "index.html")).is_file(), f"sw.js lists a missing file: {u}")
    html = (root / "index.html").read_text()
    wanted = re.findall(r'<(?:script|link)\b[^>]*?(?:src|href)="(?!https?:|data:)([^"]+)"', html)
    wanted += re.findall(r"url\(['\"]?\.\./([^'\")]+)", (root / "css/app.css").read_text())
    manifest = json.loads((root / "manifest.webmanifest").read_text())
    wanted += [i["src"] for i in manifest["icons"]]
    for u in wanted:
        check(u in shell, f"not available offline: {u}")
    check(manifest["start_url"] == manifest["scope"] == "./", "manifest paths must stay relative")


def installed(p):
    """Wait until the worker controls the page and its cache is full."""
    p.wait("!!navigator.serviceWorker.controller", 90)
    p.wait("navigator.serviceWorker.ready.then(r=>!r.installing && !r.waiting && r.active.state==='activated')", 90)


def ready(p, seconds=60):
    p.wait("!!window.KLAAR && document.readyState==='complete'", seconds)


def open_app(b, path="", **kw):
    p = b.page(storage=STATE, **kw)
    p.call("Page.navigate", url=b.url + path)
    return p


def version(p):
    return p.js("window.KLAAR_VERSION")


def running(p, v, what):
    """Page, scripts and caches all belong to release v: nothing half updated."""
    got = p.js("[window.KLAAR_VERSION, window.PWA_APP||null, window.PWA_GLOSSARY||null, "
               "(document.querySelector('meta[name=pwa-test]')||{}).content||null]")
    mark = v if v.startswith("v") else None
    check(got == [v, mark, mark, mark], f"{what}: expected all of {v}, got {got}")


def release(root, v):
    """What release.py does, plus a mark in the page and in two scripts to spot a mix."""
    def sub(name, pattern, new):
        f = root / name
        text, n = re.subn(pattern, lambda m: new, f.read_text(), count=1)
        assert n == 1, (name, pattern)
        f.write_text(text)
    sub("sw.js", r'const VERSION = "[^"]*";', f'const VERSION = "{v}";')
    sub("js/shell.js", r'var KLAAR_VERSION = "[^"]*", KLAAR_NEWS = "[^"]*";',
        f'var KLAAR_VERSION = "{v}", KLAAR_NEWS = "News {v}";')
    for name, var in (("js/app.js", "PWA_APP"), ("js/glossary.js", "PWA_GLOSSARY")):
        f = root / name
        f.write_text(re.sub(r"\nwindow\.PWA_\w+ = .*\n", "", f.read_text()) + f'\nwindow.{var} = "{v}";\n')
    f = root / "index.html"
    text = re.sub(r'<meta name="pwa-test"[^>]*>\n', "", f.read_text())
    f.write_text(text.replace("</head>", f'<meta name="pwa-test" content="{v}">\n</head>'))


def offline_screens(b):
    NET["offline"] = True
    for path in ("", "index.html", "?utm=x"):
        p = open_app(b, path, standalone=True)
        ready(p)
        check(p.js("!!document.querySelector('.tabbar')"), f"offline: /{path} did not open the app")
    for view in ("home", "learn", "feed", "exams"):
        click(p, f".tab[data-view={view}]")
        check(p.js(f"document.querySelector('#v-{view}').innerText.trim().length > 20"), f"offline: {view} is empty")
    click(p, ".tab[data-view=learn]")
    click(p, "#v-learn [data-act=glossary]")
    check(p.js("document.querySelector('#v-glossary').innerText.length > 200"), "offline: words to know is empty")
    click(p, "#prof-btn")
    check(p.js("document.querySelector('#v-profile').innerText.length > 100"), "offline: profile is empty")
    click(p, ".tab[data-view=learn]")
    click(p, "#v-learn [data-ln]")
    check(p.js("!!document.querySelector('.tsh, #v-feed:not([hidden])')"), "offline: a lesson does not open")
    p.js("var x=document.querySelector('[data-act=ln-read]'); if(x) x.click()")
    time.sleep(0.3)
    click(p, ".tab[data-view=exams]")
    click(p, "#v-exams .row[data-m=quick]")
    check(p.js("!!document.querySelector('#v-exams .qtext, #v-exams .scenario')"), "offline: the mock does not start")
    fonts = p.js("Promise.all(['600 20px Overpass','400 16px Overpass']"
                 ".map(f=>document.fonts.load(f).then(l=>l.length)))")
    check(all(fonts), f"offline: fonts not loaded {fonts}")
    icons = p.js("Promise.all(['icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png']"
                 ".map(u=>new Promise(r=>{var i=new Image();i.onload=()=>r(true);i.onerror=()=>r(false);i.src=u})))")
    check(all(icons), f"offline: icons not loaded {icons}")
    check(p.js("fetch('manifest.webmanifest').then(r=>r.ok)"), "offline: manifest not loaded")
    bad = [e for e in p.errors if "news.json" not in e and "sw.js" not in e]
    check(not bad, f"offline: errors {bad[:4]}")
    NET["offline"] = False
    p.call("Page.navigate", url="about:blank")
    print("checked offline start")


def updates(b, root):
    # 1. A release is out and the app is opened and left alone: it moves over by itself.
    release(root, "v2")
    p = open_app(b)
    p.wait("window.KLAAR_VERSION === 'v2' && !!window.KLAAR && document.readyState === 'complete'", 60)
    installed(p)
    running(p, "v2", "after an untouched update")
    p.wait("!!document.getElementById('upd')", 10)
    card = p.js("document.getElementById('upd').innerText")
    check("News v2" in card, f"the updated card does not say what is new: {card!r}")
    check([k for k in p.js("caches.keys()") if not k.startswith("klaar-street-")] == ["klaar-v2"], f"old cache left behind: {p.js('caches.keys()')}")

    # 2. A release arrives while the app is in use: a card, no reload, then one tap.
    p.js("var u=document.getElementById('upd'); if(u) u.remove(); window.STAYED=1; "
         "document.body.dispatchEvent(new Event('pointerdown',{bubbles:true}))")
    release(root, "v3")
    p.js("navigator.serviceWorker.ready.then(r=>r.update()).then(()=>1)")
    p.wait("!!document.getElementById('upd')", 60)
    check(p.js("window.STAYED === 1"), "the app reloaded while being used")
    running(p, "v2", "while the update card waits")
    card = p.js("document.getElementById('upd').innerText")
    check("News v2" not in card, f"the card shows the old release's news: {card!r}")
    click(p, "#upd button")
    p.wait("window.KLAAR_VERSION === 'v3' && !!window.KLAAR && document.readyState === 'complete'", 60)
    running(p, "v3", "after tapping Update")
    p.wait("!!document.getElementById('upd')", 10)
    check("News v3" in p.js("document.getElementById('upd').innerText"), "no news after tapping Update")

    # 3. A release that only half arrives must leave the old one whole.
    release(root, "v4")
    (root / "js/map.js").rename(root / "map.hidden")
    p = open_app(b)
    ready(p)
    time.sleep(3)
    running(p, "v3", "with a broken release on the server")
    NET["offline"] = True
    p = open_app(b)
    ready(p)
    running(p, "v3", "offline after a broken release")
    NET["offline"] = False
    (root / "map.hidden").rename(root / "js/map.js")
    p = open_app(b)
    p.wait("window.KLAAR_VERSION === 'v4' && !!window.KLAAR && document.readyState === 'complete'", 60)
    installed(p)
    running(p, "v4", "after the release is complete")
    NET["offline"] = True
    p = open_app(b)
    ready(p)
    running(p, "v4", "offline after an update")
    NET["offline"] = False
    print("checked updates")


def timed(b, what, then=None, clear=True):
    p = b.page(storage=STATE)
    if clear:
        p.call("Network.clearBrowserCache")  # as a visit more than ten minutes later would be
    NET["sent"], NET["log"] = 0, []
    start = time.time()
    p.call("Page.navigate", url=b.url)
    ready(p, 120)
    took = time.time() - start
    fcp = p.js("new Promise(r=>new PerformanceObserver((l,o)=>{var e=l.getEntriesByName('first-contentful-paint')[0];"
               "if(e){o.disconnect();r(Math.round(e.startTime))}}).observe({type:'paint',buffered:true}))")
    installed(p)
    if then:
        p.wait(then, 120)
    time.sleep(3)
    print(f"{what:34} ready {took:5.2f}s  first paint {fcp:5}ms  server sent {NET['sent'] / 1024:6.1f} KB "
          f"in {len(NET['log'])} requests")
    p.call("Page.navigate", url="about:blank")


def measure(b, root):
    NET["delay"], NET["rate"] = 0.15, 200 * 1024  # 150 ms a request, about 1.6 Mbit/s
    timed(b, "first visit, slow 4G")
    timed(b, "second visit, slow 4G")
    NET["delay"] = 3.0
    timed(b, "second visit, very weak signal")
    NET["delay"] = 0.15
    f = root / "sw.js"
    f.write_text(re.sub(r'const VERSION = "[^"]*";', 'const VERSION = "measure";', f.read_text()))
    timed(b, "first visit after a release",
          "caches.keys().then(k=>k.length===1 && k[0]==='klaar-measure')", clear=False)


def main():
    tmp = Path(tempfile.mkdtemp(prefix="klaar-pwa-"))
    root = tmp / "klaar"
    shutil.copytree(REPO, root, ignore=shutil.ignore_patterns(".git", "archive", "marketing", "__pycache__"))
    browser.ROOT, browser._Quiet = tmp, Handler
    try:
        with browser.Browser() as b:
            b.url += "klaar/"
            if "--measure" in sys.argv:
                measure(b, root)
                return
            static_checks(root)
            p = open_app(b)
            ready(p)
            installed(p)
            # the pictures of the street are saved after the app itself, one by one: result-green is the last
            p.wait("caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('klaar-street-')).map(k=>caches.open(k).then(c=>c.keys()))))"
                   ".then(all=>all.flat().some(r=>r.url.includes('/result-green-')))", 60)
            offline_screens(b)
            updates(b, root)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
