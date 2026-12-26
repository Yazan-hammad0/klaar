"""The questions in the street (js/scene.js): python3 tests/scene.py

Every question of the Priority topics that has a map is either set in the street or keeps its flat map, with a reason (FLAT below).
Every street picture is compared with the map of its question. The measures of the places are written here again, on purpose: the test does not
borrow the sums of the translator.
 - who: the same road users, from the same side, with the same heading, and an arrow to the same side
 - signs, lines and lights: what faces you in the place is what the map shows, no more and no less (EXTRA says what may come along with it)
 - room: nobody stands in or within 50 cm of somebody else, a parked car or a tree; vehicles stand on the road, on the right-hand side
 - seen: everybody is in the picture and really visible: taking somebody away changes the picture
 - app: a question and a mock exam show the picture, once, and nothing keeps drawing. Without WebGL, or when a place does not load, the flat map stays
"""
import json, math, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser, ROOT
from bank import LOAD
from places import corners, distance, inside
from smoke import DONE

failures = []
FLAT = {"d15": "markings", "d16": "petrol", "d17": "unpaved", "d23": "motorway", "d25": "woonerf", "d26": "white cane", "d27": "flashing amber", "x-d-1qgcjm5": "bus",
        "x-d-166xi10": "outside", "x-d-67f7z8x": "", "x-d-1e00a4d": "two lanes", "x-d-bxcsyi": "motorway", "x-d-b8cz2c": "always has signs", "x-d-8wa5t9": "outside",
        "x-d-1weu7br": "pedestrians", "x-d-18jpjfr": "tram stop", "x-d-1te92mi": "tram rails", "x-d-x6yg6y": "raised kerb", "x-d-tq8eb": "always stand with a sign", "x-d-1kqmofo": "moped"}
FLAT.pop("x-d-67f7z8x")
# where the middle of each junction is, which way you drive there, and half of your road and of the road across
JUNCTION = {"homes": (36, 0, 0, 2.5, 2.6), "tram": (112, 0, 90, 4.4, 3.4), "avenue": (0, 0, 0, 7.2, 4.4)}
SIGN = {"give-way": "B6"}
# what a place adds to a line the map does draw: the sign that belongs to a zebra, a bus stop, a roundabout, and to the shark teeth of its exit
EXTRA = {"zebra": {"L2"}, "stop": {"L3b"}, "round": {"D1", "D2"}, "tline": {"B6"}}
ARM = {"S": (115, 162, 0), "E": (162, 85, -90), "N": (85, 38, 180), "W": (38, 115, 90)}
TO = {"straight": 0, "right": 90, "left": -90, "uturn": 180}


def check(ok, what):
    if not ok:
        failures.append(what)
    return ok


def deg(a):
    return (a + 180) % 360 - 180


def side(x, y):
    """Which arm of a junction something is on, seen from the middle: x to the right, y ahead."""
    return ("E" if x > 0 else "W") if abs(x) > abs(y) else ("N" if y > 0 else "S")


def local(f, p):
    a = f["turn"]; dx, dy = p[0] - f["mid"][0], p[1] - f["mid"][1]
    return dx * math.cos(a) - dy * math.sin(a), dx * math.sin(a) + dy * math.cos(a)


