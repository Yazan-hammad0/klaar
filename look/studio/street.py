"""From a short description of a junction to a full street. Blocks: roads, paint, kerbs, signs, buildings, trees, people."""
import json, sys, os
import numpy as np
import shapely.geometry as sg, shapely.ops as so, mapbox_earcut as earcut
from draw import *
import city, ground, sky, tram
from cast import put_car, put_rider
from shapes import *


# ---------- flat ground from exact outlines ----------
def sheet(poly, z, size, edge=0.):
    """A flat piece with texture in metres; with `edge` it also gets side walls that go down."""
    vs, ts, us, ns, k = [], [], [], [], 0
    for p in ([poly] if poly.geom_type == "Polygon" else [g for g in poly.geoms if g.geom_type == "Polygon"]):
        p = sg.polygon.orient(p); rings = [np.array(p.exterior.coords)[:-1, :2]] + [np.array(r.coords)[:-1, :2] for r in p.interiors]; v = np.vstack(rings)
        t = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3).astype(int)
        a = v[t]; d, e = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]; s = d[:, 0] * e[:, 1] - d[:, 1] * e[:, 0]; t[s < 0] = t[s < 0][:, ::-1]
        vs.append(np.column_stack([v, np.full(len(v), z)])); us.append(v / size); ns.append(np.tile([0, 0, 1.], (len(v), 1))); ts.append(t + k); k += len(v)
        if edge:
            for r in rings:
                b = np.roll(r, -1, 0); d = b - r; l = np.hypot(*d.T); n = np.column_stack([d[:, 1], -d[:, 0], 0 * l]) / np.maximum(l, 1e-9)[:, None]; m = len(r); c = np.r_[0, np.cumsum(l)[:-1]]
                q = np.stack([np.column_stack([r, np.full(m, z - edge)]), np.column_stack([b, np.full(m, z - edge)]), np.column_stack([b, np.full(m, z)]), np.column_stack([r, np.full(m, z)])], 1).reshape(-1, 3)
                u = np.stack([np.column_stack([c, 0 * c]), np.column_stack([c + l, 0 * c]), np.column_stack([c + l, 0 * c + edge]), np.column_stack([c, 0 * c + edge])], 1).reshape(-1, 2); i = np.arange(m)[:, None] * 4 + k
                vs.append(q); ns.append(np.repeat(n, 4, 0)); us.append(u / size); ts.append(np.vstack([i + [0, 1, 2], i + [0, 2, 3]])); k += 4 * m
    return np.vstack(vs), np.vstack(ns), np.vstack(ts), np.vstack(us)


def rect(x0, y0, x1, y1): return sg.box(x0, y0, x1, y1)


def rounded(poly, r): return poly.buffer(-r).buffer(r, quad_segs=12)


def blades(poly, z, per_m2, h=(.035, .085), seed=0, wind=0.):
    """Real grass: single blades, in three tones."""
    r = np.random.default_rng(seed); x0, y0, x1, y1 = poly.bounds; n = int((x1 - x0) * (y1 - y0) * per_m2); p = np.column_stack([r.uniform(x0, x1, n), r.uniform(y0, y1, n)]); p = p[sg_contains(poly, p)]; n = len(p)
    a = r.uniform(0, 6.28, n); hh = r.uniform(*h, n) * (1 + .5 * np.sin(p[:, 0] * 3 + 1.3 * np.sin(p[:, 1] * 2.1))); w = .0035 * np.column_stack([np.cos(a), np.sin(a), 0 * a]); lean = r.normal(0, .35, (n, 2)) + [wind * .5, .1]; b = np.column_stack([p, np.full(n, z)]); tip = b + np.column_stack([lean * hh[:, None], hh])
    v = np.stack([b - w, b + w, tip], 1).reshape(-1, 3); nn = np.column_stack([lean * .5, np.ones(n)]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); g = r.integers(0, 3, n); i = np.arange(n)[:, None] * 3 + [0, 1, 2]
    return [tidy(v, np.repeat(nn, 3, 0), i[g == k]) for k in range(3)]


def sg_contains(poly, p):
    import shapely; return shapely.contains_xy(poly, p[:, 0], p[:, 1])


