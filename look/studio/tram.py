"""A low-floor tram of our own design: no make, no company. Faces -y, stands on the rails, 23.6 m long.
Every edge of a window, a door or a lamp is an edge of the drawing itself. The first tram was cut out of a mesh of 5 cm cells and
then thinned out piece by piece, which chewed those edges. Nothing here is cut or thinned."""
import numpy as np
from shapes import *

# half the cross-section, from the skirt to the middle of the roof: (x, z)
SECTION = [(1.10, .26), (1.18, .40), (1.20, .60), (1.20, .84), (1.20, .95), (1.20, 1.08), (1.19, 1.60), (1.17, 2.20), (1.145, 2.64), (1.11, 2.90), (1.03, 3.12), (.86, 3.28), (.55, 3.38), (0, 3.42)]
ROW = {z: i for i, (_, z) in enumerate(SECTION)}; Y0 = 9.75
JOINT = [(-3.95, -3.35), (3.35, 3.95)]                                                       # where it bends
DOORS = [(-7.95, -6.55), (-2.2, -.8), (.8, 2.2), (6.55, 7.95)]


def reach(z):
    """How far the nose sticks out at this height: upright below, leaning back above."""
    return 2.02 - .10 * np.clip((.60 - z) / .34, 0, 1) - 1.02 * np.clip((z - 1.0) / 2.4, 0, 1) ** 1.35


def nose(x, z, w): return Y0 + reach(z) * np.clip(1 - (np.abs(x) / w) ** 2.7, 0, 1) ** (1 / 2.3)


def normals(P):
    a, b = np.gradient(P, axis=0), np.gradient(P, axis=1); n = np.cross(a, b); l = np.linalg.norm(n, axis=2, keepdims=True); n = n / np.maximum(l, 1e-9); c = P - [0, np.sign(P[..., 1].mean()) * 9., 1.7]; s = np.sign((n * c).sum(2, keepdims=True)); return n * np.where(s == 0, 1, s)


