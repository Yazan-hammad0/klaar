"""A quiet residential street in a 30 zone, with an equal junction (no signs, no paint: who comes from the right goes first).
Metres, x along the street (you drive along +x at y = -1.2), y to the left. Road of clinkers to 2.6, parking bays or a grass verge
to 4.7, pavement to 7.3, front gardens to 10.8, houses of two floors with pitched tiled roofs. On your left there are pairs of
houses with a driveway beside each, between x = -30 and 20."""
import numpy as np, shapely.geometry as sg, shapely.ops as so
import city, drive, homes, street
import place_common as pc
from street import rect, sheet
from shapes import *

HALF, VERGE, WALK, FRONT = 2.6, 4.7, 7.3, 10.8
SIDE, SHALF, SWALK, SFRONT = 36., 2.5, 5.1, 8.6          # the side street: its middle, half its road, its pavement, its fronts
EAVE, RISE, DEEP = 5.2, 4.4, 9.6
RIDGE, RUN = -DEEP / 2, DEEP / 2 + .35                  # how far back the ridge lies, and from the gutter to under it

LINES = [[-76., -1.2, 1., 0., 10., 20], [36., -50., 0., 1., 10., 11]]
REF = [-50., -1.2]
ROUTE = np.vstack([np.column_stack([np.linspace(-90, 120, 60), np.full(60, -1.2)]), np.column_stack([np.full(24, 37.2), np.linspace(-50, 50, 24)])])
GLOW = []

# more materials of the bricks, clinkers and grass we have: (surface, colour). The names are wall6 to wall9
ROOF_DARK, ROOF_RED, PARK, HEDGE = "wall6", "wall7", "wall8", "wall9"
NIGHT = {HEDGE: (.34, .42, .72)}                      # under the warm lamps the green of the others turns lime: here it is darker and bluer at night
homes.WALLS += [("brick2", (.62, .66, .72)), ("brick", (1.15, .80, .60)), ("clinkers", (.50, .62, .82)), ("grass", (.66, .84, .74))]
# how far one picture of a surface reaches, in metres, along and across (the baker divides walls by 2.2 and 2)
REPEAT = {ROOF_DARK: (3., 9.), ROOF_RED: (3., 9.), PARK: (1.6, 1.6), HEDGE: (1.1, 1.1)}


def uv_of(mat, m):
    """Metres on the surface to the numbers the baker wants."""
    a, b = REPEAT[mat]; return np.column_stack([m[:, 0] * 2.2 / a, m[:, 1] * 2. / b])


def quad(Q, mat, pts, uv=None, way=None):
    """Any four corners (a triangle gives its last corner twice)."""
    v = np.array(pts, float); n = np.cross(v[1] - v[0], v[2] - v[0]); n = n / max(np.linalg.norm(n), 1e-9)
    if way is not None and n @ way < 0: n = -n
    if uv is None: uv = np.column_stack([np.hypot(*(v[:, :2] - v[0, :2]).T), v[:, 2]])
    uv = np.array(uv, float); Q.d.setdefault(mat, []).append((v, np.tile(n, (4, 1)), uv_of(mat, uv) if mat in REPEAT else uv))


# ---------- the houses ----------
def low(F, r, u, W, near, brick, style, door_left):
    """One house in a row, two floors, from u to u + W of the front F. -> where the path to its door is."""
    G = homes.Front(F.Q, F.p(u, 0, 0), F.a); dw = 1.0; du = .42 if door_left else W - .42 - dw; a, b = (du + dw + .45, W - .45) if door_left else (.45, du - .45)
    low_w = (a + .1, .78, b - .1, 2.25); up = [(.55, 3.55, .55 + 1.75, 4.8), (W - .55 - 1.75, 3.55, W - .55, 4.8)] if style != 1 else [(.6, 3.5, W - .6, 4.85)]
    if near:
        G.wall(brick, W, 0, 2.75, [(du, 0, du + dw, 2.55), low_w]); G.wall(brick, W, 2.75, EAVE, up)
    else: G.flat(brick, 0, 0, W, EAVE)
    homes.door(G, r, near, du, dw, 2.55, brick); homes.window(G, r, near, *low_w, (1, 2, 0, 2)[style], wall=brick)
    for q in up: homes.window(G, r, near, *q, (2, 1, 0, 3)[style], wall=brick)
    for u0, z0, u1, z1 in [low_w, *up]:                                    # a broad white frame round each window
        for x0, y0, x1, y1 in ((u0 - .09, z0, u0, z1), (u1, z0, u1 + .09, z1), (u0 - .09, z1, u1 + .09, z1 + .09)): G.flat(homes.WHITE, x0, y0, x1, y1, .018)
    if near:
        G.flat("plinth", 0, 0, du, .3, .022); G.flat("plinth", du + dw, 0, W, .3, .022)
        if r.random() < .6: G.slab(homes.WHITE, du - .15, 2.6, du + dw + .15, 2.72, 0, .55)
        if style % 2: G.slab("stone", a + .02, 2.27, b - .02, 2.45, 0, .04, "b")
        if r.random() < .5: G.slab("lead", W - .11, .2, W - .04, EAVE - .1, 0, .08, "tb")
    return u + du + dw / 2


