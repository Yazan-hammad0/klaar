"""The test drive: one route with three decisions through an ordinary neighbourhood of our own.
`items(mood, web)` gives every fixed thing on the route, `props()` the things that stand there more than once (trees, parked cars, bikes) and where people walk.
Route: along the avenue (+y), right into a street with cycle lanes (+x), over a crossing with trams. Metres."""
import json, numpy as np, shapely.geometry as sg, shapely.ops as so
import city, homes, street
from street import sheet, rect, rounded, give_way, litter
from shapes import *

S, XC, XE = 4.4, 112., 262.                      # half the street with cycle lanes; where the tram street crosses; the far end
BAY, FRONT = 6.5, 9.1                            # parking bays from S to here; the fronts of the houses
SIGN = 17.                                       # the zone signs: 30 from here
J = {"main": 3.2, "side": S, "verge": [3.2, 5.0], "cyclePath": [5.0, 7.2], "walk": [7.2, 9.4], "tram": {"tracks": [-5.6, -8.8]}}
ROUTE = np.vstack([np.column_stack([np.full(40, 1.6), np.linspace(-150, -3, 40)]), np.column_stack([np.linspace(4, 175, 40), np.full(40, -1.45)])])
# parking bays (from, to, side): never within 5 m of a junction (RVV 1990 article 24), and none where the second question is asked
BAYS = [(31, 51.4, -1), (77, 98, -1), (31, 51.4, 1), (57.5, 77.5, 1)] + [(a, a + 20.4, s) for a in (131, 155, 179, 203) for s in (1,)] + [(a, a + 20.4, -1) for a in (143, 167, 191)]


def bike_sign(x, y, turn, k=1.):
    """The painted bicycle that makes it a cycle lane. It faces the rider."""
    L = lambda *p: sg.LineString(p).buffer(.045, cap_style=2); ring = lambda c: sg.Point(c).buffer(.30, quad_segs=10).difference(sg.Point(c).buffer(.215, quad_segs=10))
    g = so.unary_union([ring((-.48, .30)), ring((.48, .30)), L((-.48, .30), (-.10, .30), (.28, .72), (-.25, .72), (-.48, .30)), L((-.10, .30), (-.30, .88)), L((-.42, .88), (-.16, .88)), L((.48, .30), (.22, .95), (.40, 1.0))])
    import shapely.affinity as af; return af.translate(af.rotate(af.scale(g, k * .95, k * 1.75, origin=(0, 0)), turn, origin=(0, 0)), x, y)


