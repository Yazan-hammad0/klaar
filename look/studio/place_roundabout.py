"""A roundabout with a cycle path round it, four arms, right-hand traffic: you go round anticlockwise. Metres, the middle is (0, 0).
From the middle out: grass to 8.3, a sloping ring of clinkers to 10, asphalt to 16, a verge to 21, the cycle path (one way, red)
to 23.4, pavement to 27. Cars give way to the cycle path and to who is already on the roundabout."""
import numpy as np, shapely.geometry as sg, shapely.ops as so, shapely.affinity as af
import city, drive, homes, street
import place_common as pc
from street import rect
from shapes import *

ISLAND, APRON, OUTER, CYCLE, WALK = 8.3, 10., 16., (21., 23.4), 27.
CROSS = (24.3, 27.3)                                   # where people on foot cross an arm, through the island
LENGTH = (190., 110.9, 110.9, 110.9)                     # the arms: east (towards the towers), north, west, south
ARMS = [np.array(d, float) for d in ((1, 0), (0, 1), (-1, 0), (0, -1))]
FRONT = 11.

LINES = [[-105., 0., 1., 0., 14., 16], [0., -98., 0., 1., 14., 15]]
REF = [-60., -1.7]
FINISH = {}
ROUTE = np.vstack([np.outer(np.linspace(17, 100, 30), d) + s * 1.7 * np.array([-d[1], d[0]]) for d in ARMS for s in (-1, 1)] + [13 * np.column_stack([np.cos(a), np.sin(a)]) for a in [np.linspace(0, 6.28, 36)]])


def at(k, along, e):
    """A place on arm k: so far out from the middle, so far to the left of its own direction (the side of who drives in)."""
    d = ARMS[k]; return d * along + np.array([-d[1], d[0]]) * e


def compass(v): return float(np.arctan2(v[0], v[1]))


def disk(r): return sg.Point(0, 0).buffer(r, quad_segs=32)


def island_half(r): return 1.1 - .7 * float(np.clip((r - 17) / 16, 0, 1))


def half(r):
    """Half the width of an arm: wider beside the island, so each lane stays 3.4 or more."""
    return 3.4 + (island_half(r) if r <= 33 else .4 * max(0., 1 - (r - 33) / 8))


def turned(p, k): return af.rotate(p, 90 * k, origin=(0, 0))


def arm(k, pts): return turned(sg.Polygon(pts), k)


# ---------- the ground, from exact outlines ----------
def shapes():
    along = [6, 12, 17, 21, 25, 29, 33, 37, 41]
    arms = [arm(k, [(x, half(x)) for x in along + [LENGTH[k]]] + [(x, -half(x)) for x in [LENGTH[k]] + along[::-1]]) for k in range(4)]
    road = so.unary_union([disk(OUTER), *arms]).buffer(10, quad_segs=24).buffer(-10, quad_segs=24)              # round corners, 10 m
    road = road.difference(disk(APRON))
    strips = so.unary_union([turned(rect(0, s * 5.6 if s > 0 else -7.8, LENGTH[k], 7.8 if s > 0 else -5.6), k) for k in range(4) for s in (-1, 1)])
    cycle = so.unary_union([disk(CYCLE[1]).difference(disk(CYCLE[0])), strips.difference(disk(22.))]).buffer(5, quad_segs=16).buffer(-5, quad_segs=16)
    between = so.unary_union([turned(rect(0, -5.6, LENGTH[k], 5.6), k) for k in range(4)]).difference(disk(CYCLE[1]).difference(disk(CYCLE[0])))
    cycle = cycle.difference(between)                                                                      # the corners are round outside only
    core = so.unary_union([disk(22.2)] + [turned(rect(0, -6.7, LENGTH[k], 6.7), k) for k in range(4)])
    bays = so.unary_union([bay(*b) for b in BAYS_AT])
    over = disk(CROSS[1]).difference(disk(CROSS[0]))                                                           # the paved way over verge and cycle path
    verge = core.difference(so.unary_union([road, disk(APRON), cycle, over, bays]))
    verge = so.unary_union([g for g in verge.buffer(-.02).buffer(.02).geoms])
    ground = rect(-125, -125, 200, 125)
    walk = ground.difference(so.unary_union([road, disk(APRON), cycle, verge, bays]))
    isl = []
    for k in range(4):
        r = np.linspace(17, 33, 9); p = arm(k, [(x, island_half(x)) for x in r] + [(x, -island_half(x)) for x in r[::-1]]).buffer(-.28).buffer(.28, quad_segs=8)
        isl.append(p.difference(so.unary_union([cycle, disk(23.5).difference(disk(20.9)), over])))
    return {"road": road, "cycle": cycle, "bays": bays, "verge": verge, "walk": walk, "islands": so.unary_union(isl)}


