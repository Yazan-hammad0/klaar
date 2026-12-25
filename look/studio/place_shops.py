"""A shopping street with a zebra crossing, a bus stop and a side street, right-hand traffic. Metres, the street runs along x.
You drive along +x at y = -1.5. The zebra is at x = 0, the bus bay from x = 22 to 44 on your side, the side street comes in from
the left at x = 62. From the middle out: asphalt to 3.1, bays in clinkers to 5.3, pavement to 9.8, shop fronts."""
import numpy as np, shapely.geometry as sg, shapely.ops as so
import bake, city, drive, homes, street
import place_common as pc
from street import rect
from shapes import *

HALF, BAY_W, FRONT = 3.1, 5.3, 9.8
DEEP = 14.                                             # how far the houses go back
SX, SH = 62., 2.8                                      # the side street: middle and half width
ZEBRA = (-2., 2.)
POST = (40., -6.35)
ENDS = (-118., 135.)
SIDE_END = 112.

LINES = [[-100., -1.5, 1., 0., 12., 20], [SX, 6., 0., 1., 9., 11]]
REF = [-60., -1.5]
FINISH = {}
ROUTE = np.vstack([np.column_stack([np.linspace(-100, 120, 70), np.full(70, y)]) for y in (-1.5, 1.5)] + [np.column_stack([np.full(12, SX - 1.4), np.linspace(5, 40, 12)])])

# our own bus is no car: its parts carry the names of the drive's materials, windows like the tram's
bake.FAMILY = {**bake.FAMILY, "bus": ""}


