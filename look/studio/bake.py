"""Packs everything the phone needs: the shapes and surfaces, and per mood the mirror pictures, the sky and the colours.
python3 bake.py shared evening night morning misty   writes to look/a2/drive/data (sizes are printed). still.py makes the rendered pictures."""
import gzip, json, os, sys, time
import numpy as np
from draw import *
import tram, drive, homes, drjit as dr, sky, street, ground, city, folk
from cast import car_materials
from shapes import move
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("KLAAR_OUT", os.path.join(HERE, "..", "a2", "drive", "data"))
EXTRA = {"pb_dark": "#17191B", "pb_frame": "#24433F", "pb_chrome": "#A0A5A8", "pb_taillight": "#7A0D0B", "w_coat": "#2B3A55", "w_trousers": "#262A30", "w_shoes": "#1A1A1A", "w_skin": "#B9866A", "w_hair": "#3A2A20", "w_umbrella": "#7E2A30", "w_chrome": "#999999",
         "w_xscarf": "#2F5D62", "w_xlong": "#3A2A20", "w_xskirt": "#2B3A55", "w_xpack": "#33373D", "w_xbeard": "#3A2A20", "w_xhat": "#6E7B4F", "w_xbun": "#3A2A20",
         "w_seat": "#2E3236", "w_helmet": "#3D6E8C", "w_wood": "#8A6844", "w_tyre": "#17181A", "w_bag": "#1F6A68", "w_dog": "#7A5A38", "w_lead": "#5A2622"}
PROBES = [(1.6, y) for y in range(-170, -9, 20)] + [(4., -3.)] + [(x, -1.45) for x in range(12, 213, 10)]


sky.MOODS["evening"]["sun"] = (-82, 12)                 # the evening sun shines down the second street
def air(mood): return cached("sky-drive2-" + mood, lambda: sky.make(mood, 1024), "sky.py", "ground.py")


ROOM = {"evening": .85, "night": .55, "morning": .5, "misty": .8}
LATE = {"evening": (1, 0, 0), "night": (1, 1, .8), "morning": (0, 0, 0), "misty": (0, 1, 0)}      # which rooms have their light on


def lookup_(k, mood, F, X):
    """What a material is for the full renderer."""
    if k[:4] == "wall": k = homes.WALLS[int(k[4])][0]
    if k in X: b = X[k]; return b if isinstance(b, tuple) else (b,)
    if k[:4] == "late" or k == "shoplit":
        on = 1.3 if k == "shoplit" else LATE[mood][int(k[4])]; return (pbr("#201A10", .1), lamp("#FFDCA8", ROOM[mood] * on)) if on else (pbr("#141B20", .03, .35, .8),)
    if k in homes.FINISH: return (pbr(*homes.FINISH[k]),)
    if k in EXTRA: return (pbr(EXTRA[k], .6),)
    return F[k]


def scene(mood, extra=None, grass=False):
    """The full version for the renderer, one mesh per material."""
    F = street.finishes(mood); X = street.surfaces(mood); by = {}; D = {}
    for n, m, k in drive.items(mood):
        u = m[3] if len(m) > 3 else np.zeros((len(m[0]), 2)); z = (2.2, 2.) if k[:4] == "wall" else street.SIZE.get(k); u = u / np.array(z) if z and len(m) > 3 else u; by.setdefault(k, []).append((m[0], m[1], m[2], u))
    for k, l in by.items():
        c = np.cumsum([0] + [len(m[0]) for m in l]); m = (np.vstack([q[0] for q in l]), np.vstack([q[1] for q in l]), np.vstack([q[2] + c[i] for i, q in enumerate(l)]), np.vstack([q[3] for q in l])); b = lookup_(k, mood, F, X); D[k] = mesh(m, two(b[0]), b[1] if len(b) > 1 else None)
    if grass:
        import shapely.geometry as sg
        for i, m in enumerate(cached("drive-grass", lambda: street.blades(sg.box(3.33, -24, 4.87, -6.5).union(sg.box(3.33, 6.2, 4.87, 12)), .10, 4200), "street.py")): D["blade%d" % i] = mesh(m, two(pbr(street.LAWN[mood][i], .5, 0, .3)))
    e = air(mood); D["sky"] = {"type": "envmap", "bitmap": mi.Bitmap(np.ascontiguousarray(e)), "to_world": T().rotate([1, 0, 0], 90)}
    D["land"] = {"type": "rectangle", "to_world": T().translate([600, 300, -.4]).scale([900, 900, 1]), "bsdf": pbr("#4A4C4B", .8)}
    if getattr(drive, "WATER", True): D["water"] = {"type": "rectangle", "to_world": T().translate([-90, 250, -1.6]).scale([75, 420, 1]), "bsdf": pbr("#0F1B1E", .08, 0, .6)}
    return {"type": "scene", **D, **(extra or {})}


