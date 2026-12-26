"""The new places (look/a2/places/): python3 tests/places.py

Each place is loaded in every light on a phone, every view is drawn, and the sizes and triangles are held to their limits.
From what the builder wrote down (places_<name>.json, not part of the pack) it measures the street itself: walkers stay on the
pavement, parked cars in their bays and away from junctions, crossings, stops and driveways, signs and shark teeth face the
right driver, no house stands over a road, and the vehicles of the views stand where vehicles may.
It runs in Chrome without a graphics card: it says nothing about how fast a real phone is.
"""
import gzip, json, math, os, sys
from pathlib import Path

if "swiftshader" not in os.environ.get("CHROME_FLAGS", ""):
    root = getattr(os, "geteuid", lambda: 1)() == 0
    os.environ["CHROME_FLAGS"] = (os.environ.get("CHROME_FLAGS") or ("--no-sandbox" if root else "")) + " --use-angle=swiftshader --enable-unsafe-swiftshader"
sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser, ROOT

PLACES = ROOT / "look/a2/places"; DRIVE = ROOT / "look/a2/drive/data"; MOODS = ("evening", "night", "morning", "misty")
failures = []


def check(ok, what):
    if not ok and what not in failures:
        failures.append(what)


def inside(p, rings):
    """Is the point in these outlines? Holes are rings too: odd is in."""
    x, y = p; k = False
    for r in rings:
        for (ax, ay), (bx, by) in zip(r, r[1:] + r[:1]):
            if (ay > y) != (by > y) and x < ax + (y - ay) * (bx - ax) / (by - ay):
                k = not k
    return k


def distance(p, ring):
    """From a point to an outline; 0 inside it."""
    if inside(p, [ring]):
        return 0.
    best = 1e9
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        dx, dy = bx - ax, by - ay; t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy or 1)))
        best = min(best, math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy))
    return best


def corners(x, y, turn, half, length):
    """The outline of a vehicle: turn is clockwise from +y."""
    s, c = math.sin(turn), math.cos(turn)
    pts = [(a * half, b * length) for a, b in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0))]
    return [(x + a * c + b * s, y - a * s + b * c) for a, b in pts]


def files(name):
    at = PLACES / name; info = json.loads((at / "place.json").read_text()); drive = json.loads((DRIVE / "shared.json").read_text())
    check(info["drive"] == len(drive["mats"]), f"{name}: baked for another drive, run place.py again")
    check(len(drive["mats"]) + len(info["mats"]) <= 255 and not set(info["mats"]) & set(drive["mats"]), f"{name}: its materials do not follow the drive's")
    for m in MOODS:
        wanted = ["place.json", "street.bin.gz", f"{m}.json", f"{m}-mats.json", f"{m}-mirror.webp"] + (["live.bin.gz"] if info["live"] else [])
        missing = [f for f in wanted if not (at / f).is_file()]
        check(not missing, f"{name}: missing {missing}")
        size = sum((at / f).stat().st_size for f in wanted if (at / f).is_file())
        check(size <= 800_000, f"{name} {m}: the pack is {size / 1000:.0f} kB, the limit is 800")
        if not missing:
            check(len(json.loads((at / f"{m}-mats.json").read_text())) == len(info["mats"]), f"{name} {m}: colours and materials differ in number")
    check({p.name for p in at.iterdir()} <= {"place.json", "street.bin.gz", "live.bin.gz"} | {m + e for m in MOODS for e in (".json", "-mats.json", "-mirror.webp")}, f"{name}: something in the folder does not belong to the pack")
    return info