# parking bays in the verge: (arm, from, to, side). Nothing parked within 45 m of the middle
BAYS_AT = [(0, 54., 74., -1), (1, 48., 68., 1), (2, 47., 67., -1), (3, 46., 66., 1)]


def bay(k, a, b, s): return arm(k, [(a, s * 3.4), (a + 1.2, s * 5.6), (b - 1.2, s * 5.6), (b, s * 3.4)])


BAYS = [[[round(float(x), 2), round(float(y), 2)] for x, y in bay(*b).exterior.coords[:-1]] for b in BAYS_AT]
_G = []


def G():
    if not _G: _G.append(shapes())
    return _G[0]


def road_edge(r):
    """How far to the side the road of an arm reaches, r metres out."""
    road = G()["road"]; lo, hi = .5, 14.
    for i in range(30):
        m = (lo + hi) / 2
        if road.contains(sg.Point(np.sqrt(r * r - m * m), m)): lo = m
        else: hi = m
    return lo


def teeth():
    """Shark teeth (article 80): the points towards the driver who must give way. [(three corners, middle, the way they point)]"""
    out = []
    def row(k, r, e0, e1, way):
        n = int((e1 - e0 + .25) // .75); start = (e0 + e1) / 2 - (n - 1) * .75 / 2
        for i in range(n):
            e = start + i * .75; u = at(k, np.sqrt(r * r - e * e), e) / r; p = np.array([-u[1], u[0]]); c = u * r
            out.append(([c + u * .35 * way, c - u * .35 * way + p * .25, c - u * .35 * way - p * .25], c, u * way))
    for k in range(4):
        row(k, 24.0, island_half(24.) + .2, road_edge(24.) - .2, 1)          # before the cycle path, on the way in
        row(k, 16.4, .35, road_edge(16.4) - .25, 1)                          # before the roundabout
        row(k, 20.4, -road_edge(20.4) + .2, -island_half(20.4) - .2, -1)     # before the cycle path, on the way out
    return out


def paint():
    P = [sg.Polygon(t) for t, c, u in teeth()]
    for k in range(4):
        P += [turned(rect(x, -.06, x + 3, .06), k) for x in np.arange(34., LENGTH[k] - 3, 6.)]                     # the middle of the road, broken
        for rc in (CYCLE[0] + .26, CYCLE[1] - .26):                                                             # white blocks where the cycle path crosses
            h = road_edge(rc) - .15
            for e in np.arange(-h + .25, h - .2, 1.0):
                c = at(0, np.sqrt(rc * rc - e * e), e); P.append(turned(af.rotate(rect(c[0] - .25, c[1] - .25, c[0] + .25, c[1] + .25), np.degrees(np.arcsin(e / rc)), origin=(c[0], c[1])), k))
    return so.unary_union(P)


def ground():
    g = G(); P = []; road, cycle, verge, walk, isl, bays = (g[k] for k in ("road", "cycle", "verge", "walk", "islands", "bays"))
    P += [("asphalt", road, 0, 0), ("redasphalt", cycle, .006, 0), ("clinkers", bays, .004, 0), ("paint", paint(), .011, 0)]
    P += [("kerb", verge.difference(verge.buffer(-.13)).union(walk.difference(walk.buffer(-.16))), .12, .13), ("grass", verge.buffer(-.13), .105, 0), ("tiles", walk.buffer(-.16), .118, 0)]
    P += [("kerb", isl.difference(isl.buffer(-.13)), .12, .13), ("tiles", isl.buffer(-.13), .118, 0)]
    P += [("kerb", disk(ISLAND).difference(disk(ISLAND - .2)), .19, .06), ("grass", disk(ISLAND - .2), .14, 0)]
    P += [("grass", so.unary_union([rect(47, 47, 125, 125), rect(-125, 47, -47, 125), rect(-125, -125, -47, -47), rect(47, -125, 125, -47)]), .122, 0)]
    for k, (a, z) in enumerate(((verge.buffer(-.2), .11), (walk.intersection(disk(40)).buffer(-.3), .123))): P.append(("fallen%d" % k, a.intersection(disk(38)), z, "leaves"))
    return P


def slope():
    """The ring of clinkers that lorries may drive over: it runs up to the island."""
    n = 96; a = np.linspace(0, 2 * np.pi, n + 1); c = np.column_stack([np.cos(a), np.sin(a)]); v = np.vstack([np.column_stack([c * APRON, np.full(n + 1, .025)]), np.column_stack([c * ISLAND, np.full(n + 1, .14)])])
    s = .115 / (APRON - ISLAND); nn = np.vstack([np.column_stack([c * s, np.ones(n + 1)])] * 2); nn /= np.linalg.norm(nn, axis=1, keepdims=True); i = np.arange(n); t = np.vstack([np.column_stack([i, i + 1, i + n + 2]), np.column_stack([i, i + n + 2, i + n + 1])])
    u = np.column_stack([a * 9., np.zeros(n + 1)]); u = np.vstack([u, u + [0, APRON - ISLAND]]) / 1.6
    m = [(v, nn, t, u)]
    w = np.vstack([np.column_stack([c * APRON, np.zeros(n + 1)]), np.column_stack([c * APRON, np.full(n + 1, .025)])])          # a low lip at the asphalt
    return m[0], (w, np.vstack([np.column_stack([c, 0 * a])] * 2), t, np.vstack([u, u])[: len(w)])


# ---------- what stands there ----------
def signs():
    """(code, x, y, the way it looks as radians from +y to the right)."""
    out = []
    for k in range(4):
        d = ARMS[k]; in_, away = compass(d), compass(-d)                    # who drives in looks back along the arm; who drives out looks towards the middle
        for r, codes in ((23.85, ("B6",)), (17.0, ("B6", "D1"))):
            e = road_edge(r) + .5; p = at(k, np.sqrt(r * r - e * e), e); out += [(c, *p, in_) for c in codes]
        e = -(road_edge(19.8) + .5); out.append(("B6", *at(k, np.sqrt(19.8 ** 2 - e * e), e), away))
        out += [("D2", *at(k, 32.4, 0), in_), ("D1", *at(k, 18.2, 0), in_)]
    return out


def bushes(out):
    r = np.random.default_rng(3); P = []
    for i in range(90):                                # low round shrubs
        a, q = r.uniform(0, 6.28), np.sqrt(r.uniform(.03, 1)) * 7.2; s = r.uniform(.3, .65); h = s * r.uniform(.5, .8); c = (np.cos(a) * q, np.sin(a) * q, .13)
        t = np.linspace(0, np.pi / 2, 4); v, n, tri = lathe(list(zip(h * np.sin(t), np.maximum(s * np.cos(t), .001))), 9, "z"); P.append((v + c, n, tri))
    out.put("bush", join(P), "plant")


def turn2(v, k):
    for i in range(k): v = np.array([-v[1], v[0]])
    return v


HOUSES = []                                            # where the fronts are: (from, along, length), for the test


def town(Q):
    """Joined houses along the arms, one row across each corner, one across the end of three arms, towers beyond the fourth."""
    HOUSES.clear()
    def row(start, along, length, seed, **k):
        HOUSES.append((start, along, length)); homes.row(Q, start, along, length, seed, **k)
    for k in range(4):
        d = ARMS[k]; far = 130. if k == 0 else 111.
        row(at(k, 29, FRONT), d, 34, 100 + k, ends=(1, 0), shops=(0,) if k % 2 == 0 else (0, 1), lo=3, hi=4); row(at(k, 63, FRONT), d, far - 63, 110 + k, near=False, lo=3, hi=5, plain=2)
        row(at(k, 63, -FRONT), -d, 34, 120 + k, ends=(0, 1), shops=(-1,) if k % 2 else (-1, -2), lo=3, hi=4); row(at(k, far, -FRONT), -d, far - 63, 130 + k, near=False, lo=3, hi=5)
        if k: row(at(k, 111, FRONT), -at(k, 0, 1), 2 * FRONT, 140 + k, near=False, lo=4, hi=5)
        a = np.array([1., -1]) / np.sqrt(2)
        row(turn2(np.array([23., 36]), k), turn2(a, k), 18.4, 150 + k, ends=(1, 1), shops=(0, 1, 2) if k % 2 == 0 else (), near=k % 2 == 0, lo=3, hi=4)
    for i, (x, y, w, dp, h, wl, f) in enumerate(((142, -26, 20, 18, 62, "white", "W"), (172, 8, 22, 22, 48, "bronze", "W"), (150, 30, 24, 16, 38, "brick2", "W"), (-82, 62, 26, 16, 16, "brick", "ES"), (62, 68, 24, 18, 13, "brick", "WS"), (-76, -90, 28, 18, 19, "concrete", "NE"), (66, -84, 24, 16, 16, "brick2", "NW"))):
        city.block(Q, x, y, x + w, y + dp, h, 60 + i, bay=3.2, floor=3.3, win=(2.3, 2.0), sill=.7, wall=wl, frame="frame", mull=0, lit=.1, faces=f, z0=.12)


# trees: x, y, size, which of the two shapes, turn
TREES = [(3.5, 2.0, .46, 0, .3), (-3.5, 2.0, .52, 1, 1.9), (0., -4.0, .49, 0, 4.1)]
TREES += [(*at(k, a, s * 4.5), .8 + .05 * (i % 3), (i + k) % 2, i * 1.7 + k) for k in range(4) for i, a in enumerate((37, 45, 77, 86, 95, 104)) for s in (-1, 1) if not (k == 2 and a == 37) and not any(q[0] == k and q[3] == s and q[1] - 1 < a < q[2] + 1 for q in BAYS_AT)]
TREES += [(x * 25., y * 25., .72, (x + y) % 3 % 2, x + 2 * y) for x in (-1, 1) for y in (-1, 1)]
LAMPS = [(25.6 * np.cos(a), 25.6 * np.sin(a), a) for a in np.radians([30, 60, 120, 150, 210, 240, 300, 330])]
LAMPS += [(*at(k, a, s * 4.3), float(np.arctan2(*(at(k, 0, s)[::-1])))) for k in range(4) for a, s in ((41, 1), (72, -1), (98, 1)) if not any(q[0] == k and q[3] == s and q[1] - 1 < a < q[2] + 1 for q in BAYS_AT)]

GLOW = []


def items(mood, web=False):
    """[(name, mesh, material)] of everything that stands still and stands there once."""
    out = pc.Out(); pc.flats(out, ground())
    up, lip = slope(); out.put("g901", up, "clinkers"); out.put("g902", lip, "kerb")
    bushes(out); pc.houses(out, town, web, GLOW)
    S = signs(); D1, D2 = pc.d1, pc.d2
    for k in range(4):
        cyc, ring, ring_d1, leave, nose, isl = S[6 * k:6 * k + 6]
        pc.post(out, cyc[1:3], cyc[3], "B6"); pc.post(out, ring[1:3], ring[3], (D1, 1.9), "B6"); pc.post(out, leave[1:3], leave[3], "B6")
        pc.post(out, nose[1:3], nose[3], (D2, 1.1)); pc.post(out, isl[1:3], isl[3], (D1, 1.55))
    pc.lamps(out, LAMPS); pc.trees(out, TREES, web)
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for x, y in ((21, 28), (28, 21)): out.each("bench", homes.bench(), (sx * x, sy * y), float(np.arctan2(sy * y, sx * x) + np.pi / 2))
        out.each("stand", homes.stand(4), (sx * 24 - 1.2, sy * 32)); out.each("bin", homes.bin_(), (sx * 20, sy * 23))
        for j in range(3): out.each("box", homes.planter(10 * i + j), (sx * (30 - 1.7 * j), sy * (28.2 + 1.7 * j)), sx * sy * np.pi / 4)
    for k in range(4):
        for j, a in enumerate((34, 46, 58, 71)):
            out.each("box", homes.planter(50 + 4 * k + j), at(k, a, (1 - 2 * (j % 2)) * 10.55), compass(ARMS[k]) * -1 + np.pi / 2)
    return out


def props():
    """Things that stand there many times, and where people walk: the same shape as drive.props()."""
    r = np.random.default_rng(12); q = np.pi / 2; out = {"tree0": [], "tree1": [], "car": [], "van": [], "pbike": [], "stands": []}; look, who = drive.look, drive.COATS["who"]
    for x, y, k, s, t in TREES: out["tree%d" % s].append([x, y, .12, t % 6.283, k, k, None])
    for b, (k, a, e, s) in enumerate(BAYS_AT):
        way = compass(-ARMS[k] if s > 0 else ARMS[k]); step = (e - a - 2.6) / 3
        for i in range(3):
            if i == (b + 1) % 3: continue
            p = at(k, a + 1.3 + (i + .5) * step + r.uniform(-.2, .2), s * 4.5); v = b == 2 and i == 1
            out["van" if v else "car"].append([p[0], p[1], .004, way + r.uniform(-.012, .012), 1. if v else r.uniform(.9, 1.02), 1. if v else r.uniform(.97, 1.08), "#D9DAD7" if v else drive.COATS["car"][r.integers(0, 8)]])
    bikes = [(*at(k, a, s * 10.55), compass(ARMS[k])) for k, a, s in ((0, 40, 1), (0, 40.8, 1), (0, 52, -1), (1, 39, -1), (1, 66, 1), (2, 40, -1), (2, 41, -1), (2, 75, 1), (3, 52, 1), (3, 53, 1))]
    bikes += [(sx * 24 - 1.2 + i * .8 + .12, sy * 32, .05 * sx) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)) for i in (0, 1, 3) if (sx + i) % 3]
    for x, y, t in bikes: out["pbike"].append([x, y, .12, t, 1, 1, ["#24433F", "#2B2E31", "#5C1F1C", "#26405E"][r.integers(0, 4)]])
    out["stands"] = [[17.8, 27.2, .12, 1.8, 1.02, 1.0, who[1], look(3, 0, 1), drive.HAT], [18.8, 27.0, .12, 4.9, .95, .95, who[5], look(1, 2, 0), drive.LONG], [-27.5, -18.6, .12, 0., 1.05, 1.0, who[3], look(4, 0, 2), drive.PACK], [-27.4, -17.6, .12, np.pi, .97, .96, who[6], look(0, 3, 3), drive.SCARF]]
    walks = []
    def walk(p0, p1, speed, start, coat, high, lk, extra, build): walks.append([*p0, *p1, speed, start, who[coat], high, lk, extra, build, 0, 0])
    walk(at(2, 96, 9.3), at(2, 31, 9.3), 1.3, 0, 0, 1.0, look(0, 2, 0), drive.PACK, 1.0); walk(at(2, 30, -9.3), at(2, 80, -9.3), 1.25, 9, 1, .95, look(4, 0, 1), drive.SCARF | drive.SKIRT, 1.02)
    walk(at(0, 31, 9.4), at(0, 90, 9.4), 1.35, 20, 2, 1.06, look(2, 0, 3), drive.BEARD, 1.05); walk(at(0, 84, -9.4), at(0, 31, -9.4), 1.2, 5, 3, .96, look(1, 5, 1), drive.LONG, .93)
    walk(at(1, 31, 9.3), at(1, 70, 9.3), 1.3, 14, 4, 1.02, look(5, 0, 2), 0, 1.0); walk(at(3, 75, -9.3), at(3, 31, -9.3), 1.4, 3, 5, .91, look(0, 4, 2), drive.OLD | drive.SKIRT, 1.1)
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))): walk((sx * 12.4, sy * 22.6), (sx * 22.6, sy * 12.4), 1.1 + .08 * i, 4 + 7 * i, (i + 2) % 8, .98 - .02 * i, look(i + 1, i, i), (drive.PACK, drive.HAT, drive.LONG, drive.BUN)[i], 1.0)
    out["walks"] = walks; return out


def check():
    """What tests/places.py measures against. Not part of the pack."""
    g = G()
    town(city.Quads())
    out = {k: pc.rings(g[k]) for k in ("road", "cycle", "walk", "islands", "verge")}
    out["signs"] = [(c, float(x), float(y), float(f)) for c, x, y, f in signs()] + [("teeth", float(c[0]), float(c[1]), compass(u)) for t, c, u in teeth()]
    out["teeth"] = [[[round(float(a), 3), round(float(b), 3)] for a, b in t] for t, c, u in teeth()]
    out["bays"] = BAYS; out["junctions"] = [pc.rings(disk(CYCLE[1]))[0]]; out["zebras"] = []; out["stops"] = []; out["drives"] = []
    out["fronts"] = [[[round(float(q), 2) for q in s], [round(float(q), 3) for q in a], float(l)] for s, a, l in HOUSES]
    out["arms"] = [[float(q) for q in d] for d in ARMS]; out["radius"] = 31.
    return out