def dormer(F, c, w, near, r):
    """A small window that stands up out of the front of the roof."""
    front = -.95; z0 = EAVE + RISE * (.35 - front) / RUN - .05; top = z0 + 1.1; back = .35 - (top - EAVE) * RUN / RISE; a, b = c - w / 2, c + w / 2
    F.flat(homes.WHITE, a, z0, b, top, front)
    q = r.random(); home = "late%d" % r.integers(0, 3) if q < .4 else "glass"
    for i in range(2): F.flat(home, a + .1 + i * (w - .12) / 2, z0 + .14, a + .02 + (i + 1) * (w - .12) / 2, top - .1, front + .025)
    for u in (a, b): quad(F.Q, "lead", [F.p(u, z0, front), F.p(u, top, front), F.p(u, top, back), F.p(u, top, back)])
    F.slab("lead", a - .12, top, b + .12, top + .1, back - .1, front + .14)


def block(Q, o, along, widths, seed, brick, roof, style, near=True, doors=None, ends=(True, True)):
    """Houses joined under one roof. o: the left foot of the fronts seen from the street. -> [(from u, width, the path's u)]"""
    r = np.random.default_rng(seed); F = homes.Front(Q, (*o, .1), along); L = float(sum(widths)); u = 0.; out = []
    for i, w in enumerate(widths):
        left = doors[i] if doors else i % 2 == 0; out.append((u, w, low(F, r, u, w, near, brick, style, left)))
        if near and r.random() < .75: dormer(F, u + w * (.5 + (.08 if left else -.08)), min(w * .5, 2.5), near, r)
        elif near: quad(Q, "darkglass", [F.p(u + w * x, EAVE + RISE * t + .06, .35 - RUN * t) for x, t in ((.35, .42), (.65, .42), (.65, .62), (.35, .62))])
        u += w
    # the roof: two whole planes over all the houses
    a, b, top = -.14, L + .14, EAVE + RISE; sl = float(np.hypot(RUN, RISE))
    for d0, d1 in ((.35, RIDGE), (-DEEP - .35, RIDGE)): quad(Q, roof, [F.p(a, EAVE, d0), F.p(b, EAVE, d0), F.p(b, top, d1), F.p(a, top, d1)], [(0, 0), (b - a, 0), (b - a, sl), (0, sl)], way=np.array([0, 0, 1.]))
    F.slab("lead", a, top - .03, b, top + .08, RIDGE - .12, RIDGE + .12, "b")
    F.slab(homes.WHITE, -.06, EAVE - .18, L + .06, EAVE - .01, 0, .34)
    quad(Q, homes.WHITE, [F.p(0, EAVE - .18, -DEEP - .34), F.p(L, EAVE - .18, -DEEP - .34), F.p(L, EAVE, -DEEP - .34), F.p(0, EAVE, -DEEP - .34)])
    zf = EAVE + RISE * .35 / RUN                              # where the slope passes over the wall
    for u_ in (a, b):                                          # white boards along the gable
        for d0 in (.35, -DEEP - .35): quad(Q, homes.WHITE, [F.p(u_, EAVE - .14, d0), F.p(u_, EAVE, d0), F.p(u_, top, RIDGE), F.p(u_, top - .14, RIDGE)])
    for side, u_ in enumerate((0., L)):
        if not ends[side]: continue
        quad(Q, brick, [F.p(u_, EAVE, 0), F.p(u_, zf, 0), F.p(u_, top - .02, RIDGE), F.p(u_, top - .02, RIDGE)], way=F.a * (1 if side else -1))
        quad(Q, brick, [F.p(u_, EAVE, 0), F.p(u_, top - .02, RIDGE), F.p(u_, zf, -DEEP), F.p(u_, EAVE, -DEEP)], way=F.a * (1 if side else -1))
        G = homes.Front(Q, F.p(0, 0, -DEEP), F.n) if not side else homes.Front(Q, F.p(L, 0, 0), -F.n); G.flat(brick, 0, 0, DEEP, EAVE)
        if near:
            for q in ((1.4, 3.4, 2.5, 4.65), (DEEP - 2.7, 3.4, DEEP - 1.6, 4.65), (DEEP / 2 - .5, 6.2, DEEP / 2 + .5, 7.2)): homes.window(G, r, False, *q, 3, wall=None)
            homes.window(G, r, False, DEEP - 3., .9, DEEP - 1.4, 2.2, 2, wall=None)
    quad(Q, brick, [F.p(L, 0, -DEEP), F.p(0, 0, -DEEP), F.p(0, EAVE, -DEEP), F.p(L, EAVE, -DEEP)], way=-F.n)
    u = 0.
    for i, w in enumerate(widths[:-1] if len(widths) > 1 else widths):     # chimneys on the ridge
        u += w; c = u if len(widths) > 1 else w * .8
        F.slab(brick, c - .32, top - .45, c + .32, top + .7, RIDGE - .28, RIDGE + .28, "b"); F.slab("stone", c - .38, top + .7, c + .38, top + .8, RIDGE - .34, RIDGE + .34, "b")
        for s in (-.16, .16): F.slab("tile0", c + s - .09, top + .8, c + s + .09, top + 1.08, RIDGE - .1, RIDGE + .1, "b")
    return out


