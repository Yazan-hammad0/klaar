"""The test drive: one route with three decisions, built from the same blocks as the pictures.
`items(web)` gives every fixed thing on the route. The full version is what the light is worked out with, the web version is what the phone draws.
Route: along the avenue (+y), right into a street with cycle lanes (+x), over a crossing with trams. Metres."""
import numpy as np, shapely.geometry as sg, shapely.ops as so
import city, street
from street import sheet, rect, rounded, give_way, litter
from shapes import *

S, XC, XE = 4.4, 112., 380.                      # half the street with cycle lanes; where the tram street crosses; the far end
J = {"main": 3.2, "side": S, "verge": [3.2, 5.0], "cyclePath": [5.0, 7.2], "walk": [7.2, 9.4], "tram": {"tracks": [-5.6, -8.8]}}
ROUTE = np.vstack([np.column_stack([np.full(40, 1.6), np.linspace(-150, -3, 40)]), np.column_stack([np.linspace(4, 175, 40), np.full(40, -1.45)])])


def bike_sign(x, y, turn, k=1.):
    """The painted bicycle that makes it a cycle lane. It faces the rider."""
    L = lambda *p: sg.LineString(p).buffer(.045, cap_style=2); ring = lambda c: sg.Point(c).buffer(.30, quad_segs=10).difference(sg.Point(c).buffer(.215, quad_segs=10))
    g = so.unary_union([ring((-.48, .30)), ring((.48, .30)), L((-.48, .30), (-.10, .30), (.28, .72), (-.25, .72), (-.48, .30)), L((-.10, .30), (-.30, .88)), L((-.42, .88), (-.16, .88)), L((.48, .30), (.22, .95), (.40, 1.0))])
    import shapely.affinity as af; return af.translate(af.rotate(af.scale(g, k * .95, k * 1.75, origin=(0, 0)), turn, origin=(0, 0)), x, y)


def ground():
    """Every flat piece, from exact outlines: (material, outline, height, side wall)."""
    m = J["main"]; v0, v1 = J["verge"]; c0, c1 = J["cyclePath"]; w0 = J["walk"][0]; c = 3.4; P = []
    road = rect(-m, -190, v1, 190).union(rect(v0, -S, XE, S)).union(rect(XC - c, -120, XC + c, 150))
    near, far = rounded(rect(v0, -200, v1, -S - 1.9), .55), rounded(rect(v0, S + 1.6, v1, 200), .55); verge = near.union(far)
    b = lambda *q: rounded(rect(*q), 3.); quarter = [b(w0, -210, XC - c, -S), b(w0, S, XC - c, 230), b(XC + c, -210, XE + 40, -S), b(XC + c, S, XE + 40, 230)]
    quarter = [q.union(rect(w0, -210, w0 + 3, -S - 1.2)) if i == 0 else q.union(rect(w0, S + 1.2, w0 + 3, 230)) if i == 1 else q for i, q in enumerate(quarter)]; walk = so.unary_union(quarter)
    fill = road.union(rect(v0, -S - 5, w0 + 4, S + 5)).union(rect(XC - 9, -S - 5, XC + 9, S + 5)).difference(walk)
    lane = [rect(13.5, s * 3.55 - .8, XC - c - 3.2, s * 3.55 + .8) for s in (-1, 1)] + [rect(XC + c + 3.2, s * 3.55 - .8, XE, s * 3.55 + .8) for s in (-1, 1)]
    P += [("asphalt", fill, 0, 0), ("redasphalt", rect(c0, -190, c1, 190), .006, 0), ("redasphalt", so.unary_union(lane), .005, 0)]
    pt = [rect(-.065, y, .065, y + 3) for y in np.arange(-188, 188, 6) if y + 3 < -6.4 or y > 6.4]
    pt += [rect(x - .12, y, x + .12, y + .5) for x in (c0 + .02, c1 - .02) for y in np.arange(-S + .2, S - .4, 1.)]                     # the cycle path goes on over the side street
    pt += [sg.Polygon([(7.85, z - .02), (8.55, z + .22), (7.85, z + .46)]) for z in np.arange(.22, S - .5, .55)]                       # shark teeth look at the driver who leaves the side street
    for a, e in ((13.5, XC - c - 3.2), (XC + c + 3.2, 290)): pt += [rect(x, s * 2.75 - .06, min(x + 1, e), s * 2.75 + .06) for x in np.arange(a, e, 2.) for s in (-1, 1)]
    pt += [bike_sign(x - .9, -3.55, -90) for x in (19, 47, 78, 130, 160)] + [bike_sign(x + .9, 3.55, 90) for x in (22, 52, 83, 130, 160)]
    P += [("paint", so.unary_union(pt), .011, 0)]
    kerb = verge.difference(verge.buffer(-.13)).union(walk.difference(walk.buffer(-.16))); P += [("kerb", kerb, .12, .13), ("grass", verge.buffer(-.13), .105, 0), ("tiles", walk.buffer(-.16), .118, 0)]
    xs = J["tram"]["tracks"]; a, e = min(xs) - 1.9, max(xs) + 1.85; rl = lambda x, w, y0, y1: [rect(x + k * .7175 - w, y0, x + k * .7175 + w, y1) for k in (-1, 1)]; slab = so.unary_union(sum((rl(x, .16, -190, 190) for x in xs), []))
    P += [("kerb", rect(-3.36, -190, -3.2, 190), .12, .13), ("tiles", rect(e, -190, -3.36, 190).union(rect(a - 3.2, -190, a, 190)), .118, 0), ("grass", rect(a, -190, e, 190).difference(slab), .10, 0), ("kerb", slab, .108, 0), ("rails", so.unary_union(sum((rl(x, .035, -190, 190) for x in xs), [])), .116, 0), ("quay", rect(a - 3.7, -190, a - 3.2, 190), .32, 3.)]
    P += [("rails", so.unary_union(sum((rl(XC + x, .035, -120, 150) for x in (-1.65, 1.65)), [])), .008, 0), ("kerb", so.unary_union(sum((rl(XC + x, .075, -120, 150) for x in (-1.65, 1.65)), [])), .004, 0)]
    return P


