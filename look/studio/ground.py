"""Surfaces made from numbers: asphalt, red asphalt, paving, brick, water, paint. No photos. Each returns colour, roughness, height."""
import numpy as np
from scipy.ndimage import gaussian_filter, zoom, map_coordinates


def noise(n, cells, seed, octaves=1, keep=.5):
    """Tileable smooth noise, about -1 to 1."""
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32); a = 1.
    for _ in range(octaves):
        g = r.standard_normal((cells, cells)).astype(np.float32); g = np.pad(g, 3, mode="wrap")
        i = (np.arange(n) + .5) / n * cells - .5 + 3; out += a * map_coordinates(g, np.meshgrid(i, i, indexing="ij"), order=3, prefilter=False); cells *= 2; a *= keep
        if cells > n // 2: break
    return out / max(out.std() * 2, 1e-6)


def mix(a, b, t):
    t = np.clip(t, 0, 1)[..., None] if np.ndim(t) == 2 else t; return np.asarray(a) * (1 - t) + np.asarray(b) * t


def lin(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def asphalt(n=2048, red=False, seed=1):
    """4 metres square."""
    fine = np.random.default_rng(seed).standard_normal((n, n)).astype(np.float32); stone = gaussian_filter(fine, 1.6, mode="wrap"); stone /= stone.std(); big = noise(n, 5, seed + 1, 5)
    h = np.clip(stone, -1.5, 1.5) * .0012; base = lin("#8E3A2E") if red else lin("#5B5D60"); light = lin("#B06A58") if red else lin("#8D8E8C")
    c = mix(base, light, np.clip(stone * .32 + .15, 0, .8)) * (1 + .13 * big)[..., None]
    crack = np.abs(noise(n, 4, seed + 7, 5, .6)); line = np.clip(1 - crack / .012, 0, 1) * np.clip(noise(n, 3, seed + 9) * 2 - .8, 0, 1); c *= (1 - .55 * line)[..., None]; h -= line * .003
    return np.clip(c, .003, 1), np.clip(.80 - .07 * big - .05 * stone, .5, .95), h


def tiles(n=2048, seed=20):
    """Grey 30 cm paving, half a tile shifted each row, 2.4 metres square."""
    y, x = np.mgrid[0:n, 0:n] / n * 2.4; row = np.floor(y / .3).astype(int); xs = x + (row % 2) * .15; col = np.floor(xs / .3).astype(int) % 8
    fx, fy = xs / .3 % 1 * .3, y / .3 % 1 * .3; e = np.minimum(np.minimum(fx, .3 - fx), np.minimum(fy, .3 - fy)); joint = np.clip(1 - (e - .0025) / .003, 0, 1)
    v = np.random.default_rng(seed).normal(0, 1, (8, 8))[row % 8, col]; g = np.random.default_rng(seed + 1).standard_normal((n, n)); g = gaussian_filter(g, 1, mode="wrap"); g /= g.std(); big = noise(n, 4, seed + 2, 5)
    c = lin("#A09C94") * (1 + .10 * v + .07 * g + .16 * big)[..., None]; c = mix(c, lin("#4A463E"), joint * .85)
    return np.clip(c, .01, 1), np.clip(.74 + .05 * g - .06 * big, .4, .95), .004 * np.clip((e - .001) / .008, 0, 1) + .0006 * g + .0012 * v


def clinkers(n=2048, seed=30):
    """Dutch street bricks in herringbone, 1.6 metres square. Brick 20 by 10 cm."""
    m = 16; cell = np.zeros((m, m, 4)); idx = 0
    for j in range(m):                                  # cells of 10 cm; every brick covers two
        for i in range(m):
            k = (i - j) % 4
            if k == 0: cell[j, i] = (i, j, 0, 0); cell[j, (i + 1) % m] = (i, j, 0, 1)
            if k == 3: cell[j, i] = (i, j, 1, 0); cell[(j + 1) % m, i] = (i, j, 1, 1)
    y, x = np.mgrid[0:n, 0:n] / n * m; q = cell[np.floor(y).astype(int), np.floor(x).astype(int)]; fx, fy = x % 1, y % 1
    u = np.where(q[..., 2] == 0, (fx + q[..., 3]) * .1, (fy + q[..., 3]) * .1); w = np.where(q[..., 2] == 0, fy, fx) * .1; e = np.minimum(np.minimum(u, .2 - u), np.minimum(w, .1 - w)); joint = np.clip(1 - (e - .002) / .003, 0, 1)
    v = np.random.default_rng(seed).normal(0, 1, (m, m, 2))[q[..., 1].astype(int), q[..., 0].astype(int)]; g = np.random.default_rng(seed + 1).standard_normal((n, n)); g = gaussian_filter(g, 1.2, mode="wrap"); g /= g.std(); big = noise(n, 3, seed + 2, 4)
    c = mix(lin("#7A4335"), lin("#5C4440"), .5 + .4 * v[..., 0]) * (1 + .14 * v[..., 1] + .08 * g + .12 * big)[..., None]; c = mix(c, lin("#3B342C"), joint * .9)
    return np.clip(c, .008, 1), np.clip(.70 + .05 * g - .05 * v[..., 0], .4, .95), .006 * np.clip((e - .001) / .010, 0, 1) + .0006 * g + .0015 * v[..., 0]


def bricks(n=2048, tone=("#8A5140", "#6E3F33"), mortar="#8F877B", seed=40):
    """A brick wall in running bond, 2.2 by 2 metres: 10 bricks wide, 32 rows."""
    y, x = np.mgrid[0:n, 0:n] / n; r = y * 32; row = np.floor(r).astype(int); u = x * 10 + (row % 2) * .5; col = np.floor(u).astype(int) % 10
    ex = np.minimum(u % 1, 1 - u % 1) * .22; ey = np.minimum(r % 1, 1 - r % 1) * .0625; e = np.minimum(ex, ey); joint = np.clip(1 - (e - .0045) / .003, 0, 1)
    v = np.random.default_rng(seed).normal(0, 1, (32, 10, 2))[row % 32, col]; g = np.random.default_rng(seed + 1).standard_normal((n, n)); g = gaussian_filter(g, 1.2, mode="wrap"); g /= g.std(); big = noise(n, 3, seed + 2, 4)
    c = mix(lin(tone[0]), lin(tone[1]), .5 + .45 * v[..., 0]) * (1 + .12 * v[..., 1] + .06 * g + .10 * big)[..., None]; c = mix(c, lin(mortar), joint * .9)
    return np.clip(c, .008, 1), np.clip(.82 + .04 * g, .5, .95), .005 * np.clip((e - .002) / .006, 0, 1) + .0005 * g


def wet(n=2048, seed=60):
    """Where water lies on a wet road: 0 is only damp, 1 is a puddle."""
    return np.clip(noise(n, 4, seed, 4, .45) * 1.1 - .15, 0, 1)