def compare(q, f):
    """The picture against the map: who, from where, to where."""
    m, name = q["map"], q["id"]; items, users = m.get("items", []), f["users"]
    check(len(items) == len(users) == len(f["things"]), f"{name}: {len(users)} road users, the map has {len(items)}")
    if m["g"] == "cross":
        check(tuple(f["mid"]) == JUNCTION[f["place"]][:2] and abs(math.degrees(f["turn"]) - JUNCTION[f["place"]][2]) < .1, f"{name}: not at the middle of the junction")
    seen = []
    for u in users:                                        # the tram has two fronts: it is drawn one way round, and says which front leads
        if u["kind"] == "tram" and u["thing"]["front"] < 0:
            u["thing"]["turn"] += math.pi
    for it, u in zip(items, users):
        k = it.get("k", "car"); t = u["thing"]; who = f"{name}: {it.get('name') or it.get('lbl') or k}"
        check(u["kind"] == k and {"car": t["mesh"] in ("car", "other"), "bike": t["mesh"].startswith("bike"), "ped": t["mesh"] == "who"}.get(k, t["mesh"] == k), f"{who} is a {t['mesh']}")
        check((t["mesh"] == "car") == bool(it.get("you")), f"{who}: only you are the yellow car")
        a = ARM.get(it.get("at"), (0, 0, 0)); mx, my, r = it.get("x", a[0]) - 100, 100 - it.get("y", a[1]), it.get("r", a[2]); x, y = local(f, (t["x"], t["y"])); h = deg(math.degrees(t["turn"] - f["turn"]))
        seen.append((it, mx, my, x, y))
        if m["g"] == "cross":
            check(side(x, y) == side(mx, my), f"{who} stands on {side(x, y)}, on the map on {side(mx, my)}")
        elif m["g"] == "round":
            check(abs(deg(math.degrees(math.atan2(x, y) - math.atan2(mx, my)))) < 20, f"{who} is not where the map has it on the roundabout")
        else:
            check(x * mx > 0, f"{who} is on the other side of the road")
        if k != "ped":
            check(abs(deg(h - r)) < (25 if m["g"] == "round" else .5), f"{who} looks {h:.0f} degrees, on the map {r}")
        arrow = u.get("arrow"); check(bool(arrow) == bool(it.get("go") or it.get("path")), f"{who}: arrow {bool(arrow)}, the map says {it.get('go') or it.get('path')}")
        if not arrow:
            continue
        (x0, y0), (x1, y1), (xb, yb) = (local(f, p) for p in (arrow[0], arrow[-1], arrow[-4]))
        if it.get("go"):                                   # the last bit of the arrow looks the way the driver wants to go
            check(abs(deg(math.degrees(math.atan2(x1 - xb, y1 - yb)) - r - TO[it["go"]])) < 20, f"{who}: the arrow does not go {it['go']}")
            if m["g"] == "cross":
                check(side(x1, y1) == {0: "N", 90: "E", -90: "W", 180: "S"}[deg(r + TO[it["go"]]) if abs(deg(r + TO[it["go"]])) != 180 else 180] and math.hypot(x1 - x, y1 - y) > 6, f"{who}: the arrow ends on {side(x1, y1)}")
        else:                                              # drawn by hand on the map: the same start, the same end
            n = [float(v) for v in __import__("re").findall(r"-?\d+\.?\d*", it["path"])]; last = it["path"].rstrip("0123456789.- ")[-1]
            ex, ey = (n[-1], None) if last == "H" else (None, n[-1]) if last == "V" else (n[-2], n[-1])
            if ey is not None:
                d = (100 - ey) - my; check(abs(d) < 12 or d * (y1 - y) > 0, f"{who}: the arrow goes the wrong way along the road")
            if ex is not None and abs(ex - 100) > 5:
                check((ex - 100) * x1 > 0, f"{who}: the arrow ends on the wrong side")
    for i, (a, ax, ay, bx, by) in enumerate(seen):         # who is ahead of whom, and who is more to the right
        for b, cx, cy, dx, dy in seen[i + 1:]:
            if m["g"] == "road" and abs(ay - cy) > 8:
                check((ay - cy) * (by - dy) > 0, f"{name}: the order along the road is not that of the map")
            if m["g"] == "cross" and abs(ax - cx) > 20:
                check((ax - cx) * (bx - dx) > 0, f"{name}: left and right are not those of the map")