def street(name, info):
    """The street itself, from the outlines."""
    g = json.loads((ROOT / f"tests/places_{name}.json").read_text())
    for w in info["walks"]:
        n = max(2, int(math.hypot(w[2] - w[0], w[3] - w[1]) * 2))
        off = [i for i in range(n + 1) if not inside((w[0] + (w[2] - w[0]) * i / n, w[1] + (w[3] - w[1]) * i / n), g["walk"])]
        check(not off, f"{name}: somebody walks off the pavement, from {w[:2]} to {w[2:4]}")
    for q in info["props"].get("stands", []):
        check(inside(q[:2], g["walk"]), f"{name}: somebody stands off the pavement at {q[:2]}")
    for kind, half, length in (("car", .92, 2.0), ("van", .97, 2.65)):
        for q in info["props"].get(kind, []):
            c = corners(q[0], q[1], q[3], half, length * q[4])
            check(any(all(inside(p, [b]) or distance(p, b) < .1 for p in c) for b in g["bays"]), f"{name}: a parked {kind} is not in a bay at {q[:2]}")
            for what, limit in (("junctions", 5), ("zebras", 5), ("stops", 12)):
                for o in g[what]:
                    d = min(math.dist(p, o) for p in c) if what == "stops" else min(distance(p, o) for p in c)
                    check(d >= limit, f"{name}: a parked {kind} at {q[:2]} is {d:.1f} m from {what}")
            for o in g["drives"]:
                check(not any(inside(p, [o]) for p in c) and not any(inside(p, [c]) for p in o), f"{name}: a parked {kind} at {q[:2]} stands before a driveway")
    for k in ("tree0", "tree1", "pbike"):
        for q in info["props"].get(k, []):
            check(not inside(q[:2], g["road"]) and not inside(q[:2], g.get("cycle", [])), f"{name}: a {k} stands on the road at {q[:2]}")
    check([[s[0], round(s[1], 2), round(s[2], 2)] for s in g["signs"] if s[0] != "teeth"] == [s[:3] for s in info["signs"] if s[0] != "teeth"], f"{name}: the pack and the check disagree about the signs")
    arms = g.get("arms")
    if arms:                                        # streets out from the middle: who drives in is on the left of the outward direction
        def arm(p):
            d = max(arms, key=lambda d: d[0] * p[0] + d[1] * p[1]); e = d[0] * p[1] - d[1] * p[0]; return d, e
        for code, x, y, faces in g["signs"]:
            d, e = arm((x, y)); way = 1 if e > -.5 else -1
            if code != "teeth":
                check((math.sin(faces) * d[0] + math.cos(faces) * d[1]) * way > .99, f"{name}: sign {code} at {x:.0f},{y:.0f} does not face its driver")
        check(len(g["teeth"]) >= 3 * len(arms), f"{name}: hardly any shark teeth")
        for t in g["teeth"]:                        # the point is the corner opposite the shortest side
            i = min(range(3), key=lambda i: math.dist(t[(i + 1) % 3], t[(i + 2) % 3])); tip = t[i]; base = [(t[(i + 1) % 3][k] + t[(i + 2) % 3][k]) / 2 for k in (0, 1)]
            d, e = arm(base); way = 1 if e > 0 else -1; u = (tip[0] - base[0], tip[1] - base[1])
            check((u[0] * d[0] + u[1] * d[1]) / math.hypot(*u) * way > .9, f"{name}: a shark tooth at {base[0]:.0f},{base[1]:.0f} points away from who must give way")
    for start, along, length in g.get("fronts", []):
        out = (along[1], -along[0])                 # the front looks this way; the house is behind it
        for i in range(int(length) + 1):
            for back in (0, 5, 10):
                p = (start[0] + along[0] * i - out[0] * back, start[1] + along[1] * i - out[1] * back)
                check(not inside(p, g["road"]) and not inside(p, g.get("cycle", [])), f"{name}: a house stands over the road at {p[0]:.0f},{p[1]:.0f}")
                check(math.hypot(*p) >= g.get("radius", 0) - .1, f"{name}: a house stands within {g.get('radius')} m of the middle")
    if name == "homes":
        quiet(name, info, g)
    if name == "shops":
        shopping(name, info, g)
    return g


def quiet(name, info, g):
    """The 30 zone: a board at every way in, an equal junction with nothing that says who goes first, nothing green on the pavement or road."""
    check(len(info["signs"]) == 4 and all(s[0] == "A1" for s in info["signs"]), f"{name}: not a zone board at each of the four ways in, and nothing else")
    for code, x, y, faces in info["signs"]:
        way = ((1 if x < 36 else -1), 0) if abs(y) < 8 else (0, -1 if y > 0 else 1)          # how the driver goes who comes in here
        check(math.sin(faces) * way[0] + math.cos(faces) * way[1] < -.99, f"{name}: the zone board at {x:.0f},{y:.0f} does not face who comes in")
        check((x - 36 if way[1] else 0) * way[1] - y * way[0] > 0, f"{name}: the zone board at {x:.0f},{y:.0f} is not on the driver's right")
        check(math.hypot(x - 36, y) > 30, f"{name}: a sign at the equal junction")
    mats = json.loads((DRIVE / "shared.json").read_text())["mats"] + info["mats"]
    v = info["corners"]; used = set(gzip.decompress((PLACES / name / "street.bin.gz").read_bytes())[v * 10:v * 11])
    check(not g["teeth"] and not [mats[i] for i in used if mats[i].endswith("paint") and mats[i].startswith("g:")], f"{name}: paint on the road of the equal junction")
    for ring in g["solids"]:
        for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
            n = int(math.hypot(bx - ax, by - ay) * 2) + 1
            for i in range(n):
                p = (ax + (bx - ax) * i / n, ay + (by - ay) * i / n)
                check(not inside(p, g["road"]) and not inside(p, g["walk"]), f"{name}: a house, wall or hedge stands over the pavement or road at {p[0]:.0f},{p[1]:.0f}")


