"""Works out the light of the drive in advance and packs everything the phone needs.
python3 bake.py shared evening night morning   writes to look/a2/drive/data (sizes are printed). still.py makes the rendered pictures."""
import gzip, json, os, sys, time
import numpy as np
from draw import *
import drive, drjit as dr, sky, street, ground, city
from cast import car_materials
from shapes import move
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("KLAAR_OUT", os.path.join(HERE, "..", "a2", "drive", "data"))
EXTRA = {"pb_dark": "#17191B", "pb_frame": "#24433F", "pb_chrome": "#A0A5A8", "pb_taillight": "#7A0D0B", "coat0": "#2B3A55", "coat1": "#7A3B2E", "coat2": "#54584A", "w_trousers": "#262A30", "w_shoes": "#1A1A1A", "w_skin": "#B9866A", "w_hair": "#3A2A20", "w_umbrella": "#7E2A30", "w_chrome": "#999999"}
PROBES = [(1.6, y) for y in range(-90, -9, 10)] + [(4., -3.)] + [(x, -1.45) for x in range(12, 213, 10)]
REG = [(14., -12., 236., 24., .1), (-16., -100., 14., 70., .1), (138., 24., 162., 90., .15)]            # x0 y0 x1 y1 step: the light on the ground, B lies flat, A and C are turned


sky.MOODS["evening"]["sun"] = (-82, 12)                 # the evening sun shines down the second street
def air(mood): return cached("sky-drive2-" + mood, lambda: sky.make(mood, 1024), "sky.py", "ground.py")


def scene(mood, extra=None, grass=False):
    """The full version for the renderer, one mesh per material."""
    F = street.finishes(mood); X = street.surfaces(mood); by = {}; D = {}
    for n, m, k in drive.items(mood):
        u = m[3] if len(m) > 3 else np.zeros((len(m[0]), 2)); z = street.SIZE.get(k); u = u / np.array(z) if z and len(m) > 3 else u; by.setdefault(k, []).append((m[0], m[1], m[2], u))
    for k, l in by.items():
        c = np.cumsum([0] + [len(m[0]) for m in l]); m = (np.vstack([q[0] for q in l]), np.vstack([q[1] for q in l]), np.vstack([q[2] + c[i] for i, q in enumerate(l)]), np.vstack([q[3] for q in l])); b = X.get(k)
        if k.startswith("leaf"): D[k] = mesh(m[:3], two(pbr(street.LEAVES[mood][int(k[-1])], .6, 0, .3)))
        elif k in EXTRA: D[k] = mesh(m[:3], two(pbr(EXTRA[k], .6)))
        elif isinstance(b, tuple): D[k] = mesh(m, two(b[0]), b[1])
        elif b: D[k] = mesh(m, two(b))
        else: D[k] = mesh(m[:3], two(F[k][0]), F[k][1] if len(F[k]) > 1 else None)
    if grass:
        import shapely.geometry as sg
        for i, m in enumerate(cached("drive-grass", lambda: street.blades(sg.box(3.33, -24, 4.87, -6.5).union(sg.box(3.33, 6.2, 4.87, 12)), .10, 4200), "street.py")): D["blade%d" % i] = mesh(m, two(pbr(street.LAWN[mood][i], .5, 0, .3)))
    e = air(mood); D["sky"] = {"type": "envmap", "bitmap": mi.Bitmap(np.ascontiguousarray(e)), "to_world": T().rotate([1, 0, 0], 90)}
    D["land"] = {"type": "rectangle", "to_world": T().translate([600, 300, -.4]).scale([900, 900, 1]), "bsdf": pbr("#4A4C4B", .8)}; D["water"] = {"type": "rectangle", "to_world": T().translate([-90, 250, -1.6]).scale([75, 420, 1]), "bsdf": pbr("#0F1B1E", .08, 0, .6)}
    return {"type": "scene", **D, **(extra or {})}