def cells(mid):
    """Pieces along the street, the side street on its own."""
    return np.where((mid[:, 1] > 20) & (np.abs(mid[:, 0] - SX) < 18), 9, np.clip((mid[:, 0] + 118) // 36, 0, 7)).astype(int)


# ---------- the ground, from exact outlines ----------
# parking bays: (from, to, side). None near the zebra, the side street or (on your side) the bus stop
BAYS_AT = [(-108., -11., -1), (-108., -11., 1), (11., 51., 1), (73., 118., 1), (73., 118., -1)]


def bay(a, b, s): return sg.Polygon([(a, s * HALF), (a + 1.2, s * BAY_W), (b - 1.2, s * BAY_W), (b, s * HALF)])


BAYS = [[[round(float(x), 2), round(float(y), 2)] for x, y in bay(*b).exterior.coords[:-1]] for b in BAYS_AT]
BUSBAY = sg.Polygon([(21.93, -HALF + .05), (26, -6.), (40, -6.), (44.07, -HALF + .05)])          # a hair into the road, or a slit of kerb is left
RAMPS = [rect(-2.2, HALF, 2.2, HALF + .8), rect(-2.2, -HALF - .8, 2.2, -HALF)]
_G = []


def shapes():
    main = rect(ENDS[0] + .05, -HALF, ENDS[1] - .05, HALF); side = rect(SX - SH, HALF - .5, SX + SH, SIDE_END - .05)      # the road stops at the houses across its ends
    road = main.union(side).buffer(3, quad_segs=12).buffer(-3, quad_segs=12).union(BUSBAY)
    bays = so.unary_union([bay(*b) for b in BAYS_AT])
    paved = rect(ENDS[0], -FRONT, ENDS[1], FRONT).union(rect(SX - 6.5, FRONT - .2, SX + 6.5, SIDE_END))
    walk = paved.difference(road).difference(bays)
    strip = so.unary_union([rect(ENDS[0], FRONT - .8, SX - 6.5, FRONT), rect(SX + 6.5, FRONT - .8, ENDS[1], FRONT), rect(ENDS[0], -FRONT, ENDS[1], -FRONT + .8)]).intersection(walk)
    tactile = so.unary_union([rect(39.2, -9., 39.8, -6.16), rect(27., -6.62, 39.2, -6.32)])
    behind = rect(-160, -70, 180, 140).difference(paved).difference(main).difference(side)
    return {"road": road, "bays": bays, "walk": walk, "strip": strip, "tactile": tactile, "behind": behind}


def G():
    if not _G: _G.append(shapes())
    return _G[0]


def teeth():
    """Shark teeth (article 80) at the mouth of the side street, the points towards who comes out of it."""
    out = []
    for i in range(3):
        c = np.array([SX - SH + .65 + .75 * i, 3.85]); u = np.array([0, 1.]); p = np.array([1., 0])
        out.append(([c + u * .35, c - u * .35 + p * .25, c - u * .35 - p * .25], c, u))
    return out


def paint():
    bars = [rect(ZEBRA[0], y, ZEBRA[1], y + .5) for y in np.arange(-2.75, 2.5, 1.)]
    return so.unary_union(bars + [sg.Polygon(t) for t, c, u in teeth()])


def ground():
    g = G(); road, bays, walk, strip, tactile = (g[k] for k in ("road", "bays", "walk", "strip", "tactile"))
    low = so.unary_union(RAMPS); kerb = walk.difference(walk.buffer(-.16)).difference(low); inner = walk.buffer(-.16).difference(low)
    P = [("asphalt", road, 0, 0), ("clinkers", bays, .004, 0), ("paint", paint(), .011, 0), ("kerb", kerb, .12, .13), ("tiles", inner.difference(strip).difference(tactile), .118, 0),
         ("clinkers", strip.intersection(inner), .119, 0), ("stone", tactile.intersection(inner), .119, 0), ("tiles", g["behind"], .105, 0)]
    for k, (a, n, z) in enumerate(((bays.buffer(-.3).difference(rect(-11, -9, 54, 0)), 0, .006), (walk.buffer(-.3).intersection(rect(-90, -9, 100, 9)).difference(rect(-9, -9, 9, 9)), 1, .123))): P.append(("fallen%d" % k, a, z, "leaves"))
    return P


def ramps():
    """The kerb goes down to the road at the zebra: a short slope, closed at its sides."""
    top, foot = [], []
    for s in (-1, 1):
        y0, y1 = s * HALF, s * (HALF + .8); z0, z1 = .012, .118; a, b = -2.2, 2.2
        v = np.array([(a, y0, z0), (b, y0, z0), (b, y1, z1), (a, y1, z1)]); n = np.array([0, -s * (z1 - z0), .8]); n /= np.linalg.norm(n); t = np.array([(0, 1, 2), (0, 2, 3)])
        t = t if s > 0 else t[:, ::-1]; top.append((v, np.tile(n, (4, 1)), t, v[:, :2] / 2.4))
        for x, d in ((a, 1), (b, -1)):
            q = flat([(x, y0, z0), (x, y1, z1), (x, y0, .12)], [(0, 1, 2)] if (s * d) > 0 else [(0, 2, 1)]); q = (q[0], np.tile([d, 0, 0.], (3, 1)), q[2]); foot.append((*q, q[0][:, 1:]))
        w = np.array([(a, y0, 0), (b, y0, 0), (b, y0, z0), (a, y0, z0)]); foot.append((w, np.tile([0, -s, 0.], (4, 1)), np.array([(0, 1, 2), (0, 2, 3)]) if s > 0 else np.array([(0, 2, 1), (0, 3, 2)]), w[:, [0, 2]]))
    def one(l): c = np.cumsum([0] + [len(m[0]) for m in l]); return np.vstack([m[0] for m in l]), np.vstack([m[1] for m in l]), np.vstack([m[2] + c[i] for i, m in enumerate(l)]), np.vstack([m[3] for m in l])
    return one(top), one(foot)


# ---------- signs, after pictures of the booklet (page 14) ----------
def square(z):
    """A blue square information sign with a thin white rim."""
    o = rect(-.31, -.31, .31, .31).buffer(.015, quad_segs=3); v, n, t = pc.face(o, z, .042)
    return {"signblue": pc.face(o, z, .05), "signwhite": pc.face(rect(-.295, -.295, .295, .295).difference(rect(-.272, -.272, .272, .272)), z, .062), "steel": (v, -n, t[:, ::-1])}


def l2(z):
    """L2: pedestrian crossing. A white triangle with a black figure walking on stripes."""
    L = lambda w, *p: sg.LineString(p).buffer(w / 2, cap_style=2, join_style=1)
    tri = sg.Polygon([(0, .255), (-.262, -.205), (.262, -.205)])
    man = so.unary_union([sg.Point(.012, .135).buffer(.030, quad_segs=6), L(.058, (.008, .10), (-.008, -.005)), L(.028, (.005, .08), (-.050, .045), (-.070, .000)), L(.028, (.012, .075), (.055, .035), (.078, .020)),
                          L(.038, (-.008, .005), (-.052, -.050), (-.082, -.095)), L(.038, (-.004, .005), (.034, -.045), (.040, -.100))])
    bars = so.unary_union([sg.Polygon([(x - .024, -.118), (x + .024, -.118), (x * 1.3 + .030, -.190), (x * 1.3 - .030, -.190)]) for x in (-.12, -.04, .04, .12)])
    return square(z), {"signwhite": pc.face(tri, z, .064), "signink": pc.face(so.unary_union([man, bars]), z, .076)}


def l3b(z):
    """L3b: bus stop. A white square with a black bus seen from the side."""
    body = rect(-.185, -.065, .185, .095).buffer(.012, quad_segs=3)
    windows = so.unary_union([rect(x, .012, x + .062, .072) for x in (-.165, -.087, -.009, .069)] + [rect(.147, -.02, .178, .072)])
    wheels = so.unary_union([sg.Point(x, -.075).buffer(.038, quad_segs=6) for x in (-.11, .11)])
    bus = body.difference(windows).difference(so.unary_union([sg.Point(x, -.075).buffer(.050, quad_segs=6) for x in (-.11, .11)])).union(wheels)
    return square(z), {"signwhite": pc.face(rect(-.232, -.232, .232, .232), z, .064), "signink": pc.face(bus, z, .076)}


def signs():
    """(code, x, y, the way it looks as radians from +y to the right)."""
    q = np.pi / 2
    return [("L2", -2.7, -3.55, -q), ("L2", 2.7, 3.55, q), ("L3b", POST[0], POST[1], -q), ("B6", SX - SH - .9, 5.0, 0.)]


# ---------- the bus: our own form and colours, no operator. Looks to +y, 12 m long, doors on its right (+x) ----------
def bus_wheels():
    T, A, D = [], [], []
    for s in (-1, 1):
        for y in (-3.3, 3.25):
            put = lambda m: move(m[:3], (s * 1.08, y, .48))
            T.append(put(lathe([(-.15, .30), (-.15, .43), (-.10, .48), (.10, .48), (.15, .43), (.15, .30)], 24, "x")))
            D.append(put(lathe([(s * .05, .001), (s * .05, .33)], 20, "x")))
            A.append(put(lathe([(s * .11, .30), (s * .16, .28), (s * .16, .22), (s * .08, .19), (s * .08, .10), (s * .18, .07), (s * .18, .001)], 20, "x")))
    return {"car.rubber": join(T), "car.alloy": join(A), "tramdark": join(D)}


def arch(s, y):
    """A dark half round over a wheel."""
    a = np.linspace(0, np.pi, 11); v = [(s * 1.288, y, .34)] + [(s * 1.288, y + .62 * np.cos(q), .48 + .56 * np.sin(q)) for q in a] + [(s * 1.288, y + .62, .34), (s * 1.288, y - .62, .34)]
    n = len(v); t = [(0, i, i + 1) for i in range(1, n - 1)] + [(0, n - 1, 1)]; t = np.array(t); t = t if s > 0 else t[:, ::-1]
    return np.array(v), np.tile([s, 0, 0.], (n, 1)), t


def bus():
    out = {}
    def add(k, m): out.setdefault(k, []).append(m[:3])
    # the shell: rings of the cross section, rounded at the corners of the roof and of both ends
    sec = [(1.20, .34), (1.275, .46), (1.275, 1.0), (1.275, 2.0), (1.27, 2.70), (1.22, 2.90), (1.12, 3.02), (.90, 3.09), (.45, 3.12), (0, 3.12)]
    ring = [(x, z) for x, z in sec] + [(-x, z) for x, z in sec[-2::-1]]
    stations = [(-6.0, .90, -.07), (-5.96, .955, -.035), (-5.86, .99, -.008), (-5.7, 1., 0), (-2., 1., 0), (2., 1., 0), (5.62, 1., 0), (5.82, .99, -.008), (5.94, .955, -.035), (6.0, .90, -.07)]
    P = np.array([[(x * w, y, z + dz * (z > 2.5)) for x, z in ring] for y, w, dz in stations]); m, k = P.shape[:2]
    N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); c = P - [0, 0, 1.7]; c[..., 1] *= .12; N *= np.sign((N * c).sum(2, keepdims=True)); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    t = np.array([q for i in range(m - 1) for j in range(k - 1) for q in ((i * k + j, i * k + j + 1, (i + 1) * k + j + 1), (i * k + j, (i + 1) * k + j + 1, (i + 1) * k + j))])
    a, b, c_ = (P.reshape(-1, 3)[t[:, i]] for i in range(3)); flip = (np.cross(b - a, c_ - a) * N.reshape(-1, 3)[t[:, 0]]).sum(1) < 0; t[flip] = t[flip][:, ::-1]
    add("car.paint", (P.reshape(-1, 3), N.reshape(-1, 3), t))
    for i, s in ((0, -1), (m - 1, 1)):
        ctr = P[i].mean(0); v = np.vstack([P[i], ctr]); f = np.array([(j, j + 1, k) for j in range(k - 1)] + [(k - 1, 0, k)])
        f = f[:, ::-1] if np.cross(v[f[2, 1]] - v[f[2, 0]], v[f[2, 2]] - v[f[2, 0]])[1] * s < 0 else f
        add("car.paint", (v, np.tile([0, s, 0.], (k + 1, 1)), f))
    def side(s, key, y0, z0, y1, z1, d=.008):
        x = s * (1.275 + d); v = np.array([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)]); t = np.array([(0, 1, 2), (0, 2, 3)])
        add(key, (v, np.tile([s, 0, 0.], (4, 1)), t if s > 0 else t[:, ::-1]))
    def end(s, key, x0, z0, x1, z1, d=.008):
        y = s * (6.0 + d); v = np.array([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]); t = np.array([(0, 1, 2), (0, 2, 3)])
        add(key, (v, np.tile([0, s, 0.], (4, 1)), t if s < 0 else t[:, ::-1]))
    doors = [(4.15, 5.45), (-.75, .75)]
    for s in (-1, 1):
        side(s, "tramdark", -5.7, 1.12, 5.62, 2.52); side(s, "tramdark", -5.7, .36, 5.62, .60, .006)          # the dark band round the windows, and the skirt
        gaps = doors if s > 0 else []
        spans, at = [], -5.55
        for a, b in sorted(gaps) + [(5.5, 5.5)]:
            if a - at > .5: spans.append((at, a - .08))
            at = b + .08
        for a, b in spans:
            n = max(1, int(round((b - a) / 1.35))); w = (b - a) / n
            for i in range(n): side(s, "tramglass", a + i * w + .04, 1.20, a + (i + 1) * w - .04, 2.44, .016)
        for y in (-3.3, 3.25): add("tramdark", arch(s, y))
    for a, b in doors:                                                   # two double doors, on the right
        side(1, "tramdark", a, .34, b, 2.55, .018); w = (b - a) / 2
        for i in (0, 1): side(1, "tramglass", a + i * w + .07, .55, a + (i + 1) * w - .07, 2.45, .026)
        for y in (a, a + w, b): side(1, "car.alloy", y - .012, .36, y + .012, 2.52, .032)
        side(1, "car.headlamp", a, 2.58, b, 2.62, .02)
    # front and back
    end(1, "tramdark", -1.08, .98, 1.08, 2.62); end(1, "car.darkglass", -1.02, 1.04, 1.02, 2.38, .016); end(1, "tramdark", -.02, 1.04, .02, 2.38, .022)
    end(-1, "tramdark", -1.05, 1.35, 1.05, 2.50); end(-1, "tramglass", -.95, 1.45, .95, 2.40, .016); end(-1, "tramdark", -.9, .55, .9, 1.15, .012)
    for z in (.66, .80, .94): end(-1, "car.plastic", -.82, z, .82, z + .05, .02)
    for x in (-.93, .93):
        end(-1, "car.tail", x - .09, .92, x + .09, 1.36, .02); end(1, "car.headlamp", x - .19, .76, x + .19, .93, .02); end(1, "tramdark", x - .23, .72, x + .23, .97, .012)
    for x, k_ in ((-1.0, "car.blinkL"), (1.0, "car.blinkR")): end(-1, k_, x - .07, 1.40, x + .07, 1.58, .022); end(1, k_, x * 1.02 - .06, .98, x * 1.02 + .06, 1.08, .02)
    for s, k_ in ((-1, "car.blinkL"), (1, "car.blinkR")):
        for y in (5.62, -5.62, 1.2): side(s, k_, y - .09, .92, y + .09, 1.0, .014)
    add("car.plastic", box(-1.26, 5.92, .34, 1.26, 6.08, .66)); add("car.plastic", box(-1.26, -6.08, .34, 1.26, -5.92, .66)); end(-1, "car.platey", -.27, .42, .27, .56, .09)
    for s in (-1, 1):                                                    # mirrors on short arms, and a wiper
        add("car.plastic", tube([(s * 1.22, 5.85, 2.62), (s * 1.42, 6.12, 2.55), (s * 1.46, 6.14, 2.25)], .028, 6)); add("car.plastic", box(*sorted((s * 1.36, s * 1.56))[:1], 6.08, 1.85, max(s * 1.36, s * 1.56), 6.18, 2.28))
        add("tramdark", tube([(s * .15, 6.035, 1.08), (s * .55, 6.035, 1.75)], .014, 5))
    add("car.paint", box(-.95, -4.4, 3.08, .95, -1.6, 3.38)); add("tramdark", box(-.96, -4.2, 3.14, .96, -1.8, 3.28)); add("car.paint", box(-.8, 1.4, 3.08, .8, 3.0, 3.24)); add("tramdark", box(-.9, -5.9, .28, .9, 5.9, .36))
    # the number of the line, in lights
    v, n, t, _ = street.sheet(street.words("37", .24, .17), 0, 1)
    for s, y, h in ((1, 6.03, 2.76), (-1, -6.03, 2.76)):
        end(s, "tramdark", -.34, h - .16, .34, h + .16, .014); add("tramsign", (np.column_stack([-s * v[:, 0], np.full(len(v), y), v[:, 1] + h]), np.tile([0, s, 0.], (len(v), 1)), t if s > 0 else t))
    add("tramsign", (np.column_stack([np.full(len(v), 1.31), v[:, 0] + 3.45, v[:, 1] + 2.73]), np.tile([1., 0, 0], (len(v), 1)), t)); side(1, "tramdark", 3.1, 2.57, 3.8, 2.89, .012)
    for k_, m_ in bus_wheels().items(): add(k_, m_)
    return {k_: join(l) for k_, l in out.items()}