# ---------- where the houses stand ----------
W0 = 5.1
def _rows():
    """(from x, to x, side, near, brick, roof, style): rows along the street, then those along the side street."""
    B = []
    def row(o, along, n, seed, brick, roof, style, near=True, garden=True, w=W0, doors=None, kind="row", ends=(True, True)):
        B.append(dict(o=o, a=along, w=[w] * n, seed=seed, brick="wall%d" % brick, roof=roof, style=style, near=near, garden=garden, doors=doors, kind=kind, ends=ends))
    L = lambda x0, n, *a, **k: row((x0, FRONT), (1., 0.), n, *a, **k)                               # on your left
    R = lambda x0, n, *a, **k: row((x0 + n * k.get("w", W0), -FRONT), (-1., 0.), n, *a, **k)       # on your right
    L(-102., 5, 1, 2, ROOF_RED, 0, near=False); L(-72., 5, 2, 0, ROOF_DARK, 2); L(-43.6, 2, 3, 3, ROOF_RED, 1)
    for i, x in enumerate((-28., -10.8, 6.4)): L(x, 2, 10 + i, (0, 4, 2)[i], (ROOF_DARK, ROOF_RED, ROOF_DARK)[i], (2, 0, 3)[i], w=5.6, doors=(True, False), kind="pair")
    L(59., 5, 4, 4, ROOF_DARK, 0); L(88.4, 4, 5, 0, ROOF_RED, 2, near=False); L(112.4, 4, 6, 3, ROOF_DARK, 1, near=False, garden=False)
    R(-102., 5, 21, 3, ROOF_DARK, 3, near=False); R(-72., 5, 22, 4, ROOF_RED, 1); R(-42.6, 5, 23, 0, ROOF_DARK, 0); R(-13.2, 3, 24, 2, ROOF_RED, 2); R(5.4, 4, 25, 3, ROOF_DARK, 1)
    R(45., 5, 26, 2, ROOF_RED, 0); R(74.6, 4, 27, 4, ROOF_DARK, 2, near=False); R(98.6, 5, 28, 0, ROOF_RED, 3, near=False, garden=False)
    for i, sx in enumerate((-1, 1)):
        for j, sy in enumerate((-1, 1)):                                                            # along the side street, facing it
            y0, y1 = sorted((sy * 22., sy * (22 + 5 * W0))); row((SIDE + sx * SFRONT, y0 if sx < 0 else y1), (0., 1. if sx < 0 else -1.), 5, 40 + 2 * i + j, (2, 0, 3, 4)[2 * i + j], (ROOF_RED, ROOF_DARK)[(i + j) % 2], (i + 2 * j) % 4)
    for x0 in (-100., -68., -34., 0., 56., 88., 120.):                                              # the next street, seen over and between the roofs
        k = int(x0 + 100) // 30; row((x0, 33.), (1., 0.), 5, 60 + k, (0, 2, 3, 4)[k % 4], (ROOF_DARK, ROOF_RED)[k % 2], k % 4, near=False, garden=False) if not 8 < x0 + 13.5 < 64 else None
        row((x0 + 27., -33.), (-1., 0.), 5, 80 + k, (3, 4, 0, 2)[k % 4], (ROOF_RED, ROOF_DARK)[k % 2], k % 4, near=False, garden=False) if not 8 < x0 + 13.5 < 64 else None
    for i, x0 in enumerate((-90., -56., -22., 54., 88.)):
        row((x0, 56.), (1., 0.), 5, 100 + i, (4, 0, 2, 3, 0)[i], (ROOF_RED, ROOF_DARK)[i % 2], i % 4, near=False, garden=False); row((x0 + 27., -56.), (-1., 0.), 5, 110 + i, (0, 2, 3, 4, 2)[i], (ROOF_DARK, ROOF_RED)[i % 2], (i + 1) % 4, near=False, garden=False)
    row((133., 27.), (0., -1.), 10, 90, 2, ROOF_DARK, 0, near=False, garden=False); row((-116., -27.), (0., 1.), 10, 91, 0, ROOF_RED, 2, near=False, garden=False)
    row((SIDE - 13.5, 63.), (1., 0.), 5, 92, 4, ROOF_RED, 1, near=False, garden=False); row((SIDE + 13.5, -63.), (-1., 0.), 5, 93, 3, ROOF_DARK, 0, near=False, garden=False)
    return B