def signs(q, f, info):
    m, name = q["map"], q["id"]; you = next(u["thing"] for u in f["users"] if u["item"].get("you")); s, c = math.sin(you["turn"]), math.cos(you["turn"])
    ahead = lambda x, y: ((x - you["x"]) * s + (y - you["y"]) * c, (x - you["x"]) * c - (y - you["y"]) * s)
    near = set(); teeth = False
    for code, x, y, faces in (info or {}).get("signs", []):
        d, side_ = ahead(x, y); to = math.cos(faces - you["turn"])
        if code == "teeth":                                # the points look at who must give way
            teeth |= 0 < d < 9 and abs(side_) < 4 and abs(to) > .8 and to < 0
        elif 0 < d < (45 if m.get("stop") else 25) and abs(side_) < 8 and to < -.8:
            near.add(code)
    want = {SIGN[k] for d, k in m.get("signs", []) if d == "S"}
    extra = set().union(*[EXTRA[k] for k in EXTRA if m.get(k) or m["g"] == k])
    check(want <= near and near <= want | extra, f"{name}: signs in front of you {sorted(near)}, the map has {sorted(want)}")
    check(teeth == bool(m.get("teeth") or m.get("tline")), f"{name}: shark teeth in front of you: {teeth}")
    lights = m.get("lights", []); L = f.get("light")
    check(bool(L) == bool(lights) and (not L or [L["on"]] == [x[1] for x in lights]), f"{name}: the light is not that of the map")
    if L:
        d, r = ahead(L["x"], L["y"]); check(d > you["len"] and 1 < r < 6 and abs(L["turn"] - you["turn"]) < .01, f"{name}: the light does not stand beside the road in front of you")
    if m.get("zebra"):
        check(any(d > 0 for d in [ahead(*info["zebra"])[0] - you["len"] - 2]), f"{name}: you are not before the zebra crossing")


def gap(a, b):
    if any(inside(p, [b]) for p in a) or any(inside(p, [a]) for p in b):
        return 0.
    return min([distance(p, b) for p in a] + [distance(p, a) for p in b])


def room(q, f, info, ground):
    name = q["id"]; hull = lambda t: [corners(t["x"], t["y"], t["turn"], t["half"], t["len"])[i] for i in (0, 2, 4, 6)]
    B = [(u["item"].get("name") or u["kind"], hull(u["thing"]), u) for u in f["users"]]
    for i, (n, a, _) in enumerate(B):
        for o, b, _ in B[i + 1:]:
            check(gap(a, b) >= .5, f"{name}: {n} and {o} are {gap(a, b):.2f} m apart")
        for kind, half, length in (("car", .92, 2.), ("van", .97, 2.65)):
            for p in info["props"].get(kind, []):
                g = gap(a, corners(p[0], p[1], p[3], half, length * p[4])[::2]); check(g >= .5, f"{name}: {n} is {g:.2f} m from a parked {kind}")
        for kind, r in (("tree0", .3), ("tree1", .3), ("pbike", .6), ("stands", .25)):
            for p in info["props"].get(kind, []):
                check(distance(p[:2], a) >= r + .2, f"{name}: {n} is {distance(p[:2], a):.2f} m from a {kind}")
    for n, a, u in B:
        t = u["thing"]; x, y = local(f, (t["x"], t["y"])); s = math.sin(t["turn"] - f["turn"]); c = math.cos(t["turn"] - f["turn"])
        if u["kind"] == "ped" and q["map"].get("zebra"):
            check(ground is None or not any(inside(p, ground["road"]) for p in a), f"{name}: the pedestrian does not wait on the pavement")
        elif ground:
            where = ground["road"] + (ground.get("cycle") or []) if u["kind"] in ("bike", "ped") else ground["road"]
            check(all(inside(p, where) or any(inside(p, [b]) or distance(p, b) < .1 for b in ground["bays"] + ([ground["busbay"]] if "busbay" in ground else [])) for p in a), f"{name}: {n} does not stand on the road")
        if q["map"]["g"] != "round" and u["kind"] != "ped":
            check(x * c - y * s > .5, f"{name}: {n} drives on the left")


GET = """(function(q){ var f = KLAAR_SCENE.read(q.map, q.q); if (f.why) return {why:f.why}; var M = KLAAR_STREET.matrix(f.cam, KLAAR_SCENE.H / KLAAR_SCENE.W);
  f.users.forEach(function(u){ var t = u.thing, s = Math.sin(t.turn), c = Math.cos(t.turn); u.out = 0; [-1, 1].forEach(function(a){ [-1, 1].forEach(function(b){ [0, u.high].forEach(function(z){ var x = t.x + a * t.half * c + b * t.len * s, y = t.y - a * t.half * s + b * t.len * c, w = M[3] * x + M[7] * y + M[11] * z + M[15]; u.out = Math.max(u.out, Math.abs((M[0] * x + M[4] * y + M[8] * z + M[12]) / w), Math.abs((M[1] * x + M[5] * y + M[9] * z + M[13]) / w)); }); }); }); });
  return {place:f.place, pack:f.pack, turn:f.turn, mid:f.mid, users:f.users, things:f.things, light:f.light, cam:f.cam, marks:f.marks.length}; })(%s)"""