def extra():
    """The vehicles only this place has, written to live.bin.gz."""
    return [("bus", list(bus().items()))]


# ---------- what stands there ----------
HOUSES = []                                            # where the fronts are: (from, along, length), for the test
SHOPS = tuple(i for i in range(40) if i % 6 != 4)


def town(Q):
    """Shops under two or three floors of homes, both sides of the street; round the corner into the side street; a row across each end."""
    HOUSES.clear()
    def row(start, along, length, seed, **k):
        HOUSES.append((start, along, length)); homes.row(Q, start, along, length, seed, **{"lo": 3, "hi": 4, "plaster": .2, "depth": DEEP, **k})
    e, w, n_, s_ = (1, 0), (-1, 0), (0, 1), (0, -1)
    row((ENDS[0], FRONT), e, 50, 201, near=False, shops=SHOPS); row((-68, FRONT), e, SX - 6.5 + 68, 202, ends=(0, 1), shops=SHOPS, plaster=.25)
    row((SX + 6.5, FRONT), e, 32, 203, ends=(1, 0), shops=SHOPS); row((100.5, FRONT), e, ENDS[1] - 100.5, 204, near=False, shops=SHOPS)
    row((ENDS[1], -FRONT), w, 35, 205, near=False, shops=SHOPS); row((100, -FRONT), w, 168, 206, shops=SHOPS, plaster=.25); row((-68, -FRONT), w, -68 - ENDS[0], 207, near=False, shops=SHOPS)
    row((SX - 6.5, FRONT + DEEP), n_, 49.8 - FRONT - DEEP, 208, ends=(1, 0), shops=(0,)); row((SX - 6.5, 49.8), n_, SIDE_END - 49.8, 209, near=False)
    row((SX + 6.5, SIDE_END), s_, SIDE_END - 49.8, 210, near=False); row((SX + 6.5, 49.8), s_, 49.8 - FRONT - DEEP, 211, ends=(0, 1), shops=(-1,))
    row((SX - 6.5, SIDE_END), e, 13, 212, near=False)
    row((ENDS[1], FRONT), s_, 2 * FRONT, 213, near=False, lo=4, hi=5); row((ENDS[0], -FRONT), n_, 2 * FRONT, 214, near=False, lo=4, hi=5)