ROWS = _rows()


def footprint(b):
    o, a = np.array(b["o"]), np.array(b["a"]); n = np.array([a[1], -a[0]]); L = sum(b["w"])
    return sg.Polygon([o, o + a * L, o + a * L - n * DEEP, o - n * DEEP])


# ---------- the ground ----------
BAYS_AT = [(-40., -24., -1), (-20., -4., -1), (0., 14., -1), (18., 25., -1), (-60., -44., 1), (48., 62., 1), (66., 82., 1), (86., 100., 1)]
DRIVES_AT = [x for p in (-28., -10.8, 6.4) for x in (p - 3., p + 11.2)]           # the left edge of each driveway, 3 m wide
PARKED = (-31., .2)                                                                 # driveways with a car on them


def bay(a, b, s): return rect(*((a, HALF, b, VERGE) if s > 0 else (a, -VERGE, b, -HALF)))


BAYS = [[[round(float(x), 2), round(float(y), 2)] for x, y in bay(*b).exterior.coords[:-1]] for b in BAYS_AT]
_G = {}


def G():
    if _G: return _G
    road = so.unary_union([rect(-115.5, -HALF, 132.5, HALF), rect(SIDE - SHALF, -62.5, SIDE + SHALF, 62.5)]).buffer(3, quad_segs=6).buffer(-3, quad_segs=6)
    strips = [rect(x0, s * HALF if s > 0 else -VERGE, x1, VERGE if s > 0 else -HALF) for x0, x1 in ((-115.5, SIDE - 8), (SIDE + 8, 132.5)) for s in (-1, 1)]
    inner = so.unary_union([road, *strips]).buffer(2, quad_segs=6).buffer(-2, quad_segs=6)
    outer = so.unary_union([rect(-115.5, -WALK, 132.5, WALK), rect(SIDE - SWALK, -62.5, SIDE + SWALK, 62.5)]).buffer(1, quad_segs=5).buffer(-1, quad_segs=5)
    access = so.unary_union([rect(x, HALF, x + 3, WALK) for x in DRIVES_AT]); walk = outer.difference(inner).union(access.difference(rect(-130, -HALF, 160, HALF + .55))); pads = so.unary_union([rect(x, WALK, x + 3, 15.6) for x in DRIVES_AT])
    bays = so.unary_union([bay(*b) for b in BAYS_AT])
    _G.update(road=road, inner=inner, walk=walk, access=access, pads=pads, bays=bays, verge=inner.difference(so.unary_union([road, bays, access])))
    return _G


