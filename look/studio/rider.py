"""Anna on her city bike: a grown woman of 1.70 m in a raincoat, with real proportions. Faces +y."""
import numpy as np
from shapes import *


def cone(p, a, b, ra, rb):
    """Distance to a limb: a line from a to b that goes from thickness ra to rb."""
    a, b = np.array(a, float), np.array(b, float); ab = b - a
    q = [p[i] - a[i] for i in range(3)]; t = np.clip(sum(q[i] * ab[i] for i in range(3)) / (ab @ ab), 0, 1)
    s = t * t * (3 - 2 * t)
    return np.sqrt(sum((q[i] - ab[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * s)


def blob(p, c, r, turn=0., tilt=0.):
    """Distance to an egg shape."""
    x, y, z = (p[i] - c[i] for i in range(3))
    x, y = x * np.cos(turn) + y * np.sin(turn), -x * np.sin(turn) + y * np.cos(turn); y, z = y * np.cos(tilt) + z * np.sin(tilt), -y * np.sin(tilt) + z * np.cos(tilt)
    k = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); g = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
    return k * (k - 1) / np.maximum(g, 1e-6)


def bend(h, f, l1, l2, way):
    """The knee or elbow between two ends."""
    h, f, way = (np.array(k, float) for k in (h, f, way)); d = f - h; l = min(np.linalg.norm(d), l1 + l2 - .002); u = d / np.linalg.norm(d)
    a = (l1 * l1 - l2 * l2 + l * l) / (2 * l); w = way - u * (way @ u); return h + u * a + w / np.linalg.norm(w) * np.sqrt(max(l1 * l1 - a * a, 1e-6))


CRANK = np.array([0, -.03, .29])


def person(pedal=.35, wind=0., look=0., lean=.17):
    """pedal: where the right pedal is, 0 is up. wind: 0 to 1, from the left. look: head turned, radians."""
    hip = np.array([0, -.235, 1.035]); up = np.array([0, np.sin(lean), np.cos(lean)]); fwd = np.array([0, np.cos(lean), -np.sin(lean)])
    at = lambda x, y, z: hip + np.array([x, 0, 0]) + fwd * y + up * z
    legs, shoes, arms, hands = [], [], [], []
    for k, a in ((1, pedal), (-1, pedal + np.pi)):
        foot = CRANK + [k * .125, .17 * np.sin(a), .17 * np.cos(a)]; ankle = foot + [0, -.075, .115]
        h = hip + [k * .088, .02, -.02]; knee = bend(h, ankle, .435, .425, (k * .12, 1, .15)); legs.append((h, knee, ankle)); shoes.append((foot, k))
        s = at(k * .168, 0, .455); g = np.array([k * .262, .262, 1.115]); e = bend(s, g + [0, -.055, .03], .275, .245, (k * .9, -.35, -1)); arms.append((s, e, g + np.array([0, -.06, .03]))); hands.append(g)
    neck, head = at(0, .012, .53), at(0, .045, .672)
    c, s_ = np.cos(look), np.sin(look)

    def folds(x, y, z, f=1.):
        a = np.sin(44 * z + 8 * np.sin(9 * x + 2) + 26 * np.abs(x) + 10 * y); b = np.sin(71 * z - 40 * x + 5 * np.sin(19 * y) + 1); return .0030 * f * (np.sign(a) * np.abs(a) ** 1.6 + .55 * b)

    def f_legs(x, y, z):
        p = (x, y, z); d = 9.
        for h, k, a in legs:
            one = smin(cone(p, h, k, .088, .058), cone(p, k, a, .058, .040), .03); one = smin(one, blob(p, k + (k - (h + a) / 2) * .1 + [0, -.10, -.09], (.052, .055, .11)), .05)
            d = np.minimum(d, one)
        d = smin(d, blob(p, hip + [0, -.03, .0], (.162, .140, .105)), .06)
        return d + folds(x, y, z, 1.1)

    def f_shoes(x, y, z):
        d = 9.
        for (f, k), leg in zip(shoes, legs):
            s = smin(blob((x, y, z), f + [0, .045, .045], (.042, .10, .040)), blob((x, y, z), f + [0, -.055, .058], (.036, .058, .052)), .04)
            s = smax(s, f[2] + .012 - z, .008); s = smin(s, cone((x, y, z), leg[2] + [0, 0, -.045], leg[2] + [0, -.004, .035], .040, .044), .02); d = np.minimum(d, s)
        return d

    def f_coat(x, y, z):
        p = (x, y, z)
        d = smin(blob(p, at(0, .0, .36), (.185, .118, .20), tilt=-lean), blob(p, at(0, .0, .14), (.150, .108, .20), tilt=-lean), .09)
        skirt = blob(p, at(0, -.02, -.045), (.190, .160, .20), tilt=-lean); d = smin(d, skirt, .09)
        d = smin(d, cone(p, at(-.13, 0, .468), at(.13, 0, .468), .070, .070), .07)
        for (s, e, w) in arms: d = smin(d, smin(cone(p, s, e, .064, .053), cone(p, e, w, .053, .040), .025), .045)
        d = smin(d, blob(p, at(0, -.075, .505), (.105, .062, .060), tilt=-lean), .035)                 # the hood, down
        d = smin(d, cone(p, at(0, 0, .48), neck, .072, .060), .03)
        u = (z - hip[2]) * np.cos(lean) + (y - hip[1]) * np.sin(lean) + .012 * np.sin(9 * x + 1); d = smax(d, -(u + .045), .010)             # the hem of the jacket
        crease = np.sin(95 * u + 14 * np.sin(6 * x + 3 * y)) * np.exp(-((u - .12) / .07) ** 2) * .004; d = d + crease
        seam = .006 * np.exp(-((z - hip[2] - .115 + .15 * (y - hip[1])) / .012) ** 2)                      # a belt line
        return d + folds(x, y, z) + seam

    def f_hands(x, y, z):
        d = 9.
        for (s, e, w), g in zip(arms, hands): d = np.minimum(d, smin(blob((x, y, z), g + [0, -.012, .012], (.043, .042, .032)), cone((x, y, z), w, g, .027, .03), .02))
        return d

    def local(x, y, z):
        x, y, z = x - head[0], y - head[1], z - head[2]; return x * c + y * s_, -x * s_ + y * c, z

    def f_head(x, y, z):
        q = local(x, y, z); d = smin(blob(q, (0, 0, .015), (.073, .092, .098)), blob(q, (0, .035, -.055), (.050, .055, .060)), .04)
        d = smin(d, blob(q, (0, .093, -.022), (.011, .016, .020)), .014); d = smin(d, blob(q, (0, .080, -.068), (.020, .012, .010)), .012)
        for k in (-1, 1): d = smin(d, blob(q, (k * .074, -.002, -.012), (.009, .018, .028)), .006); d = smax(d, -blob(q, (k * .030, .094, .006), (.017, .010, .009)), .012)
        return smin(d, cone((x, y, z), at(0, .0, .50), head + np.array([0, -.012, -.06]), .052, .048), .03)

    def f_hair(x, y, z):
        q = local(x, y, z); d = blob(q, (0, -.012, .026), (.084, .100, .100)); d = smax(d, -blob(q, (0, .075, -.045), (.070, .075, .088)), .02)
        tail = [(0, -.10, .05), (.02 + .05 * wind, -.155, .02), (.03 + .13 * wind, -.185 - .02 * wind, -.06 + .05 * wind), (.03 + .20 * wind, -.185, -.15 + .10 * wind)]
        for i in range(3): d = smin(d, cone(q, tail[i], tail[i + 1], (.030, .036, .028)[i], (.036, .028, .009)[i]), .02)
        a = np.arctan2(q[0], q[2] + .02); return d + .0016 * np.sin(70 * a + 30 * q[1]) + .001 * np.sin(160 * q[0] + 60 * q[2])

    def f_scarf(x, y, z):
        p = np.array(at(0, .012, .525)); r = np.hypot(x - p[0], (y - p[1])); return np.hypot(r - .062, (z - p[2] - .10 * (y - p[1])) * .8) - .030 + folds(x, y, z, .8)

    st = .008; lo, hi = (-.40, -.62, .05), (.44, .48, 1.95)
    def part(f, lo=lo, hi=hi, step=st): return surface(f, lo, hi, step, 2)
    hx = (head[0] - .16, head[1] - .26, head[2] - .24), (head[0] + .30, head[1] + .15, head[2] + .16)
    return {"trousers": part(f_legs, (-.3, -.55, .25), (.3, .5, 1.25)), "shoes": part(f_shoes, (-.25, -.35, .02), (.25, .42, .75), .007), "coat": part(f_coat, (-.45, -.60, .80), (.45, .36, 1.68), .0075),
            "skin": join([part(f_head, *hx, .0055), part(f_hands, (-.36, .10, 1.0), (.36, .36, 1.25), .006)]), "hair": part(f_hair, *hx, .0055), "scarf": part(f_scarf, (-.13, -.25, 1.40), (.13, .10, 1.70), .006)}


def bike(steer=0., spin=0., pedal=.35):
    """A Dutch city bike: high bars, chain case, rack, mudguards, lights."""
    o = {}
    def add(k, m): o[k] = join([o[k], m]) if k in o else m
    R, back, frontx = .345, np.array([0, -.56, .345]), np.array([0, .585, .345])
    ring = lambda r, c, n=72: [(c[0], c[1] + r * np.cos(a), c[2] + r * np.sin(a)) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]
    for c in (back, frontx):
        add("tyre", tube(ring(R - .021, c), .021, 14, True)); add("chrome", tube(ring(R - .047, c), .010, 8, True)); add("chrome", move(lathe([(-.045, .001), (-.045, .022), (.045, .022), (.045, .001)], 20), c))
        for i in range(28):
            a = i / 28 * 2 * np.pi + spin; b = a + (.42 if i % 2 else -.42); k = (.028 if i % 4 < 2 else -.028)
            add("spoke", tube([(c[0] + k, c[1] + .020 * np.cos(b), c[2] + .020 * np.sin(b)), (c[0], c[1] + (R - .052) * np.cos(a), c[2] + (R - .052) * np.sin(a))], .0014, 5))
    seat, head_lo, head_hi, bb = np.array([0, -.21, .80]), np.array([0, .415, .67]), np.array([0, .375, .83]), CRANK
    low = [bb + (head_lo - bb) * t + np.array([0, 0, -.045]) * np.sin(np.pi * t) for t in np.linspace(0, 1, 12)]
    top = [bb + np.array([0, -.055, .19]) + (head_hi - np.array([0, 0, .03]) - bb - np.array([0, -.055, .19])) * t + np.array([0, 0, -.05]) * np.sin(np.pi * t) for t in np.linspace(0, 1, 12)]
    add("frame", tube(low, .019)); add("frame", tube(top, .016)); add("frame", tube([bb, seat], .017)); add("frame", tube([head_lo - [0, -.006, .03], head_hi + [0, 0, .02]], .021))
    add("chrome", tube([seat, seat + (seat - bb) / np.linalg.norm(seat - bb) * .10], .013))
    for k in (-1, 1):
        add("frame", tube([bb + [k * .03, -.03, 0], back + [k * .055, 0, 0]], .009)); add("frame", tube([seat + [k * .012, 0, -.03], back + [k * .055, 0, 0]], .008))
        add("frame", tube([head_lo + [k * .035, .008, -.02], head_lo + [k * .055, .03, -.08], frontx + [k * .055, 0, 0]], [.014, .013, .009]))
        add("rack", tube([back + [k * .06, -.01, 0], back + [k * .062, -.06, .385]], .005)); add("rack", tube([(k * .062, -.21, .745), (k * .062, -.80, .735)], .006))
        bar = [(0, .345, 1.045), (k * .10, .375, 1.075), (k * .20, .355, 1.095), (k * .262, .27, 1.10), (k * .275, .17, 1.095)]; add("chrome", tube(bar, .011)); add("grip", tube([(k * .264, .262, 1.10), (k * .276, .155, 1.094)], .0165))
        a = pedal + (0 if k > 0 else np.pi); f = bb + [k * .075, .17 * np.sin(a), .17 * np.cos(a)]; add("chrome", tube([bb + [k * .075, 0, 0], f], .010, 10)); add("tyre", box(*(f + [k * .05 - .045, -.045, -.012]), *(f + [k * .05 + .045, .045, .012])))
    add("chrome", tube([head_hi, (0, .345, 1.045)], .013))
    for y in (-.25, -.40, -.55, -.70, -.80): add("rack", tube([(-.062, y, .74), (.062, y, .74)], .005))
    def guard(c, a0, a1): return tube([(0, c[1] + (R + .022) * np.cos(a), c[2] + (R + .022) * np.sin(a)) for a in np.linspace(a0, a1, 40)], .024, 12)
    add("guard", guard(back, .25, 3.35)); add("guard", guard(frontx, .55, 2.75))
    def saddle(x, y, z): return smin(blob((x, y, z), (0, -.265, .925), (.098, .085, .032)), blob((x, y, z), (0, -.15, .925), (.034, .115, .024)), .05)
    add("grip", surface(saddle, (-.13, -.40, .85), (.13, .02, 1.0), .008))
    def case(x, y, z): return smax(np.abs(x - .052) - .012, cone((0 * x, y, z), (0, bb[1], bb[2]), (0, back[1], back[2]), .095, .052), .008)
    add("guard", surface(case, (.02, -.68, .12), (.09, .12, .5), .009, 1))
    # a crate-shaped pannier on the left, a lamp at both ends, and a red reflector
    def bag(x, y, z): return np.sqrt(np.maximum(np.abs(x + .135) - .035, 0) ** 2 + np.maximum(np.abs(y + .53) - .12, 0) ** 2 + np.maximum(np.abs(z - .555) - .13, 0) ** 2) - .028 + .003 * np.sin(40 * z + 20 * y)
    add("bag", surface(bag, (-.25, -.75, .35), (-.04, -.3, .8), .01, 1))
    add("taillight", box(-.045, -.845, .675, .045, -.825, .720)); add("frame", box(-.048, -.826, .672, .048, -.80, .724)); add("headlight", move(lathe([(0, .028), (.012, .024), (.015, .001)], 24, "y"), (0, .47, .86))); add("chrome", move(lathe([(-.06, .008), (-.02, .030), (0, .030)], 24, "y"), (0, .47, .86)))
    return o


if __name__ == "__main__":
    import time; t0 = time.time(); p = person(); b = bike(); print({k: len(m[2]) for k, m in {**p, **b}.items()}, round(time.time() - t0, 1), "s")