def enc(x, m): return np.clip(np.sqrt(np.maximum(x, 0) / m) * 255 + .5, 0, 255).astype("u1")


def pack(path, raw): b = gzip.compress(raw, 9, mtime=0); open(path, "wb").write(b); return len(b)


def static():
    """What stands still, once for all moods except the light: positions, corners, materials."""
    V, N_, U, M, I, k, names = [], [], [], [], [], 0, []
    for n, m, mat in drive.items("evening", True):
        mat = gname(n, mat)
        if mat not in names: names.append(mat)
        v, nn, t = m[:3]; u = m[3] if len(m) > 3 else v[:, :2]
        if mat[:4] == "wall": u = u / [2.2, 2.]
        V.append(v); N_.append(nn); U.append(u); M.append(np.full(len(v), names.index(mat))); I.append(t + k); k += len(v)
    return np.vstack(V), np.vstack(N_), np.vstack(U), np.concatenate(M), np.vstack(I), names


def sky_picture(mood, e, top):
    """The sky the phone shows. A dark sky shows the squares of a lossy picture, so at night it is softened a hair, rounded to even numbers and kept exactly."""
    s2 = np.minimum(e[:560].reshape(560, 1024, 2, 3).mean(2), 6)
    if mood != "night": Image.fromarray(enc(s2, top)).save(f"{OUT}/{mood}-sky.webp", quality=93, method=6); return
    from scipy.ndimage import gaussian_filter
    soft = gaussian_filter(np.sqrt(np.maximum(s2, 0) / top) * 255, (1.5, 1.5, 0), mode=("nearest", "wrap", "nearest"))
    Image.fromarray(np.clip(np.round(soft / 2) * 2, 0, 254).astype("u1")).save(f"{OUT}/{mood}-sky.webp", lossless=True, quality=100, method=6)


def bake(mood):
    t0 = time.time(); os.makedirs(OUT, exist_ok=True); sc = mi.load_dict(scene(mood)); print(mood, "scene", round(time.time() - t0), "s", flush=True); size = {}
    top = 1. if mood == "night" else 6.                    # the brightest thing a mirror picture can hold. Night is dark, so it gets a finer scale
    # what a car sees at places along the road, for its reflections and its light
    h = 64; th, ph = np.meshgrid((np.arange(h) + .5) / h * np.pi, (np.arange(2 * h) + .5) / (2 * h) * 2 * np.pi, indexing="ij"); d = np.stack([np.sin(ph) * np.sin(th), np.cos(ph) * np.sin(th), np.cos(th)], -1).reshape(-1, 3); I = mi.load_dict({"type": "path", "max_depth": 5}); at, cubes = [], []; axes = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1.)])
    for x, y in PROBES:
        s = mi.load_dict({"type": "independent"}); D = mi.Vector3f(*d.T.astype(np.float32)); s.seed(3, len(d) * 64)
        e = np.array(dr.block_sum(dr.minimum(mi.Color3f(I.sample(sc, s, mi.Ray3f(mi.Point3f(x, y, 1.2), dr.repeat(D, 64)))[0]), 30), 64)); e = (e.T if e.shape[0] == 3 else e) / 64
        w = np.sin(th).ravel() * (np.pi / h) ** 2; cubes.append([[float(q) for q in ((np.minimum(e, 12) * (np.maximum(d @ a, 0) * w)[:, None]).sum(0) / np.pi)] for a in axes]); at.append(clean(e.reshape(h, 2 * h, 3).astype(np.float32), np.ones((h, 2 * h, 3), np.float32) * .5, d.reshape(h, 2 * h, 3).astype(np.float32)))
    at = np.vstack(at); Image.fromarray(enc(at, top)).save(f"{OUT}/{mood}-mirror.webp", quality=86, method=6); size["mirror"] = os.path.getsize(f"{OUT}/{mood}-mirror.webp"); print("  mirrors", round(time.time() - t0), "s", flush=True)
    e = air(mood); dirs = sky.toward(*sky.MOODS[mood]["sun"]); thr = np.where(e[..., 0] > 1000, 1, 0); sr = np.sin((np.arange(1024) + .5) / 1024 * np.pi)[:, None] * (np.pi / 1024) ** 2; sun = (e * (thr * sr)[..., None]).sum((0, 1)) / np.pi
    sky_picture(mood, e, top); size["sky"] = os.path.getsize(f"{OUT}/{mood}-sky.webp")
    g = street.GRADE[mood]; F = street.finishes(mood); json.dump({"top": top, "sun": [float(x) for x in sun], "sunDir": [float(x) for x in dirs], "ev": g["ev"], "haze": [list(map(float, srgb(g["haze"][0]))), g["haze"][1], g["haze"][2]], "tint": g["tint"], "leaves": [srgb(c) for c in street.LEAVES[mood]], "cubes": np.round(cubes, 4).tolist()}, open(f"{OUT}/{mood}.json", "w"), separators=(",", ":"))
    size["numbers"] = os.path.getsize(f"{OUT}/{mood}.json"); print(mood, {k: round(q / 1024) for k, q in size.items()}, "KB together", round(sum(size.values()) / 1024), round(time.time() - t0), "s", flush=True)