def shopping(name, info, g):
    """The shopping street: you drive along +x at y below zero; the side street comes in from +y. Who must see what, and how the zebra runs."""
    s = g["shops"]; z = g["zebras"][0]; q = math.pi / 2
    for bar in s["bars"]:
        x, y = [p[0] for p in bar], [p[1] for p in bar]
        check(max(x) - min(x) > 3 * (max(y) - min(y)), f"{name}: a zebra bar does not run in the driving direction")
    codes = [c[0] for c in info["signs"] if c[0] != "teeth"]
    check(sorted(codes) == ["B6", "L2", "L2", "L3b"], f"{name}: not exactly two L2, one L3b and one B6 ({codes})")
    for code, x, y, faces in info["signs"]:
        if code == "L2":                            # eastbound drives at y below zero and meets the sign before the zebra, at x below zero
            way = 1 if y < 0 else -1
            check(x * way < min(p[0] * way for p in z) and math.sin(faces) * way < -.99, f"{name}: L2 at {x:.0f},{y:.0f} does not face the traffic coming to it, before the zebra")
        if code == "L3b":
            check(y < 0 and math.sin(faces) < -.99, f"{name}: L3b does not face the traffic on your side")
        if code == "B6":                            # who comes out of the side street drives to -y, on the low x side
            check(math.cos(faces) > .99 and y > 3 and x < 62, f"{name}: B6 does not face the driver leaving the side street, on the right")
    check(len(g["teeth"]) >= 3, f"{name}: hardly any shark teeth")
    for t in g["teeth"]:
        i = min(range(3), key=lambda i: math.dist(t[(i + 1) % 3], t[(i + 2) % 3])); base = [(t[(i + 1) % 3][k] + t[(i + 2) % 3][k]) / 2 for k in (0, 1)]
        check(t[i][1] - base[1] > .9 * math.dist(t[i], base) and t[i][0] < 62, f"{name}: a shark tooth does not point at the driver leaving the side street")
    for p in info["props"].get("stands", []):
        check(not inside(p[:2], g["road"]) and not inside(p[:2], [z]), f"{name}: somebody stands on the road or zebra at {p[:2]}")


def view(name, g, i):
    """The vehicles of one view stand where vehicles may, and not in each other."""
    cars, both = [], g["road"] + [r for r in g.get("cycle", [])]
    for q in i["things"]:
        if q["mesh"] in ("car", "other", "van", "bus"):
            c = corners(q["x"], q["y"], q["turn"], q["half"] - .02, q["len"] - .05)
            check(all(inside(p, g["road"]) or inside(p, g.get("cycle", [])) for p in c), f"{name} view '{i['name']}': a car is off the road at {q['x']:.1f},{q['y']:.1f}")
            for o in cars:
                check(not any(inside(p, [o]) for p in c), f"{name} view '{i['name']}': two cars in each other")
            cars.append(c)
            if q["mesh"] == "bus" and "shops" in g:     # in its bay, its front at the post, its doors (on its right) to the pavement
                check(all(inside(p, [g["shops"]["busbay"]]) for p in c), f"{name} view '{i['name']}': the bus is not inside its bay")
                check(-math.sin(q["turn"]) < -.99 and abs(q["x"] + q["len"] - g["shops"]["post"][0]) < 1.5, f"{name} view '{i['name']}': the bus does not stand at the post with its doors to the pavement")
        elif q["mesh"].startswith("bike") and q.get("coat"):
            check(inside((q["x"], q["y"]), g.get("cycle", both)), f"{name} view '{i['name']}': a cyclist is off the cycle path at {q['x']:.1f},{q['y']:.1f}")