def light(sc, p, n, spp, seed=0):
    """Light that falls on each point, divided by pi: straight from lamps, sun and sky, plus what comes back from the street."""
    I = PATH(); out = np.zeros((len(p), 3), np.float32); R = 8; B = 250000        # batches of one size, so the renderer builds its program once
    for b in range(0, len(p), B):
        i = np.arange(b, b + B) % len(p); m = min(B, len(p) - b); a = (p[i] + n[i] * .02).astype(np.float32); c = n[i].astype(np.float32); acc = 0.
        for k in range(max(1, spp // R)):
            P, Nn = dr.repeat(mi.Point3f(*a.T), R), dr.repeat(mi.Normal3f(*c.T), R); s = mi.load_dict({"type": "independent"}); s.seed(seed * 1000 + b // B * 100 + k, B * R); fr = mi.Frame3f(Nn)
            si = dr.zeros(mi.SurfaceInteraction3f, B * R); si.p = P; si.n = Nn; si.sh_frame = fr; si.t = mi.Float(1.); ds, w = sc.sample_emitter_direction(si, s.next_2d(), True)
            L = I.sample(sc, s, mi.Ray3f(P, fr.to_world(mi.warp.square_to_cosine_hemisphere(s.next_2d()))))[0]; q = dr.minimum(mi.Color3f(w * dr.maximum(dr.dot(ds.d, Nn), 0) / dr.pi), 60) + dr.minimum(mi.Color3f(L), 12)
            acc = acc + np.nan_to_num(np.array(dr.block_sum(dr.select(dr.isfinite(q), q, 0), R)))
        acc = (acc.T if acc.shape[0] == 3 else acc) / (max(1, spp // R) * R); out[b:b + m] = acc[:m]
    return out


_path = []
def PATH(**k):
    if not _path: _path.append(mi.load_dict({"type": "path", "max_depth": 5, "hide_emitters": True}))
    return _path[0]


def enc(x, m): return np.clip(np.sqrt(np.maximum(x, 0) / m) * 255 + .5, 0, 255).astype("u1")


def pack(path, raw): b = gzip.compress(raw, 9, mtime=0); open(path, "wb").write(b); return len(b)


def static():
    """What stands still, once for all moods except the light: positions, corners, materials."""
    V, N_, U, M, I, k, names = [], [], [], [], [], 0, []
    for n, m, mat in drive.items("evening", True):
        mat = gname(n, mat)
        if mat not in names: names.append(mat)
        v, nn, t = m[:3]; u = m[3] if len(m) > 3 and mat not in ("lit0", "lit1", "lit2", "lit3") or mat.startswith("far") else (m[3] if len(m) > 3 else v[:, :2]); V.append(v); N_.append(nn); U.append(u); M.append(np.full(len(v), names.index(mat))); I.append(t + k); k += len(v)
    return np.vstack(V), np.vstack(N_), np.vstack(U), np.concatenate(M), np.vstack(I), names


def bake(mood, again=False):
    t0 = time.time(); os.makedirs(OUT, exist_ok=True); sc = mi.load_dict(scene(mood)); print(mood, "scene", round(time.time() - t0), "s", flush=True); size = {}
    top = 1. if mood == "night" else 6.                    # the brightest thing a mirror picture can hold. Night is dark, so it gets a finer scale
    if again: old = json.load(open(f"{OUT}/{mood}.json")); mx, gm = old["light"], old["ground"]     # only the mirrors and the sky once more
    else:
        v, n, u, m, t, names = static(); mid = v[t].mean(1); w = np.zeros((len(v), 3)); c = np.zeros(len(v))
        for q in range(3): np.add.at(w, t[:, q], mid); np.add.at(c, t[:, q], 1)
        p = v + (w / np.maximum(c, 1)[:, None] - v) * .15; n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); E = np.zeros((len(v), 3), np.float32); leaf = np.array([x.startswith("leaf") for x in names])[m]; sel = v[:, 2] > -9
        E = light(sc, p, n, 96 if mood != "night" else 160); E[leaf] = .55 * E[leaf] + .45 * light(sc, p[leaf], -n[leaf], 48); print("  corners", len(v), round(time.time() - t0), "s", flush=True)
        mx = float(np.percentile(E.max(1), 99.7)); a = enc(E, mx); size["light"] = pack(f"{OUT}/{mood}.bin.gz", np.concatenate([np.diff(a[:, k].astype(np.int16), prepend=0).astype("u1") for k in range(3)]).tobytes())
        al = np.zeros((660, 2220, 3), np.float32)
        for i, (x0, y0, x1, y1, s) in enumerate(REG):
            gx, gy = np.meshgrid(np.arange(x0 + s / 2, x1, s), np.arange(y0 + s / 2, y1, s)); q = np.column_stack([gx.ravel(), gy.ravel(), np.full(gx.size, .13)]); e = np.vstack([light(sc, k, np.tile([0, 0, 1.], (len(k), 1)), 32 if mood != "night" else 64, 9 + j) for j, k in enumerate([q])]).reshape(*gx.shape, 3).astype(np.float32); e = clean(e, np.ones_like(e) * .5, np.zeros_like(e) + [0, 0, 1.])
            if i == 0: al[:360, :2220] = e
            elif i == 1: al[360:660, :1700] = e.transpose(1, 0, 2)
            else: al[360:520, 1700:2140] = e.transpose(1, 0, 2)
            print("  ground", i, round(time.time() - t0), "s", flush=True)
        gm = float(np.percentile(al.max(2), 99.8)); Image.fromarray(enc(al, gm)).save(f"{OUT}/{mood}-ground.webp", quality=78, method=6); size["ground"] = os.path.getsize(f"{OUT}/{mood}-ground.webp")
    # what a car sees at places along the road, for its reflections and its light
    h = 64; th, ph = np.meshgrid((np.arange(h) + .5) / h * np.pi, (np.arange(2 * h) + .5) / (2 * h) * 2 * np.pi, indexing="ij"); d = np.stack([np.sin(ph) * np.sin(th), np.cos(ph) * np.sin(th), np.cos(th)], -1).reshape(-1, 3); I = mi.load_dict({"type": "path", "max_depth": 5}); at, cubes = [], []; axes = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1.)])
    for x, y in PROBES:
        s = mi.load_dict({"type": "independent"}); D = mi.Vector3f(*d.T.astype(np.float32)); s.seed(3, len(d) * 64)
        e = np.array(dr.block_sum(dr.minimum(mi.Color3f(I.sample(sc, s, mi.Ray3f(mi.Point3f(x, y, 1.2), dr.repeat(D, 64)))[0]), 30), 64)); e = (e.T if e.shape[0] == 3 else e) / 64
        w = np.sin(th).ravel() * (np.pi / h) ** 2; cubes.append([[float(q) for q in ((np.minimum(e, 12) * (np.maximum(d @ a, 0) * w)[:, None]).sum(0) / np.pi)] for a in axes]); at.append(clean(e.reshape(h, 2 * h, 3).astype(np.float32), np.ones((h, 2 * h, 3), np.float32) * .5, d.reshape(h, 2 * h, 3).astype(np.float32)))
    at = np.vstack(at); Image.fromarray(enc(at, top)).save(f"{OUT}/{mood}-mirror.webp", quality=86, method=6); size["mirror"] = os.path.getsize(f"{OUT}/{mood}-mirror.webp"); print("  mirrors", round(time.time() - t0), "s", flush=True)
    e = air(mood); dirs = sky.toward(*sky.MOODS[mood]["sun"]); thr = np.where(e[..., 0] > 1000, 1, 0); sr = np.sin((np.arange(1024) + .5) / 1024 * np.pi)[:, None] * (np.pi / 1024) ** 2; sun = (e * (thr * sr)[..., None]).sum((0, 1)) / np.pi
    s2 = np.minimum(e[:560].reshape(560, 1024, 2, 3).mean(2), 6); Image.fromarray(enc(s2, top)).save(f"{OUT}/{mood}-sky.webp", quality=80, method=6); size["sky"] = os.path.getsize(f"{OUT}/{mood}-sky.webp")
    g = street.GRADE[mood]; F = street.finishes(mood); json.dump({"top": top, "light": mx, "ground": gm, "sun": [float(x) for x in sun], "sunDir": [float(x) for x in dirs], "ev": g["ev"], "haze": [list(map(float, srgb(g["haze"][0]))), g["haze"][1], g["haze"][2]], "tint": g["tint"], "leaves": [srgb(c) for c in street.LEAVES[mood]], "cubes": np.round(cubes, 4).tolist()}, open(f"{OUT}/{mood}.json", "w"), separators=(",", ":"))
    size["numbers"] = os.path.getsize(f"{OUT}/{mood}.json"); print(mood, {k: round(q / 1024) for k, q in size.items()}, "KB together", round(sum(size.values()) / 1024), round(time.time() - t0), "s", flush=True)


# ---------- what all moods share: shapes, surfaces, the car, the cyclist, the tram ----------
LAYERS = ["asphalt", "redasphalt", "tiles", "brick", "brick2", "brick3", "grass", "plate"]
METRES = [4., 4., 2.4, 1., 1., 1., 1.6, 1.]                 # the fronts already count in whole stones
LIVE = {"car": 15000, "bike": 4600, "tram": 5200}


def live():
    """Moving things, thinned out: [(name, [(part, mesh)])]. The cyclist in eight positions of her feet."""
    import car, rider, cast
    c = {**cached("car", car.build, "car.py", "shapes.py"), **cached("wheels%.2f" % 0, lambda: car.wheels(0.), "car.py", "shapes.py")}; c = {k: ((m if k != "plate" else cast.plate())[0] * cast.WIDER, *(m if k != "plate" else cast.plate())[1:3]) for k, m in c.items() if k not in ("inside", "person", "groove")}
    def slim(d, n):
        tot = sum(len(m[2]) for m in d.values()); return [(k, m if len(m[2]) < 150 else drive.thin(m, max(30, int(n * (len(m[2]) / tot) ** .75 / sum((len(q[2]) / tot) ** .75 for q in d.values()))))) for k, m in d.items()]
    out = [("car", slim(c, LIVE["car"]))]
    for i in range(8):
        a = i / 8 * 2 * np.pi; r = {**cached("drive-anna%d" % i, lambda: rider.person(a, .15, 0.), "rider.py", "shapes.py"), **cached("drive-bike%d" % i, lambda: rider.bike(0, .3, a), "rider.py", "shapes.py")}; out.append(("bike%d" % i, slim(r, LIVE["bike"])))
    out.append(("tram", slim(cached("tram", city.tram, "city.py", "shapes.py"), LIVE["tram"]))); return out


def gname(n, k): return ("g:" if n[0] == "g" and n[1:].isdigit() else "") + k


def pal(names, mood):
    """What each material looks like in this mood: colour, roughness, metal, coat, layer, own light, and the windows of far fronts."""
    from cast import rider_materials
    X = {"evening": .10, "night": .78, "morning": .40}[mood]; F = {**street.finishes(mood)}; night = mood == "night"; C = car_materials(night=night, blink=1.); R = rider_materials(night=night); far = {v: k for k, v in drive.FAR.items()}; out = []
    WALL = {"brick": "#7C483A", "brick2": "#52413D", "brick3": "#9B7D60", "concrete": "#8F9190", "white": "#C9CBC9", "darkmetal": "#33393E", "bronze": "#6A5846"}; room = {"evening": .85, "night": .55, "morning": .8}[mood]
    for n in names:
        g = n.startswith("g:"); k = n[2:] if g else n.split(".")[-1]; r = [0, 0, 0, .7, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, int(g)]
        if k in LAYERS and "." not in n: w = X * (k != "grass" and g); r[0:4] = [1 - .5 * min(1, w * 1.3) * (w > .2)] * 3 + [(.8 if w <= .2 else .30 if w < .5 else .16) if k != "grass" else .95]; r[6] = LAYERS.index(k)
        elif k in far: wl, a, b, c, l = far[k]; r[0:4] = srgb(WALL[wl]) + [.7]; r[10:15] = [a, b, c, l, 1.]; r[7:10] = [x * room * .6 for x in srgb("#FFD9A6")]
        elif k in EXTRA: r[0:4] = srgb(EXTRA[k]) + [.6]
        elif k.startswith("leaf"): r[0:4] = srgb(street.LEAVES[mood][int(k[-1])]) + [.7]
        else:
            d = (C if n.startswith("car.") else R if n.startswith("bike.") else F)[k]; b = d[0]
            if b["type"] == "thindielectric": r[0:6] = [.006, .008, .009, .04, 0, 1]
            elif k == "plate": r[0:4] = [1, 1, 1, .4]; r[6] = LAYERS.index("plate")
            else: r[0:6] = list(b["base_color"]["value"]) + [b["roughness"], b["metallic"], b.get("clearcoat", 0)]
            if len(d) > 1 and d[1]: v = d[1]["radiance"]["value"]; r[7:10] = [min(float(x), 14) for x in v]
            if k in ("lit0", "lit1", "lit2", "lit3"): r[7:10] = [x * room * .75 for x in srgb(("#FFC98A", "#FFE2BC", "#FFB870", "#DCE8F2")[int(k[-1])])]; r[14] = 2.
        out.append([round(float(x), 4) for x in r])
    return out


def shared():
    os.makedirs(OUT, exist_ok=True); v, n, u, m, t, names = static(); blob = bytearray(); info = {"mats": list(names), "live": {}}
    # corners near each other first, so neighbours are neighbours in the file; cut in pieces so the phone can skip what is behind you
    mid = v[t].mean(1); cell = np.where(mid[:, 0] < 9, np.clip((mid[:, 1] + 140) // 40, 0, 8), 9 + np.clip((mid[:, 0] - 9) // 40, 0, 7)).astype(int); order = np.argsort(cell, kind="stable"); t = t[order]; cell = cell[order]
    lo, hi = v.min(0), v.max(0); q = np.round((v - lo) / (hi - lo) * 65535).astype("<u2"); uq = np.clip(np.round(u * 128), -32768, 32767).astype("<i2"); info["box"] = [lo.tolist(), hi.tolist()]; info["corners"] = len(v); info["index"] = int(t.size); info["parts"] = [[int(np.searchsorted(cell, c) * 3), int((cell == c).sum() * 3), *[round(float(x), 1) for x in (*v[t[cell == c]].reshape(-1, 3).min(0), *v[t[cell == c]].reshape(-1, 3).max(0))]] for c in np.unique(cell)]
    dl = lambda a: np.diff(a.astype(np.int64), axis=0, prepend=0)
    def planes(a, ty): b = dl(a).astype(ty); w = b.dtype.itemsize; return b"".join(b[:, i].tobytes()[j::w] for i in range(b.shape[1]) for j in range(w))
    st = planes(q, "<u2") + planes(uq, "<i2") + m.astype("u1").tobytes() + planes(t.reshape(-1, 1), "<i4"); size = {"street": pack(f"{OUT}/street.bin.gz", st)}
    k = 0
    for name, parts in live():
        vs, ns, ms, ts, c = [], [], [], [], 0; pre = "bike" if name.startswith("bike") else name
        for part, (a, b, f) in parts:
            nm = (pre + "." + part) if pre != "tram" else part
            if nm not in info["mats"]: info["mats"].append(nm)
            vs.append(a); ns.append(b); ms.append(np.full(len(a), info["mats"].index(nm))); ts.append(f + c); c += len(a)
        a, b, mm, f = np.vstack(vs), np.vstack(ns), np.concatenate(ms), np.vstack(ts); b = b / np.maximum(np.linalg.norm(b, axis=1, keepdims=True), 1e-9); s = float(np.abs(a).max()); info["live"][name] = {"v": len(a), "i": int(f.size), "s": s}
        blob += planes(np.round(a / s * 32767), "<i2") + planes(np.round(b * 127), "i1") + mm.astype("u1").tobytes() + planes(f.reshape(-1, 1), "<i4")
    size["cars and people"] = pack(f"{OUT}/live.bin.gz", bytes(blob)); info["layers"] = METRES; json.dump(info, open(f"{OUT}/shared.json", "w"), separators=(",", ":")); size["list"] = os.path.getsize(f"{OUT}/shared.json")
    import cast; strip = []
    for l in LAYERS:
        if l == "grass":
            gs = np.random.default_rng(4); g = ground.noise(512, 6, 90, 7, .7)[..., None]; f = ground.noise(512, 200, 91, 2)[..., None]; h = ground.noise(512, 60, 93, 4)[..., None]; c = np.array(srgb("#5B6B30")) * np.clip(1 + .35 * g + .75 * f + .35 * h, .1, 2.6)
        elif l == "plate": c = np.asarray(Image.fromarray((np.array(cast.plate_picture()["bitmap"]) * 255).clip(0, 255).astype("u1")).resize((512, 512))) / 255.
        else: c = [np.load(x) if isinstance(x, str) else x for x in cached("tx-" + l, lambda: 1 / 0, "ground.py")][0]; q_ = c.shape[0] // 512; c = c.reshape(512, q_, 512, q_, 3).mean((1, 3))
        strip.append(np.where(c < .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055))
    Image.fromarray((np.vstack(strip) * 255).clip(0, 255).astype("u1")).save(f"{OUT}/surfaces.webp", quality=72, method=6); size["surfaces"] = os.path.getsize(f"{OUT}/surfaces.webp")
    for mood in ("evening", "night", "morning"): json.dump(pal(info["mats"], mood), open(f"{OUT}/{mood}-mats.json", "w"), separators=(",", ":"))
    print("shared", {k: round(x / 1024) for k, x in size.items()}, "KB together", round(sum(size.values()) / 1024), "| street", len(t), "triangles,", {k: x["i"] // 3 for k, x in info["live"].items() if k in ("car", "bike0", "tram")}, len(info["mats"]), "materials")


if __name__ == "__main__":
    for q in sys.argv[1:]: shared() if q == "shared" else bake(q.split("+")[0], q.endswith("+"))       # night+ makes only the mirrors and the sky again
