"""Klaar's own car: a small modern hatchback. It copies no make. 4.08 m long; cast.py makes it 1.91 m wide and 1.45 m high."""
import numpy as np
from shapes import *

AX, WR, TRACK = 1.27, .332, .795          # axles from the middle, wheel radius, middle of the wheel from the middle of the car

# seen from the side: (y, z)
BODY = outline([(-1.97, .335), (-2.035, .50), (-2.03, .72), (-1.985, .93), (-1.93, 1.02), (-1.70, 1.04), (0, 1.03), (.95, 1.00), (1.30, .955), (1.66, .87), (1.90, .75), (2.015, .60),
                (2.03, .42), (1.96, .27), (1.80, .205), (0, .19), (-1.80, .265)], 14)
CABIN = outline([(-1.985, .80), (-1.955, 1.02), (-1.80, 1.31), (-1.69, 1.435), (-1.45, 1.474), (-.85, 1.492), (-.20, 1.482), (.22, 1.42), (.62, 1.235), (1.08, .985), (1.22, .85), (0, .70)], 14)
# seen from above: half the width along y
WIDE = curve([(-2.08, .60), (-2.0, .735), (-1.85, .82), (-1.55, .868), (-1.1, .888), (0, .892), (.9, .890), (1.35, .872), (1.65, .81), (1.85, .72), (1.98, .60), (2.08, .42)])


def body(x, y, z):
    ax = np.abs(x)
    side = _body(y, z)
    w = WIDE(y) - .055 * np.clip((.52 - z) / .32, 0, 1) ** 2 - .085 * np.clip((z - .74) / .36, 0, 1) ** 1.6
    w = w + .012 * np.exp(-((z - .80) / .045) ** 2) - .014 * np.exp(-((z - .52) / .10) ** 2) * np.clip(1 - np.abs(y) / 1.2, 0, 1)
    d = smax(side, ax - w, .13)
    for a in (-AX, AX):                                         # the body swells over the wheels
        r = np.hypot(y - a, z - WR)
        d = smin(d, np.maximum(np.maximum(np.abs(r - .37) - .055, ax - .905), .60 - ax), .06)
    lean = np.clip((z - .98) / .50, 0, 1)
    cw = np.minimum(WIDE(y) - .045, .80 - .10 * np.clip((-y - 1.2) / .8, 0, 1) ** 2) - .20 * lean ** 1.25
    c = smax(_cabin(y, z), ax - cw, .115)
    d = smin(d, c, .045)
    spoil = smax(smax(np.abs(z - (1.452 - .10 * (y + 1.70) * 0)) - .016, ax - .56, .05), np.maximum(-1.865 - y, y + 1.55), .03)
    return smin(d, spoil, .05)


_body = lookup(BODY, (-2.5, -.2), (2.5, 1.9)); _cabin = lookup(CABIN, (-2.5, -.2), (2.5, 1.9))


def wheel():
    """Tyre and an alloy rim with five double spokes. The outside looks to +x."""
    w = .105
    tyre = lathe([(-w, .215), (-w - .006, .25), (-w + .004, .30), (-w + .026, .321), (0, WR), (w - .026, .321), (w - .004, .30), (w + .006, .25), (w, .215)], 96)
    a = np.linspace(0, 2 * np.pi, 97)[:-1]
    groove = [lathe([(k - .004, .3262), (k + .004, .3262)], 96) for k in (-.045, -.015, .015, .045)]
    rim = [lathe([(w - .002, .222), (w + .004, .212), (w - .008, .200), (w - .05, .192), (-w, .19)], 96), lathe([(.02, .001), (.02, .19)], 64)]
    def spokes(x, y, z):
        r = np.hypot(y, z); th = np.arctan2(z, y); s = 2 * np.pi / 5; u = (th + s / 2) % s - s / 2
        half = .30 - .55 * np.clip(r - .05, 0, 1)
        d = np.abs(np.abs(u) * r - (.020 + .13 * r)) - (.0175 - .012 * r)
        face = w - .012 - .035 * np.clip(1 - r / .19, 0, 1) ** 2
        return smax(smax(d, np.maximum(x - face, face - .022 - x), .008), np.maximum(r - .205, .035 - r), .006)
    sp = surface(spokes, (.03, -.22, -.22), (.12, .22, .22), .0055, 1)
    hub = lathe([(.02, .062), (w - .035, .058), (w - .028, .045), (w - .026, .001)], 48)
    disc = lathe([(.028, .165), (.028, .07)], 64)
    return {"rubber": join([tyre]), "groove": join(groove), "alloy": join([sp, hub, rim[0]]), "dark": rim[1], "steel": disc}