def gardens():
    """What grows and stands in the front gardens: (paths by material, hedges, walls, shrubs, planters, bikes)."""
    paths, hedges, walls, shrubs, boxes, bikes = {"tiles": [], "clinkers": []}, [], [], [], [], []
    for b in ROWS:
        if not b["garden"]: continue
        r = np.random.default_rng(500 + b["seed"]); o, a = np.array(b["o"]), np.array(b["a"]); n = np.array([a[1], -a[0]]); side = abs(a[0]) < .5
        D = SFRONT - SWALK if side else FRONT - WALK; P = lambda u, d: o + a * u + n * d; u = 0.
        L = sum(b["w"]); kind = ("hedge", "hedge", "wall", "hedge")[b["seed"] % 4]
        for i, w in enumerate(b["w"]):
            left = b["doors"][i] if b["doors"] else i % 2 == 0; door = u + (.92 if left else w - .92); front = r.choice(["hedge", "wall", "none", kind, kind])
            mat = "tiles" if r.random() < .65 else "clinkers"; paths[mat].append(sg.LineString([P(door, 0), P(door, D)]).buffer(.55, cap_style=2))
            paved = r.random() < .16
            x0, x1 = (door + .8, u + w - .12) if left else (u + .12, door - .8)
            if paved: paths["tiles"].append(sg.Polygon([P(x0, .5), P(x1, .5), P(x1, D - .5), P(x0, D - .5)]))
            if front == "hedge": hedges.append((P(x0, D - .28), P(x1, D - .28), r.uniform(.6, .95), .42, int(r.integers(1e6))))
            elif front == "wall": walls.append((P(x0, D - .16), P(x1, D - .16), r.uniform(.42, .55), b["brick"]))
            if r.random() < .45: hedges.append((P(u + w, .12), P(u + w, D - .7), r.uniform(.5, .8), .34, int(r.integers(1e6)))) if i < len(b["w"]) - 1 else None
            for k in range(int(r.integers(1, 4))):                                     # shrubs under the window and in the corners
                s = r.uniform(.22, .42); q = P(r.uniform(x0 + s, max(x0 + s + .01, x1 - s)), r.uniform(s + .05, .75) if k < 2 else r.uniform(1., D - .9)); shrubs.append((q, s, s * r.uniform(1., 1.7), int(r.integers(1e6))))
            if r.random() < .4: boxes.append((P(door + (.85 if left else -.85), .3), float(np.arctan2(n[0], n[1])), int(r.integers(1e6))))
            if r.random() < .2: bikes.append((P((x0 + x1) / 2, 1.5 if paved else 1.25), float(np.arctan2(a[0], a[1])) + r.uniform(-.06, .06)))
            u += w
    # the green corner and the sides of the driveways
    for x in DRIVES_AT:
        for e in (x - .1, x + 3.1):
            if not any(abs(e - q) < .5 or abs(e - q - 3) < .5 for q in DRIVES_AT if q != x): hedges.append((np.array([e, WALK + .5]), np.array([e, FRONT - .3]), .42, .28, int(abs(e) * 100)))
    hedges += [(np.array([43., 20.]), np.array([57.6, 20.]), 1.05, .6, 7), (np.array([57.6, 10.6]), np.array([57.6, 19.6]), 1.0, .5, 8)]
    r = np.random.default_rng(77); shrubs += [(np.array([x, y]), s, s * 1.3, int(r.integers(1e6))) for x, y, s in ((44, 18.6, .55), (45.2, 19, .4), (55.6, 18.4, .65), (56.4, 17.2, .45), (43.6, 11, .35))]
    return paths, hedges, walls, shrubs, boxes, bikes


def hedge(Q, p0, p1, h, w, seed):
    """A clipped hedge: a soft shape that is not quite straight, with loose leaves so the edge is not like plastic."""
    r = np.random.default_rng(seed); d = p1 - p0; L = float(np.linalg.norm(d))
    if L < .3: return
    a = d / L; s = np.array([-a[1], a[0]]); n = max(2, int(L / .45) + 1)
    prof = np.array([(-.46, 0), (-.54, .55), (-.34, .96), (.34, .96), (.54, .55), (.46, 0)]) * [w, h]
    at = np.linspace(0, L, n); rows = []
    for t in at:
        q = prof * r.uniform(.86, 1.12, (6, 1)); q[:, 1] *= r.uniform(.94, 1.05); q[[0, 5], 1] = 0
        rows.append([np.append(p0 + a * (t + r.uniform(-.04, .04)) + s * x, .1 + z) for x, z in q])
    for i in range(n - 1):
        for j in range(5): quad(Q, HEDGE, [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]], [(at[i], j * .3), (at[i + 1], j * .3), (at[i + 1], j * .3 + .3), (at[i], j * .3 + .3)], way=np.append(s * (j - 2), 1))
    for i, e in ((0, -a), (n - 1, a)):
        for j in (0, 2): quad(Q, HEDGE, [rows[i][0 if not j else 2], rows[i][1 if not j else 3], rows[i][2 if not j else 4], rows[i][5 if j else 3]], way=np.append(e, 0))
        quad(Q, HEDGE, [rows[i][0], rows[i][3], rows[i][4], rows[i][5]], way=np.append(e, 0))
    k = int(L * 30); t = r.uniform(0, L, k); j = r.integers(1, 5, k); f = r.uniform(0, 1, k)[:, None]
    P = np.array([p0 + a * q for q in t]); pr = prof[j] * (1 - f) + prof[np.minimum(j + 1, 4)] * f
    c = np.column_stack([P + s * pr[:, :1] * 1.04, .1 + pr[:, 1] + r.uniform(-.01, .06, k)]); leaves(Q, c, r, .055)


