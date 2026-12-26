"""What makes people differ, and what they have with them. The extras are parts of the walker (and three of them of the cyclist): the phone switches
each on or off per person and picks the colours. Everything looks to +y. The extras sit on city.walker's head at (0, .02, 1.61)."""
import numpy as np
from shapes import *
from rider import cone, blob
import drive


def extras(far=False):
    """{name: mesh}: headscarf, long hair, long coat, backpack, beard, beanie, bun."""
    n = lambda near, away: away if far else near
    def solid(f, lo, hi, tri, step=.011): return drive.thin(surface(f, lo, hi, step, 2), tri)
    def scarf(x, y, z):
        p = (x, y, z); d = smin(blob(p, (0, -.006, 1.628), (.097, .116, .130)), cone(p, (0, -.012, 1.55), (0, -.012, 1.43), .078, .112), .04)
        d = smin(d, blob(p, (0, -.004, 1.415), (.196, .148, .092)), .05)
        return smax(d, -blob(p, (0, .128, 1.590), (.064, .078, .090)), .006)
    def long(x, y, z):
        p = (x, y, z); d = smin(blob(p, (0, -.020, 1.642), (.093, .110, .108)), blob(p, (0, -.066, 1.545), (.100, .062, .165)), .05)
        return smax(d, -blob(p, (0, .100, 1.575), (.076, .100, .115)), .012)
    def beard(x, y, z):
        p = (x, y, z); d = smin(blob(p, (0, .068, 1.508), (.046, .040, .032)), blob(p, (0, .042, 1.522), (.068, .050, .026)), .02)
        return smax(d, -blob(p, (0, .122, 1.556), (.034, .030, .013)), .006)
    def hat(x, y, z): return smax(blob((x, y, z), (0, -.006, 1.650), (.096, .114, .108)), 1.668 + .22 * y - z, .008)
    def pack(x, y, z): return np.sqrt(np.maximum(np.abs(x) - .085, 0) ** 2 + np.maximum(np.abs(y + .178) - .022, 0) ** 2 + np.maximum(np.abs(z - 1.235) - .12, 0) ** 2) - .045
    k = n(10, 7); skirt = lathe([(.42, .205), (.70, .182), (.96, .153)] if not far else [(.42, .208), (.96, .155)], k, "z"); v, nn, t = skirt; s = np.array([1.15, .91, 1.])
    bun = lathe([(-.045, .002), (-.028, .036), (.008, .045), (.040, .002)] if not far else [(-.045, .002), (0, .048), (.04, .002)], n(8, 6), "z")
    straps = [tube([(k_ * .085, -.14, 1.36), (k_ * .095, -.05, 1.462), (k_ * .10, .045, 1.45), (k_ * .105, .097, 1.34), (k_ * .12, .10, 1.17)], .012, 4) for k_ in (-1, 1)]
    return {"xscarf": solid(scarf, (-.24, -.19, 1.29), (.24, .19, 1.78), n(200, 70), .01), "xlong": solid(long, (-.13, -.16, 1.35), (.13, .12, 1.78), n(110, 34)),
            "xskirt": (v * s, nn / s / np.linalg.norm(nn / s, axis=1, keepdims=True), t), "xpack": join([solid(pack, (-.16, -.27, 1.04), (.16, -.08, 1.43), n(60, 20), .014)] + ([] if far else straps)),
            "xbeard": solid(beard, (-.09, -.01, 1.46), (.09, .13, 1.59), n(56, 16), .008), "xhat": solid(hat, (-.12, -.14, 1.62), (.12, .13, 1.78), n(70, 24), .009), "xbun": move(bun, (0, -.108, 1.668))}