# ---------- what all moods share: shapes, surfaces, the car, the cyclist, the tram ----------
LAYERS = ["asphalt", "redasphalt", "tiles", "brick", "brick2", "clinkers", "grass", "plate"]
METRES = [4., 4., 2.4, 1., 1., 1.6, 1.6, 1.]                 # the fronts already count in whole stones
LIVE = {"car": 24000, "bike": 4500}


def live():
    """Moving things, thinned out: [(name, [(part, mesh)])]. The cyclist in eight positions of her feet."""
    import car, rider, cast
    c = {**cached("car", car.build, "car.py", "shapes.py"), **cached("wheels%.2f" % 0, lambda: car.wheels(0.), "car.py", "shapes.py")}; c = {k: ((m if k != "plate" else cast.plate())[0] * cast.WIDER, *(m if k != "plate" else cast.plate())[1:3]) for k, m in c.items() if k not in ("inside", "person", "groove")}
    def slim(d, n, hem=0.):
        tot = sum(len(m[2]) for m in d.values()); return [(k, m if len(m[2]) < 150 else drive.thin(m, max(30, int(n * (len(m[2]) / tot) ** .75 / sum((len(q[2]) / tot) ** .75 for q in d.values()))), hem)) for k, m in d.items()]
    W = {k: (m[0] * cast.WIDER, *m[1:3]) for k, m in homes.wheels().items()}; own = cached("car", car.build, "car.py", "shapes.py")
    for k in ("rubber", "alloy", "dark", "steel"): c.pop(k, None)
    for k in ("dark", "steel"):
        if k in own: c[k] = (own[k][0] * cast.WIDER, *own[k][1:3])
    turn = lambda d: [(k, m) for k, m in d if k not in ("rubber", "alloy")] + [(k, m) for k, m in W.items() if k != "dark"] + [("trim", W["dark"])]
    out = [("car", turn(slim(c, LIVE["car"], .012)))]
    X_, Xf = (cached("folk%d" % q, lambda: folk.extras(bool(q)), "folk.py", "shapes.py", "rider.py") for q in (0, 1)); onbike = [(k, move(Xf[k], (0, -.10, .078))) for k in ("xlong", "xhat")] + [("xscarf", move(X_["xscarf"], (0, -.10, .078)))]      # the same head, where a cyclist has it
    for i in range(8):
        a = i / 8 * 2 * np.pi; r = {**cached("drive-anna%d" % i, lambda: rider.person(a, .15, 0.), "rider.py", "shapes.py"), **cached("drive-bike%d" % i, lambda: rider.bike(0, .3, a), "rider.py", "shapes.py")}; out.append(("bike%d" % i, slim(r, LIVE["bike"]) + onbike))
    out.append(("tram", list(tram.build().items())))
    # what stands or drives there many times, near and far away
    flat_ = lambda d: [(k, m[:3]) for k, m in d.items()]; other = {k: m for k, m in c.items() if k not in ("lboard", "letter", "plate", "steel", "dark", "seam", "blinkL", "blinkR", "reflector")}; other["platey"] = c["plate"]
    out += [("other", turn(slim(other, 5200, .012))), ("otherfar", flat_(homes.hatch())), ("van", flat_(homes.van()))]
    for i in range(2): out += [("tree%d" % i, flat_(homes.tree(3 + i))), ("tree%dfar" % i, flat_(homes.tree(3 + i, True)))]
    b = cached("bike-parked", lambda: rider.bike(0, .1, 1.2), "rider.py", "shapes.py"); b = {k: move(m, (0, 0, 0), 0, roll=.1) for k, m in b.items() if k != "bag"}; out += [("pbike", slim(b, 1500)), ("pbikefar", slim({k: m for k, m in b.items() if k not in ("spoke", "chrome", "headlight")}, 330))]
    for k, u in (("who", False), ("whou", True)): w = cached("walker-" + k, lambda: city.walker(0., umbrella=u, seed=1), "city.py", "rider.py", "shapes.py"); top = [("umbrella", homes.dome()), ("chrome", w["chrome"][:3])] if u else []; w = {q: m for q, m in w.items() if q not in ("umbrella", "chrome")}; out += [(k, slim(w, 1780) + top + list(X_.items())), (k + "far", slim(w, 360) + top + list(Xf.items()))]
    return out + [(k, list(cached("folk-" + k, f, "folk.py", "shapes.py", "rider.py").items())) for k, f in folk.THINGS.items()]