def ground():
    """Every flat piece, from exact outlines: (material, outline, height, side wall)."""
    m = J["main"]; v0, v1 = J["verge"]; c0, c1 = J["cyclePath"]; w0 = J["walk"][0]; c = 3.4; P = []; Z = XE + 8
    road = rect(-m, -205, v1, 200).union(rect(v0, -S, Z, S))
    near, far = rounded(rect(v0, -210, v1, -S - 1.9), .55), rounded(rect(v0, S + 1.6, v1, 210), .55); verge = near.union(far)
    b = lambda *q: rounded(rect(*q), 3.); quarter = [b(w0, -210, XC - c, -S), b(w0, S, XC - c, 210), b(XC + c, -130, Z, -S), b(XC + c, S, Z, 140)]
    quarter = [q.union(rect(w0, -210, w0 + 3, -S - 1.2)) if i == 0 else q.union(rect(w0, S + 1.2, w0 + 3, 210)) if i == 1 else q for i, q in enumerate(quarter)]
    bays = so.unary_union([sg.Polygon([(a, s * S), (a + 1.2, s * BAY), (e - 1.2, s * BAY), (e, s * S)]) for a, e, s in BAYS]); walk = so.unary_union(quarter).difference(bays).union(rect(Z, -60, Z + 12, 60))
    tram = rect(XC - c, -125, XC + c, 130).union(rect(XC - c - 3, -S, XC + c + 3, S)).union(rect(XC - 7, -S - 3, XC + 7, S + 3).difference(so.unary_union(quarter)))
    fill = road.union(rect(v0, -S - 5, w0 + 4, S + 5)).difference(walk).difference(tram)
    a0, a1, e0, e1 = 13.5, XC - c - 3.2, XC + c + 3.2, Z
    lane = [rect(a, s * 3.575 - .825, e, s * 3.575 + .825) for a, e in ((a0, a1), (e0, e1)) for s in (-1, 1)]
    P += [("asphalt", fill, 0, 0), ("redasphalt", rect(c0, -205, c1, 200), .006, 0), ("redasphalt", so.unary_union(lane), .005, 0), ("clinkers", tram, .001, 0), ("clinkers", bays, .004, 0), ("clinkers", rect(a0, -.3, a1, .3).union(rect(e0, -.3, e1, .3)), .006, 0)]
    pt = [rect(-.065, y, .065, y + 3) for y in np.arange(-200, 198, 6) if y + 3 < -6.4 or y > 6.4]
    pt += [rect(x - .12, y, x + .12, y + .5) for x in (c0 + .02, c1 - .02) for y in np.arange(-S + .2, S - .4, 1.)]                     # the cycle path goes on over the side street
    pt += [sg.Polygon([(7.85, z - .02), (8.55, z + .22), (7.85, z + .46)]) for z in np.arange(.22, S - .5, .55)]                       # shark teeth look at the driver who leaves the side street
    for a, e in ((a0, a1), (e0, e1)): pt += [rect(x, s * 2.75 - .06, min(x + 1, e), s * 2.75 + .06) for x in np.arange(a, e, 2.) for s in (-1, 1)]
    signs = [bike_sign(x - .9, -3.58, -90) for x in (21, 47, 78, 99, 126, 156, 186)] + [bike_sign(x + .9, 3.58, 90) for x in (24, 52, 83, 128, 158, 188)] + [bike_sign(6.1, y, 0) for y in (-150, -110, -72, -40, 14, 52)]
    paint = so.unary_union(pt + signs); P += [("paint", paint, .011, 0)]
    kerb = verge.difference(verge.buffer(-.13)).union(walk.difference(walk.buffer(-.16))); inner = walk.buffer(-.16); P += [("kerb", kerb, .12, .13), ("grass", verge.buffer(-.13), .105, 0), ("clinkers", inner.difference(walk.buffer(-.56)), .119, 0), ("tiles", walk.buffer(-.56), .118, 0)]
    xs = J["tram"]["tracks"]; a, e = min(xs) - 1.9, max(xs) + 1.85; rl = lambda x, w, y0, y1: [rect(x + k * .7175 - w, y0, x + k * .7175 + w, y1) for k in (-1, 1)]; slab = so.unary_union(sum((rl(x, .16, -205, 200) for x in xs), []))
    P += [("kerb", rect(-3.36, -205, -3.2, 200), .12, .13), ("tiles", rect(e, -205, -3.36, 200).union(rect(a - 3.2, -205, a, 200)), .118, 0), ("grass", rect(a, -205, e, 200).difference(slab), .10, 0), ("kerb", slab, .108, 0), ("rails", so.unary_union(sum((rl(x, .035, -205, 200) for x in xs), [])), .116, 0), ("quay", rect(a - 3.7, -205, a - 3.2, 200), .32, 3.)]
    P += [("railhead", so.unary_union(sum((rl(XC + x, .045, -125, 130) for x in (-1.65, 1.65)), [])), .008, 0), ("groove", so.unary_union(sum((rl(XC + x, .075, -125, 130) for x in (-1.65, 1.65)), [])), .004, 0)]
    P += [("quay", rect(-58.6, -205, -58.1, 200), .32, 3.), ("clinkers", rect(-66, -205, -58.6, 200), .118, 0), ("water", rect(-58.2, -205, a - 3.6, 200), -1.3, 0)]
    P += [("soil", so.unary_union([rect(x - .55, y - .55, x + .55, y + .55) for x, y, *_ in TREES if x > 6]), .128, 0)]
    free = paint.buffer(.12); lie = lambda area, n, z, k: P.append(("fallen%d" % k, (area.difference(free), n), z, "leaves"))
    lie(rect(2.2, -150, 3.1, 60), 420, 0, 0); lie(rect(5.05, -140, 7.1, 60), 260, .008, 1); lie(verge.buffer(-.2).intersection(rect(0, -150, 9, 60)), 420, .11, 2); lie(rect(14, -4.4, 200, -2.9).union(rect(14, 2.9, 200, 4.4)), 420, .008, 0); lie(bays, 300, .008, 1); lie(walk.buffer(-.3).intersection(rect(7, -8.8, 200, 20)), 520, .125, 1); lie(rect(14, -2.6, 200, 2.6), 90, .01, 2); lie(rect(.3, -150, 2.2, 60), 60, .003, 1)
    return P