def child(at, scale=1.):
    """A small child who sits, with a helmet. at: where the seat is."""
    p = np.array(at, float)
    def body(x, y, z):
        q = (x, y, z); d = blob(q, (0, 0, .17), (.10, .085, .17))
        for k in (-1, 1):
            d = smin(d, smin(cone(q, (k * .10, 0, .27), (k * .13, .11, .15), .040, .030), cone(q, (k * .13, .11, .15), (k * .07, .19, .15), .030, .026), .015), .03)
        return d
    def legs(x, y, z):
        q = (x, y, z); d = 9.
        for k in (-1, 1): d = np.minimum(d, smin(cone(q, (k * .06, 0, .03), (k * .11, .17, .05), .052, .040), cone(q, (k * .11, .17, .05), (k * .12, .20, -.14), .040, .030), .02))
        return d
    def head(x, y, z): return blob((x, y, z), (0, .012, .435), (.078, .082, .092))
    def helmet(x, y, z): return smax(blob((x, y, z), (0, .004, .475), (.098, .110, .086)), .468 + .25 * y - z, .008)
    feet = lambda x, y, z: np.minimum(blob((x, y, z), (.12, .22, -.16), (.033, .058, .030)), blob((x, y, z), (-.12, .22, -.16), (.033, .058, .030)))
    def put(f, lo, hi, tri): v, n, t = drive.thin(surface(f, lo, hi, .011, 2), tri); return v * scale + p, n, t
    return {"coat": put(body, (-.2, -.12, -.03), (.2, .24, .36), 170), "trousers": put(legs, (-.2, -.08, -.18), (.2, .26, .12), 110), "skin": put(head, (-.1, -.1, .32), (.1, .12, .55), 70),
            "helmet": put(helmet, (-.12, -.13, .43), (.12, .13, .58), 80), "shoes": put(feet, (-.17, .14, -.2), (.17, .3, -.12), 44)}


def childseat():
    """On the rack behind the rider."""
    shell = [tube([(k * .13, -.50, .77), (k * .14, -.66, .78), (k * .145, -.745, .93), (k * .14, -.775, 1.13)], .020, 6) for k in (-1, 1)]
    def back(x, y, z): return smax(np.abs(y + .755 + .16 * (z - .95)) - .018, np.maximum(np.abs(x) - .135, np.abs(z - .96) - .19), .02)
    def seat(x, y, z): return np.maximum(np.maximum(np.abs(x) - .135, np.abs(y + .62) - .13), np.abs(z - .775) - .018)
    o = child((0, -.64, .80)); o["seat"] = join(shell + [drive.thin(surface(back, (-.17, -.85, .74), (.17, -.68, 1.18), .012, 1), 90), box(-.135, -.75, .757, .135, -.49, .793), box(-.14, -.66, .60, -.115, -.56, .76), box(.115, -.66, .60, .14, -.56, .76)])
    return o


BAKFIETS = .43                                  # the middle of the whole cargo bike lies this far ahead of the rider's


def bakfiets():
    """The front of a cargo bike: a wooden box with a child in it, a low beam and a small wheel."""
    def side(x0, y0, x1, y1, z0, z1): return box(x0, y0, z0, x1, y1, z1)
    o = {"wood": join([side(-.29, .42, -.265, 1.20, .36, .70), side(.265, .42, .29, 1.20, .36, .70), side(-.265, .42, .265, .445, .36, .70), side(-.265, 1.175, .265, 1.20, .36, .70), side(-.265, .445, .265, 1.175, .36, .385)])}
    ring = [(0, 1.50 + .235 * np.cos(a), .255 + .235 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 20, endpoint=False)]
    o["tyre"] = tube(ring, .024, 6, True); o["chrome"] = join([tube([(0, 1.50 + .20 * np.cos(a), .255 + .20 * np.sin(a)), (0, 1.50 - .20 * np.cos(a), .255 - .20 * np.sin(a))], .004, 4) for a in np.arange(5) / 5 * np.pi])
    o["seat"] = join([tube([(0, -.03, .29), (0, .30, .27), (0, 1.22, .30), (0, 1.36, .34), (0, 1.40, .60)], .024, 8), tube([(0, .30, .27), (0, .38, .66), (0, .375, .84)], .019, 6), tube([(-.04, 1.41, .56), (-.045, 1.50, .255)], .012, 5), tube([(.04, 1.41, .56), (.045, 1.50, .255)], .012, 5), box(-.20, .50, .50, .20, .60, .525)])
    o.update(child((0, .62, .54), .98))
    o["bag"] = side(-.20, .92, .20, 1.14, .39, .66)
    return {k: (m[0] - [0, BAKFIETS, 0], m[1], m[2]) for k, m in o.items()}


