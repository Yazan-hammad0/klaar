"""Buildings, trees, tram, lamps: our own Rotterdam, not a copy of one real street."""
import numpy as np
from shapes import *


class Quads:
    """Collects flat pieces per material. Texture coordinates are metres."""
    def __init__(self): self.d = {}
    def add(self, mat, p, a, b, uv=None):
        p, a, b = np.broadcast_arrays(*(np.atleast_2d(np.asarray(k, float)) for k in (p, a, b)))
        n = np.cross(a, b); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); la, lb = np.linalg.norm(a, axis=1), np.linalg.norm(b, axis=1)
        ua, ub = a / np.maximum(la, 1e-9)[:, None], b / np.maximum(lb, 1e-9)[:, None]; o = np.stack([(p * ua).sum(1), (p * ub).sum(1)], 1) if uv is None else np.broadcast_to(uv, (len(p), 2)) + 0.
        z = np.zeros(len(p)); v = np.stack([p, p + a, p + a + b, p + b], 1); t = np.stack([o, o + np.stack([la, z], 1), o + np.stack([la, lb], 1), o + np.stack([z, lb], 1)], 1)
        self.d.setdefault(mat, []).append((v.reshape(-1, 3), np.repeat(n, 4, 0), t.reshape(-1, 2)))
    def box(self, mat, lo, hi):
        lo, hi = np.broadcast_arrays(np.atleast_2d(np.asarray(lo, float)), np.atleast_2d(np.asarray(hi, float))); s = hi - lo; X, Y, Z = (s * e for e in np.eye(3))
        for p, a, b in ((lo, Y, X), (lo + Z, X, Y), (lo, X, Z), (lo + Y, Z, X), (lo, Z, Y), (lo + X, Y, Z)): self.add(mat, p, a, b)
    def mesh(self, m, at=None):
        v, n, t = (np.vstack(k) for k in zip(*self.d[m])); i = np.arange(0, len(v), 4)[:, None]; return v, n, np.vstack([i + [0, 1, 2], i + [0, 2, 3]]), t
    def all(self): return {k: self.mesh(k) for k in self.d}


def facade(Q, o, along, W, H, z0=0., bay=3.6, floor=3.3, win=(2.4, 2.0), sill=.75, deep=.22, wall="brick", frame="frame", mull=1, lit=.0, seed=0, band=None, fins=0., balcony=0.):
    """One front of a building. o: left corner on the ground seen from outside; along: direction to the right."""
    r = np.random.default_rng(seed); a = np.array(along, float); a /= np.linalg.norm(a); out = np.array([a[1], -a[0], 0]); up = np.array([0, 0, 1.]); o = np.array(o, float) + up * z0
    nb, nf = max(1, int(round(W / bay))), max(1, int(round(H / floor))); bw, fh = W / nb, H / nf; ww, wh = min(win[0], bw - .15), min(win[1], fh - .15); sl = min(sill, fh - wh - .05)
    i, j = (k.ravel()[:, None] for k in np.meshgrid(np.arange(nb), np.arange(nf))); c = o + a * (i * bw) + up * (j * fh); m = (bw - ww) / 2
    Q.add(wall, c, a * m, up * fh); Q.add(wall, c + a * (m + ww), a * m, up * fh); Q.add(wall, c + a * m, a * ww, up * sl); Q.add(wall, c + a * m + up * (sl + wh), a * ww, up * (fh - sl - wh))
    w = c + a * m + up * sl; inn = -out * deep
    Q.add(wall, w + inn, -inn, up * wh); Q.add(wall, w + a * ww, inn, up * wh); Q.add("stone", w, inn * 1.0, a * ww) if False else Q.add("stone", w + inn, a * ww, -inn); Q.add(wall, w + up * wh, a * ww, inn)
    tilt = r.normal(0, .004, (len(i), 2)); g = w + inn; blind = r.random(len(i)) < .28; mask = r.random(len(i)) < lit * r.choice([.25, .7, 1.6], nf, p=[.45, .3, .25])[j[:, 0]] if nf > 9 else r.random(len(i)) < lit; k = r.integers(0, 4, len(i))
    for q_, s in (("glass", ~mask & ~blind), ("blind", ~mask & blind)):
        if s.any(): Q.add(q_, g[s], a * ww + out * tilt[s, :1] * ww, up * wh + out * tilt[s, 1:] * wh)
    for q in range(4):
        s = mask & (k == q)
        if s.any(): Q.add("lit%d" % q, g[s], a * ww, up * wh, np.column_stack([r.uniform(0, 16, s.sum()), 0 * g[s][:, 0]]))
    f = .055
    def bar(p, x, z): e = np.abs(a) ; lo = p; Q.add(frame, lo + out * .05, a * x, up * z); Q.add(frame, lo, out * .05, up * z); Q.add(frame, lo + a * x + out * .05, -out * .05, up * z); Q.add(frame, lo + up * z + out * .05, a * x, -out * .05)
    bar(g, f, wh); bar(g + a * (ww - f), f, wh); bar(g, ww, f); bar(g + up * (wh - f), ww, f)
    for q in range(1, mull + 1): bar(g + a * (ww * q / (mull + 1) - f / 2), f, wh)
    if band:                                             # a stone or steel line at every floor
        jj = np.arange(nf + 1)[:, None]; p = o + up * (jj * fh - .10); Q.add(band, p + out * .10, a * W + 0 * p, up * .22); Q.add(band, p + up * .22 + out * .10, a * W + 0 * p, -out * .10); Q.add(band, p, a * W + 0 * p, out * .10)
    if fins:
        ii = np.arange(nb + 1)[:, None]; p = o + a * (ii * bw - .06); Q.add(frame, p + out * fins, a * .12 + 0 * p, up * H); Q.add(frame, p, out * fins + 0 * p, up * H); Q.add(frame, p + a * .12 + out * fins, -out * fins + 0 * p, up * H)
    if balcony:
        s = (r.random(len(i)) < balcony) & (j[:, 0] > 0); p = c[s] + a * .1; L = bw - .2
        if s.any():
            Q.add("stone", p + out * 1.3, a * L, up * .18); Q.add("stone", p, a * L, out * 1.3); Q.add("stone", p + up * .18 + out * 1.3, a * L, -out * 1.3); Q.add("rail", p + up * .18 + out * 1.28, a * L, up * 1.0); Q.add("rail", p + up * .18, out * 1.28, up * 1.0); Q.add("rail", p + up * .18 + a * L + out * 1.28, -out * 1.28, up * 1.0)