# draws, and at once looks at what came out: how light it is and how much differs
LOOK = """(() => { KlaarPlaces.paint(); const c = document.querySelector('#view'), s = document.createElement('canvas'); s.width = 39; s.height = 84; const x = s.getContext('2d'); x.drawImage(c, 0, 0, 39, 84);
  const d = x.getImageData(0, 0, 39, 84).data, l = []; for (let i = 0; i < d.length; i += 4) l.push((d[i] + d[i + 1] + d[i + 2]) / 3); const m = l.reduce((a, b) => a + b) / l.length; return [m, Math.sqrt(l.reduce((a, b) => a + (b - m) * (b - m), 0) / l.length)]; })()"""


def phone(b, name, g):
    p = b.page(); p.call("Emulation.setDeviceMetricsOverride", width=390, height=844, deviceScaleFactor=1, mobile=True)
    p.open(f"look/a2/places/?p={name}&m=evening"); p.wait("window.KlaarPlaces && KlaarPlaces.ready === true", 90); p.js("KlaarPlaces.pixels(.2)")
    for mood in MOODS:
        p.js(f"KlaarPlaces.mood('{mood}')"); n = p.js("KlaarPlaces.info().views"); tris, calls = [], []
        check(5 <= n <= 7, f"{name}: {n} views")
        for v in range(n):
            p.js(f"KlaarPlaces.show(null, {v})"); light, differs = p.js(LOOK); s = p.js("KlaarPlaces.stats()"); tris.append(s["triangles"]); calls.append(s["calls"])
            check(light > (6 if mood == "night" else 25) and differs > 8, f"{name} {mood} view {v + 1}: an empty or black picture ({light:.0f}, {differs:.0f})")
            if mood == "evening":
                view(name, g, p.js("(() => { const i = KlaarPlaces.info(); return {name:i.name, things:i.things}; })()"))
        if mood in ("evening", "morning"):
            check(sum(tris) / len(tris) <= 302_000 and max(tris) <= 367_000, f"{name} {mood}: triangles mean {sum(tris) / len(tris):.0f}, most {max(tris):.0f}")
        check(max(calls) <= 37, f"{name} {mood}: {max(calls)} draw calls")
    check(not p.errors, f"{name}: page errors {p.errors[:3]}")
    check(not p.js("performance.getEntriesByType('resource').some(r => !r.name.startsWith(location.origin))"), f"{name}: asks another server for something")


def small(b, names):
    """The page on the smallest phone."""
    p = b.page(); p.call("Emulation.setDeviceMetricsOverride", width=320, height=568, deviceScaleFactor=1, mobile=True)
    p.open("look/a2/places/?m=morning"); p.wait("window.KlaarPlaces && KlaarPlaces.ready === true", 90); p.js("KlaarPlaces.pixels(.2)")
    bad = p.js("""[...document.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1; }).map(b => b.textContent)""")
    check(not bad, f"at 320x568 these buttons are too small or their words do not fit: {bad}")
    check(p.js("document.querySelectorAll('[data-place]').length") == len(names), "not one button for each place")
    check(p.js("document.querySelector('header').getBoundingClientRect().bottom < document.querySelector('nav').getBoundingClientRect().top - 100"), "at 320x568 there is no street to see")
    check(p.js("document.documentElement.scrollWidth <= 320"), "the page is wider than the phone")
    p.js("document.querySelector('#next').click()"); p.wait("KlaarPlaces.info().view === 1", 20)
    p.js("document.querySelector('[data-mood=night]').click()"); p.wait("KlaarPlaces.info().mood === 'night'", 30)
    check(p.js("location.search.includes('m=night') && location.search.includes('v=2')"), "the address does not say what you see")
    check(not p.errors, f"320x568: page errors {p.errors[:3]}")


def main():
    names = json.loads("[" + (PLACES / "place.js").read_text().split("names:[")[1].split("]")[0] + "]")
    check(names and set(names) == {f.parent.name for f in PLACES.glob("*/place.json")}, "place.js does not list the places that are built")
    streets = {n: street(n, files(n)) for n in names}
    with Browser(webgl=True) as b:
        for n in names:
            phone(b, n, streets[n]); b.close_pages()
        small(b, names)
    for f in failures:
        print("FAIL", f)
    print(f"{len(names)} place(s): {'all well' if not failures else f'{len(failures)} things wrong'}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
