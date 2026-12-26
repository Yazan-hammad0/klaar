"""What every place is built from: the flat ground, signs, trees and things that stand there once, shaped like drive.items()."""
import numpy as np, shapely.geometry as sg, shapely.ops as so
import city, drive, homes, street
from street import sheet, litter
from shapes import *


class Out(list):
    """[(name, mesh, material)], as drive.items() gives them."""
    def put(self, n, m, mat=None): self.append((n, m, mat or n))
    def each(self, n, d, at, turn=0., z=.12):
        for k, m in d.items(): self.put(n, move(m[:3], (*at, z), turn), k)


SIZE = {"asphalt": 4., "redasphalt": 4., "tiles": 2.4, "grass": 1.6, "clinkers": 1.6}


def flats(out, P):
    """P: (material, outline, height, side wall)."""
    for i, (mat, p, z, e) in enumerate(P):
        if p.is_empty: continue
        if e == "leaves":
            v, n, t = litter(p[0] if isinstance(p, tuple) else p, z, 300, 40 + i); s = np.random.default_rng(i).uniform(1.2, 2.2, len(v) // 4).repeat(4)[:, None]; c = v.reshape(-1, 4, 3).mean(1).repeat(4, 0); v = c + (v - c) * s; v[:, 2] = np.maximum(v[:, 2], z + .004); out.put("leaves", (v, n, t), mat); continue
        out.put("g%d" % i, sheet(p, z, SIZE.get(mat, 1.), e), mat)


def houses(out, town, web, glow):
    """town(Q) builds the houses. On the phone far fronts are one sheet with windows drawn on it."""
    keep = city.facade; Q = city.Quads(); Q.glow = glow; glow.clear()
    if web: city.facade = drive.lite
    try: town(Q)
    finally: city.facade = keep
    for k, m in Q.all().items(): out.put("town", m, k)


def trees(out, T, web, z=.1):
    """For the full renderer; on the phone they are props."""
    if web: return
    for x, y, k, s, t in T:
        for q, m in homes.tree(3 + s, True).items(): out.put("tree", move(m, (x, y, z), -t, scale=k), "bark" if q == "bark" else "fallen0")


def lamps(out, L):
    for x, y, t in L:
        for k, m in city.lamp().items(): out.put("lamp", move(drive.thin(m, 60), (x, y, .12), t), k)


# ---------- signs: flat shapes after the booklet "Road Traffic Signs and Regulations in the Netherlands" ----------
def face(shape, z, y):
    """A flat shape as the viewer sees it (x to their right, y up), y metres in front of the post, at height z."""
    v, n, t, _ = sheet(shape, 0, 1, 0); return np.column_stack([-v[:, 0], np.full(len(v), y), v[:, 1] + z]), np.tile([0, 1., 0], (len(v), 1)), t


def disc(z, y=.05):
    """A round blue sign with a white rim."""
    o = sg.Point(0, 0).buffer(.35, quad_segs=10); rim = sg.Point(0, 0).buffer(.325, quad_segs=10).difference(sg.Point(0, 0).buffer(.29, quad_segs=10)); v, n, t = face(o, z, y - .008)
    return {"signblue": face(o, z, y), "signwhite": face(rim, z, y + .012), "steel": (v, -n, t[:, ::-1])}


def arc_arrow(a0, a1, r=.17, w=.052):
    """A thick arrow round part of a circle, anticlockwise from a0 to a1 (radians)."""
    a = np.linspace(a0, a1, 8); line = sg.LineString(np.column_stack([np.cos(a), np.sin(a)]) * r).buffer(w / 2, cap_style=2)
    p = np.array([np.cos(a1), np.sin(a1)]); d = np.array([-np.sin(a1), np.cos(a1)])
    return line.union(sg.Polygon([p * (r - .072) - d * .015, p * r + d * .125, p * (r + .072) - d * .015]))


def d1(z):
    """D1: the roundabout, three white arrows going round anticlockwise."""
    arrows = so.unary_union([arc_arrow(a, a + 1.25) for a in (.3, .3 + 2.094, .3 + 4.189)]); return disc(z), {"signwhite": face(arrows, z, .074)}


def d2(z):
    """D2: keep to the right of this sign, the arrow slants down to the right."""
    d = np.array([1, -1]) / 1.4142; s = np.array([1, 1]) / 1.4142
    arrow = sg.LineString([-d * .2, d * .04]).buffer(.038, cap_style=2).union(sg.Polygon([d * .23, -d * .01 + s * .13, -d * .01 - s * .13]))
    return disc(z), {"signwhite": face(arrow, z, .074)}


def merge(*ds):
    out = {}
    for d in ds:
        for k, m in d.items(): out.setdefault(k, []).append(m)
    return {k: join(v) for k, v in out.items()}


def post(out, at, faces, *signs, z=.12):
    """Signs on one post. `faces`: the way they look, radians from +y to the right. Each is "B6" or (function, height)."""
    parts = []; pole = max((s[1] for s in signs if s != "B6"), default=0)
    for s in signs:
        if s == "B6":
            d = street.give_way((0, 0), 0.); parts.append({k: (m[0] - [0, 0, .12] + [0, {"signred": .015, "signwhite": .028, "steel": 0}[k], 0], m[1], m[2]) for k, m in d.items()}); pole = None; continue
        parts += list(s[0](s[1]))
    if pole and "B6" not in signs: parts.append({"steel": tube([(0, 0, 0), (0, 0, pole)], .032, 8)})
    for k, m in merge(*parts).items(): out.put("sign", move(m, (*at, z), -faces), k)


def rings(p):
    """An outline as plain lists, for the test."""
    return [[[round(float(x), 2), round(float(y), 2)] for x, y in r.coords] for q in ([p] if p.geom_type == "Polygon" else [g for g in p.geoms if g.geom_type == "Polygon"]) for r in [q.exterior, *q.interiors]]