def block(Q, x0, y0, x1, y1, H, seed=0, roof="roof", top=.9, wall="brick", z0=0., faces="WSEN", **k):
    """A building: four fronts and a roof with a rim."""
    side = {"S": ((x0, y0, 0), (1, 0, 0), x1 - x0), "E": ((x1, y0, 0), (0, 1, 0), y1 - y0), "N": ((x1, y1, 0), (-1, 0, 0), x1 - x0), "W": ((x0, y1, 0), (0, -1, 0), y1 - y0)}
    for n, f in enumerate(faces): o, a, W = side[f]; facade(Q, o, a, W, H, z0=z0, seed=seed * 7 + n, wall=wall, **k)
    z = z0 + H; Q.add(roof, (x0, y0, z), (x1 - x0, 0, 0), (0, y1 - y0, 0))
    if H > 55:                                           # towers end in a stepped crown, each a little different
        r = np.random.default_rng(seed + 900); a, b = (x1 - x0) * r.uniform(.12, .3), (y1 - y0) * r.uniform(.10, .25); hh = r.uniform(5, 14); k2 = k | dict(win=(k["win"][0], 2.2), band=None, balcony=0)
        block(Q, x0 + a, y0 + b, x1 - a * r.uniform(.2, 1), y1 - b, min(hh, 14), seed + 77, wall=wall, z0=z, faces=faces, top=0, **k2); Q.box("frame", (x0 + a * 2, y0 + b * 2, z + hh), (x0 + a * 2 + .5, y0 + b * 2 + .5, z + hh + r.uniform(6, 16)))
    if top: t = .3; Q.box(wall, [(x0, y0, z), (x0, y1 - t, z), (x0, y0, z), (x1 - t, y0, z)], [(x1, y0 + t, z + top), (x1, y1, z + top), (x0 + t, y1, z + top), (x1, y1, z + top)])