def build(step=.0085):
    v, n, t = surface(body, (-1.02, -2.12, .12), (1.02, 2.12, 1.56), step)
    out = {}

    def add(k, m):
        if len(m[2]): out[k] = join([out[k], m]) if k in out else m
    X = lambda m: m[0][:, 0]; Y = lambda m: m[0][:, 1]; Z = lambda m: m[0][:, 2]
    m = (v, n, t)
    for a in (-AX, AX):                                         # wheel arches
        _, m = split(*m, np.maximum(np.hypot(Y(m) - a, Z(m) - WR + .005) - .372, .52 - np.abs(X(m))))
    _, m = split(*m, Z(m) - .205)

    # where a point is looked at from: side, back, front or top
    nx, ny, nz = m[1].T
    def region(m, poly, axes, face, gap=0):
        """cut out what lies inside `poly`, only on the side of the car that `face` says"""
        a, b = (m[0][:, i] for i in axes); d = poly_dist(poly, np.abs(a) if axes[0] == 0 else a, b)
        return np.maximum(d + gap, face(m))
    side = lambda m: .50 - np.abs(X(m))
    back = lambda m: Y(m) + 1.45
    front = lambda m: .15 - Y(m)

    # side windows: a dark glass band, with the door frame and the pillars in it
    band = outline([(-1.66, 1.075), (-1.66, 1.075), (-1.56, 1.26), (-1.40, 1.362), (-1.0, 1.402), (-.3, 1.402), (.10, 1.352), (.45, 1.205), (.80, 1.045), (.80, 1.045), (.2, 1.045), (-1.0, 1.062)], 10)
    g, m = split(*m, region(m, band, (1, 2), side)); add("trim", g)
    # rear window and front window
    rw = outline([(0, 1.375), (.40, 1.372), (.525, 1.345), (.60, 1.20), (.635, 1.085), (.62, 1.055), (.40, 1.045), (0, 1.045), (-.1, 1.045), (-.1, 1.375)], 8)
    g, m = split(*m, region(m, rw, (0, 2), back)); add("glass", push(g, -.003))
    ws = outline([(0, 1.425), (.40, 1.418), (.545, 1.385), (.62, 1.25), (.695, 1.06), (.70, 1.015), (.50, 1.000), (0, 1.000), (-.1, 1.0), (-.1, 1.425)], 8)
    g, m = split(*m, region(m, ws, (0, 2), front)); add("glass", push(g, -.003))
    # the black tail panel under the window, with one slim lamp all the way across
    tp = outline([(0, .945), (.60, .945), (.76, .955), (.90, .985), (.95, .93), (.93, .80), (.80, .755), (.50, .772), (0, .790), (-.1, .790), (-.1, .945)], 8)
    wrap = lambda q: Y(q) + 1.80 + .5 * (Z(q) - .88)
    g, m = split(*m, region(m, tp, (0, 2), wrap))
    lamp = outline([(.50, .932), (.74, .943), (.90, .976), (.975, .94), (.975, .922), (.78, .908), (.525, .904)], 8)
    blink = outline([(.47, .874), (.75, .878), (.965, .892), (.995, .84), (.96, .775), (.80, .765), (.55, .782), (.475, .82)], 6)
    l, g = split(*g, region(g, lamp, (0, 2), lambda q: wrap(q) + .015)); b, g = split(*g, region(g, blink, (0, 2), lambda q: Y(q) + 1.60)); add("blinkL", split(*b, X(b))[0]); add("blinkR", split(*b, X(b))[1]); add("tail", l); add("piano", push(g, -.002))
    # plate, in a recess
    pl = np.array([(-.27, .655), (.27, .655), (.27, .768), (-.27, .768)])
    g, m = split(*m, np.maximum(poly_dist(pl, X(m), Z(m)), Y(m) + 1.6)); add("trim", push(g, -.012))
    # lower back: a dark skirt with a reflector on each side
    sk = outline([(0, .41), (.62, .41), (.80, .45), (.92, .45), (.95, .30), (.8, .15), (0, .15), (-.1, .15), (-.1, .43)], 6)
    g, m = split(*m, region(m, sk, (0, 2), lambda q: Y(q) + 1.62)); add("plastic", g)
    # sills, a grille and head lamps
    g, m = split(*m, np.maximum(Z(m) - .295, np.abs(Y(m)) - 1.2)); add("plastic", g)
    gr = outline([(0, .50), (.50, .50), (.62, .46), (.60, .30), (.5, .25), (0, .25), (-.1, .25), (-.1, .50)], 6)
    g, m = split(*m, region(m, gr, (0, 2), lambda q: 1.62 - Y(q))); add("plastic", g)
    hl = outline([(.36, .735), (.62, .775), (.84, .79), (.86, .72), (.70, .665), (.45, .685)], 8)
    g, m = split(*m, region(m, hl, (0, 2), lambda q: 1.35 - Y(q))); add("headlamp", g)
    # seams: hatch, doors, bonnet, bumper, fuel flap
    ha = outline([(0, 1.44), (.50, 1.43), (.60, 1.36), (.70, 1.10), (.775, .99), (.72, .78), (.62, .60), (.50, .565), (0, .565), (-.1, .565), (-.1, 1.44)], 8)
    line = lambda m, poly, ax, face, w=.0035: np.maximum(np.abs(poly_dist(poly, np.abs(m[0][:, ax[0]]) if ax[0] == 0 else m[0][:, ax[0]], m[0][:, ax[1]])) - w, face(m))
    door = outline([(.70, 1.06), (.86, .90), (.88, .55), (.78, .33), (.70, .30), (-.28, .30), (-.30, .31), (-.27, .60), (-.30, 1.06), (-.30, 1.40), (.10, 1.36)], 8)
    rear = outline([(-.30, 1.06), (-.27, .60), (-.30, .31), (-.32, .30), (-.88, .30), (-.94, .52), (-1.12, .72), (-1.16, .80), (-1.20, 1.07), (-1.1, 1.4), (-.3, 1.4)], 8)
    bump = lambda m: np.maximum(np.maximum(np.abs(Z(m) - .585 - .05 * np.clip(np.abs(X(m)) - .6, 0, 1)) - .003, Y(m) + 1.62), .60 - np.abs(X(m)))
    d = np.minimum.reduce([line(m, ha, (0, 2), lambda q: Y(q) + 1.5), line(m, door, (1, 2), side), line(m, rear, (1, 2), side), bump(m)])
    g, m = split(*m, d); add("seam", push(g, -.006))
    ro = np.maximum(1.36 - Z(m), np.abs(Y(m) + .7) - 1.4)     # the roof goes on as paint
    add("paint", m)
    # the glass inside the dark band
    m = out.pop("trim"); wins = [outline([(.73, 1.068), (.43, 1.195), (.09, 1.336), (-.20, 1.383), (-.262, 1.383), (-.262, 1.383), (-.262, 1.068), (-.262, 1.068), (.2, 1.063)], 8),
                                 outline([(-.335, 1.383), (-.335, 1.383), (-1.0, 1.382), (-1.10, 1.375), (-1.145, 1.22), (-1.16, 1.085), (-1.13, 1.08), (-.335, 1.070), (-.335, 1.07)], 8),
                                 outline([(-1.20, 1.09), (-1.185, 1.23), (-1.16, 1.360), (-1.38, 1.335), (-1.52, 1.235), (-1.59, 1.105), (-1.56, 1.095)], 8)]
    s = [i for i in range(len(m[0]))]
    g, m = split(*m, np.maximum(np.minimum.reduce([poly_dist(w, Y(m), Z(m)) for w in wins]), .5 - np.abs(X(m)))); add("glass", push(g, -.004)); add("trim", m)

    # things that stick out
    def mirror_shape(x, y, z):
        a = ((np.abs(x - .955 + .25 * (z - 1.075)) / .118) ** 3.6 + (np.abs(y - .56) / .078) ** 2.4 + (np.abs(z - 1.075) / .076) ** 3.6) ** (1 / 3) - 1
        return smax(a * .07, .520 - y, .012)
    mm = surface(mirror_shape, (.82, .40, .95), (1.14, .70, 1.2), .01)
    gl, mm = split(*mm, np.maximum(mm[0][:, 1] - .5255, (np.abs(mm[0][:, 0] - .955 + .25 * (mm[0][:, 2] - 1.075)) / .106) ** 3.6 + (np.abs(mm[0][:, 2] - 1.075) / .064) ** 3.6 - 1))
    arm = join([tube([(.74, .62, 1.030), (.80, .60, 1.045), (.90, .585, 1.055)], [.055, .042, .036]), box(.74, .52, 1.0, .80, .72, 1.05)])
    for f in (lambda q: q, mirror): add("paint", f(mm)); add("mirror", f(gl)); add("trim", f(arm))
    def fin(x, y, z): return smax(np.sqrt((x / .022) ** 2 + ((y + 1.33) / .085) ** 2 + ((z - 1.485) / .055) ** 2) * .03 - .03, 1.46 - z, .004)
    add("paint", surface(fin, (-.05, -1.45, 1.45), (.05, -1.2, 1.56), .006))
    add("plate", box(-.26, -2.052, .657, .26, -2.040, .767))
    w = box(-.36, -1.975, 1.085, .02, -1.965, 1.098); add("trim", move(w, (0, .0, .0)))
    for k in (-1, 1): add("reflector", move(box(-.07, -.004, -.014, .07, .004, .014), (k * .70, -1.995, .405), turn=-k * -.30))
    # cabin: seats, head rests, wheel, floor, and a driver, as shapes behind the glass
    def inside(x, y, z):
        def rb(cx, cy, cz, a, b, c, r): return np.sqrt(np.maximum(np.abs(x - cx) - a, 0) ** 2 + np.maximum(np.abs(y - cy) - b, 0) ** 2 + np.maximum(np.abs(z - cz) - c, 0) ** 2) - r
        d = rb(0, -.1, .42, .60, 1.35, .05, .05)
        for k in (-.36, .36):
            d = np.minimum(d, rb(k, -.28 - .10 * (z - .8), .86, .17, .02, .28, .06)); d = np.minimum(d, rb(k, -.37, 1.23, .085, .012, .045, .04))
        d = np.minimum(d, rb(0, -1.12, .80, .52, .02, .20, .07))
        return np.minimum(d, rb(0, .82, .86, .62, .10, .06, .06))
    add("inside", surface(inside, (-.75, -1.6, .3), (.75, 1.05, 1.36), .025, 1))
    def driver(x, y, z):
        head = np.sqrt((x + .36) ** 2 / .0058 + (y + .16) ** 2 / .0088 + (z - 1.265) ** 2 / .0125) - 1
        d = smin(head * .08, np.sqrt((x + .36) ** 2 + (y + .15) ** 2 + (z - 1.13) ** 2) - .055, .03)
        sh = np.sqrt(np.maximum(np.abs(x + .36) - .13, 0) ** 2 + (y + .15) ** 2 + np.maximum(np.abs(z - .9) - .10, 0) ** 2) - .085
        return smin(d, sh, .04)
    add("person", surface(driver, (-.7, -.4, .7), (0, .1, 1.45), .015, 1))
    # wells behind the wheels, and the underside
    for a in (-AX, AX):
        for k in (-1, 1):
            add("dark", move(lathe([(-.16, .02), (-.16, .378), (.12, .378)], 48), (k * .70, a, WR)) if k > 0 else mirror(move(lathe([(-.16, .02), (-.16, .378), (.12, .378)], 48), (.70, a, WR))))
    add("dark", box(-.80, -1.9, .19, .80, 1.9, .24))
    # the L board of a Dutch lesson car
    add("lboard", box(-.15, -.60, 1.515, .15, -.53, 1.70)); add("trim", box(-.17, -.64, 1.488, .17, -.49, 1.518))
    for y in (-.602, -.528): add("letter", box(-.055, y - .001, 1.545, -.020, y + .001, 1.675)); add("letter", box(-.055, y - .001, 1.545, .055, y + .001, 1.577))
    return out


def wheels(steer=0, spin=.4):
    w = wheel(); out = {}
    for k in (-1, 1):
        for a in (-AX, AX):
            for name, m in w.items():
                q = move(m, pitch=spin + a); q = mirror(q) if k < 0 else q
                q = move(q, (k * TRACK, a, WR), turn=-steer if a > 0 else 0)
                out[name] = join([out[name], q]) if name in out else q
    return out


if __name__ == "__main__":
    import time; t0 = time.time(); c = build(); print({k: len(m[2]) for k, m in c.items()}, sum(len(m[2]) for m in c.values()), round(time.time() - t0, 1), "s")