def leaves(Q, c, r, size):
    for p in c:
        u = r.normal(0, 1, 3); u /= np.linalg.norm(u); v = np.cross(u, r.normal(0, 1, 3)); v /= np.linalg.norm(v); s = size * r.uniform(.7, 1.3); m = r.uniform(0, 3, 2)
        quad(Q, HEDGE, [p - u * s, p + v * s * .6, p + u * s, p - v * s * .6], [m, m + .05, m + .1, m + .05], way=np.array([0, 0, 1.]))


def shrub(Q, at, s, h, seed):
    r = np.random.default_rng(seed); k = 8; ang = np.linspace(0, 2 * np.pi, k, endpoint=False); levels = ((0, .72), (.3, 1.), (.62, .9), (.88, .58), (1.02, .06))
    R = [[np.array([at[0] + np.cos(t) * s * q * j, at[1] + np.sin(t) * s * q * j, .1 + h * z]) for t, j in zip(ang, r.uniform(.78, 1.18, k))] for z, q in levels]
    for i in range(4):
        for j in range(k):
            a, b, c, d = R[i][j], R[i][(j + 1) % k], R[i + 1][(j + 1) % k], R[i + 1][j]
            quad(Q, HEDGE, [a, b, c, d], [(j * .3, i * .3), (j * .3 + .3, i * .3), (j * .3 + .3, i * .3 + .3), (j * .3, i * .3 + .3)], way=(a + c) / 2 - [at[0], at[1], .1 + h * .35])
    n = int(40 * s / .3); t = r.uniform(0, 6.28, n); z = r.uniform(.15, 1., n); q = np.interp(z, *zip(*levels)) * s * 1.05
    leaves(Q, np.column_stack([at[0] + np.cos(t) * q, at[1] + np.sin(t) * q, .1 + h * z]), r, .05)


def flat_piece(out, i, mat, p, z, edge=0.):
    """A flat piece in one of the new materials."""
    if p.is_empty: return
    v, n, t, u = sheet(p, z, 1., edge); out.put("g%d" % i, (v, n, t, uv_of(mat, u)), mat)


def ground(out):
    g = G(); road, inner, walk, access, pads, bays, verge = (g[k] for k in ("road", "inner", "walk", "access", "pads", "bays", "verge"))
    paths = gardens()[0]; drv = pads.difference(walk.union(access))       # the brick of a driveway starts behind the pavement
    tiles = so.unary_union(paths["tiles"]).difference(so.unary_union([walk, inner, drv])); brickp = so.unary_union(paths["clinkers"]).difference(so.unary_union([walk, inner, drv, tiles]))
    green = sg.Polygon([(42.5, 13), (49, 13), (51, 15), (58, 15), (58, 16), (50.6, 16), (48.6, 14), (42.5, 14)])   # a path past the bench
    lawn = rect(-150, -100, 175, 100).difference(so.unary_union([inner, walk, pads, tiles, brickp, green]))
    edge = walk.intersection(inner.buffer(.15, quad_segs=4)).difference(access); vk = verge.intersection(road.buffer(.11, quad_segs=4))
    lines = so.unary_union([rect(a, s * HALF - .06, b, s * HALF + .06) for a, b, s in BAYS_AT] + [rect(x - .06, min(s * HALF, s * VERGE), x + .06, max(s * HALF, s * VERGE)) for a, b, s in BAYS_AT for x in np.linspace(a, b, int(round((b - a) / 5.3)) + 1)])
    pc.flats(out, [("clinkers", road, 0, 0), ("kerb", vk, .12, .13), ("kerb", edge, .12, .13), ("tiles", walk.difference(edge), .118, 0),
                   ("kerb", lines, .008, 0), ("tiles", so.unary_union([tiles, green]), .117, 0), ("clinkers", brickp, .116, 0)])
    flat_piece(out, 803, HEDGE, verge.difference(vk), .105); flat_piece(out, 804, HEDGE, lawn, .108)      # the lawns: a calmer green than the drive's
    flat_piece(out, 800, PARK, bays.difference(lines), .004); flat_piece(out, 801, PARK, drv, .119)
    for x in DRIVES_AT:                                                              # the lowered kerb: up from the road
        v = np.array([(x, HALF, .012), (x + 3, HALF, .012), (x + 3, HALF + .55, .119), (x, HALF + .55, .119)]); n = np.cross(v[1] - v[0], v[2] - v[0]); n /= np.linalg.norm(n)
        out.put("g802", (v, np.tile(n, (4, 1)), np.array([[0, 1, 2], [0, 2, 3]])), "kerb")