# how many pixels change when one road user is not there
SEEN = """window.__seen = null; (async function(l){ var out = {}; function px(c){ return c.getContext("2d").getImageData(0, 0, c.width, c.height).data; }
  for (var q of l){ var f = KLAAR_SCENE.read(q.map, q.q), all = px(await KLAAR_SCENE.shot(f, .8)); out[q.id] = [];
    for (var u of f.users){ var g = Object.assign({}, f, {things:f.things.filter(function(t){ return t !== u.thing; })}), b = px(await KLAAR_SCENE.shot(g, .8)), n = 0; for (var i = 0; i < b.length; i += 4) if (Math.abs(b[i] - all[i]) + Math.abs(b[i + 1] - all[i + 1]) + Math.abs(b[i + 2] - all[i + 2]) > 36) n++; out[q.id].push(n); } }
  return out; })(%s).then(function(o){ window.__seen = o; }, function(e){ window.__seen = {error:String(e)}; }); 1"""
LIVE = "window.KLAAR_STREET && KLAAR_STREET.live()"


def pictures(b):
    p = b.page(); p.open(); p.wait(LIVE, 90)
    qs = [q for q in p.js(LOAD)["drive"] if q["t"].startswith("Priority") and q.get("map")]; done = []
    drive = json.loads((ROOT / "look/a2/drive/data/shared.json").read_text())
    for q in qs:
        f = p.js(GET % json.dumps({"map": q["map"], "q": q["q"]})); name = q["id"]
        if f.get("why"):
            check(name in FLAT and FLAT[name] in f["why"], f"{name} keeps its flat map: {f['why']}"); continue
        if not check(name not in FLAT, f"{name} is in the street now: take it out of FLAT and docs/LOOK-APP.md"):
            continue
        done.append(q); q["place"] = f["place"]; info, ground = drive, None
        if f["pack"]:
            info = json.loads((ROOT / f"look/a2/places/{f['pack']}/place.json").read_text()); ground = json.loads((ROOT / f"tests/places_{f['pack']}.json").read_text())
            if f["pack"] == "shops":
                ground["busbay"] = ground["shops"]["busbay"]; info["zebra"] = (0, 0)
        compare(q, f); signs(q, f, info); room(q, f, info, ground)
        for u in f["users"]:
            check(u["out"] <= 1, f"{name}: {u['kind']} is cut off by the edge of the picture")
    check(len(done) + len(FLAT) == len(qs), f"{len(done)} in the street and {len(FLAT)} flat, but there are {len(qs)} maps")
    p.js(SEEN % json.dumps([{"id": q["id"], "map": q["map"], "q": q["q"]} for q in done])); p.wait("!!window.__seen", 420); seen = p.js("window.__seen")
    if check("error" not in seen, f"drawing failed: {seen.get('error')}"):
        for q in done:
            for it, n in zip(q["map"]["items"], seen[q["id"]]):
                check(n >= {"ped": 70, "bike": 90}.get(it.get("k"), 250), f"{q['id']}: {it.get('name') or it.get('k', 'car')} can hardly be seen ({n} pixels)")
    check(not p.errors, f"page errors {p.errors[:3]}")
    print(f"{len(done)} of {len(qs)} maps of the Priority topics are set in the street, {len(FLAT)} stay flat")
    return done


ON = "!!document.querySelector('%s svg.st.on')"
MAP = "!!document.querySelector('%s .mpv svg.mp:not(.st) .sc-road')"


def state(ids):
    """These questions were answered wrong before, so practice asks them again."""
    return {"klaarStateV1": json.dumps({"v": 1, "onboarded": True, "track": "drive", "prof": {"v": 2, "at": 1, "drive": "new"}, "t": {"drive": {"last": {i: 0 for i in ids}, "seen": {i: 1 for i in ids}, "ans": 9, "primers": DONE}}}), "klaarInstallHint": "no", "klaarExam": ""}