def tree(seed, h=9., leaves=9000, wind=0., size=.075, spread=1.):
    """A street tree: branches that split, and small leaves around the thin ones."""
    r = np.random.default_rng(seed); wood, tips = [], []
    def grow(p, d, l, rad, depth):
        pts = [p]; q = p.copy(); e = d.copy()
        for _ in range(5): e = e + r.normal(0, .07, 3) + np.array([wind * .05, 0, .02]); e /= np.linalg.norm(e); q = q + e * l / 5; pts.append(q)
        wood.append(tube(np.array(pts), np.linspace(rad, rad * .68, 6), max(5, 11 - 2 * depth)))
        if depth >= 2: tips.extend(pts[2:])
        if depth == 5: return
        for k in range(3 if depth < 3 else 2):
            t = r.uniform(.35, .75) * spread; b = r.uniform(0, 6.28); s = np.cross(e, [np.cos(b), np.sin(b), .1]); s /= np.linalg.norm(s); w = e * np.cos(t) + s * np.sin(t); w[2] += .12; grow(pts[-1] if k else pts[-2], w / np.linalg.norm(w), l * r.uniform(.66, .86), rad * .62, depth + 1)
    grow(np.zeros(3), np.array([0, 0, 1.]), h * .27, h * .0135, 0)
    out = {"bark": join(wood)}
    if leaves:
        T_ = np.array(tips); c = T_[r.integers(0, len(T_), leaves)] + r.normal(0, .20, (leaves, 3)); a = r.normal(0, 1, (leaves, 3)) + [wind * 1.5, 0, 0]; a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(a, r.normal(0, 1, (leaves, 3))); b /= np.linalg.norm(b, axis=1, keepdims=True); s = size * r.uniform(.6, 1.3, (leaves, 1))
        v = np.stack([c - a * s, c + b * s * .55, c + a * s, c - b * s * .55], 1).reshape(-1, 3); n = np.cross(a, b); out_ = c - T_.mean(0); out_ /= np.linalg.norm(out_, axis=1, keepdims=True); n = n * np.sign((n * out_).sum(1, keepdims=True)) * .5 + out_ * .8; n /= np.linalg.norm(n, axis=1, keepdims=True)
        i = np.arange(leaves)[:, None] * 4; t = np.vstack([i + [0, 1, 2], i + [0, 2, 3]]); g = r.integers(0, 3, leaves)
        for k in range(3): s = np.isin(t[:, 0] // 4, np.where(g == k)[0]); out["leaf%d" % k] = tidy(v, np.repeat(n, 4, 0), t[s])
    return out


def tram(length=24.):
    """A low-floor tram of our own design. Faces -y, stands on the rails."""
    L = length / 2
    def f(x, y, z):
        nose = np.clip((np.abs(y) - (L - 2.6)) / 2.6, 0, 1); w = 1.2 - .17 * nose ** 2.2 - .05 * np.clip((z - 1.6) / 1.8, 0, 1) ** 2; top = 3.42 - .45 * nose ** 2
        lean = L - .75 * np.clip((z - 1.05) / 2.2, 0, 1) ** 1.5 - .10 * np.clip((.9 - z) / .6, 0, 1); d = smax(np.abs(x) - w, np.maximum(z - top, .28 - z), .16); d = smax(d, np.abs(y) - lean, .22)
        joint = np.abs(np.abs(y) - L * .36); return np.maximum(d, .07 - joint) if False else smax(d, -(np.hypot(joint, 0) - .10) if False else d - 1, .001)
    m = surface(f, (-1.3, -L - .1, .2), (1.3, L + .1, 3.5), .05, 2); out = {}
    X, Y, Z = m[0].T; side = np.maximum(.8 - np.abs(X), np.abs(Y) - (L - 1.5)); band = np.maximum(np.maximum(1.22 - Z, Z - 2.62), side); post = .055 - np.abs((Y + .8) % 1.6 - .8); gl, m = split(*m, np.maximum(band, post))
    X, Y, Z = m[0].T; fr = np.maximum(np.maximum(1.18 - Z, Z - 2.75), (L - 1.42) - np.abs(Y)); g2, m = split(*m, fr); out["tramglass"] = gl; out["tramscreen"] = g2; out["tramsign"] = join([box(-.62, s * (L - .55) - .30, 2.93, .62, s * (L - .55) + .02 * s + .0, 3.13) for s in (-1, 1)])
    X, Y, Z = m[0].T; lo, m = split(*m, Z - .62); out["tramdark"] = lo; X, Y, Z = m[0].T; st, m = split(*m, np.maximum(np.abs(Z - .80) - .075, .3 - np.abs(X))); out["tramline"] = st; out["trambody"] = m
    lamps = [box(k * .72 - .16, s * (L - .06) - .03, .92, k * .72 + .16, s * (L - .06) + .03, 1.0) for k in (-1, 1) for s in (-1, 1)]; out["tramlamp"] = join(lamps[0::2]); out["trampan"] = join([tube([(-.7, 0, 3.4), (0, .5, 4.1), (0, -.3, 5.2)], .03), tube([(.7, 0, 3.4), (0, .5, 4.1)], .03), tube([(-.8, -.3, 5.2), (.8, -.3, 5.2)], .03)]); return out


def walker(phase=.6, coat=None, umbrella=False, seed=0):
    """Someone walking towards +y."""
    from rider import cone, blob, bend
    hip = np.array([0, 0, .93]); r = np.random.default_rng(seed); out = {}
    legs, arms = [], []
    for k in (-1, 1):
        a = np.sin(phase) * k * .30; f = np.array([k * .07, a, .09 + max(0, -a) * .28]); h = hip + [k * .085, 0, 0]; legs.append((h, bend(h, f, .43, .43, (0, 1, 0)), f)); s = np.array([k * .185, .02, 1.42]); w = np.array([k * .23, -a * .75 + .06, .93])
        if umbrella and k > 0: w = np.array([.14, .20, 1.22])
        arms.append((s, bend(s, w, .28, .27, (k * .3, -1, 0)), w))
    def tr(x, y, z):
        d = 9.
        for h, n, f in legs: d = np.minimum(d, smin(cone((x, y, z), h, n, .085, .058), cone((x, y, z), n, f, .058, .042), .03))
        return d
    def sh(x, y, z):
        d = 9.
        for h, n, f in legs: d = np.minimum(d, blob((x, y, z), f + [0, .05, -.045], (.045, .13, .05)))
        return d
    def co(x, y, z):
        d = smin(blob((x, y, z), (0, 0, 1.24), (.195, .125, .26)), blob((x, y, z), (0, -.01, .90), (.185, .14, .26)), .10)
        for s, e, w in arms: d = smin(d, smin(cone((x, y, z), s, e, .064, .052), cone((x, y, z), e, w, .052, .042), .03), .045)
        return d + .004 * np.sin(40 * z + 20 * np.abs(x) + 9 * y)
    def hd(x, y, z):
        d = smin(blob((x, y, z), (0, .02, 1.61), (.074, .092, .115)), cone((x, y, z), (0, 0, 1.42), (0, .01, 1.56), .055, .05), .03)
        for s, e, w in arms: d = np.minimum(d, blob((x, y, z), w + [0, 0, -.05], (.04, .045, .06)))
        return d
    out["trousers"] = surface(tr, (-.25, -.5, 0), (.25, .55, 1.1), .014, 1); out["shoes"] = surface(sh, (-.2, -.5, -.02), (.2, .6, .4), .014, 1); out["coat"] = surface(co, (-.4, -.45, .6), (.4, .45, 1.55), .012, 1); out["skin"] = surface(hd, (-.36, -.4, .8), (.36, .45, 1.76), .012, 1)
    out["hair"] = surface(lambda x, y, z: smax(blob((x, y, z), (0, -.002, 1.635), (.086, .102, .108)), -blob((x, y, z), (0, .11, 1.57), (.07, .08, .09)), .02), (-.12, -.14, 1.5), (.12, .14, 1.78), .011, 1)
    if umbrella:
        def um(x, y, z): q = np.hypot(x - .10, y - .12); a = np.arctan2(y - .12, x - .10); return np.abs(np.sqrt(q * q + (z - 1.32) ** 2 * 1.5) - .80 + .035 * np.abs(np.sin(4 * a)) * q) - .008 + np.maximum(1.80 - z, 0) * 9
        out["umbrella"] = surface(um, (-.85, -.85, 1.7), (1.05, 1.1, 2.1), .016, 1); out["chrome"] = tube([(.13, .2, 1.15), (.10, .12, 2.02)], .008)
    return out


def lamp(h=7.2):
    """A slim street light; the arm reaches to -x."""
    pole = tube([(0, 0, 0), (0, 0, 1.2), (0, 0, 1.25), (0, 0, h)], [.075, .075, .052, .042], 16); arm = tube([(0, 0, h - .05), (-.35, 0, h + .06), (-1.35, 0, h + .10)], [.04, .035, .03], 12)
    return {"pole": join([pole, arm, box(-1.95, -.13, h + .06, -1.25, .13, h + .13)]), "lamplight": box(-1.90, -.10, h + .045, -1.32, .10, h + .058)}