# ---------- signs ----------
def signs():
    """The zone boards, one at every way in, on the right of who comes in: (code, x, y, the way it looks)."""
    return [("A1", -66., -3.3, 3 * np.pi / 2), ("A1", 112., 3.3, np.pi / 2), ("A1", SIDE - 2.95, 46., 0.), ("A1", SIDE + 2.95, -46., np.pi)]


HOUSES = []
def town(Q):
    for b in ROWS: block(Q, b["o"], b["a"], b["w"], b["seed"], b["brick"], b["roof"], b["style"], b["near"], b["doors"], b["ends"])
    paths, hedges, walls, shrubs, boxes, bikes = gardens()
    for h in hedges: hedge(Q, *h)
    for s in shrubs: shrub(Q, *s)
    for p0, p1, h, brick in walls:
        d = p1 - p0; L = float(np.linalg.norm(d))
        if L < .3: continue
        F = homes.Front(Q, (*p0, .1), d / L); F.slab(brick, 0, 0, L, h, -.11, .11); F.slab("stone", -.02, h, L + .02, h + .07, -.14, .14)


# ---------- trees, lamps, and what stands there once ----------
TREES = [(x, y, k, i % 2, i * 1.9) for i, (x, y, k) in enumerate((
    (-92, -3.65, .6), (-80, -3.65, .58), (-55, -3.65, .62), (-46, -3.65, .56), (-22, -3.65, .58), (-2, -3.65, .63), (50, -3.65, .6), (63, -3.65, .57), (76, -3.65, .62), (90, -3.65, .55), (106, -3.65, .6),
    (-94, 3.65, .57), (-81, 3.65, .62), (-68, 3.65, .55), (-38, 3.65, .6), (-21.5, 3.65, .56), (-5, 3.65, .6), (11.5, 3.65, .55), (25, 3.65, .62), (64, 3.65, .56), (84, 3.65, .6), (104, 3.65, .58), (117, 3.65, .6),
    (45.5, 16.5, .65), (55, 11.5, .55),
    (-50, 26, .7), (-4, 27, .65), (17, 25, .7), (-30, -26, .68), (6, -27, .72), (62, 27, .65), (80, -26, .7),
    (-70, 44, .8), (-25, 45, .75), (5, 43, .8), (70, 45, .75), (100, 44, .8), (-60, -44, .75), (-10, -45, .8), (20, -43, .75), (65, -45, .8), (95, -44, .75)))]
LAMPS = [(x, -4.9, -np.pi / 2) for x in (-74, -50, -10, 22, 56, 88)] + [(x, 4.9, np.pi / 2) for x in (-58, -25, 9, 68, 98)] + [(SIDE + 2.75, y, 0.) for y in (-22, 30)] + [(SIDE - 2.75, y, np.pi) for y in (22, -34)]


def items(mood, web=False):
    """[(name, mesh, material)] of everything that stands still and stands there once."""
    out = pc.Out(); ground(out); pc.houses(out, town, web, GLOW)
    for code, x, y, f in signs():
        for k, m in street.zone_sign((x, y), f).items(): out.put("sign", m, k)
    pc.lamps(out, LAMPS); pc.trees(out, TREES, web)
    out.each("bench", homes.bench(), (50., 14.6)); out.each("bin", homes.bin_(), (52.2, 14.5))
    for p, t, seed in gardens()[4]: out.each("box", homes.planter(seed), p, t)
    for x, y in ((31., 24.), (41., -28.)): out.each("bin", homes.container(), (x, y))
    return out