FAMILY = {"bus": "car", "other": "car", "otherfar": "car", "van": "car", "tree0": "", "tree1": "", "tree0far": "", "tree1far": "", "pbike": "pb", "pbikefar": "pb", "who": "w", "whofar": "w", "whou": "w", "whoufar": "w", "tram": "", "childseat": "w", "bakfiets": "w", "courier": "w", "rollator": "w", "dog": "w"}


def gname(n, k): return ("g:" if n[0] == "g" and n[1:].isdigit() else "") + k


def pal(names, mood):
    """What each material looks like in this mood: colour, roughness, metal, coat, layer, own light, and the windows of far fronts."""
    from cast import rider_materials
    X = {"evening": .10, "night": .78, "morning": .04, "misty": .40}[mood]; F = {**street.finishes(mood)}; night = mood == "night"; C = car_materials(night=night, blink=1.); R = rider_materials(night=night); far = {v: k for k, v in drive.FAR.items()}; out = []
    WALL = {"brick": "#7C483A", "brick2": "#52413D", "brick3": "#9B7D60", "concrete": "#8F9190", "white": "#C9CBC9", "darkmetal": "#33393E", "bronze": "#6A5846"}; room = {"evening": .85, "night": .55, "morning": .5, "misty": .8}[mood]
    for n in names:
        g = n.startswith("g:"); k = n[2:] if g else n.split(".")[-1]; r = [0, 0, 0, .7, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, int(g)]
        if k[:4] == "wall": l, c = homes.WALLS[int(k[4])]; r[0:4] = [*c, .85]; r[6] = LAYERS.index(l)
        elif k[:4] == "late" or k == "shoplit":
            on = {"evening": 1.1, "night": .75, "morning": .8, "misty": 1.1}[mood] if k == "shoplit" else LATE[mood][int(k[4])]; r[0:4] = srgb("#141B20" if not on else "#201A10") + [.04 if not on else .1]
            if on: r[7:10] = [x * ROOM[mood] * .75 * on for x in srgb(("#FFC98A", "#FFE2BC", "#FFB870")[int(k[4])] if k != "shoplit" else "#FFDDAE")]; r[14] = 2.
        elif k == "bark": r[0:4] = srgb("#8F8468") + [.9]; r[14] = 5.
        elif k == "leaf": r[0:4] = srgb("#8A5A24") + [.8]
        elif n[:2] == "w." or n[:3] == "pb." or n[:6] == "bike.x": q = ("w" if n[:6] == "bike.x" else n.split(".")[0]) + "_" + k; r[0:4] = srgb(EXTRA.get(q, EXTRA["pb_dark"])) + [.65 if q[0] == "w" else .35]
        elif k in homes.FINISH: r[0:4] = srgb(homes.FINISH[k][0]) + [homes.FINISH[k][1]]
        elif k in LAYERS and "." not in n: w = X * (k != "grass" and g); r[0:4] = [1 - .5 * min(1, w * 1.3) * (w > .2)] * 3 + [(.8 if w <= .2 else .30 if w < .5 else .16) if k != "grass" else .95]; r[6] = LAYERS.index(k); r[0:3] = [x * c for x, c in zip(r[0:3], (.55, .66, .72) if k == "clinkers" else (1, 1, 1))]
        elif k in far: wl, a, b, c, l = far[k]; r[0:4] = srgb(WALL[wl]) + [.7]; r[10:15] = [a, b, c, l, 1.]; r[7:10] = [x * room * .6 for x in srgb("#FFD9A6")]
        elif k in EXTRA: r[0:4] = srgb(EXTRA[k]) + [.6]
        else:
            d = (C if n.startswith("car.") else R if n.startswith("bike.") else F)[k]; b = d[0]
            if b["type"] == "thindielectric": r[0:6] = [.006, .008, .009, .04, 0, 1]
            elif k == "plate": r[0:4] = [1, 1, 1, .4]; r[6] = LAYERS.index("plate")
            else: r[0:6] = list(b["base_color"]["value"]) + [b["roughness"], b["metallic"], b.get("clearcoat", 0)]
            if len(d) > 1 and d[1]: v = d[1]["radiance"]["value"]; r[7:10] = [min(float(x), 14) for x in v]
            if k in ("lit0", "lit1", "lit2", "lit3"): r[7:10] = [x * room * .75 for x in srgb(("#FFC98A", "#FFE2BC", "#FFB870", "#DCE8F2")[int(k[-1])])]; r[14] = 2.
        if k == "tramglass": r[7:10] = [x * {"evening": .16, "night": .17, "morning": .10, "misty": .20}[mood] for x in srgb("#FFE2B8")]; r[14] = 4.
        out.append([round(float(x), 4) for x in r])
    return out