# trees between the bays: x, y, size, which of the two shapes, turn
TREES = [(x, s * 4.2, .66 + .04 * (i % 3), i % 2, i * 1.7 + s) for s in (-1, 1) for i, x in enumerate((-92, -73, -55, -37, -20) + ((18, 31, 44, 84, 104) if s > 0 else (84, 104)))]
LAMPS = [(x, s * 5.65, s * np.pi / 2) for s, l in ((1, (-84, -46, -9, 25, 52, 74, 96)), (-1, (-64, -27, 9, 49, 78, 108))) for x in l]
GLOW = []


def items(mood, web=False):
    """[(name, mesh, material)] of everything that stands still and stands there once."""
    out = pc.Out(); pc.flats(out, ground())
    top, foot = ramps(); out.put("g901", top, "tiles"); out.put("g902", foot, "kerb")
    pc.houses(out, town, web, GLOW)
    z = {"L2": (l2, 2.35), "L3b": (l3b, 2.65)}
    for code, x, y, f in signs(): pc.post(out, (x, y), f, "B6" if code == "B6" else z[code])
    pc.lamps(out, LAMPS); pc.trees(out, TREES, web, .006)
    for x, y, *_ in TREES: out.put("g903", (lambda m: (m[0], m[1], m[2], m[0][:, :2]))(box(x - .6, y - .6, 0, x + .6, y + .6, .014)), "soil")
    # the bus stop: a shelter with its open side to the road, a timetable on the post, a bench
    out.each("stop", homes.shelter(), (33., -8.45), np.pi / 2); out.put("stop", box(POST[0] - .02, POST[1] - .2, 1.2, POST[0] + .02, POST[1] + .2, 1.75), "paintwork")
    out.each("bench", homes.bench(), (24.5, -8.7)); out.each("bin", homes.bin_(), (38.6, -9.0))
    for x, y in ((-27, 8.5), (-23.5, 8.5), (19, 8.5), (22.6, 8.5), (-34, -8.5), (-30.5, -8.5)): out.each("bench", homes.terrace(), (x, y))
    for i, (x, y) in enumerate(((-29.4, 8.7), (-21, 8.7), (16.8, 8.7), (25, 8.7), (-36.6, -8.7), (-28.2, -8.7))): out.each("box", homes.planter(70 + i), (x, y), np.pi / 2)
    for i, x in enumerate((-84, -66, -51, -43, -16, -5.6, 7, 13, 34, 47, 73, 88)): out.each("box", homes.planter(80 + i), (x, 9.45))
    for i, x in enumerate((-78, -58, -44, -19, -7, 8, 14, 48, 70, 92)): out.each("box", homes.planter(100 + i), (x, -9.45))
    for x, y in ((-42, 5.9), (13.2, -5.9), (54.5, 5.9), (-14, -5.9)): out.each("stand", homes.stand(4), (x, y))
    for x, y, t in ((-16, 6.0, 0), (48, -6.0, 0), (72, 6.0, 0), (-49, -6.0, 0)): out.each("bench", homes.bench(), (x, y), t)
    for x, y in ((-8.5, 4.2), (9, -4.2), (56.4, -5.9), (-62, 5.8), (70, -5.9)): out.each("bin", homes.bin_(), (x, y))
    return out