def ask(p, live=True):
    if live:
        p.wait(LIVE, 90)
    p.js("document.querySelector('.tabbar [data-view=feed], [data-view=feed]').click()"); p.wait("!!document.querySelector('#v-feed [data-pk=mistakes]')"); p.js("document.querySelector('#v-feed [data-pk=mistakes]').click()"); p.wait("!!document.querySelector('#v-feed .qcard .mpv')")


def app(b, done):
    order = next(q["id"] for q in done if q["kind"] == "order" and any(i.get("at") == "N" for i in q["map"]["items"]))
    p = b.page(storage=state([order])); p.open(); ask(p); p.wait(ON % "#v-feed", 60)
    n = p.js("document.querySelectorAll('#v-feed svg.st .mp-slot').length"); check(n >= 3, f"the order question has {n} places to tap")
    p.js("document.querySelector('#v-feed svg.st .mp-slot').dispatchEvent(new MouseEvent('click', {bubbles:true}))")
    check(p.js("document.querySelector('#v-feed svg.st .mp-slot text').textContent") == "1", "tapping a road user in the picture gives no number")
    before = p.js("KLAAR_STREET.drawn"); p.js("new Promise(r => setTimeout(r, 1200))"); time.sleep(1.5)
    check(p.js("KLAAR_STREET.drawn") - before <= 1, "the street keeps drawing behind a question")
    wide = p.js("document.documentElement.scrollWidth - innerWidth"); check(wide <= 0, f"the question is {wide} px too wide")
    # a mock exam: the same picture, still, and no street behind it
    p.js("document.querySelector('[data-view=exams]').click()"); p.wait("!!document.querySelector('#v-exams .row')"); p.js("document.querySelector('#v-exams .row').click()"); p.wait("!!document.querySelector('#v-exams .qcard')")
    raw = p.js("localStorage.klaarExam"); check(bool(raw), "a mock exam is not kept"); two = [q["id"] for q in done][:2]
    exam = json.loads(raw); check("street" not in p.js("document.body.dataset.scene"), "the mock exam has a street")
    if check(len(exam.get("q", [])) > 2, f"the saved exam looks different now: {list(exam)}"):
        exam["q"][:2] = [[i, "changed"] for i in two]; exam["q"][2:] = [q for q in exam["q"][2:] if q[0] not in two]; exam["i"] = 0
        for k, v in (("ans", None), ("mark", False), ("order", None)):       # the app then asks these two again
            exam[k] = [v] * len(exam["q"])
        e = b.page(storage={**state([]), "klaarExam": json.dumps(exam)}); e.open(); e.wait("!!document.querySelector('#v-exams .qcard')", 30); e.wait(ON % "#v-exams", 60)
        check(e.js("document.getElementById('street').hidden"), "there is a street behind the mock exam"); check(not e.errors, f"mock exam: {e.errors[:3]}")
    # a place that does not arrive: the flat map comes back, and the numbers still work
    homes = next(q["id"] for q in done if q["kind"] == "order" and q["place"] == "homes")
    f = b.page(storage=state([homes])); f.open(); f.wait(LIVE, 90); f.js("KLAAR_PLACE.load = function(){ return Promise.reject(new Error('offline')); }; 1"); ask(f); f.wait(MAP % "#v-feed", 20)
    f.js("document.querySelector('#v-feed .mp-slot').dispatchEvent(new MouseEvent('click', {bubbles:true}))"); check(f.js("document.querySelector('#v-feed .mp-slot text').textContent") == "1", "the flat map that comes back does not take a tap")
    s = b.page(storage=state([homes])); s.open("?still"); ask(s, False); check(s.js(MAP % "#v-feed"), "without WebGL the flat map does not stay")
    for name, x in (("question", p), ("no place", f), ("no WebGL", s)):
        check(not x.errors, f"{name}: page errors {x.errors[:3]}")


if __name__ == "__main__":
    with Browser(webgl=True) as b:
        app(b, pictures(b))
    print("OK" if not failures else "FAIL\n  " + "\n  ".join(failures))
    sys.exit(1 if failures else 0)