def street_pack(path, v, n, u, m, t, cell, info):
    """What stands still, written: the triangles in the order of their pieces, so the phone can skip a piece. -> (bytes, triangles)"""
    order = np.argsort(cell, kind="stable"); t = t[order]; cell = cell[order]
    lo, hi = v.min(0), v.max(0); q = np.round((v - lo) / (hi - lo) * 65535).astype("<u2"); uq = np.clip(np.round(u * 128), -32768, 32767).astype("<i2"); info["box"] = [lo.tolist(), hi.tolist()]; info["corners"] = len(v); info["index"] = int(t.size); info["parts"] = [[int(np.searchsorted(cell, c) * 3), int((cell == c).sum() * 3), *[round(float(x), 1) for x in (*v[t[cell == c]].reshape(-1, 3).min(0), *v[t[cell == c]].reshape(-1, 3).max(0))]] for c in np.unique(cell)]
    st = planes(q, "<u2") + planes(uq, "<i2") + m.astype("u1").tobytes() + planes(t.reshape(-1, 1), "<i4"); return pack(path, st), t


def planes(a, ty): b = np.diff(a.astype(np.int64), axis=0, prepend=0).astype(ty); w = b.dtype.itemsize; return b"".join(b[:, i].tobytes()[j::w] for i in range(b.shape[1]) for j in range(w))


def live_pack(path, things, info, mats):
    """Moving things, written. `mats`: all material names; new ones are added to it. info["live"] says where each one is."""
    blob = bytearray()
    for name, parts in things:
        vs, ns, ms, ts, c = [], [], [], [], 0; pre = "bike" if name.startswith("bike") else FAMILY.get(name, name)
        for part, (a, b, f) in parts:
            nm = pre + "." + part if pre else part
            if nm not in mats: mats.append(nm)
            vs.append(a); ns.append(b); ms.append(np.full(len(a), mats.index(nm))); ts.append(f + c); c += len(a)
        a, b, mm, f = np.vstack(vs), np.vstack(ns), np.concatenate(ms), np.vstack(ts); b = b / np.maximum(np.linalg.norm(b, axis=1, keepdims=True), 1e-9); s = float(np.abs(a).max()); info["live"][name] = {"v": len(a), "i": int(f.size), "s": s}
        blob += planes(np.round(a / s * 32767), "<i2") + planes(np.round(b * 127), "i1") + mm.astype("u1").tobytes() + planes(f.reshape(-1, 1), "<i4")
    return pack(path, bytes(blob))