def courier():
    """A square insulated bag on the back of a rider. No name, no mark."""
    def cube(x, y, z):
        u = (y + .235) * np.cos(.17) - (z - 1.035) * np.sin(.17); w = (y + .235) * np.sin(.17) + (z - 1.035) * np.cos(.17)
        return np.sqrt(np.maximum(np.abs(x) - .165, 0) ** 2 + np.maximum(np.abs(u + .245) - .085, 0) ** 2 + np.maximum(np.abs(w - .33) - .18, 0) ** 2) - .022
    return {"bag": drive.thin(surface(cube, (-.22, -.66, 1.06), (.22, -.22, 1.66), .016, 2), 220), "seat": join([tube([(k * .12, -.33, 1.50), (k * .13, -.20, 1.56), (k * .13, -.07, 1.48), (k * .12, -.07, 1.30)], .012, 4) for k in (-1, 1)])}


def rollator():
    """A walking frame on four wheels; its handles towards the walker."""
    w = []; f = []
    for k in (-1, 1):
        for y in (-.20, .26): w.append(move(lathe([(-.018, .002), (-.018, .075), (.018, .075), (.018, .002)], 10), (k * .27, y, .078)))
        f += [tube([(k * .27, .26, .08), (k * .25, .10, .50), (k * .23, -.14, .88)], .014, 6), tube([(k * .27, -.20, .08), (k * .25, .06, .56)], .012, 6)]
        w.append(tube([(k * .23, -.12, .895), (k * .23, -.24, .905)], .020, 6))
    f += [tube([(-.26, .10, .52), (.26, .10, .52)], .011, 5), tube([(-.27, .24, .14), (.27, .24, .14)], .010, 5)]
    return {"chrome": join(f), "tyre": join(w), "seat": join([box(-.20, .01, .54, .20, .18, .565), box(-.15, .15, .28, .15, .25, .47)])}


def dog():
    """A dog of medium size, and the lead to the walker's right hand. The walker is .55 to its left and .6 behind it."""
    def body(x, y, z):
        p = (x, y, z); d = smin(cone(p, (0, -.22, .40), (0, .14, .42), .105, .125), cone(p, (0, .15, .44), (0, .29, .58), .085, .058), .06)
        d = smin(d, blob(p, (0, .32, .615), (.070, .082, .066)), .03); d = smin(d, cone(p, (0, .35, .600), (0, .455, .575), .044, .030), .02)
        for k in (-1, 1):
            d = smin(d, cone(p, (k * .052, .28, .665), (k * .085, .245, .615), .022, .030), .012)
            d = smin(d, smin(cone(p, (k * .075, .15, .38), (k * .085, .17, .20), .058, .030), cone(p, (k * .085, .17, .20), (k * .085, .185, .025), .028, .025), .02), .04)
            d = smin(d, smin(cone(p, (k * .075, -.20, .38), (k * .09, -.28, .20), .072, .032), cone(p, (k * .09, -.28, .20), (k * .09, -.245, .025), .028, .025), .02), .04)
        return smin(d, smin(cone(p, (0, -.28, .45), (0, -.38, .52), .040, .030), cone(p, (0, -.38, .52), (0, -.42, .63), .030, .014), .01), .03)
    nose = move(lathe([(-.016, .002), (0, .022), (.016, .002)], 8, "y"), (0, .478, .580))
    collar = [(.070 * np.cos(a), .225 + .045 * np.sin(a) * -.9, .515 + .068 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)]
    return {"dog": drive.thin(surface(body, (-.17, -.46, -.02), (.17, .50, .72), .012, 2), 620), "lead": join([tube(collar, .013, 5, True), tube([(0, .20, .59), (-.11, -.03, .60), (-.22, -.30, .71), (-.32, -.54, .87)], .006, 4)]), "tyre": nose}


THINGS = {"childseat": childseat, "bakfiets": bakfiets, "courier": courier, "rollator": rollator, "dog": dog}