def houses(Q, lit):
    """Rotterdam round the route: a row of brick on both sides, a small square where the trams cross, towers at the end."""
    B = city.block; y = S + 2.8; k = dict(z0=.12)
    kinds = [dict(H=13.4, bay=3.3, floor=3.35, win=(1.7, 2.1), sill=.75, wall="brick", frame="frame2"), dict(H=16.8, bay=3.7, floor=3.36, win=(2.5, 2.0), sill=.8, wall="brick2", frame="frame", mull=1, balcony=.35), dict(H=10.4, bay=3., floor=3.45, win=(1.6, 2.2), sill=.7, wall="brick3", frame="frame2"),
             dict(H=20.4, bay=3.9, floor=3.4, win=(3.1, 2.1), sill=.7, wall="concrete", frame="frame", mull=2, band="white"), dict(H=13.6, bay=3.5, floor=3.4, win=(2.0, 2.3), sill=.6, wall="brick", frame="frame", mull=1)]
    def row(side, x0, x1, first, set_back=0.):
        x, i = x0, first
        while x < x1 - 6:
            q = dict(kinds[i % 5]); w = min((17.5, 22.2, 15., 27.3, 21.)[i % 5], x1 - x); H = q.pop("H"); yy = y + set_back; a, b = (yy, yy + 13) if side > 0 else (-yy - 13, -yy); f = ("S" if side > 0 else "N") + "WE"
            if i % 3 == 1: B(Q, x, a, x + w, b, 3.9, 300 + i, bay=3.7, floor=3.9, win=(3.1, 3.0), sill=.4, deep=.35, wall="darkmetal", frame="frame", mull=1, lit=.8, top=0, faces=f, **k); B(Q, x, a, x + w, b, H - 3.4, 320 + i, lit=lit, faces=f, **{**q, "z0": 4.02})
            else: B(Q, x, a, x + w, b, H, 320 + i, lit=lit, faces=f, **q, **k)
            x += w + (0 if i % 4 else .0); i += 1
    row(1, 33.4, 88, 2); row(1, 88, XC - 4, 1, 13.); row(-1, 29.4, XC - 6.6, 0); row(1, XC + 6.4, 198, 4); row(-1, XC + 6.4, 202, 3)
    for i, (a, b) in enumerate(((-180, -146), (-146, -112), (-112, -76))): B(Q, 9.4, a, 27, b, (13.4, 16.8, 13.2)[i], 340 + i, lit=lit, faces='WNS', bay=3.4, floor=3.35, win=(2., 2.1), sill=.7, wall=('brick', 'brick3', 'brick2')[i], frame='frame2', **k)
    B(Q, XC + 6.4, 26, XC + 22, 70, 20, 360, bay=3.6, floor=3.4, win=(2.4, 2.1), sill=.7, wall="brick2", frame="frame", lit=lit, faces="WS", **k); B(Q, XC - 22, 38, XC - 6.6, 78, 16, 361, bay=3.4, floor=3.3, win=(2., 2.), sill=.7, wall="brick", frame="frame2", lit=lit, faces="ES", **k)
    for i, (x, yy, a, b, H, w) in enumerate(((224, 14, 26, 24, 92, "darkmetal"), (292, -44, 30, 28, 128, "white"), (230, -52, 24, 30, 62, "brick2"), (334, 22, 30, 30, 148, "bronze"), (402, -16, 40, 34, 84, "concrete"), (212, 70, 30, 30, 70, "white"))): B(Q, x, yy, x + a, yy + b, H, 380 + i, bay=3.2, floor=3.5, win=(2.6, 2.4), sill=.6, wall=w, frame="frame", mull=0, lit=lit, faces="WSN", band="white" if i % 2 else None, **k)


