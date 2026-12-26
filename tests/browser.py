"""Drive headless Google Chrome from the standard library only (no Playwright, no Node).

Serves the repo, opens it as an iPhone (390x844, touch, optional dark and home-screen
mode), and collects page errors. This is Chrome, not Safari: it does not replace a test
on a real iPhone.
"""
import base64, functools, http.server, json, os, shutil, socket, struct, subprocess
import tempfile, threading, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# CHROME wins; otherwise the first of these that is there: a Mac, a cloud session, Linux
CHROME = os.environ.get("CHROME") or next((c for c in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/opt/pw-browsers/chromium",
                                                      shutil.which("google-chrome"), shutil.which("chromium")) if c and os.path.exists(c)), "google-chrome")
FLAGS = os.environ.get("CHROME_FLAGS", "").split() or (["--no-sandbox"] if getattr(os, "geteuid", lambda: 1)() == 0 else [])   # Chrome refuses its sandbox as root
UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 "
      "(KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class _Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # the app loads ~20 files at once; the default queue of 5 resets some


class _Socket:
    """Just enough of a WebSocket client for the DevTools protocol."""

    def __init__(self, url):
        hostport, path = url[len("ws://"):].split("/", 1)
        host, port = hostport.split(":")
        self.s = socket.create_connection((host, int(port)), timeout=150)   # a computer without a graphics card can need more than half a minute for one street
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f"GET /{path} HTTP/1.1\r\nHost: {hostport}\r\nUpgrade: websocket\r\n"
                        f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\n"
                        "Sec-WebSocket-Version: 13\r\n\r\n").encode())
        self.buf = b""
        while b"\r\n\r\n" not in self.buf:
            self.buf += self.s.recv(4096)
        head, self.buf = self.buf.split(b"\r\n\r\n", 1)
        if b" 101 " not in head.split(b"\r\n")[0]:
            raise RuntimeError("websocket handshake failed")

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.s.recv(65536)
            if not chunk:
                raise RuntimeError("browser closed the connection")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, text):
        data, mask = text.encode(), os.urandom(4)
        n = len(data)
        if n < 126:
            head = struct.pack("!BB", 0x81, 0x80 | n)
        elif n < 65536:
            head = struct.pack("!BBH", 0x81, 0x80 | 126, n)
        else:
            head = struct.pack("!BBQ", 0x81, 0x80 | 127, n)
        self.s.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def recv(self):
        parts = []
        while True:
            b1, b2 = self._read(2)
            n = b2 & 0x7F
            if n == 126:
                n = struct.unpack("!H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack("!Q", self._read(8))[0]
            data = self._read(n)
            if b1 & 0x0F in (0x0, 0x1):
                parts.append(data)
                if b1 & 0x80:
                    return b"".join(parts).decode()


class Browser:
    """webgl=False is a phone that cannot draw the street live: the app then shows its still pictures. The tests of what the app
    does use that, because a computer without a graphics card draws the street so slowly that everything else has to wait.
    tests/guide.py, drive.py, look.py, places.py and scene.py look at the live street."""
    def __init__(self, webgl=False):
        self.gl = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if webgl else ["--disable-3d-apis"]

    def __enter__(self):
        handler = functools.partial(_Quiet, directory=str(ROOT))
        self.httpd = _Server(("127.0.0.1", 0), handler)
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.httpd.server_port}/"
        self.profile = tempfile.mkdtemp(prefix="klaar-test-")
        return self._launch()

    def restart(self, kill=False):
        """The whole browser is closed and opened again, with the same saved data. kill: the phone stops it without warning."""
        self.proc.kill() if kill else self.proc.terminate()
        self.proc.wait(timeout=20)
        (Path(self.profile) / "DevToolsActivePort").unlink(missing_ok=True)
        return self._launch()

    def _launch(self):
        self.proc = subprocess.Popen(
            [CHROME, "--headless=new", "--remote-debugging-port=0", "--no-first-run",
             "--no-default-browser-check", "--disable-background-networking",
             *self.gl, *FLAGS,
             f"--user-data-dir={self.profile}", "about:blank"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        port_file = Path(self.profile) / "DevToolsActivePort"
        for _ in range(200):
            if port_file.exists() and port_file.read_text().count("\n"):
                break
            time.sleep(0.1)
        self.port = int(port_file.read_text().split("\n")[0])
        return self

    def __exit__(self, *exc):
        self.proc.terminate()
        self.proc.wait(timeout=20)
        self.httpd.shutdown()
        shutil.rmtree(self.profile, ignore_errors=True)

    def page(self, **kw):
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}/json/new?about:blank", method="PUT")
        info = json.load(urllib.request.urlopen(req, timeout=30))
        return Page(self, info["webSocketDebuggerUrl"], **kw)

    def close_pages(self):
        """Close every open tab and wait until they are gone."""
        base = f"http://127.0.0.1:{self.port}/json/"
        tabs = lambda: [t["id"] for t in json.load(urllib.request.urlopen(base + "list", timeout=30)) if t["type"] == "page"]
        old = tabs()
        # Chrome quits with its last tab, so open an empty one first
        urllib.request.urlopen(urllib.request.Request(base + "new?about:blank", method="PUT"), timeout=30).read()
        for t in old:
            urllib.request.urlopen(base + "close/" + t, timeout=30).read()
        for _ in range(100):
            if not set(old) & set(tabs()):
                return
            time.sleep(0.05)
        raise RuntimeError("old tabs did not close")


class Page:
    def __init__(self, browser, ws_url, dark=False, standalone=False, storage=None):
        self.browser, self.ws, self.n, self.errors = browser, _Socket(ws_url), 0, []
        for domain in ("Page", "Runtime", "Log", "Network"):
            self.call(domain + ".enable")
        self.call("Emulation.setDeviceMetricsOverride", width=390, height=844, deviceScaleFactor=2, mobile=True)
        self.call("Emulation.setTouchEmulationEnabled", enabled=True)
        self.call("Emulation.setUserAgentOverride", userAgent=UA, platform="iPhone")
        self.call("Emulation.setEmulatedMedia",
                  features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}])
        script = ""
        if standalone:
            script += "Object.defineProperty(navigator,'standalone',{get:function(){return true}});"
        if storage:
            script += ("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');"
                       + "".join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in storage.items())
                       + "}")
        if script:
            self.call("Page.addScriptToEvaluateOnNewDocument", source=script)

    def _event(self, msg):
        method, p = msg.get("method"), msg.get("params", {})
        if method == "Runtime.exceptionThrown":
            d = p["exceptionDetails"]
            self.errors.append(d.get("exception", {}).get("description") or d.get("text"))
        elif method == "Runtime.consoleAPICalled" and p.get("type") == "error":
            self.errors.append(" ".join(str(a.get("value", a.get("description"))) for a in p["args"]))
        elif method == "Log.entryAdded" and p["entry"]["level"] == "error":
            self.errors.append(p["entry"]["text"] + " " + p["entry"].get("url", ""))

    def call(self, method, **params):
        self.n += 1
        self.ws.send(json.dumps({"id": self.n, "method": method, "params": params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == self.n:
                if "error" in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg.get("result", {})
            self._event(msg)

    def js(self, expr):
        r = self.call("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
        if "exceptionDetails" in r:
            d = r["exceptionDetails"]
            raise RuntimeError(d.get("exception", {}).get("description") or d["text"])
        return r["result"].get("value")

    def wait(self, expr, seconds=15):
        end = time.time() + seconds
        while time.time() < end:
            if self.js(expr):
                return
            time.sleep(0.1)
        raise RuntimeError("timed out waiting for " + expr)

    def open(self, path=""):
        self.call("Page.navigate", url=self.browser.url + path)
        time.sleep(0.3)
        self.wait("document.readyState === 'complete'")

    def buttons(self):
        """(name, states) for every button in the accessibility tree."""
        out = []
        for node in self.call("Accessibility.getFullAXTree")["nodes"]:
            role = node.get("role", {}).get("value")
            if role in ("button", "checkbox", "radio") and not node.get("ignored"):
                states = {p["name"]: p["value"].get("value") for p in node.get("properties", [])}
                out.append((node.get("name", {}).get("value", ""), states, role))
        return out

    def shot(self, path):
        data = self.call("Page.captureScreenshot", format="png")["data"]
        Path(path).write_bytes(base64.b64decode(data))