# where the trees stand: x, y, size, which of the two shapes, turn
TREES = [(4.1, y, 1. + .05 * (i % 3), i % 2, i * 1.7) for i, y in enumerate((-190, -171, -152, -133, -114, -95, -76, -57, -38, 17, 36, 55, 74, 93, 112, 150))] + [(-12.3, y, .8, i % 2, i * 2.1) for i, y in enumerate((-180, -150, -120, -96, -36, -8, 18, 44, 70, 100, 140))]
TREES += [(x, s * 5.5, .84 + .05 * (i % 3), i % 2, i * 1.3 + 1) for i, (x, s) in enumerate(((29, 1), (54.4, -1), (54.6, 1), (74.8, -1), (80.2, 1), (127.5, -1), (128.6, 1), (140.8, -1), (153.2, 1), (165.2, -1), (177.2, 1), (189.2, -1), (201.2, 1), (215, -1), (226, 1)))] + [(91, 15.5, .95, 0, .4), (99, 19., .85, 1, 2.)] + [(-61, y, .7, i % 2, i * 1.1) for i, y in enumerate(range(-170, 200, 34))]
LAMPS = [(7.55, y, 0) for y in (-190, -162, -124, -86, -48, -14, 26, 64, 104)] + [(-3.75, y, np.pi) for y in (-176, -143, -105, -67, -29, 6, 45, 84)] + [(x, -6.95, -np.pi / 2) for x in (25, 52.6, 76.4, 101, 126, 152, 176, 204)] + [(x, 6.95, np.pi / 2) for x in (38, 66, 84, 137, 164, 190, 216)]


def town(Q):
    """The houses. A row is joined; where it ends the side has windows too."""
    row = homes.row; W, E, N, S_ = (0, -1), (0, 1), (-1, 0), (1, 0)                       # which way a front looks -> which way is right
    row(Q, (9.4, -FRONT), W, 150, 11, ends=(1, 0), shops=(0, 5), plain=8, lo=3, hi=5); row(Q, (9.4, -FRONT - 150), W, 46, 12, near=False)                # the avenue
    row(Q, (9.4, 78), W, 78 - FRONT, 13, ends=(0, 1), shops=(-1, 3), lo=3, hi=5, plain=3); row(Q, (9.4, 200), W, 122, 14, near=False, plain=6, lo=3, hi=6)
    row(Q, (XC - 7, -FRONT), N, XC - 7 - 19.4, 25, ends=(1, 0), shops=(0,), lo=3, hi=5, plaster=.22); row(Q, (19.4, FRONT), S_, 66.6, 22, ends=(0, 1), shops=(-1, 4), lo=3, hi=5, plaster=.2)      # the second street
    row(Q, (86, 24), S_, 19, 23, ends=(0, 1), shops=(1,), lo=3, hi=4)                                                                                   # the small square
    row(Q, (XC + 7, FRONT), S_, 76, 34, ends=(1, 0), shops=(0,), lo=3, hi=5, plain=4); row(Q, (XC + 83, FRONT), S_, XE - XC - 83, 25, near=False)
    row(Q, (XC + 83, -FRONT), N, 76, 26, ends=(0, 1), shops=(-1,), lo=3, hi=5); row(Q, (XE, -FRONT), N, XE - XC - 83, 27, near=False, plain=3)
    row(Q, (XE + 12, 46), W, 92, 28, near=False, lo=3, hi=5)
    row(Q, (XC - 7, 34), E, 60, 29, near=False); row(Q, (XC - 7, -80), E, 80 - 19.1, 30, near=False); row(Q, (XC + 7, 100), W, 100 - 19.1, 31, lo=3, hi=5); row(Q, (XC + 7, -19.1), W, 61, 32, near=False); row(Q, (XC - 24, 130), S_, 48, 33, near=False); row(Q, (XC + 24, -125), N, 48, 35, near=False)
    row(Q, (-66, -205), E, 405, 36, near=False, lo=3, hi=3, depth=8.); row(Q, (-16, 206), S_, 40, 37, near=False, lo=4, hi=5); row(Q, (30, -207), N, 60, 38, near=False)
    for x, y, a, b, H, w, i in ((-46, 272, 22, 22, 58, "white", 1), (312, 12, 20, 24, 46, "bronze", 2)): city.block(Q, x, y, x + a, y + b, H, 380 + i, bay=3.2, floor=3.3, win=(2.5, 2.0), sill=.6, wall=w, frame="frame", mull=0, lit=.1, faces="WSN", z0=.12)


