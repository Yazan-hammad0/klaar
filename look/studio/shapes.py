"""Curved shapes for the street: distance fields made into smooth meshes, and exact cuts for glass, lamps and seams.
Axes everywhere: x right, y ahead, z up, metres."""
import numpy as np
from skimage.measure import marching_cubes


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def curve(points):
    """A smooth curve through points (x, value): monotone cubic, so it never overshoots."""
    from scipy.interpolate import PchipInterpolator
    p = np.array(points, float)
    f = PchipInterpolator(p[:, 0], p[:, 1], extrapolate=False)
    return lambda x: f(np.clip(x, p[0, 0], p[-1, 0]))


def outline(points, n=12):
    """Closed smooth outline as a dense polygon (Catmull-Rom). A point given twice stays a sharp corner."""
    p = np.array(points, float)
    m, out = len(p), []
    for i in range(m):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % m], p[(i + 2) % m]
        if np.allclose(b, c):
            out.append(b[None]); continue
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        m1 = np.zeros(2) if np.allclose(a, b) else (c - a) / 2
        m2 = np.zeros(2) if np.allclose(c, d) else (d - b) / 2
        out.append((2*t**3 - 3*t**2 + 1) * b + (t**3 - 2*t**2 + t) * m1 + (-2*t**3 + 3*t**2) * c + (t**3 - t**2) * m2)
    return np.vstack(out)


def poly_dist(poly, u, v):
    """Signed distance to a closed polygon, below zero inside."""
    shape = np.shape(u); q = np.stack([np.ravel(u), np.ravel(v)], 1)
    best = np.full(len(q), 1e9); inside = np.zeros(len(q), bool)
    for a, b in zip(poly, np.roll(poly, -1, 0)):
        e = b - a; w = q - a; l = e @ e
        if l < 1e-14: continue
        t = np.clip(w @ e / l, 0, 1)
        best = np.minimum(best, ((w - t[:, None] * e) ** 2).sum(1))
        c = (a[1] <= q[:, 1]) != (b[1] <= q[:, 1])
        with np.errstate(divide="ignore", invalid="ignore"):
            inside ^= c & (q[:, 0] < a[0] + (q[:, 1] - a[1]) / (b[1] - a[1]) * e[0])
    return (np.sqrt(best) * np.where(inside, -1, 1)).reshape(shape)


def lookup(poly, lo, hi, step=.004):
    """poly_dist as a table, for the many points of a grid."""
    from scipy.ndimage import map_coordinates
    u = np.arange(lo[0], hi[0] + step, step); v = np.arange(lo[1], hi[1] + step, step)
    t = poly_dist(poly, *np.meshgrid(u, v, indexing="ij"))
    return lambda a, b: map_coordinates(t, [(np.asarray(a) - lo[0]) / step, (np.asarray(b) - lo[1]) / step], order=1, mode="nearest")


def grad(f, p, e=.0015):
    g = np.stack([f(*(p + d).T) - f(*(p - d).T) for d in np.eye(3) * e], 1)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def surface(f, lo, hi, step, snap=3):
    """Mesh of f = 0, its points moved exactly onto the surface, with exact normals."""
    ax = [np.arange(a, b + step, step) for a, b in zip(lo, hi)]
    val = f(*np.meshgrid(*ax, indexing="ij"))
    v, t, _, _ = marching_cubes(val, 0, spacing=(step,) * 3)
    v = v + np.array(lo)
    for _ in range(snap):
        d = f(*v.T); g = np.stack([f(*(v + e).T) - f(*(v - e).T) for e in np.eye(3) * .0015], 1) / .003
        v = v - np.clip(d / np.maximum((g * g).sum(1), .2), -step, step)[:, None] * g
    n = grad(f, v)
    a = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if np.sum(a * n[t[:, 0]]) < 0: t = t[:, ::-1]
    return v, n, t


def split(v, n, t, d):
    """Cuts a mesh along d = 0 (d per point). Returns the inside and the outside part, with clean edges."""
    d = np.where(np.abs(d) < 1e-7, 1e-7, d)
    v, n, d = list(v), list(n), list(d)
    s = np.array(d)[t] < 0; k = s.sum(1)
    ins, out, mid = [t[k == 3]], [t[k == 0]], {}

    def cut(a, b):
        key = (min(a, b), max(a, b))
        if key not in mid:
            w = d[a] / (d[a] - d[b]); q = n[a] + (n[b] - n[a]) * w
            v.append(v[a] + (v[b] - v[a]) * w); n.append(q / np.linalg.norm(q)); d.append(0); mid[key] = len(v) - 1
        return mid[key]
    i2, o2 = [], []
    for tri, side, c in zip(t[(k == 1) | (k == 2)], s[(k == 1) | (k == 2)], k[(k == 1) | (k == 2)]):
        j = int(np.argmax(side if c == 1 else ~side)); a, b, e = tri[j], tri[(j + 1) % 3], tri[(j + 2) % 3]
        p, q = cut(a, b), cut(a, e)
        one, two = (i2, o2) if c == 1 else (o2, i2)
        one.append((a, p, q)); two += [(p, b, e), (p, e, q)]
    v, n = np.array(v), np.array(n)
    ins.append(np.array(i2, int).reshape(-1, 3)); out.append(np.array(o2, int).reshape(-1, 3))
    return tidy(v, n, np.vstack(ins)), tidy(v, n, np.vstack(out))