def props():
    """Things that stand there many times, and where people walk: the same shape as drive.props()."""
    r = np.random.default_rng(14); q = np.pi / 2; out = {"tree0": [], "tree1": [], "car": [], "van": [], "pbike": [], "stands": []}; look, who = drive.look, drive.COATS["who"]
    for x, y, k, s, t in TREES: out["tree%d" % s].append([x, y, .006, t % 6.283, k, k, None])
    # parked cars, in their driving direction: (x, side, van)
    for x, s, van in [(x, 1, v) for x, v in ((-86, 0), (-80.5, 0), (-67, 1), (-49.5, 0), (-44, 0), (-27, 0), (-14.6, 0), (14.6, 0), (21.8, 0), (27.2, 0), (77, 0), (89, 0), (95, 1))] + [(x, -1, v) for x, v in ((-86, 0), (-61, 0), (-49, 0), (-31, 1), (-14.6, 0), (77, 0), (90, 0), (96, 0))]:
        out["van" if van else "car"].append([x + r.uniform(-.2, .2) * (abs(x) > 16), s * (4.22 + r.uniform(-.03, .03)), .004, -s * q + r.uniform(-.012, .012), 1. if van else r.uniform(.9, 1.02), 1. if van else r.uniform(.97, 1.08), "#D9DAD7" if van else drive.COATS["car"][r.integers(0, 8)]])
    bikes = [(x + i * .8 + .12, y, .05) for x, y in ((-42, 5.9), (13.2, -5.9), (54.5, 5.9), (-14, -5.9)) for i in (0, 1, 3)]
    bikes += [(x, s * 9.42, q) for x, s in ((-55, 1), (-33, 1), (10.5, 1), (28, 1), (78, 1), (-40, -1), (-12, -1), (18, -1), (58, -1))]
    for x, y, t in bikes: out["pbike"].append([x, y, .12, t, 1, 1, ["#24433F", "#2B2E31", "#5C1F1C", "#26405E"][r.integers(0, 4)]])
    # standing: two talk by a shop, three wait at the stop, one looks in a window
    out["stands"] = [[-12.6, 7.9, .12, q, 1.0, 1.0, who[0], look(3, 0, 1), drive.HAT], [-11.4, 7.9, .12, -q, .95, .95, who[5], look(1, 2, 0), drive.LONG],
                     [37.6, -7.6, .12, -q + .5, 1.02, .98, who[6], look(2, 1, 1), drive.SCARF | drive.SKIRT], [31.8, -8.1, .12, -.2, 1.0, 1.02, who[3], look(4, 0, 2), drive.PACK], [34.2, -8.0, .12, .3, .96, .93, who[2], look(0, 4, 3), drive.OLD],
                     [8.6, 8.7, .12, .15, 1.05, 1.0, who[1], look(5, 0, 3), drive.BUN]]
    walks = []
    def walk(p0, p1, speed, now, coat, high, lk, extra, build, aside=0., with_=0):
        """now: metres along the walk at the moment the views show."""
        walks.append([*p0, *p1, speed, round(now / speed - 7, 2), who[coat], high, lk, extra, build, aside, with_])
    walk((-80, 6.9), (-4, 6.9), 1.3, 46, 0, 1.0, look(0, 2, 0), drive.PACK, 1.0); walk((48, 7.1), (-6, 7.1), 1.25, 30, 1, .95, look(4, 0, 1), drive.SCARF | drive.SKIRT, 1.02)
    walk((-60, -6.9), (20, -6.9), 1.35, 48, 2, 1.06, look(2, 0, 3), drive.BEARD, 1.05); walk((20, -7.2), (-60, -7.2), 1.2, 25, 3, .96, look(1, 5, 1), drive.LONG, .93)
    walk((4, 7.0), (52, 7.0), 1.3, 17, 4, 1.02, look(5, 0, 2), 0, 1.0); walk((16, -6.9), (98, -6.9), 1.4, 34, 5, .91, look(0, 4, 2), drive.OLD | drive.SKIRT, 1.1, 0., 1)
    walk((-52, -7.6), (8, -7.6), .9, 39, 7, .96, look(3, 1, 0), drive.LONG, .96, -.32); walk((-52, -7.6), (8, -7.6), .9, 39, 3, .68, look(3, 1, 4), drive.CHILD | drive.PACK, .74, .34)
    walk((66.5, 12), (66.5, 45), 1.1, 10, 6, .99, look(2, 5, 0), drive.LONG | drive.SKIRT, .96)
    walk((-50, 7.6), (40, 7.6), 1.05, 33, 2, 1.0, look(4, 1, 0), drive.HAT, 1.0, 0., 2)
    out["walks"] = walks; return out