GLOW = []
def items(mood, web=False):
    """[(name, mesh, material)] of everything that stands still and stands there once."""
    out = []; put = lambda n, m, mat=None: out.append((n, m, mat or n)); each = lambda n, d, at, turn=0.: [put(n, move(m[:3], (*at, .12), turn), k) for k, m in d.items()]
    for i, (mat, p, z, e) in enumerate(ground()):
        if e == "leaves": v, n, t = litter(p[0], z, p[1] * 2, 40 + i); s = np.random.default_rng(i).uniform(1.2, 2.2, len(v) // 4).repeat(4)[:, None]; c = v.reshape(-1, 4, 3).mean(1).repeat(4, 0); v = c + (v - c) * s; v[:, 2] = np.maximum(v[:, 2], z + .004); put("leaves", (v, n, t), mat); continue
        put("g%d" % i, sheet(p, z, {"asphalt": 4., "redasphalt": 4., "tiles": 2.4, "grass": 1.6, "clinkers": 1.6}.get(mat, 1.), e), mat)
    keep = city.facade; Q = city.Quads(); Q.glow = GLOW; GLOW.clear()
    if web: city.facade = lite
    try: town(Q)
    finally: city.facade = keep
    for k, m in Q.all().items(): put("town", m, k)
    for k, m in give_way((9.1, S + .6), np.radians(80)).items(): put("sign", m, k)
    for y in (-S - .55, S + .55):
        for k, m in street.zone_sign((SIGN, y), np.pi * 1.5).items(): put("sign", m, k)
    for x, y, t in LAMPS:
        for k, m in city.lamp().items(): put("lamp", move(thin(m, 60), (x, y, .12), t), k)
    for i, y in enumerate((-172, -146, -121, -99, -74, -52, -27, -4, 22, 47, 71, 100, 128)):
        for k, m in homes.boat(i).items(): put("boat", move(m[:3], ((-55.6, -24.5, -55.6)[i % 3], y, -1.3), .02 * (i % 3 - 1)), k)
    each("stop", homes.shelter(), (-12.9, -64)); each("stop", homes.stop_post(), (-11.3, -58))
    for y in range(-190, 190, 27): each("mast", homes.mast((-1.6, 1.6)), (-7.2, y))
    for y in (-100, -72, -44, -16, 15, 42, 70, 98): each("mast", homes.mast((-2.95, -6.25)), (XC + 4.6, y))
    wires = [homes.wire((x, y, 6.22), (x, y + 27, 6.22)) for x in (-5.6, -8.8) for y in range(-190, 190, 27)] + [homes.wire((XC + x, a, 6.22), (XC + x, b, 6.22)) for x in (-1.65, 1.65) for a, b in zip((-100, -72, -44, -16, 15, 42, 70), (-72, -44, -16, 15, 42, 70, 98))]; put("wire", join(wires))
    for i, (x, y, t) in enumerate(((7.75, -72, 0), (7.75, -33, 0), (7.75, 21, 0), (44, 7.1, 0), (62, -7.1, 0), (88.5, 11, 0), (124, 7.1, 0), (-11.4, -69, 0), (141, -7.1, 0))): each("bin", homes.bin_(), (x, y), t)
    for x, y in ((57.8, -7.2), (59.9, -7.2), (81.6, 7.0), (133.2, -7.6)): each("bin", homes.container(), (x, y))
    for i, (x, y, t) in enumerate([(9.05, y, np.pi / 2) for y in (-20, -27, -41, -66, -88, 14.5, 30, 44)] + [(x, s * 8.78, 0) for x, s in ((26, 1), (33, -1), (45, 1), (49, -1), (60, 1), (66, -1), (72, 1), (81, -1), (95, -1), (123, 1), (126, -1), (139, 1), (148, -1), (160, 1))] + [(89, 23.6, 0), (97, 23.6, 0), (94, 11.4, 0), (96, 11.4, 0)]): each("box", homes.planter(i), (x, y), t)
    for x, y, t in ((95, 13.2, 0), (88.6, 19, np.pi / 2), (69.5, -6.0, np.pi)): each("bench", homes.bench(), (x, y), t)
    for x, y, t in ((99.6, 22.4, .3), (102, 22.2, 1.2), (121.6, 7.9, .2), (124.4, 7.8, 1.), (102.5, -7.9, .4)): each("bench", homes.terrace(), (x, y), t)
    each("stand", homes.stand(4), (89.6, 13.6)); each("stand", homes.stand(4), (62.6, -5.6)); each("stand", homes.stand(4), (91.4, 8.0)); each("bin", homes.bin_(), (96.2, 7.6)); [each("box", homes.planter(40 + i), (98.4 + 1.9 * i, 8.6), 0) for i in range(3)]
    if not web:
        for x, y, k, s, t in TREES:
            for q, m in homes.tree(3 + s, True).items(): put("tree", move(m, (x, y, .1), -t, scale=k), "bark" if q == "bark" else "fallen0")
    return out


# what makes people differ: skin 0 to 5, hair (black, dark brown, brown, blond, grey, auburn), trousers (denim, black, grey, beige, olive, dark red), and extras as bits
def look(skin, hair, legs): return skin + 8 * hair + 64 * legs
SCARF, LONG, SKIRT, PACK, BEARD, HAT, BUN, CHILD, OLD, CARGO, HOLD = (1 << i for i in range(11))
COATS = {"car": ["#1D2B40", "#8A8D90", "#D9DAD7", "#17191B", "#5A1D1E", "#3E4A44", "#A9B0B5", "#2F4E6B"], "who": ["#2B3A55", "#7A3B2E", "#54584A", "#8C7A5B", "#1F2326", "#6B2F45", "#3F6B62", "#A8A294"]}
def props():
    """Things that stand there many times: {mesh: [[x, y, z, turn, length, height, colour]]}, turn clockwise from +y. And where people walk."""
    r = np.random.default_rng(8); out = {"tree0": [], "tree1": [], "car": [], "van": [], "pbike": [], "stands": []}; q = np.pi / 2
    for x, y, k, s, t in TREES: out["tree%d" % s].append([x, y, .1, t % 6.283, k, k, None])
    for b, (a, e, s) in enumerate(BAYS):
        n = 3; step = (e - a - 2.6) / n; empty = r.integers(0, n) if b in (1, 3, 5) else -1
        for i in range(n):
            if i == empty or b == 8 and i < 2: continue                 # two free places: there the drive ends
            v = (b * 3 + i) % 8 == 5; out["van" if v else "car"].append([a + 1.3 + (i + .5) * step + r.uniform(-.25, .25), s * (5.5 + r.uniform(-.04, .04)), .004, -s * q * 1. + r.uniform(-.012, .012), 1. if v else r.uniform(.88, 1.04), 1. if v else r.uniform(.97, 1.09), "#D9DAD7" if v else COATS["car"][r.integers(0, 8)]])
    for x, y, t in [(9.02, y, 0) for y in (-13.5, -14.2, -30, -47, -47.7, -79, -100, 12.6, 24, 36, 36.7)] + [(x, s * 8.72, q) for x, s in ((23, 1), (29, -1), (36.5, 1), (41, -1), (53, 1), (56, -1), (57.8, -1), (69, 1), (76, 1), (86.5, -1), (92, -1), (130, 1), (134, -1), (146, 1), (155, -1))] + [(89.2 + i * .8 + .12, 13.6, .05) for i in (0, 1, 3)] + [(62.2 + i * .8 + .1, -5.6, 3.1) for i in (0, 2, 3)] + [(91.0 + i * .8 + .1, 8.0, .04) for i in (0, 1, 3)]: out["pbike"].append([x, y, .12, t, 1, 1, ["#24433F", "#2B2E31", "#5C1F1C", "#26405E"][r.integers(0, 4)]])
    who = COATS["who"]
    # standing: x, y, z, turn, build, height (1 is 1.74 m), coat, look, extras. At the tram stop two talk, face to face
    out["stands"] = [[-12.0, -64.8, .12, 1.3, 1.02, 1.02, who[0], look(3, 0, 1), HAT], [-12.1, -62.5, .12, 0, .95, .95, who[5], look(1, 2, 0), LONG], [-12.1, -61.6, .12, np.pi, 1.08, 1.04, who[3], look(4, 0, 2), BEARD],
                     [-11.6, -59.3, .12, 1.6, 1.0, .93, who[6], look(2, 1, 1), SCARF | SKIRT], [99.5, 13.6, .12, 2.4, 1.05, 1.0, who[1], look(5, 0, 3), BUN], [100.2, 13.1, .12, 5.4, .97, .95, who[7], look(0, 3, 0), PACK]]
    # walking: from x, y to x, y, speed, start, coat, height, look, extras, build, how far right of the line, what they have with them (1 rollator, 2 dog)
    walks = [[8.3, -150, 8.3, -96, 1.3, 0, 0, 1.0, look(0, 2, 0), PACK, 1.0], [8.4, -94, 8.4, -30, 1.35, 8, 1, .95, look(4, 0, 1), SCARF | SKIRT, 1.02], [8.35, -26, 8.35, -92, 1.25, 20, 2, 1.06, look(2, 0, 3), BEARD, 1.05], [8.5, -11, 8.5, -60, 1.4, 3, 3, .96, look(1, 5, 1), LONG, .93],
             [8.3, 11, 8.3, 48, 1.3, 14, 4, 1.02, look(5, 0, 2), 0, 1.0], [8.4, 60, 8.4, 13, 1.2, 9, 5, .91, look(0, 4, 2), OLD | SKIRT, 1.1], [-12.6, -20, -12.6, -52, 1.2, 5, 6, 1.08, look(3, 1, 0), PACK, .94],
             [33, -7.95, 52, -7.95, 1.3, 4, 7, .94, look(2, 0, 4), SCARF | PACK, .98], [97, -7.95, 40, -7.95, 1.35, 12, 0, 1.1, look(1, 1, 0), BEARD | HAT, 1.0], [24, 7.7, 84, 7.7, 1.25, 16, 1, .97, look(5, 0, 1), BUN, 1.05], [82, 7.9, 28, 7.9, 1.4, 38, 2, 1.01, look(0, 3, 3), LONG | PACK, .92],
             [90, 16.6, 103, 21, 1.1, 2, 3, .98, look(4, 4, 2), BEARD, 1.12], [121, 8.2, 160, 8.2, 1.3, 10, 4, .93, look(3, 0, 5), SCARF, 1.1], [185, 7.7, 122, 7.7, 1.2, 22, 5, 1.05, look(0, 2, 1), 0, 1.0], [122, -8.22, 176, -8.22, 1.35, 6, 6, .99, look(2, 5, 0), LONG | SKIRT, .96], [170, -8.22, 125, -8.22, 1.25, 27, 7, 1.04, look(5, 4, 1), HAT, 1.02],
             # a parent and a child; long walks, so nobody has to turn round in front of you
             [22, -8.0, 100, -8.0, .85, 0, 5, .96, look(3, 1, 0), LONG, .96, -.32], [22, -8.0, 100, -8.0, .85, 0, 3, .68, look(3, 1, 4), CHILD | PACK, .74, .34],
             [42, 7.95, 93, 7.95, .6, 0, 7, .92, look(1, 4, 2), OLD | SKIRT | HOLD, 1.06, 0, 1],                  # with a rollator
             [8.2, -93, 8.2, -17, .9, 0, 2, 1.0, look(4, 1, 0), HAT, 1.0, 0, 2],                                    # with a dog
             [143, -7.9, 200, -7.9, .75, 0, 4, .97, look(5, 4, 1), OLD | BEARD, 1.04, -.3], [143, -7.9, 200, -7.9, .75, 0, 6, .90, look(5, 4, 3), OLD | SCARF | SKIRT, 1.05, .3],   # an older couple
             [92, 8.0, 19, 8.0, 1.0, 0, 0, .99, look(1, 3, 1), BUN | SKIRT, .97, -.3], [92, 8.0, 19, 8.0, 1.0, 0, 1, 1.03, look(4, 0, 0), PACK, 1.0, .3]]                                    # two friends
    out["walks"] = [w[:6] + [who[w[6]]] + w[7:] + [0] * (13 - len(w)) for w in walks]; return out


def thin(m, n, hem=0.):
    """The same shape with about n triangles. hem: a strip this wide, folded inwards along every loose edge. It holds the edge in place, or the edges of windows and seams fray."""
    import fast_simplification as fs; from scipy.spatial import cKDTree
    v, nn, t = m[:3]
    if len(t) <= n: return v, nn, t
    if hem:
        e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); _, i, c = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True); e = e[i[c == 1]]; b, q = np.unique(e, return_inverse=True); q = q.reshape(-1, 2) + len(v)
        v = np.vstack([v, v[b] - nn[b] * hem]); nn = np.vstack([nn, nn[b]]); t = np.vstack([t, np.column_stack([e[:, 1], e[:, 0], q[:, 0]]), np.column_stack([e[:, 1], q[:, 0], q[:, 1]])])
    q, f = fs.simplify(v.astype(np.float32), t.astype(np.int32), target_reduction=1 - n / len(t)); _, i = cKDTree(v).query(q); return q.astype(float), nn[i], f