def tidy(v, n, t):
    u, i = np.unique(t, return_inverse=True)
    return v[u], n[u], i.reshape(-1, 3)


def push(m, d):
    """Moves a piece along its own normals (glass a little inwards, trim a little outwards)."""
    v, n, t = m
    return v + n * d, n, t


def join(ms):
    v, n, t, k = [], [], [], 0
    for a, b, c in ms:
        v.append(a); n.append(b); t.append(c + k); k += len(a)
    return np.vstack(v), np.vstack(n), np.vstack(t)


def move(m, at=(0, 0, 0), turn=0, pitch=0, roll=0, scale=1):
    """turn: around z (to the right is negative), pitch: around x, roll: around y."""
    v, n, t = m
    c, s = np.cos, np.sin
    rz = np.array([[c(turn), -s(turn), 0], [s(turn), c(turn), 0], [0, 0, 1]])
    rx = np.array([[1, 0, 0], [0, c(pitch), -s(pitch)], [0, s(pitch), c(pitch)]])
    ry = np.array([[c(roll), 0, s(roll)], [0, 1, 0], [-s(roll), 0, c(roll)]])
    r = rz @ rx @ ry
    return v * scale @ r.T + np.array(at), n @ r.T, t


def mirror(m):
    v, n, t = m; f = np.array([-1, 1, 1])
    return v * f, n * f, t[:, ::-1]


def flat(v, t):
    """Hard-edged mesh from corner points and triangles."""
    v = np.asarray(v, float); t = np.asarray(t, int); p = v[t].reshape(-1, 3)
    n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    return p, np.repeat(n, 3, 0), np.arange(len(p)).reshape(-1, 3)


def box(x0, y0, z0, x1, y1, z1):
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    q = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    return flat(v, [k for a, b, c, d in q for k in ((a, b, c), (a, c, d))])


def lathe(profile, n=64, axis="x"):
    """A turned shape: profile points (along the axis, radius)."""
    p = np.array(profile, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    v, tr = [], []
    for i in range(len(p) - 1):
        if np.allclose(p[i], p[i + 1]): continue
        d = p[i + 1] - p[i]; nx, nr = -d[1], d[0]; l = np.hypot(nx, nr); nx, nr = nx / l, nr / l
        k = len(v) * 2 * n
        ring = [np.stack([np.full(n, q[0]), q[1] * np.cos(a), q[1] * np.sin(a), np.full(n, nx), nr * np.cos(a), nr * np.sin(a)], 1) for q in (p[i], p[i + 1])]
        v.append(np.vstack(ring))
        j = np.arange(n); h = (j + 1) % n
        tr += [np.stack([k + j, k + h, k + n + h], 1), np.stack([k + j, k + n + h, k + n + j], 1)]
    q = np.vstack(v); order = {"x": [0, 1, 2], "y": [1, 0, 2], "z": [1, 2, 0]}[axis]
    v, n_, t = q[:, :3][:, order], q[:, 3:][:, order], np.vstack(tr)
    if np.sum(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]) * n_[t[:, 0]]) < 0: t = t[:, ::-1]
    return v, n_, t


def tube(points, r, n=16, closed=False):
    """A round tube along points; r is one radius or one per point."""
    p = np.array(points, float); m = len(p); r = np.broadcast_to(r, m)
    d = np.gradient(p, axis=0) if not closed else np.roll(p, -1, 0) - np.roll(p, 1, 0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    up = np.array([0, 0, 1.]) if abs(d[0][2]) < .9 else np.array([1., 0, 0])
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); v, nn = [], []
    for i in range(m):
        s = np.cross(d[i], up); s /= np.linalg.norm(s); up = np.cross(s, d[i])
        o = np.cos(a)[:, None] * s + np.sin(a)[:, None] * up
        v.append(p[i] + o * r[i]); nn.append(o)
    t = []
    for i in range(m if closed else m - 1):
        k, l = i * n, (i + 1) % m * n; j = np.arange(n); h = (j + 1) % n
        t += [np.stack([k + j, k + h, l + h], 1), np.stack([k + j, l + h, l + j], 1)]
    v, nn, t = np.vstack(v), np.vstack(nn), np.vstack(t)
    if np.sum(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]) * nn[t[:, 0]]) < 0: t = t[:, ::-1]
    return v, nn, t