def cells(mid):
    """The street in pieces of 30 metres, and the two ends of the side street."""
    q = np.clip((mid[:, 0] + 100) // 30, 0, 7).astype(int)
    return np.where((np.abs(mid[:, 0] - SIDE) < 18) & (np.abs(mid[:, 1]) > 20), 8 + (mid[:, 1] > 0), q)


def props():
    """Things that stand there many times, and where people walk: the same shape as drive.props()."""
    r = np.random.default_rng(31); q = np.pi / 2; out = {"tree0": [], "tree1": [], "car": [], "van": [], "pbike": [], "stands": []}; look, who = drive.look, drive.COATS["who"]; paint = drive.COATS["car"]
    for x, y, k, s, t in TREES: out["tree%d" % s].append([x, y, .1, t % 6.283, k, k, None])
    def car(x, y, z, turn): out["car"].append([x + r.uniform(-.08, .08), y, z, turn + r.uniform(-.012, .012), r.uniform(.9, 1.02), r.uniform(.97, 1.08), paint[r.integers(0, 8)]])
    for x, s in ((-37.2, -1), (-31.6, -1), (-16.5, -1), (-11, -1), (6.8, -1), (21.5, -1), (-55, 1), (-49.2, 1), (52, 1), (73, 1), (90, 1), (96, 1)): car(x, s * 3.66, .004, q if s < 0 else 3 * q)
    for x in PARKED: car(x + 1.5, 10.9, .12, 0. if x < 0 else np.pi)
    for p, t in gardens()[5]: out["pbike"].append([p[0], p[1], .11, t, 1, 1, ["#24433F", "#2B2E31", "#5C1F1C", "#26405E"][r.integers(0, 4)]])
    # two neighbours talking by a hedge
    out["stands"] = [[-7.4, 6.1, .12, q, 1.03, 1.0, who[1], look(3, 3, 1), drive.HAT], [-6.35, 6.15, .12, 3 * q, .97, .96, who[6], look(1, 2, 0), drive.LONG]]
    walks = []
    def walk(p0, p1, speed, start, coat, high, lk, extra, build, aside=0, kind=0): walks.append([*p0, *p1, speed, start, who[coat], high, lk, extra, build, aside, kind])
    walk((-26, -5.9), (24, -5.9), .8, 22, 2, 1.02, look(4, 1, 0), drive.BEARD, 1.0, 0, 2)                  # a neighbour with a dog
    walk((-24, 5.6), (26, 5.6), .8, 8, 5, .96, look(3, 1, 0), drive.LONG, .96, -.32); walk((-24, 5.6), (26, 5.6), .8, 8, 3, .66, look(3, 1, 4), drive.CHILD | drive.PACK, .74, .34)
    walk((46, -5.7), (96, -5.7), .55, 4, 7, .92, look(1, 4, 2), drive.OLD | drive.SKIRT | drive.HOLD, 1.06, 0, 1)   # with a walker
    walk((39.5, 9), (39.5, 50), 1.25, 3, 0, 1.04, look(2, 0, 3), drive.PACK, .98); walk((-44, -5.6), (-80, -5.6), 1.15, 6, 4, .98, look(5, 0, 1), drive.BUN, 1.0)
    out["walks"] = walks; return out


def check():
    """What tests/places.py measures against. Not part of the pack."""
    g = G(); _, hedges, walls, shrubs, _, _ = gardens()
    out = {k: pc.rings(g[k]) for k in ("road", "walk", "verge")}
    out["signs"] = [(c, float(x), float(y), float(f)) for c, x, y, f in signs()]; out["teeth"] = []
    out["bays"] = BAYS + [pc.rings(rect(x, WALK, x + 3, 15.6))[0][:-1] for x in DRIVES_AT]
    out["drives"] = [pc.rings(rect(x, 0, x + 3, WALK))[0] for x in DRIVES_AT]
    out["junctions"] = [pc.rings(rect(SIDE - SHALF - 3, -HALF - 3, SIDE + SHALF + 3, HALF + 3))[0]]; out["zebras"] = []; out["stops"] = []
    solids = [footprint(b) for b in ROWS]
    solids += [sg.LineString([p0, p1]).buffer(w * .6, cap_style=2) for p0, p1, h, w, s in hedges] + [sg.LineString([p0, p1]).buffer(.14, cap_style=2) for p0, p1, h, m in walls] + [sg.Point(*p).buffer(s * 1.15, quad_segs=3) for p, s, h, seed in shrubs]
    out["solids"] = [pc.rings(s)[0] for s in solids if not s.is_empty]
    return out