FAR = {}
def lite(Q, o, along, W, H, z0=0., bay=3.6, floor=3.3, win=(2.4, 2.0), sill=.75, deep=.22, wall="brick", frame="frame", mull=1, lit=.0, seed=0, band=None, fins=0., balcony=0.):
    """A front for the phone. Never seen: left out. Close: real depth, thin frames. Far: one sheet, and the shader draws the windows."""
    a = np.array(along, float); a /= np.linalg.norm(a); out = np.array([a[1], -a[0], 0]); p0 = np.array(o, float); see = (ROUTE - p0[:2]) @ out[:2]
    if see.max() < 1.: return
    t = np.clip((ROUTE - p0[:2]) @ a[:2], 0, W); d = np.linalg.norm(ROUTE - (p0[:2] + t[:, None] * a[:2]), axis=1)[see > 1].min()
    if d < 26 and H < 40:
        T = city.Quads(); FULL(T, o, along, W, H, z0, bay, floor, win, sill, deep, wall, frame, mull, lit, seed, band, fins, balcony)
        for k, l in T.d.items():
            for v, n, u in l:
                if k == frame and not fins:      # only the side of a window bar that faces the street
                    s = np.repeat((n[::4] @ out) > .9, 4); v, n, u = v[s], n[s], u[s]
                if len(v): Q.d.setdefault(k, []).append((v, n, u))
        return
    nb, nf = max(1, int(round(W / bay))), max(1, int(round(H / floor))); bw, fh = W / nb, H / nf; key = (wall, round(min(win[0], bw - .15) / bw, 2), round(min(win[1], fh - .15) / fh, 2), round(sill / fh, 2), round(lit, 2)); name = FAR.setdefault(key, "far%d" % len(FAR))
    gx, gy = max(1, round(W / 14)), max(1, round(H / 14)); i, j = (k.ravel()[:, None] for k in np.meshgrid(np.arange(gx), np.arange(gy))); up = np.array([0, 0, 1.])
    p = p0 + up * z0 + a * (i * W / gx) + up * (j * H / gy); n = len(p); A, B_ = a * W / gx + 0 * p, up * H / gy + 0 * p; v = np.stack([p, p + A, p + A + B_, p + B_], 1).reshape(-1, 3); u0 = np.column_stack([i * nb / gx + seed % 13 * 16, j * nf / gy]); du, dv = nb / gx, nf / gy
    Q.d.setdefault(name, []).append((v, np.repeat(out[None], 4 * n, 0), np.stack([u0, u0 + [du, 0], u0 + [du, dv], u0 + [0, dv]], 1).reshape(-1, 2)))
FULL = city.facade