def build():
    out = {}
    def add(k, v, n, t):
        if len(t): out.setdefault(k, []).append((v, n, t))
    def patch(P, N, name):
        """One mesh per finish; name(row, column) says which."""
        r, c = P.shape[:2]; by = {}
        for i in range(r - 1):
            for j in range(c - 1): a = i * c + j; by.setdefault(name(i, j), []).extend([(a, a + 1, a + c + 1), (a, a + c + 1, a + c)])
        for k, t in by.items():
            if k: add(k, *tidy(P.reshape(-1, 3), N.reshape(-1, 3), np.array(t)))
    x, z = np.array(SECTION).T
    # the noses. Columns go from the side to the middle; the last ones hold the lamps
    phi = np.concatenate([np.linspace(0, .26, 4), np.linspace(.26, .62, 4)[1:], np.linspace(.62, 1.02, 4)[1:], np.linspace(1.02, np.pi / 2, 5)[1:]]); phi = np.concatenate([phi, np.pi - phi[-2::-1]]); m = len(phi) // 2
    for end in (-1, 1):
        P = np.zeros((len(x), len(phi), 3))
        for i, (w, h) in enumerate(SECTION): c = np.cos(phi); X = np.sign(c) * np.abs(c) ** (2 / 2.7) * w; P[i] = np.column_stack([X, end * nose(X, h, max(w, 1e-6)), np.full(len(phi), h)])
        P[-1, :, 1] = end * np.linspace(0, 1, m + 1)[np.minimum(np.arange(len(phi)), len(phi) - 1 - np.arange(len(phi)))] * reach(3.42) + end * Y0
        N = normals(P); N[-1] = [0, 0, 1]; N[:, 0] = N[:, 0] * [1, 0, 1]; N[:, -1] = N[:, -1] * [1, 0, 1]; N /= np.linalg.norm(N, axis=2, keepdims=True)
        def name(i, j, end=end):
            k = min(j, len(phi) - 2 - j); h = SECTION[i][1]
            if h < .55: return "tramdark"
            if h == .84 and 5 <= k <= 9: return "tramlamp" if end < 0 else "tramtail"
            if h < 1.0: return "tramline"
            if 1.05 < h < 2.6 and k >= 3 or 2.6 <= h < 3.1 and k >= 3: return "tramscreen"          # one sheet of dark glass, with the sign behind its top
            return "trambody"
        patch(P, N, name)
        # line and stop, in lights behind the glass
        from street import words, sheet
        v, n, t, _ = sheet(words("7 PLEIN", .20, .16, .2), 0, 1); h = v[:, 1] + 2.87; w = np.interp(h, z, x); y = nose(v[:, 0], h, w) + .012; add("tramsign", np.column_stack([-end * v[:, 0], end * y, h]), np.tile([0, end, 0.], (len(v), 1)), t)
        q = np.linspace(0, 1, 7); X, h = -.05 - .55 * q, 1.10 + .75 * q; add("tramdark", *tube(np.column_stack([X, end * (nose(X, h, np.interp(h, z, x)) + .045), h]), .016, 6))        # one wiper
        for s in (-1, 1): add("tramdark", *box(*sorted((s * 1.17, s * 1.34))[:1], end * Y0 + (.10 if end > 0 else -.22), 2.02, max(s * 1.17, s * 1.34), end * Y0 + (.22 if end > 0 else -.10), 2.36))       # mirrors
    # the sides: glass between posts, doors in the colour of the line, folds where it bends
    stops = {-Y0, Y0}; edges = [(a, b, "joint") for a, b in JOINT] + [(a, b, "door") for a, b in DOORS]; free = []; at = -Y0
    for a, b, k in sorted(edges): free.append((at, a)); at = b
    free.append((at, Y0)); cells = []
    for a, b in free: k = max(1, round((b - a) / 1.55)); g = np.linspace(a, b, k + 1); cells += [(p, q, "window") for p, q in zip(g, g[1:])]
    cells = sorted(cells + edges); sill, top = ROW[1.08], ROW[2.64]
    for s in (-1, 1):
        side = lambda y0, y1, i0, i1, k, d=0.: [add(k, *quad_(s, y0, y1, SECTION[i], SECTION[i + 1], d)) for i in range(i0, i1)]
        for a, b, k in cells:
            if k == "window":
                p = .045; side(a, b, 0, 2, "tramdark"); side(a, b, 2, 5, "tramline"); side(a + p, b - p, sill, top, "tramglass", -.018); side(a, a + p, sill, top, "tramdark"); side(b - p, b, sill, top, "tramdark"); side(a, b, top, top + 1, "tramdark"); side(a, b, top + 1, len(x) - 1, "trambody")
            if k == "door":
                side(a, b, 0, 1, "tramdark"); side(a, b, top, top + 1, "tramdark"); side(a, b, top + 1, len(x) - 1, "trambody"); mid = (a + b) / 2
                for u, v_ in ((a, mid - .012), (mid + .012, b)): p = .075; side(u, u + p, 1, top, "tramdoor", -.03); side(v_ - p, v_, 1, top, "tramdoor", -.03); side(u + p, v_ - p, 1, 3, "tramdoor", -.03); side(u + p, v_ - p, 3, top, "tramglass", -.045)
                side(mid - .012, mid + .012, 1, top, "tramdark", -.05); side(a - .02, a, 1, top, "tramdark", .004); side(b, b + .02, 1, top, "tramdark", .004)
            if k == "joint":
                g = np.linspace(a, b, 9)
                for i, (u, v_) in enumerate(zip(g, g[1:])):
                    for r in range(len(x) - 1): add("tramdark", *quad_(s, u, v_, SECTION[r], SECTION[r + 1], -.05 - .05 * (i % 2), -.05 - .05 * ((i + 1) % 2)))
    # roof and floor
    add("trampan", *join([box(-.62, y - l, 3.36, .62, y + l, 3.60) for y, l in ((-6.6, 1.3), (6.6, 1.3), (-1.9, .8))])); add("tramdark", *box(-.95, -Y0 - .8, .24, .95, Y0 + .8, .28))
    add("trampan", *join([box(-.5, 1.1, 3.38, .5, 2.7, 3.46), tube([(-.55, 1.3, 3.5), (0, 2.6, 4.3), (0, 1.5, 5.3)], .03, 6), tube([(.55, 1.3, 3.5), (0, 2.6, 4.3)], .03, 6), tube([(-.85, 1.5, 5.32), (.85, 1.5, 5.32)], .03, 6)]))
    for a in (-7.2, -5.6, 5.6, 7.2, -.8, .8):
        for s in (-1, 1): add("tramdark", *lathe([(s * .72 - .05, .001), (s * .72 - .05, .29), (s * .72 + .05, .29), (s * .72 + .05, .001)], 14) if False else box(s * .72 - .05, a - .26, .02, s * .72 + .05, a + .26, .3))
    return {k: join(l) for k, l in out.items()}


def quad_(s, y0, y1, p, q, d0=0., d1=None):
    """A flat piece of the side, from one point of the section to the next; d moves it in or out."""
    d1 = d0 if d1 is None else d1; n = np.array([q[1] - p[1], 0, p[0] - q[0]]); n = n / np.linalg.norm(n)
    v = np.array([(p[0], y0, p[1]), (p[0], y1, p[1]), (q[0], y1, q[1]), (q[0], y0, q[1])], float) + n * np.array([d0, d1, d1, d0])[:, None]
    m = np.cross(v[1] - v[0], v[3] - v[0]); m /= np.linalg.norm(m); m = m if m @ n > 0 else -m; f = np.array([s, 1, 1]); return v * f, np.tile(m * f, (4, 1)), np.array([[0, 1, 2], [0, 2, 3]])


if __name__ == "__main__": t = build(); print({k: len(m[2]) for k, m in t.items()}, sum(len(m[2]) for m in t.values()))