def litter(poly, z, n, seed=0):
    """Fallen leaves, lying nearly flat."""
    r = np.random.default_rng(seed); x0, y0, x1, y1 = poly.bounds; p = np.column_stack([r.uniform(x0, x1, n), r.uniform(y0, y1, n)]); p = p[sg_contains(poly, p)]; n = len(p); a = r.uniform(0, 6.28, n); s = r.uniform(.03, .055, n)[:, None]
    u = np.column_stack([np.cos(a), np.sin(a), r.normal(0, .25, n)]) * s; w = np.column_stack([-np.sin(a), np.cos(a), r.normal(0, .25, n)]) * s * .6; c = np.column_stack([p, np.full(n, z + .012)]); v = np.stack([c - u, c - w, c + u, c + w], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4
    return v, np.tile([0, 0, 1.], (4 * n, 1)), np.vstack([i + [0, 1, 2], i + [0, 2, 3]])


# ---------- signs ----------
def give_way(at, faces):
    """Sign B6: a white triangle with a red edge, point down. `faces`: the way it looks, in radians from +y to the right."""
    s, h = .9, 2.3; tri = np.array([(-s / 2, h + .78), (s / 2, h + .78), (0, h)]); out = {}
    def plate(k, y0, y1): c = tri.mean(0); p = sg.Polygon(c + (tri - c) * k).buffer(.03, quad_segs=6); v, n, t, _ = sheet(p, 0, 1, 0); return v, n, t, y0
    def stand(m, y): v, n, t = m[:3]; return np.column_stack([-v[:, 0], np.full(len(v), y), v[:, 1]]), np.tile([0, 1., 0], (len(v), 1)), t
    a, b = plate(1, 0, 0), plate(.70, 0, 0); back = stand(a, .012); back = (back[0], -back[1], back[2][:, ::-1])
    parts = {"signred": stand(a, .03), "signwhite": stand(b, .033), "steel": join([back, tube([(0, 0, 0), (0, 0, h + .82)], .038, 20)])}
    return {k: move(m, (*at, .12), turn=-faces) for k, m in parts.items()}


STROKES = {"Z": [[(0, 1), (.6, 1), (0, 0), (.6, 0)]], "O": [[(.3, 1), (.08, .88), (0, .5), (.08, .12), (.3, 0), (.52, .12), (.6, .5), (.52, .88), (.3, 1)]], "N": [[(0, 0), (0, 1), (.6, 0), (.6, 1)]], "E": [[(.55, 1), (0, 1), (0, 0), (.55, 0)], [(0, .52), (.45, .52)]],
           "3": [[(.04, .86), (.27, 1), (.52, .84), (.46, .60), (.24, .53), (.50, .44), (.56, .20), (.30, 0), (.02, .13)]], "P": [[(0, 0), (0, 1), (.38, 1), (.56, .88), (.56, .62), (.38, .50), (0, .50)]], "L": [[(0, 1), (0, 0), (.52, 0)]], "I": [[(.3, 0), (.3, 1)]], "7": [[(0, 1), (.58, 1), (.2, 0)]], " ": []}
STROKES["0"] = STROKES["O"]


def words(t, h, thick=.15, gap=.24):
    """Letters as flat outlines, middle at (0, 0). Our own simple ones, only what the signs need."""
    out, x = [], 0.
    for c in t: out += [sg.LineString([(x + a * h, b * h) for a, b in l]).buffer(thick * h / 2, quad_segs=3, join_style=1) for l in STROKES[c]]; x += (.6 + gap) * h
    import shapely.affinity as af; return af.translate(so.unary_union(out), -(x - gap * h) / 2, -h / 2)


def zone_sign(at, faces):
    """Sign A1 with the word zone above it: 30 until the end of the zone (RVV 1990 article 66). Seen from `faces`, radians from +y to the right."""
    import shapely.affinity as af; h = 2.25
    def stand(p, y): v, n, t, _ = sheet(p, 0, 1, 0); return np.column_stack([-v[:, 0], np.full(len(v), y), v[:, 1] + h]), np.tile([0, 1., 0], (len(v), 1)), t
    board = rect(-.31, 0, .31, .92).buffer(.02, quad_segs=3); ring = sg.Point(0, .36).buffer(.28, quad_segs=10); a, n, t = stand(board, .0)
    parts = {"signwhite": stand(board, .03), "signred": stand(ring.difference(sg.Point(0, .36).buffer(.205, quad_segs=10)), .036), "signink": join([stand(af.translate(words("ZONE", .13), 0, .78), .036), stand(af.translate(words("30", .215, .19), 0, .36), .036)]), "steel": join([(a, -n, t[:, ::-1]), tube([(0, -.03, 0), (0, -.03, h + .9)], .032, 10)])}
    return {k: move(m, (*at, .12), turn=-faces) for k, m in parts.items()}


# ---------- the junction, exactly as described ----------
def junction(J, L0=-60, L1=190, R=120):
    m, s = J["main"], J["side"]; v0, v1 = J["verge"]; c0, c1 = J["cyclePath"]; w0, w1 = J["walk"]; P = {}
    road = rect(-m, L0, m, L1).union(rect(m, -s, R, s))
    near = rounded(rect(v0, L0 - 9, v1, -s - 1.9), .55); far = rounded(rect(v0, s + 1.6, v1, L1 + 9), .55)       # verges, open for the turn
    corner = [sg.Polygon([(v0, -s - 6.2), (v1 + .01, -s - 2.4), (v1 + .01, -s), (v0, -s)])]
    P["road"] = rect(-m, L0, v1, L1).union(rect(v0, -s, R, s)); P["verge"] = near.union(far); P["path"] = rect(c0, L0, c1, L1)
    walk = rect(w0, L0, R, -s).difference(rect(w1 + 0, L0, R, -s - 2.4)).union(rect(w0, s, R, L1).difference(rect(w1, s + 4.2, R, L1)))
    P["walk"] = so.unary_union([walk])
    paint = [rect(-.065, y, .065, y + 3) for y in np.arange(L0 - 2, L1, 6) if y + 3 < -4.9 or y > 4.9] + [rect(x, -.05, x + 1.5, .05) for x in np.arange(9.6, R, 3)]
    paint += [rect(x - .12, y, x + .12, y + .5) for x in (c0 + .02, c1 - .02) for y in np.arange(-s + .25, s - .25, 1.0)]                 # the cycle path goes on over the side street
    for i in range(5): z = .22 + i * .55; paint.append(sg.Polygon([(7.85, z - .02), (8.55, z + .22), (7.85, z + .46)]))        # shark teeth: the points look at the driver who must wait
    P["paint"] = so.unary_union(paint); return P


def tracks(J, L0=-60, L1=190):
    """A tram bed of its own: grass with rails, a kerb to the road."""
    xs = J["tram"]["tracks"]; a, b = min(xs) - 1.9, max(xs) + 1.85; rail = [rect(x + k * .7175 - .035, L0, x + k * .7175 + .035, L1) for x in xs for k in (-1, 1)]; slab = [rect(x + k * .7175 - .16, L0, x + k * .7175 + .16, L1) for x in xs for k in (-1, 1)]
    return (a, b), so.unary_union(rail), so.unary_union(slab)


# ---------- what things are made of ----------
def surfaces(mood):
    wetness = {"evening": .10, "night": .78, "morning": .04, "misty": .40}[mood]; out = {}
    pud = cached("wet", lambda: ground.wet(1024), "ground.py")
    def make(name, f, size, bump, w=wetness, calm=1.):
        c, r, h = cached("tx-" + name, f, "ground.py"); n = c.shape[0]; p = np.tile(pud, (2, 2))[:n, :n] if n > 1024 else pud[:n, :n]
        pool = np.clip((p - .62) / .10, 0, 1) * (w > .6) * (name == "tiles"); film_ = np.clip(w * (.92 + .16 * p), 0, 1) * (w > .2) * calm; c = c * (1 - .50 * min(1, w * 1.3) * (w > .2)) ; r = r * (1 - film_) + .13 * film_; r = np.clip(r * (1 - .5 * pool), .10 if calm == 1 else .2, 1) if w > .2 else r; h = h * (1 - .82 * film_) * (1 - pool)
        out[name] = {"type": "bumpmap", "scale": bump / size, "arbitrary": tex(h * 1., True), "bsdf": {"type": "principled", "base_color": tex(c), "roughness": tex(r, True), "specular": .5}}
    # colours are already linear, so tell the renderer to leave them alone
    make("asphalt", lambda: ground.asphalt(2048), 4., 1.); make("redasphalt", lambda: ground.asphalt(2048, True, 3), 4., 1., calm=.7); make("tiles", lambda: ground.tiles(2048), 2.4, 1.); make("clinkers", lambda: ground.clinkers(2048), 1.6, 1.)
    room = cached("rooms", ground.rooms, "ground.py"); k = {"evening": .85, "night": .55, "morning": .5, "misty": .8}[mood]
    for i, c in enumerate(("#FFC98A", "#FFE2BC", "#FFB870", "#DCE8F2")):
        out["lit%d" % i] = (pbr("#0A0C0E", .05, 0, .6), {"type": "area", "radiance": tex((np.roll(room, 311 * i, 1) * np.array(srgb(c)) * k * (.9, .8, .6, .6)[i]).astype(np.float32), True)})
    g = ground.noise(1024, 6, 90, 7, .7)[..., None]; g2 = ground.noise(1024, 160, 91, 2)[..., None]
    out["grass"] = pbr(tex(np.clip(np.array(srgb("#56642F")) * (1 + .35 * g + .35 * g2) + np.array([.02, .008, 0]) * np.clip(g, 0, 1), .004, 1).astype(np.float32)), .95, 0, .2)
    for n in ("brick", "brick2", "brick3"):
        tone = {"brick": ("#8A5140", "#6E3F33"), "brick2": ("#5E4A44", "#453735"), "brick3": ("#A9896B", "#927357")}[n]; c, r, h = cached("tx-" + n, lambda: ground.bricks(1024, tone, seed=40 + ord(n[-1])), "ground.py")
        out[n] = {"type": "bumpmap", "scale": 1 / 2.1, "arbitrary": tex(h, True), "bsdf": {"type": "principled", "base_color": tex(c), "roughness": tex(r, True)}}
    return out


SIZE = {**{"lit%d" % i: (16., 3.6) for i in range(4)}, "brick": (2.2, 2.), "brick2": (2.2, 2.), "brick3": (2.2, 2.)}


def finishes(mood):
    n = mood == "night"; wet = wet_(mood); k = {"evening": .9, "night": .55, "morning": .6, "misty": 1.1}[mood]
    return {"glass": (pbr("#141B20", .03, .35, .8),), "blind": (pbr("#B4B0A6", .35, 0, .7, .6),), "tramscreen": (pbr("#0C1114", .04, .3, .8),), "tramsign": (pbr("#201505", .4), lamp("#FFB040", 2.2 if n else 1.6)), "frame": (pbr("#1D2226", .35),), "frame2": (pbr("#C9CCCB", .4),), "stone": (pbr("#A9A59C", .65),), "concrete": (pbr("#8F9190", .7),), "white": (pbr("#C9CBC9", .5),), "darkmetal": (pbr("#33393E", .35, .6),), "bronze": (pbr("#6A5846", .35, .6),),
            "roof": (pbr("#4A4C4E", .8),), "rail": (pbr("#30363A", .2, .3),), "steel": (pbr("#666D71", .7),), "signred": (pbr("#B3161B", .3), lamp("#B3161B", .35) if n else None), "signwhite": (pbr("#EFEFEA", .3), lamp("#EFEFEA", .3) if n else None), "signink": (pbr("#111111", .4),), "signblue": (pbr("#1457A8", .3), lamp("#1457A8", .35) if n else None),
            "lit0": (pbr("#201A10", .1), lamp("#FFC98A", k)), "lit1": (pbr("#201A10", .1), lamp("#FFE2BC", k * .8)), "lit2": (pbr("#201A10", .1), lamp("#FFB870", k * .6)), "lit3": (pbr("#201A10", .1), lamp("#DCE8F2", k * .55)),
            "bark": (pbr("#4B4038", .9),), "pole": (pbr("#3A4146", .4, .5),), "lamplight": (pbr("#EEEEEE", .3), lamp("#FFD9A6", 190. if n else (12. if mood == "evening" else 1.))), "kerb": (pbr("#9D9C97", .45 if wet else .75),), "grass": (pbr("#4C6032", .9),), "rails": (pbr("#A2A5A6", .22, 1.),),
            "paint": (pbr("#EFEEE8", .45), lamp("#EFEEE8", {"evening": .02, "night": .035, "morning": .02, "misty": .10}[mood])), "awning": (pbr("#23594F", .8),), "shopsign": (pbr("#E9E2D0", .5), lamp("#FFE3B8", 2. if n else 1.)), "red": (pbr("#A32018", .3),),
            "tramglass": (pbr("#0C1114", .04, .3, .8),) if not n else (pbr("#0C1114", .04, .3, .8), lamp("#FFE6C0", .09)), "tramdark": (pbr("#15181A", .5),), "tramline": (pbr("#74386A", .3, 0, .5, .8),), "tramdoor": (pbr("#74386A", .35, 0, .5, .6),), "tramtail": (pbr("#7A0D0B", .2), lamp("#FF150A", 6. if n else 1.2)), "trambody": (pbr("#E9E4D8", .25, 0, .5, .8),), "tramlamp": (pbr("#FFFFFF", .2), lamp("#FFF3DC", 60. if n else 30.)), "trampan": (pbr("#30353A", .4),),
            "umbrella": (pbr("#8E2A2F", .5),), "chrome": (pbr("#A9AEB2", .2, 1.),), "bridge": (pbr("#DADCDB", .5),), "bollard": (pbr("#7E1B16", .4),), "quay": (pbr("#7B766C", .8),)}


LAWN = {"evening": ("#93A24C", "#ABA95C", "#74883C"), "night": ("#7F9150", "#939A5C", "#687C42"), "morning": ("#86B44A", "#97BC55", "#6A9A40"), "misty": ("#8B9E55", "#9FA262", "#718845")}
def wet_(m): return m not in ("evening", "morning")
LEAVES = {"evening": ("#8C7A22", "#A8661E", "#66702A"), "night": ("#5C6A2A", "#77602A", "#46562A"), "morning": ("#6E9430", "#8FA032", "#4C7A2E"), "misty": ("#77802E", "#9A7428", "#55682C")}


# ---------- a place: a set of buildings and things round a junction ----------
def centre_rotterdam(J, mood):
    """City centre: brick corner with shops, slabs of the fifties, towers, tram on grass, water with a bridge far away."""
    Q = city.Quads(); lit = {"evening": .07, "night": .30, "morning": .03, "misty": .07}[mood]; s, w1 = J["side"], J["walk"][1]; y = s + 4.2
    # far corner: shops below, five floors of brick above
    city.block(Q, w1, y, w1 + 24, y + 21, 3.9, 3, z0=.12, bay=3.5, floor=3.9, win=(3.0, 3.1), sill=.35, deep=.35, wall="darkmetal", frame="frame", mull=1, lit=.92, top=0, faces="WSE")
    city.block(Q, w1, y, w1 + 24, y + 21, 16.5, 2, z0=4.02, bay=3.5, floor=3.3, win=(2.1, 2.05), sill=.7, deep=.28, wall="brick", frame="frame", mull=1, lit=lit, balcony=.30)
    Q.box("shopsign", (w1 - .05, y + 1.2, 3.62), (w1 + .02, y + 6.0, 3.80)); Q.box("stone", (w1 - .10, y - .10, 4.0), (w1 + 24, y + 21, 4.22))
    # further along: other houses, a slab, then towers
    city.block(Q, w1, y + 21.4, w1 + 14, y + 40, 13.2, 3, z0=.12, bay=3.1, floor=3.3, win=(1.9, 2.2), sill=.6, wall="brick3", frame="frame2", lit=lit)
    city.block(Q, w1 + 1, y + 44, w1 + 17, y + 88, 27, 4, z0=.12, bay=3.7, floor=3.35, win=(3.2, 1.9), sill=.8, wall="concrete", frame="frame", mull=2, band="white", lit=lit)
    city.block(Q, w1 + 2, y + 96, w1 + 26, y + 122, 98, 5, z0=.12, bay=3., floor=3.5, win=(2.5, 2.7), sill=.4, wall="darkmetal", frame="frame", mull=0, fins=.3, lit=lit * .9)
    city.block(Q, w1 + 34, y + 60, w1 + 56, y + 84, 74, 6, z0=.12, bay=3.6, floor=3.4, win=(2.9, 2.2), sill=.7, wall="white", frame="frame", mull=1, band="white", balcony=.45, lit=lit)
    city.block(Q, w1 - 2, y + 160, w1 + 22, y + 184, 132, 7, z0=.12, bay=2.8, floor=3.5, win=(2.45, 3.1), sill=.25, wall="bronze", frame="frame", mull=0, lit=lit)
    # near corner, right beside the camera
    city.block(Q, w1, -s - 2.4 - 26, w1 + 20, -s - 2.4, 14, 8, z0=.12, bay=3.4, floor=3.5, win=(2.1, 2.4), sill=.6, wall="brick2", frame="frame2", lit=lit)
    # behind the camera: never in the picture, but the car and the windows mirror it
    city.block(Q, w1, -75, w1 + 20, -s - 30, 21, 9, z0=.12, bay=3.4, floor=3.5, win=(2.3, 2.2), sill=.6, wall="brick3", frame="frame2", lit=lit)
    city.block(Q, -4, -232, 30, -202, 46, 10, z0=.12, bay=3.4, floor=3.5, win=(2.6, 2.2), sill=.6, wall="white", frame="frame", lit=lit, faces="WNE"); city.block(Q, -60, -120, -30, -80, 32, 11, z0=0, bay=3.6, floor=3.5, win=(2.6, 2.2), sill=.6, wall="brick2", frame="frame", lit=lit, faces="NE")
    # over the water: a skyline
    r = np.random.default_rng(5)
    for i, (x, yy, a, b, h, wl, bay) in enumerate([(-118, 120, 26, 30, 58, "brick2", 3.6), (-86, 205, 24, 24, 118, "white", 3.0), (-128, 250, 34, 26, 88, "darkmetal", 3.2), (-60, 330, 26, 26, 150, "concrete", 3.0), (-98, 360, 30, 30, 104, "bronze", 3.4), (-20, 420, 30, 28, 128, "white", 3.2), (22, 380, 34, 30, 92, "darkmetal", 3.4), (-150, 170, 30, 40, 36, "brick", 3.6), (-150, 330, 30, 30, 70, "white", 3.4), (60, 300, 30, 30, 110, "concrete", 3.2)]):
        city.block(Q, x, yy, x + a, yy + b, h, 20 + i, bay=bay, floor=3.5, win=(bay - .6, 2.4), sill=.6, wall=wl, frame="frame", mull=0, lit=lit, faces="SEW", band="white" if i % 3 == 0 else None)
    out = Q.all()
    # a cable-stayed bridge of nobody in particular: two straight masts, fans of cables
    B, yb = [], 260
    B += [box(-150, yb - 8, 11, -12, yb + 8, 13)] + [box(x - 1.4, yb + k - 1.2, 0, x + 1.4, yb + k + 1.2, 62) for x in (-110, -52) for k in (-8, 8)] + [box(x - 1.4, yb - 8, 50, x + 1.4, yb + 8, 53) for x in (-110, -52)]
    B += [tube([(x, yb + k, 60 - i * 3.2), (x + d * (6 + i * 3.4), yb + k, 13)][::1], .16, 6) for x in (-110, -52) for k in (-8, 8) for d in (-1, 1) for i in range(8)]
    out["bridge"] = join(B); return out


def build(spec, mood):
    """The whole scene as Mitsuba parts."""
    J = spec["junction"]; P = junction(J); S = surfaces(mood); F = finishes(mood); D = {}; night = mood == "night"; wind = {"evening": .15, "night": .2, "morning": .25, "misty": .9}[mood]
    count = [0]
    def put(name, m, mat=None):
        mat = mat or name; count[0] += 1; size = SIZE.get(mat)
        if len(m) > 3 and size: m = (*m[:3], m[3] / np.array(size))
        b = S.get(mat); D["%s-%d" % (name, count[0])] = mesh(m, two(b[0]), b[1]) if isinstance(b, tuple) else mesh(m, two(b)) if b else mesh(m[:3], two(F[mat][0]), F[mat][1] if len(F[mat]) > 1 else None)
    # roads
    put("road", sheet(P["road"], 0, 4.), "asphalt"); put("path", sheet(P["path"], .006, 4.), "redasphalt"); put("paint", sheet(P["paint"], .011, 1.))
    kerb = P["verge"]; put("kerb", sheet(kerb.difference(kerb.buffer(-.13)), .12, 1., .13)); put("grass", sheet(kerb.buffer(-.13), .105, 2.5));
    gp = kerb.buffer(-.13); G = LAWN[mood]
    for part, dens in ((gp.intersection(rect(0, -21, 9, -4)), 5200), (gp.intersection(rect(0, 4, 9, 14)), 2600)):
        for i, m in enumerate(cached("grass%d-%.1f" % (dens, wind), lambda: blades(part, .10, dens, wind=wind), "street.py")): D["blade%d-%d" % (dens, i)] = mesh(m, two(pbr(G[i], .45 if wet_(mood) else .6, 0, .3)))
    for i, c in enumerate(("#8E7034", "#74491F")):
        D["fallen%d" % i] = mesh(litter(gp.intersection(rect(0, -21, 9, 40)), .15, 130, 5 + i), two(pbr(c, .6))); D["fallenroad%d" % i] = mesh(litter(rect(2.3, 4, 7.0, 26), .005, 70, 9 + i), two(pbr(c, .6)))
    put("walk", sheet(P["walk"], .12, 2.4, 0), "tiles")
    edge = P["walk"].boundary.buffer(.07).difference(P["walk"].buffer(-.14)); put("kerb", sheet(P["walk"].difference(P["walk"].buffer(-.14)).difference(sg.box(9.2, -300, 400, -5.3)).difference(sg.box(9.2, 7.1, 400, 300)), .124, 1., .13))
    (a, b), rail, slab = tracks(J); put("kerb", sheet(rect(-3.36, -60, -3.2, 190), .12, 1., .13)); put("tiles", sheet(rect(b, -60, -3.36, 190).union(rect(a - 3.2, -60, a, 190)), .118, 2.4)); put("grass", sheet(rect(a, -60, b, 190).difference(slab), .10, 2.5)); put("kerb", sheet(slab, .108, 1.)); put("rails", sheet(rail, .116, 1.)); put("frame", join([tube([(x, -60, 5.35), (x, 190, 5.35)], .014, 6) for x in J["tram"]["tracks"]]))
    put("quay", sheet(rect(a - 3.7, -60, a - 3.2, 190), .32, 1., 3.)); D["water"] = {"type": "rectangle", "to_world": T().translate([-90, 250, -1.6]).scale([75, 420, 1]), "bsdf": two({"type": "bumpmap", "scale": 14., "arbitrary": tex(cached("waves", lambda: ground.noise(1024, 60, 77, 4) * .004, "ground.py"), True) | {"to_uv": mi.ScalarTransform3f().scale([5, 28])}, "bsdf": pbr("#0F1B1E", .05, 0, .6)})}
    D["land"] = {"type": "rectangle", "to_world": T().translate([600, 300, -.05]).scale([612, 900, 1]), "bsdf": pbr("#4A4C4B", .8)}; D["bank"] = {"type": "rectangle", "to_world": T().translate([-600, 600, -.4]).scale([500, 900, 1]), "bsdf": pbr("#4A4C4B", .8)}
    # sign, lamps, trees, bollards
    for k, m in give_way((9.05, 3.45), np.radians(74)).items(): put(k, m)
    for x, y, t in ((7.55, 16.5, 0), (7.55, 44, 0), (-3.75, 4, np.pi), (-3.75, 32, np.pi), (-3.75, 60, np.pi), (7.55, -24.5, 0), (9.1, -4.6, 0), (9.15, -13.5, 0), (-3.75, -14, np.pi)):
        for k, m in city.lamp().items(): put(k, move(m, (x, y, .12), t))
    L = LEAVES[mood]
    for i, (x, y, h) in enumerate(((4.1, 13, 9.), (4.1, 24, 10.), (4.1, 35, 9.4), (4.1, 47, 10), (4.1, 60, 10), (4.1, 74, 10), (-12.3, 20, 8.5), (-12.3, 44, 9), (-12.3, 70, 9), (-12.3, 98, 9))):
        t = cached("tree%d-%.1f-%.1f" % (i % 4, h, wind), lambda: city.tree(11 + i % 4, h, 9000 if mood != "night" else 6000, wind), "city.py", "shapes.py")
        for k, m in t.items():
            m = move(m, (x, y, .1), i * 1.3)
            if k == "bark": put(k, m)
            else: D["%s-%d" % (k, i)] = mesh(m, two(pbr(L[int(k[-1])], .6, 0, .3)))
    for k, m in centre_rotterdam(J, mood).items(): put(k, m)
    for y in (-14, -11.5, 6.6, 9.1, 11.6): put("bollard", move(lathe([(0, .07), (.85, .06), (.9, .03), (.9, .001)], 24, "z"), (7.45, y, .12)))
    import rider
    for i, (x, y, tn) in enumerate(((8.95, 9.0, .2), (8.95, 9.7, .15), (8.95, 13.2, .25))):
        for k, m in cached("bike-parked", lambda: rider.bike(0, .1, 1.2), "rider.py", "shapes.py").items():
            if k not in ("bag", "spoke"): D["pb%d-%s" % (i, k)] = mesh(move(m, (x, y, .12), 1.35 + tn, roll=.10), two(pbr({"frame": ("#24433F", "#5C1F1C", "#22252A")[i], "guard": "#15181B", "chrome": "#A0A5A8", "taillight": "#7A0D0B", "headlight": "#CCCCCC"}.get(k, "#17191B"), .35)))
    # people and traffic
    tr = tram.build()
    for f in spec.get("far", []):
        if f["kind"] == "tram":
            for k, m in tr.items(): put(k, move(m, (*f["at"], .02), np.radians(180 - f["heading"])))
    COAT = ["#2B3A55", "#7A3B2E", "#54584A"]
    for i, (x, y, turn, ph) in enumerate(((8.4, 21, 0, .7), (8.2, 33, np.pi, 1.2), (-13.6, 34, np.pi, .8))):
        w = cached("walker%d%d" % (i, night), lambda: city.walker(ph, umbrella=mood == "night", seed=i), "city.py", "rider.py", "shapes.py")
        for k, m in w.items(): D["w%d-%s" % (i, k)] = mesh(move(m, (x, y, .12), turn), two(pbr({"trousers": "#262A30", "shoes": "#1A1A1A", "coat": COAT[i], "skin": "#B9866A", "hair": "#3A2A20", "umbrella": "#7E2A30", "chrome": "#999999"}[k], .7)))
    for p in spec["who"]:
        turn = -np.radians(p["heading"])
        if p["kind"] == "car": D |= put_car((*p["at"], 0), turn, 0., night=night, blink=1. if p.get("indicator") == "right" else 0, brake=1.)
        if p["kind"] == "bike": D |= put_rider((*p["at"], .006), turn, wind=wind, night=night)
    # light
    e = cached("sky-" + mood, lambda: sky.make(mood, 1024), "sky.py", "ground.py")
    D["sky"] = {"type": "envmap", "bitmap": mi.Bitmap(np.ascontiguousarray(e)), "to_world": T().rotate([1, 0, 0], 90)}
    if night:
        D["beam"] = {"type": "spot", "to_world": T().look_at(origin=[1.6, -6.2, .7], target=[2.0, 9, 0], up=[0, 0, 1]), "intensity": rgb("#FFF1DC", 270.), "cutoff_angle": 34, "beam_width": 12}
    return {"type": "scene", **D}


VIEW = dict(eye=(2.15, -22.6, 4.9), at=(5.0, 0, 4.9), vfov=60, shift=-.02)


def look(spec, mood, size=(390, 844), spp=32, view=VIEW, limit=None, part=None):
    sc = mi.load_dict(build(spec, mood)); return render(sc, camera(view["eye"], view["at"], view["vfov"], size, view["shift"]), spp, 7, limit=limit)


GRADE = {"evening": dict(ev=1.75, haze=("#E3BE9C", 760, .74), bloom=.10, tint=((1.03, 1., .95), (.98, 1., 1.05))), "night": dict(ev=6.5, haze=("#5B5768", 260, .035), bloom=.16, tint=((1.02, 1., .97), (.95, 1., 1.08))), "morning": dict(ev=1.7, haze=("#CFDDE8", 1500, .6), bloom=.07, tint=((1.03, 1., .97), (1.015, 1., .985))), "misty": dict(ev=2.6, haze=("#C6CDD0", 420, .50), bloom=.07, tint=((1., 1., .99), (.97, 1., 1.03)))}


def grade(light, dist, mood, seed=1):
    """Air between us and the towers, glow round lamps, rain, film grain. All from the light and the distance, no painting."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    g = GRADE[mood]; h, w = dist.shape; col, reach, k = g["haze"]; d = np.where(dist <= 0, 4000, dist); y = np.linspace(1, 0, h)[:, None]
    f = 1 - np.exp(-np.maximum(d - 14, 0) / reach); f = np.where(dist <= 0, .0 + .55 * np.clip(1 - np.abs(np.arange(h)[:, None] / h - .46) / .32, 0, 1) ** 2, f)[..., None]
    x = light * (1 - f) + np.array(srgb(col)) * k * f / 1.0; x = x * g["ev"]
    b = sum(gaussian_filter(np.minimum(x, 14), (w * s, w * s, 0)) * q for s, q in ((.006, .5), (.022, .3), (.075, .2))); x = x * (1 - g["bloom"]) + b * g["bloom"]
    r = np.random.default_rng(seed)
    if mood == "night":                                       # rain: three depths of short streaks, lit by what is behind them
        glow = gaussian_filter(np.minimum(x, 3), (w * .05, w * .05, 0)); rain = np.zeros((h, w))
        from PIL import Image, ImageDraw
        for n, l, a, s in ((900, .014, .10, .5), (300, .032, .13, .9), (40, .075, .12, 1.8)):
            im = Image.new("L", (w * 2, h * 2)); d_ = ImageDraw.Draw(im)
            for px, py, q in zip(r.uniform(0, w * 2.2, n), r.uniform(-.1, 1, n) * h * 2, r.uniform(.6, 1.2, n)): d_.line((px, py, px - l * q * h * 2 * .13, py + l * q * h * 2), fill=int(255 * r.uniform(.4, 1)), width=max(1, round(s * w / 390)))
            rain += gaussian_filter(np.asarray(im.resize((w, h), Image.BOX), float) / 255, w * .0007 * s) * a * 3.2
        x = x + rain[..., None] * (glow * 1.1 + .02)
    v = np.hypot((np.arange(w) / w - .5)[None], (np.arange(h) / h - .5)[:, None] * 1.1); x = x * (1 - .32 * np.clip(v - .30, 0, 1) ** 1.3)[..., None]
    y_ = film(x); l = y_.mean(-1, keepdims=True); hi, lo = (np.array(q) for q in g["tint"]); y_ = y_ * (lo * (1 - l) + hi * l); n = gaussian_filter(r.standard_normal((h, w)), w / 1400); return np.clip(y_ + (n / n.std() * .006)[..., None], 0, 1)


if __name__ == "__main__":
    mood, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); spec = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "right_turn.json"))); t0 = time.time()
    light, al, nn, dd = look(spec, mood, (size, size * 844 // 390), spp); np.savez(f"{CACHE}/plate-{mood}-{size}.npz", light=light, dd=dd, al=al); 
    save(f"{CACHE}/{'plate' if size > 700 else 'try'}-{mood}.png", grade(light, dd, mood)); print(mood, "%.0f s" % (time.time() - t0))