def check():
    """What tests/places.py measures against. Not part of the pack."""
    g = G()
    town(city.Quads())
    out = {"road": pc.rings(g["road"]), "walk": pc.rings(g["walk"].union(so.unary_union(RAMPS)).buffer(.001).buffer(-.001))}
    out["signs"] = [(c, float(x), float(y), float(f)) for c, x, y, f in signs()] + [("teeth", float(c[0]), float(c[1]), float(np.arctan2(u[0], u[1]))) for t, c, u in teeth()]
    out["teeth"] = [[[round(float(a), 3), round(float(b), 3)] for a, b in t] for t, c, u in teeth()]
    out["bays"] = BAYS; out["junctions"] = [pc.rings(rect(SX - SH, -HALF, SX + SH, HALF))[0]]; out["zebras"] = [pc.rings(rect(ZEBRA[0], -HALF, ZEBRA[1], HALF))[0]]; out["stops"] = [list(POST)]; out["drives"] = []
    out["fronts"] = [[[round(float(a), 2) for a in s], [float(a) for a in d], float(l)] for s, d, l in HOUSES]
    # for this place: how the zebra runs, the bus bay and where the drivers come from
    out["shops"] = {"bars": [pc.rings(rect(ZEBRA[0], y, ZEBRA[1], y + .5))[0] for y in np.arange(-2.75, 2.5, 1.)], "busbay": pc.rings(BUSBAY)[0], "post": list(POST)}
    return out