def items(mood, web=False):
    """[(name, mesh, material)] of everything that stands still."""
    out = []; put = lambda n, m, mat=None: out.append((n, m, mat or n)); lit = {"evening": .07, "night": .30, "morning": .07}[mood]; wind = {"evening": .15, "night": .2, "morning": .9}[mood]
    for i, (mat, p, z, e) in enumerate(ground()): put("g%d" % i, sheet(p, z, {"asphalt": 4., "redasphalt": 4., "tiles": 2.4, "grass": 1.6}.get(mat, 1.), e), mat)
    keep = city.facade
    if web: city.facade = lite
    try:
        town = street.centre_rotterdam(J, mood); Q = city.Quads(); houses(Q, lit); more = Q.all()
    finally: city.facade = keep
    for part in (town, more):
        for k, m in part.items(): put("town", m, k)
    for a, f in (((9.1, S + .55), np.radians(80)),):
        for k, m in give_way(a, f).items() if not web else [("steel", give_way(a, f)["steel"])]: put("sign", m, k)
    for k, m in street.zone_sign((13., -S - .55), np.pi * 1.5).items(): put("sign", m, k)
    lamps = [(7.55, y, 0) for y in (-148, -124, -100, -76, -52, -29, 16.5, 44)] + [(-3.75, y, np.pi) for y in (-160, -136, -112, -88, -64, -40, -14, 4, 32, 60)] + [(x, -S - .5, -np.pi / 2) for x in (24, 50, 76, 98, 134, 160)] + [(x, S + .5, np.pi / 2) for x in (37, 63, 84, 122, 147)]
    for x, y, t in lamps:
        for k, m in city.lamp().items(): put("lamp", move(m, (x, y, .12), t), k)
    tr = [(4.1, y, 9.4) for y in (-140, -122, -104, -86, -70, -54, -38, -25, 13, 24, 35, 47, 60)] + [(-12.3, y, 8.8) for y in (-140, -110, -80, -50, -20, 20, 44, 70)] + [(x, yy, 7.2) for x, yy in ((94, 12.5), (101.5, 15.5), (123, 9.4), (44, S + 1.5), (72, S + 1.5), (58, -S - 1.5), (90, -S - 1.5), (140, S + 1.5), (150, -S - 1.5))]
    for i, (x, y, h) in enumerate(tr):
        k = i % 3; n = 1000 if web else 5000
        for q, m in street.cached("drive-tree%d-%d-%.1f" % (k, n, wind), lambda: city.tree(11 + k, 9., n, wind, .165 if web else .10), "city.py", "shapes.py").items():
            if web and q == "bark": m = thin(m, 900)
            put("tree", move((m[0] * h / 9., m[1], m[2]), (x, y, .1), i * 1.3), q)
    import rider
    bike = street.cached("bike-parked", lambda: rider.bike(0, .1, 1.2), "rider.py", "shapes.py")
    for x, y, a in ((8.95, 10.4, 1.5), (8.95, 11.1, 1.45), (69, S + 2.2, .1), (69.7, S + 2.2, .05), (82, -S - 2.2, .1), (82.8, -S - 2.2, .15), (96, 10.2, .7), (96.8, 10.2, .75)):
        for k, m in bike.items():
            if k not in ("bag", "spoke"): put("pbike", move(thin(m, 160) if web else m, (x, y, .12), a, roll=.1), "pb_" + k if k in ("frame", "chrome", "taillight") else "pb_dark")
    for i, (x, y, turn, ph) in enumerate(((8.5, -31, 0, .7), (8.3, 21, 0, 1.2), (40, S + 1.9, np.pi / 2, .8), (87, -S - 1.8, -np.pi / 2, .7), (80, S + 1.9, -np.pi / 2, 1.1), (103, 11, 2.4, .6), (128, -S - 1.8, -np.pi / 2, .9))):
        for k, m in street.cached("walker%d%d" % (i % 3, mood == "night"), lambda: city.walker((.7, 1.2, .8)[i % 3], umbrella=mood == "night", seed=i % 3), "city.py", "rider.py", "shapes.py").items(): put("walker", move(thin(m, 420) if web else m, (x, y, .12), turn), "coat%d" % (i % 3) if k == "coat" else "w_" + k)
    return out


def thin(m, n):
    """The same shape with about n triangles."""
    import fast_simplification as fs; from scipy.spatial import cKDTree
    v, nn, t = m[:3]
    if len(t) <= n: return v, nn, t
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