def placed(info, mod):
    """What stands there many times, where people walk, the lamps and the bays of a street."""
    p = mod.props(); hexa = lambda c: [round(x, 3) for x in srgb(c)] if c else None
    num = lambda l: [[round(float(x), 3) if not isinstance(x, (str, type(None))) else hexa(x) for x in q] for q in l]; info["walks"] = num(p.pop("walks")); info["props"] = {k: num(q) for k, q in p.items()}; info["glow"] = num(mod.GLOW); info["lamps"] = [[round(x - 1.6 * np.cos(t), 2), round(y - 1.6 * np.sin(t), 2)] for x, y, t in mod.LAMPS]; info["bays"] = mod.BAYS


def shared():
    os.makedirs(OUT, exist_ok=True); v, n, u, m, t, names = static(); info = {"mats": list(names), "live": {}}
    # corners near each other first, so neighbours are neighbours in the file; cut in pieces so the phone can skip what is behind you
    mid = v[t].mean(1); cell = np.where(mid[:, 0] < -40, np.clip((mid[:, 1] + 210) // 140, 0, 2), np.where((mid[:, 0] < 21) & (np.abs(mid[:, 1]) > 19), 3 + np.clip((mid[:, 1] + 210) // 42, 0, 9), 13 + np.clip((mid[:, 0] - 9) // 44, 0, 6))).astype(int)
    size = {}; size["street"], t = street_pack(f"{OUT}/street.bin.gz", v, n, u, m, t, cell, info)
    size["cars and people"] = live_pack(f"{OUT}/live.bin.gz", live(), info, info["mats"]); info["layers"] = METRES; placed(info, drive); json.dump(info, open(f"{OUT}/shared.json", "w"), separators=(",", ":")); size["list"] = os.path.getsize(f"{OUT}/shared.json")
    import cast; strip = []
    for l in LAYERS:
        if l == "grass":
            gs = np.random.default_rng(4); g = ground.noise(512, 6, 90, 7, .7)[..., None]; f = ground.noise(512, 200, 91, 2)[..., None]; h = ground.noise(512, 60, 93, 4)[..., None]; c = np.array(srgb("#5B6B30")) * np.clip(1 + .35 * g + .75 * f + .35 * h, .1, 2.6)
        elif l == "plate": c = np.asarray(Image.fromarray((np.array(cast.plate_picture()["bitmap"]) * 255).clip(0, 255).astype("u1")).resize((512, 512))) / 255.
        else: c = [np.load(x) if isinstance(x, str) else x for x in cached("tx-" + l, lambda: ground.clinkers(2048), "ground.py")][0]; q_ = c.shape[0] // 512; c = c.reshape(512, q_, 512, q_, 3).mean((1, 3))
        strip.append(np.where(c < .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055))
    Image.fromarray((np.vstack(strip) * 255).clip(0, 255).astype("u1")).save(f"{OUT}/surfaces.webp", quality=72, method=6); size["surfaces"] = os.path.getsize(f"{OUT}/surfaces.webp")
    for mood in ("evening", "night", "morning", "misty"): json.dump(pal(info["mats"], mood), open(f"{OUT}/{mood}-mats.json", "w"), separators=(",", ":"))
    print("shared", {k: round(x / 1024) for k, x in size.items()}, "KB together", round(sum(size.values()) / 1024), "| street", len(t), "triangles,", {k: x["i"] // 3 for k, x in info["live"].items() if k in ("car", "bike0", "tram", "other", "otherfar", "tree0", "tree0far", "who", "whofar", "van")}, len(info["mats"]), "materials")


if __name__ == "__main__":
    for q in sys.argv[1:]: shared() if q == "shared" else bake(q)
