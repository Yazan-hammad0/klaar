"""An ordinary Rotterdam neighbourhood: joined houses of three to six floors, no two the same, and what stands in the street.
Our own drawing of a kind of street, not a copy of a real one. Every house comes from a number, so it is the same each time."""
import numpy as np
from shapes import *

BRICK = ["wall0", "wall1", "wall2", "wall3", "wall4", "wall5"]          # dark reds and browns, see bake.WALLS
DOORS = ["door0", "door1", "door2", "door3", "door4"]
WHITE = "paintwork"
UP = np.array([0, 0, 1.])


# colour and roughness of everything that is not brick
FINISH = {"paintwork": ("#E6E4DC", .5), "plaster0": ("#D8D3C6", .8), "plaster1": ("#C9C6BE", .8), "plinth": ("#4B4845", .8), "stone": ("#B5B0A5", .7), "concrete": ("#A3A39E", .8), "grey": ("#8D8E8B", .85), "lead": ("#4A4F53", .6), "brass": ("#B08A42", .35),
          "panel0": ("#6E7F86", .6), "panel1": ("#5E6B62", .6), "panel2": ("#A79F8E", .6), "tile0": ("#8A4A35", .8), "tile1": ("#3F4143", .7), "roof": ("#4A4C4E", .85), "rail": ("#24282B", .5), "plant": ("#3D5232", .9), "wood": ("#7B5E42", .8),
          "door0": ("#1F4A3B", .35), "door1": ("#23395A", .35), "door2": ("#6E1F22", .35), "door3": ("#1C1E20", .3), "door4": ("#B98A2E", .4), "shop0": ("#1E3B34", .45), "shop1": ("#2A2C2E", .45), "shop2": ("#54282A", .45), "awning0": ("#8E3A2E", .8), "awning1": ("#2F5547", .8), "awning2": ("#C9BFA5", .8),
          "binbody": ("#3E5A46", .5), "shelterglass": ("#5F6E72", .1), "soil": ("#3A3128", .95), "fallen0": ("#9A6A2A", .8), "fallen1": ("#6E4424", .8), "fallen2": ("#B08C3C", .8), "water": ("#1A2A2C", .06), "wire": ("#1E2022", .6), "platey": ("#E2AE1E", .45), "darkglass": ("#0C1013", .3), "railhead": ("#C4C8C9", .5), "groove": ("#26282A", .8)}
WALLS = [("brick", (.95, .90, .88)), ("brick", (.66, .52, .50)), ("brick2", (1., .95, .9)), ("brick2", (1.35, 1.08, .95)), ("brick", (1.12, 1., .82)), ("brick2", (.72, .66, .64))]


class Front:
    """Draws on one side of a house in metres: u to the right, z up, d out of the wall."""
    def __init__(self, Q, o, along): self.Q = Q; self.o = np.array(o, float); self.a = np.append(np.array(along, float), 0.)[:3]; self.n = np.array([self.a[1], -self.a[0], 0])
    def p(self, u, z, d): return self.o + self.a * u + UP * z + self.n * d
    def flat(self, k, u0, z0, u1, z1, d=0.):
        if u1 - u0 > .001 and z1 - z0 > .001: self.Q.add(k, self.p(u0, z0, d), self.a * (u1 - u0), UP * (z1 - z0), (u0, z0))
    def slab(self, k, u0, z0, u1, z1, d0, d1, skip=""):
        """A box that sticks out from d0 to d1. skip: sides nobody sees (l r t b)."""
        self.flat(k, u0, z0, u1, z1, d1); w = self.n * (d1 - d0); A = self.Q.add
        if "l" not in skip: A(k, self.p(u0, z0, d0), w, UP * (z1 - z0), (0, z0))
        if "r" not in skip: A(k, self.p(u1, z0, d1), -w, UP * (z1 - z0), (0, z0))
        if "t" not in skip: A(k, self.p(u0, z1, d1), self.a * (u1 - u0), -w, (u0, 0))
        if "b" not in skip: A(k, self.p(u0, z0, d0), self.a * (u1 - u0), w, (u0, 0))
    def hole(self, k, u0, z0, u1, z1, d):
        """The sides of an opening that lies d deep."""
        w = self.n * d; A = self.Q.add; h = UP * (z1 - z0)
        A(k, self.p(u0, z0, 0), -w, h, (0, z0)); A(k, self.p(u1, z0, -d), w, h, (0, z0)); A(k, self.p(u0, z1, -d), self.a * (u1 - u0), w, (u0, 0))
    def wall(self, k, W, z0, z1, holes):
        """A strip of wall round its openings (u0, z0, u1, z1), left to right."""
        u = 0.
        for a, b, c, e in sorted(holes): self.flat(k, u, z0, a, z1); self.flat(k, a, z0, c, b); self.flat(k, a, e, c, z1); u = c
        self.flat(k, u, z0, W, z1)


def window(F, r, near, u0, z0, u1, z1, style, frame=WHITE, wall=None, base=0., deep=.11):
    """A white frame with panes in it. style: 0 tall with a light above, 1 wide with three parts and lights above, 2 two halves, 3 one pane."""
    w, h = u1 - u0, z1 - z0; f = .075; g = .05; q = r.random(); home = "late%d" % r.integers(0, 3) if q < .36 else "lit%d" % r.integers(0, 3) if q < .42 else "blind" if q < .60 else "glass"
    if near:
        if wall: F.hole(wall, u0, z0, u1, z1, deep)
        d = base - (deep if wall else 0) + (0 if wall else .03); e = .03
    else: d = base + .04; e = .04
    F.flat(frame, u0, z0, u1, z1, d); top = z1 - f - h * .24
    cut = {0: [(u0 + f, u1 - f)], 1: [(u0 + f, u0 + w * .25 - g / 2), (u0 + w * .25 + g / 2, u0 + w * .75 - g / 2), (u0 + w * .75 + g / 2, u1 - f)], 2: [(u0 + f, u0 + w / 2 - g / 2), (u0 + w / 2 + g / 2, u1 - f)], 3: [(u0 + f, u1 - f)]}[style]
    if not near and style == 1: cut = [(u0 + f, u1 - f)]
    for a, b in cut:
        if style in (0, 1) and (near or style == 0): F.flat(home if home[:3] != "bli" else "glass", a, z0 + f, b, top - g, d + e); F.flat("glass" if home == "blind" else home, a, top, b, z1 - f, d + e)
        else: F.flat(home if home != "blind" else "glass", a, z0 + f, b, z1 - f, d + e)
        if home == "blind": F.flat("blind", a, z0 + f + (top - z0) * r.uniform(.3, .6), b, (top - g) if style in (0, 1) else z1 - f, d + e + .012)      # a curtain or a blind, half down
        elif home == "glass" and near and r.random() < .5: F.flat("plant" if r.random() < .5 else "blind", a + (b - a) * .1, z0 + f, b - (b - a) * r.uniform(.1, .5), z0 + f + r.uniform(.16, .3), d + e + .012)
    if near and wall: F.slab("stone", u0 - .05, z0 - .09, u1 + .05, z0, -deep, .06, "b")


def bay(F, r, u0, u1, z0, z1, floors, deep=.62, foot=True):
    """A white bay window that sticks out, one or more floors high."""
    fh = (z1 - z0) / floors
    F.slab(WHITE, u0, z0, u1, z1, 0, deep, "")
    F.slab(WHITE, u0 - .10, z1, u1 + .10, z1 + .16, 0, deep + .12, "b"); F.slab("lead", u0 - .06, z1 + .16, u1 + .06, z1 + .19, 0, deep + .08, "b")
    for i in range(floors):
        a, b = z0 + i * fh + (.72 if foot or i else .3), z0 + (i + 1) * fh - .22; q = r.random(); home = "late%d" % r.integers(0, 3) if q < .4 else "glass"; t = b - (b - a) * .26; n = 3 if u1 - u0 > 1.9 else 2; w = (u1 - u0 - .10) / n
        for k in range(n): F.flat(home, u0 + .09 + k * w, a, u0 + .01 + (k + 1) * w, t - .05, deep + .02); F.flat("glass", u0 + .09 + k * w, t, u0 + .01 + (k + 1) * w, b, deep + .02)
        for u, s in ((u0, -1), (u1, 1)):                                    # the narrow sides have glass too
            x = F.p(u, a, .10 if s < 0 else deep - .10) + F.a * s * .02; v = F.n * (deep - .20) * (1 if s < 0 else -1); F.Q.add(home, x, v, UP * (t - .05 - a)); F.Q.add("glass", x + UP * (t - a), v, UP * (b - t))
        if i: F.slab(WHITE, u0 - .03, z0 + i * fh - .06, u1 + .03, z0 + i * fh + .02, 0, deep + .035, "")


def door(F, r, near, u, w, H, wall):
    """A coloured front door with a light above, set back in the wall."""
    d = .22 if near else -.03
    if near: F.hole(wall, u, 0, u + w, H, d); F.flat("stone", u, 0, u + w, .10, -d + .04)
    F.flat(WHITE, u, .1, u + w, H, -d); k = DOORS[r.integers(0, 5)]; F.flat(k, u + .08, .1, u + w - .08, 2.15, -d + .03); F.flat("late1" if r.random() < .5 else "glass", u + .08, 2.23, u + w - .08, H - .08, -d + .03)
    if near and r.random() < .7: F.flat("glass", u + .24, 1.15, u + w - .24, 1.95, -d + .045)
    if near: F.flat("brass", u + w - .2, 1.0, u + w - .16, 1.12, -d + .06)


def shop(F, r, near, W, H, wall):
    """A shop or a cafe on the ground floor: big windows, a band above, sometimes an awning. No names: we do not copy anybody."""
    if hasattr(F.Q, "glow"): F.Q.glow.append([*(F.p(W / 2, 0, 1.4)[:2]), float(np.arctan2(F.n[0], F.n[1])), W / 2])
    k = ("shop0", "shop1", "shop2")[r.integers(0, 3)]; F.flat(k, 0, 0, W, H, .02); F.slab(k, 0, H - .5, W, H, 0, .16); F.flat("stone", 0, 0, W, .12, .05); n = max(2, int(W // 2.1)); w = (W - .3) / n; dr = r.integers(0, n)
    for i in range(n):
        a, b = .15 + i * w + .07, .15 + (i + 1) * w - .07
        if i == dr: F.flat("glass", a + .08, .15, b - .08, 2.3, -.0 + .05); F.flat("shoplit", a + .16, .9, b - .16, 2.2, .07)
        else:
            z1 = H - .62; F.flat("shoplit", a, .55, b, z1, .05); F.flat(WHITE, a - .05, z1 - .02, b + .05, z1 + .06, .09); F.flat(WHITE, a - .05, .47, b + .05, .56, .09)
            if near:                                                             # what is for sale: a counter, shelves with things on them, a lamp
                F.flat("wood", a, .56, b, .80, .06); m = r.integers(0, 3); hues = ("door0", "door1", "door2", "door4", "awning2", "plant", "panel2", "tile0", "concrete", "shop1")
                for z in ((.80, 1.32, 1.82) if m < 2 else (.80,)):
                    if z > .9: F.flat("wood", a + .06, z - .05, b - .06, z, .062)
                    u = a + .12
                    while u < b - .3:
                        v = r.uniform(.10, .34) if m < 2 else r.uniform(.25, .5); h = r.uniform(.14, .36) if m < 2 else r.uniform(.5, 1.0)
                        if r.random() < .8: F.flat(hues[r.integers(0, 10)], u, z, u + v, min(z + h, z1 - .1), .064)
                        u += v + r.uniform(.03, .16)
                for u in np.linspace(a, b, 4)[1:-1]: F.flat("lead", u - .01, z1 - .22, u + .01, z1, .066); F.flat("brass", u - .09, z1 - .3, u + .09, z1 - .2, .066)
    if near and r.random() < .75:
        c = ("awning0", "awning1", "awning2")[r.integers(0, 3)]; z = H - .35; F.Q.add(c, F.p(.2, z - .75, 1.25), F.a * (W - .4), -F.n * 1.2 + UP * .72, (0, 0)); F.Q.add(c, F.p(.2, z - .03, .05), F.a * (W - .4), F.n * 1.2 - UP * .74, (0, 0)); F.flat(c, .2, z - .95, W - .2, z - .75, 1.25)


def house(Q, x, along, W, seed, floors, near=True, kind="brick", ground="home", ends=(False, False), depth=10., z=.12, wall=None):
    """One house. x: left foot of the front seen from the street. along: to the right. ends: which side stands free and gets windows."""
    r = np.random.default_rng(seed * 101 + 7); F = Front(Q, (*x, z), along); g = 3.55 if ground == "shop" else r.uniform(3.05, 3.45); fh = r.uniform(2.95, 3.25); H = g + fh * (floors - 1)
    if kind == "sixties": return sixties(Q, F, r, W, floors, near, ends, depth)
    wall = wall or ("plaster%d" % r.integers(0, 2) if kind == "plaster" else BRICK[r.integers(0, 6)]); top = r.choice(["cornice", "cornice", "parapet", "roof"]) if floors < 6 else "parapet"
    n = 2 if W < 5.6 else 3; style = int(r.integers(0, 3)); m = r.uniform(.42, .6); cell = (W - m * 2 + .5) / n; ww = min(cell - .5, 1.25 if style == 0 else 2.0); has = kind == "brick" and floors > 3 and r.random() < .55 and W > 5.2 or kind == "plaster" and r.random() < .3
    if style == 1: n = 2; cell = (W - m * 2 + .5) / n; ww = min(cell - .5, 2.3)
    at = [m + i * cell + (cell - .5 - ww) / 2 for i in range(n)]; hb = 0
    # ground floor
    if ground == "shop": shop(F, r, near, W, g - .1, wall); F.flat(wall, 0, g - .1, W, g); F.slab("stone", 0, g - .1, W, g + .06, 0, .1)
    else:
        two = W > 5.8; left = r.random() < .5; dw = 1.0; ds = [.45, .45 + dw + .16][:1 + two] if left else [W - .45 - dw, W - .45 - 2 * dw - .16][:1 + two]; dh = min(g - .25, 2.85); a, b = (max(ds) + dw + .5, W - .5) if left else (.5, min(ds) - .5); holes = [(d, 0, d + dw, dh) for d in ds]; win = (a, .75, b, g - .45); low = b - a > 1.1
        if low: holes.append(win)
        if near: F.wall(wall, W, 0, g, holes)
        else: F.flat(wall, 0, 0, W, g)
        for d in ds: door(F, r, near, d, dw, dh, wall)
        if low: window(F, r, near, *win, 1 if b - a > 2.2 else 2, wall=wall)
        if near: F.flat("plinth", 0, 0, min(ds), .42, .025); F.flat("plinth", max(ds) + dw, 0, W, .42, .025)
        elif r.random() < 2: F.flat("plinth", 0, 0, W, .3, .02)
    # floors above
    if has:
        bw = min(2.5, W * .44); bu = r.choice([.35, W - bw - .35, (W - bw) / 2] if W > 6.4 else [.35, W - bw - .35]); hb = int(r.integers(1, min(3, floors - 1) + 1)) if floors > 2 else 1; bay(F, r, bu, bu + bw, g + .02, g + fh * hb + .02, hb, r.choice([.5, .65, .8]))
        rest = (0, bu) if bu > W - bu - bw else (bu + bw, W)
    stripe = r.random() < .45 and kind == "brick"; lint = r.random() < .5
    for j in range(1, floors):
        z0 = g + (j - 1) * fh; hh = fh * (.60 if style else .66) - (.25 if j == floors - 1 and top != "roof" else 0); s = .62; L = at
        if has and j <= hb: a, b = rest; L = [a + (b - a - min(ww, b - a - .7)) / 2] if b - a > 1.5 else []; w_ = min(ww, b - a - .7)
        else: w_ = ww
        hs = [(u, z0 + s, u + w_, z0 + s + hh) for u in L]
        if near: F.wall(wall, W, z0, z0 + fh, hs)
        for q in hs:
            window(F, r, near, *q, style if w_ > 1.3 or style == 0 else 3, wall=wall)
            if near and lint: F.flat("stone" if kind == "brick" else wall, q[0] - .06, q[3], q[2] + .06, q[3] + .2, .025)
        if near and stripe: F.flat("stone", 0, z0 - .06, W, z0 + .06, .03)
        if near and floors > 3 and not has and j < floors - 1 and r.random() < .16:            # a small balcony with a rail
            u = L[len(L) // 2] - .15; F.slab("stone", u, z0 + .02, u + w_ + .3, z0 + .16, 0, .95); F.slab("rail", u, z0 + .16, u + w_ + .3, z0 + 1.05, .9, .94, "b"); 
    if not near: F.flat(wall, 0, g, W, H)
    # the top
    tall = H
    if top == "cornice": F.slab(WHITE, -.02, H, W + .02, H + .42, 0, .42); F.slab(WHITE, 0, H - .22, W, H, 0, .10, "tb"); tall = H + .42
    elif top == "parapet":
        F.flat(wall, 0, H, W, H + .55); F.slab("stone", 0, H + .55, W, H + .68, -.25, .08); tall = H + .55
        if r.random() < .5: c = W * r.uniform(.35, .65); F.slab(wall, c - .9, H + .55, c + .9, H + 1.15, -.3, .02); F.slab("stone", c - 1., H + 1.15, c + 1., H + 1.27, -.34, .08)
    else:
        F.slab(WHITE, 0, H, W, H + .22, 0, .38); rise = 2.3; tile = "tile%d" % r.integers(0, 2); Q.add(tile, F.p(0, H + .22, .1), F.a * W, UP * rise - F.n * 1.6, (0, 0)); Q.add("roof", F.p(0, H + .22 + rise, -1.5), F.a * W, -F.n * (depth - 1.5)); k = 1 if W < 6 else int(r.integers(1, 3))
        for i in range(k):
            c = W * (i + 1) / (k + 1); F.slab(WHITE, c - .72, H + .55, c + .72, H + 2.05, -1.5, -.18, "b"); q = "late0" if r.random() < .5 else "glass"; F.flat(q, c - .6, H + .72, c - .04, H + 1.9, -.15); F.flat(q, c + .04, H + .72, c + .6, H + 1.9, -.15); F.slab("lead", c - .84, H + 2.05, c + .84, H + 2.17, -1.6, -.06, "b")
        top_ = H + .22 + rise; Q.add(wall, F.p(W, H, -depth), -F.a * W, UP * (top_ - H), (0, H))
        for u, s in ((0, -1), (W, 1)):                                       # the sides under the slope: closed, up to the next house
            D = depth - 1.5; Q.add(wall, F.p(u, H, -depth if s < 0 else -1.5), F.n * D * -s, UP * (top_ - H), (0, H)); a, b, c = F.p(u, H, .1), F.p(u, top_, -1.5), F.p(u, H, -1.5); v = np.array([a, b, c, c]); Q.d.setdefault(wall, []).append((v, np.tile(F.a * s, (4, 1)), np.array([(0, H), (1.6, top_), (1.6, H), (1.6, H)])))
        tall = H + .22
    box_(Q, F, W, depth, H if top == "roof" else tall, wall, ends, r, g, fh, floors, near, ground)
    if near:
        c = r.uniform(.25, .75) * W; F.slab(wall, c - .45, tall, c + .45, tall + (3.3 if top == "roof" else 1.3), -4.6, -3.9, "b"); F.slab("tile0", c - .3, tall + 1.3, c - .05, tall + 1.6, -4.4, -4.1, "b") if top != "roof" else None
        if r.random() < .8: u = 0.06 if r.random() < .5 else W - .14; F.slab("lead", u, .2, u + .08, H, 0, .08, "tb")                                          # rain pipe


def box_(Q, F, W, depth, H, wall, ends, r, g, fh, floors, near, ground="home"):
    """Sides, back and flat roof. A free side gets windows."""
    Q.add("roof", F.p(0, H - .02, 0), F.a * W, -F.n * depth); Q.add(wall, F.p(W, 0, -depth), -F.a * W, UP * H, (0, 0))
    for u, free in ((0, ends[0]), (W, ends[1])):
        G = Front(Q, F.p(0, 0, -depth), F.n) if u == 0 else Front(Q, F.p(W, 0, 0), -F.n)
        if not free: G.flat(wall, 0, 0, depth, H); continue
        zs = [0, g] + [g + fh * i for i in range(1, floors)]
        for j in range(floors):
            a, b = zs[j], zs[j + 1]
            if j == 0 and ground == "shop": shop(G, r, near, depth, g - .1, wall); G.flat(wall, 0, g - .1, depth, g); G.slab("stone", 0, g - .1, depth, g + .06, 0, .1); continue
            hs = [] if r.random() < .12 and j == 0 else [(u_, a + .65, u_ + 1.3, a + .65 + (b - a) * .58) for u_ in (1.0, 3.2, 5.5, 7.7)]
            if near: G.wall(wall, depth, a, b, hs)
            for q in hs: window(G, r, near, *q, 0, wall=wall)
        if not near: G.flat(wall, 0, g if ground == "shop" else 0, depth, zs[-1])
        G.flat(wall, 0, zs[-1], depth, H); G.slab(WHITE, 0, H - .1, depth, H + .1, 0, .16, "b")


def sixties(Q, F, r, W, floors, near, ends, depth):
    """A plain grey block from the sixties: bands of concrete, rows of windows, small balconies."""
    fh = 2.85; g = 3.0; H = g + fh * (floors - 1) + .3; n = max(3, int(round(W / 3.6))); w = W / n; pan = "panel%d" % r.integers(0, 3); bal = r.random() < .7; dr = r.integers(0, n)
    F.flat("grey", 0, 0, W, H)
    for i in range(n):
        if i == dr: F.flat("glass", i * w + .7, .1, i * w + w - .7, 2.5, .03); F.flat("late1", i * w + .8, .2, i * w + w / 2 - .05, 2.4, .05); F.slab("concrete", i * w + .3, 2.55, i * w + w - .3, 2.7, 0, 1.2)
        else: F.flat("shop0", i * w + .25, .1, i * w + w - .25, 2.35, .03); [F.flat("rail", i * w + .25, .1 + q * .45, i * w + w - .25, .13 + q * .45, .05) for q in range(1, 5)] if near else None
        for j in range(1, floors):
            z = g + (j - 1) * fh; F.flat(pan, i * w + .12, z + .1, i * w + w - .12, z + .85, .03); window(F, r, near, i * w + .12, z + .85, i * w + w - .12, z + 2.35, 2, wall=None)
            if bal and i % 2 == 0: F.slab("concrete", i * w + .1, z - .08, i * w + w - .1, z + .08, 0, 1.15); F.slab(pan, i * w + .1, z + .08, i * w + w - .1, z + .95, 1.08, 1.13, "b")
    for j in range(1, floors + 1): F.slab("concrete", 0, g + (j - 1) * fh - .12, W, g + (j - 1) * fh + .10, 0, .10, "lr")
    F.slab("concrete", 0, H - .2, W, H + .15, 0, .22); box_(Q, F, W, depth, H, "grey", (False, False), r, g, fh, floors, near)


def row(Q, start, along, length, seed, near=True, lo=3, hi=5, ends=(False, False), shops=(), plain=None, plaster=.16, depth=10.):
    """Joined houses until the length is full. shops: which houses have a shop below. plain: the one that is a grey block."""
    r = np.random.default_rng(seed); W, left, i = [], length, 0
    while left > .01:
        w = r.uniform(14, 17.5) if i == plain and left > 24 else r.uniform(5.0, 7.4)
        if left - w < 5: w = left if left < 8 else left / 2
        W.append(w); left -= w; i += 1
    u, was = 0., 0; a = np.array(along, float)
    for i, w in enumerate(W):
        f = int(r.integers(lo, hi + 1)); f = f if f != was or r.random() < .4 else max(lo, f - 1) if f > lo else f + 1; was = f
        kind = "brick" if ends[0] and i == 0 or ends[1] and i == len(W) - 1 else "sixties" if i == plain and w > 12 else "plaster" if r.random() < plaster else "brick"
        house(Q, np.array(start[:2], float) + a[:2] * u, along, w, seed * 50 + i, f, near, kind, "shop" if i in shops or i - len(W) in shops else "home", (ends[0] and i == 0, ends[1] and i == len(W) - 1), depth); u += w


# ---------- trees: big, bare planes ----------
def plane(seed, h=11.5):
    """The bones of a plane tree: [(points, radii, depth)]. Both versions, near and far, come from the same bones."""
    r = np.random.default_rng(seed); out = []
    def grow(p, d, l, a, b, depth):
        n = 5 if depth < 3 else 4; pts, e = [p], d.copy()
        for i in range(n - 1): e = e + r.normal(0, .13 + .03 * depth, 3) + [0, 0, .05 if depth else 0]; e /= np.linalg.norm(e); pts.append(pts[-1] + e * l / (n - 1))
        out.append((np.array(pts), np.linspace(a, b, n), depth))
        if depth == 5: return
        k = (4, 3, 3, 2, 2)[depth]; turn = r.uniform(0, 6.28)
        for i in range(k):
            t = r.uniform(.42, .72) if depth else r.uniform(.45, .70); c = turn + i * 6.283 / k + r.normal(0, .3); s = np.cross(e, [0, 0, 1.]) if abs(e[2]) < .95 else np.array([1., 0, 0]); s /= np.linalg.norm(s); q = np.cross(e, s); v = e * np.cos(t) + (s * np.cos(c) + q * np.sin(c)) * np.sin(t); v[2] = max(v[2], .05); at = pts[-1] if i < 2 or not depth else pts[-2]; grow(at, v / np.linalg.norm(v), l * r.uniform(.62, .85) * (.72 if not depth else 1), b * .72, b * .40, depth + 1)
    grow(np.zeros(3), np.array([r.normal(0, .03), r.normal(0, .03), 1.]), h * .36, h * .021, h * .0165, 0); return out


def tree(seed, far=False):
    """{part: mesh}: the wood, and the last few leaves that hang on."""
    B = plane(seed); W = [tube(p[:: (2 if far and len(p) > 4 else 1)] if not far or d < 2 else p[[0, -1]], (q[:: (2 if far and len(q) > 4 else 1)] if not far or d < 2 else q[[0, -1]]).clip(.016 if far else .009), ((5, 4, 3, 3, 3, 3) if far else (10, 7, 5, 4, 3, 3))[d]) for j, (p, q, d) in enumerate(B) if d < (4 if far else 5) or d == 5 and not far and j % 2]
    if far: W += [tube(p[[0, -1]], [.013, .013], 3) for p, q, d in B if d == 4][::2]
    out = {"bark": join(W)}; r = np.random.default_rng(seed + 5); tips = np.array([p[-1] for p, q, d in B if d >= 4]); n = 40 if far else 110; c = tips[r.integers(0, len(tips), n)] + r.normal(0, .06, (n, 3)) - [0, 0, .08]; a = r.normal(0, 1, (n, 3)); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(a, r.normal(0, 1, (n, 3))); b /= np.linalg.norm(b, axis=1, keepdims=True); s = r.uniform(.05, .10, (n, 1)) * (1.4 if far else 1)
    v = np.stack([c - a * s, c + b * s * .7, c + a * s, c - b * s * .7], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4; out["leaf"] = (v, np.tile([0, 0, 1.], (4 * n, 1)), np.vstack([i + [0, 1, 2], i + [0, 2, 3]])); return out


# ---------- what stands in the street ----------
def shelter():
    """A simple tram stop: glass, a flat roof, a bench. The open side looks to +x, 5.6 m long along y."""
    return {"pole": join([box(-.70, y - .04, 0, -.62, y + .04, 2.45) for y in (-2.7, -.9, .9, 2.7)] + [box(.55, y - .04, 0, .63, y + .04, 2.45) for y in (-2.7, 2.7)]), "lead": box(-.85, -2.95, 2.45, .95, 2.95, 2.57), "shelterglass": join([box(-.67, a + .06, .25, -.65, b - .06, 2.3) for a, b in ((-2.7, -.9), (-.9, .9), (.9, 2.7))] + [box(-.55, y - .01, .25, .5, y + .01, 2.3) for y in (-2.7, 2.7)]), "wood": join([box(-.5, -1.7, .44, -.12, 1.7, .49), box(-.4, -1.5, 0, -.2, -1.42, .44), box(-.4, 1.42, 0, -.2, 1.5, .44)]), "shoplit": box(-.6, -.8, 2.40, .5, .8, 2.445), "paintwork": box(-.625, 1.05, .8, -.60, 2.5, 2.1)}


def stop_post():
    """The post at the stop with the number of the line, our own."""
    from street import words, sheet
    v, n, t, _ = sheet(words("7", .30, .17), 0, 1); at = lambda s: (np.column_stack([s * -v[:, 0], np.full(len(v), s * .035), v[:, 1] + 2.62]), np.tile([0, s, 0.], (len(v), 1)), t)
    return {"pole": tube([(0, 0, 0), (0, 0, 2.9)], .035, 6), "tramline": box(-.24, -.025, 2.35, .24, .025, 2.89), "paintwork": join([at(1), at(-1)])}


def bin_(): return {"binbody": box(-.24, -.24, .12, .24, .24, 1.05), "lead": join([box(-.27, -.27, 1.05, .27, .27, 1.13), box(-.06, -.06, 0, .06, .06, .12)])}


def container():
    """Rubbish goes under the ground: a steel pillar on a plate."""
    return {"lead": box(-.85, -.85, 0, .85, .85, .015), "panel1": box(-.34, -.30, .015, .34, .30, 1.15), "binbody": box(-.30, -.33, .72, .30, .33, 1.02)}


def planter(seed):
    """A wooden or stone box with a small evergreen."""
    r = np.random.default_rng(seed); w = r.uniform(.35, .55); P = []
    for k in range(7):
        c = np.array([r.uniform(-w * .7, w * .7), r.uniform(-.14, .14), .5]); s = r.uniform(.14, .26); v = [(-s, 0, 0), (0, -s, 0), (s, 0, 0), (0, s, 0), (0, 0, s * r.uniform(1.4, 2.6)), (0, 0, -s * .5)]; P.append(flat(np.array(v) @ np.array([[np.cos(k), np.sin(k), 0], [-np.sin(k), np.cos(k), 0], [0, 0, 1]]) + c, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)]))
    return {"wood" if r.random() < .5 else "stone": box(-w, -.2, 0, w, .2, .45), "plant": join(P)}


def bench(): return {"wood": join([box(-.9, y, .43, .9, y + .11, .47) for y in (-.2, -.06, .08)]), "lead": join([box(x - .04, -.2, 0, x + .04, .2, .43) for x in (-.7, .7)])}


def terrace():
    """A small round table with two chairs."""
    out = [tube([(0, 0, 0), (0, 0, .72)], .03, 5), lathe([(.72, .001), (.72, .36), (.75, .36), (.75, .001)], 10, "z")]
    for s in (-1, 1): out += [box(s * .62 - .2, -.2, .43, s * .62 + .2, .2, .46), box(s * .82 - .02, -.2, .46, s * .82 + .02, .2, .86)] + [box(s * .62 + a - .015, b - .015, 0, s * .62 + a + .015, b + .015, .43) for a in (-.17, .17) for b in (-.17, .17)]
    return {"wood": join(out)}


def stand(n=4):
    """Hoops to lock a bike to, .8 m apart along x."""
    return {"rails": join([tube([(i * .8, -.35, 0), (i * .8, -.35, .72), (i * .8, -.28, .8), (i * .8, .28, .8), (i * .8, .35, .72), (i * .8, .35, 0)], .022, 4) for i in range(n)])}


def mast(reach_, h=6.1):
    """A post for the tram wires with arms to both sides."""
    return {"pole": join([tube([(0, 0, 0), (0, 0, h + .5)], [.09, .06], 6)] + [tube([(0, 0, h), (x, 0, h)], .025, 4) for x in reach_] + [tube([(0, 0, h + .4), (x * .8, 0, h + .02)], .010, 3) for x in reach_])}


def wire(a, b, r=.014):
    """One thin overhead wire that sags a little."""
    a, b = np.array(a, float), np.array(b, float); q = np.linspace(0, 1, 4)[:, None]; return tube(a + (b - a) * q - np.array([0, 0, .10]) * 4 * q * (1 - q), r, 3)


def van():
    """A plain delivery van: no make, no name. Looks to +y, 5.3 m long."""
    side = np.array([(-2.6, .42), (-2.62, 2.02), (-2.5, 2.16), (.75, 2.16), (1.05, 2.08), (1.78, 1.22), (2.48, 1.02), (2.62, .82), (2.62, .42)]); out = {}; w = .97
    n = len(side); L = np.column_stack([np.full(n, -w), side]); Rr = L * [-1, 1, 1]; t = [(0, i + 1, i) for i in range(1, n - 1)]; V = np.vstack([L, Rr]); T = [(a, c, b) for a, b, c in t] + [(a + n, b + n, c + n) for a, b, c in t] + [k for i in range(n) for k in ((i, (i + 1) % n, (i + 1) % n + n), (i, (i + 1) % n + n, i + n))]
    m = flat(V, T); c = V.mean(0); s = ((m[0].reshape(-1, 3, 3).mean(1) - c) * m[1][::3]).sum(1) < 0; tt = m[2].copy(); tt[s] = tt[s][:, ::-1]; nn = m[1].reshape(-1, 3, 3).copy(); nn[s] *= -1; out["paint"] = (m[0], nn.reshape(-1, 3), tt)
    def quad(p, o=.012): p = np.array(p, float); a = np.cross(p[1] - p[0], p[2] - p[0]); a /= np.linalg.norm(a); return flat(p + a * o, [(0, 1, 2), (0, 2, 3)])
    out["trim"] = join([quad([(-.84, 1.10, 2.02), (-.84, 1.72, 1.27), (.84, 1.72, 1.27), (.84, 1.10, 2.02)]), quad([(-w, 1.62, 1.28), (-w, 1.0, 2.0), (-w, .2, 2.0), (-w, .2, 1.28)]), quad([(w, .2, 1.28), (w, .2, 2.0), (w, 1.0, 2.0), (w, 1.62, 1.28)]), quad([(-.80, -2.612, 1.35), (-.06, -2.612, 1.35), (-.06, -2.612, 1.95), (-.80, -2.612, 1.95)]), quad([(.06, -2.612, 1.35), (.80, -2.612, 1.35), (.80, -2.612, 1.95), (.06, -2.612, 1.95)])])
    out["plastic"] = join([box(-.99, -2.68, .30, .99, -2.55, .58), box(-.99, 2.55, .30, .99, 2.68, .62), box(-1.17, 1.32, 1.25, -.97, 1.44, 1.55), box(.97, 1.32, 1.25, 1.17, 1.44, 1.55), box(-.95, -2.5, .25, .95, 2.5, .43)]); out["tail"] = join([box(s * .90 - .06, -2.64, .85, s * .90 + .06, -2.60, 1.35) for s in (-1, 1)]); out["headlamp"] = join([box(s * .78 - .14, 2.50, .76, s * .78 + .14, 2.635, .94) for s in (-1, 1)]); out["platey"] = box(-.26, -2.70, .40, .26, -2.68, .51)
    out["rubber"] = join([move(lathe([(-.11, .001), (-.11, .33), (.11, .33), (.11, .001)], 14, "x"), (x, y, .33)) for x in (-.88, .88) for y in (-1.6, 1.65)]); out["alloy"] = join([move(lathe([(-.115, .001), (-.115, .2), (.115, .2), (.115, .001)], 8, "x"), (x, y, .33)) for x in (-.88, .88) for y in (-1.6, 1.65)]); return out


def boat(seed):
    """A houseboat at the quay: a dark hull, a light cabin with windows, a flat roof. Lies along y."""
    r = np.random.default_rng(seed); L = r.uniform(6.5, 9.); c = L - r.uniform(1.5, 2.4); h = r.uniform(2.1, 2.7); w = 2.1; out = {("door1", "plinth", "shop2", "door0")[seed % 4]: box(-w, -L, -.2, w, L, .75), ("paintwork", "wood", "panel0", "plaster1")[(seed // 2) % 4]: box(-w + .3, -c, .75, w - .3, c, .75 + h), "roof": box(-w + .1, -c - .2, .75 + h, w - .1, c + .2, .9 + h)}
    out["late%d" % (seed % 2)] = join([box(w - .3, y, 1.35, w - .27, y + 1.1, 2.4) for y in np.arange(-c + .5, c - 1.3, 1.9)]); out["lead"] = join([box(-.12, c - 1.2, .9 + h, .12, c - .96, 1.6 + h), box(w - .06, -L, 1.5, w, -c, 1.55), box(w - .06, -L, .75, w, -L + .05, 1.5)]); out["plant"] = join([box(w - .3 + .0, -c - .9, .75, w - .02, -c - .4, 1.2), box(-.5, c + .4, .75, .3, c + .8, 1.25)]); return out


def wheels(x0=.80, y0=1.27, r=.33):
    """Four plain round wheels with five spokes. Thinning the detailed ones left torn edges."""
    T, A, D = [], [], []; k = r / .33
    for s in (-1, 1):
        for y in (-y0, y0):
            put = lambda m: move(m[:3], (s * x0, y, r)); T.append(put(lathe([(-.11, .2 * k), (-.11, .29 * k), (-.075, r), (.075, r), (.11, .29 * k), (.11, .2 * k)], 28, "x"))); D.append(put(lathe([(s * .03, .001), (s * .03, .22 * k)], 20, "x")))
            A.append(put(lathe([(s * .075, .215 * k), (s * .112, .225 * k), (s * .112, .19 * k), (s * .05, .185 * k)], 28, "x"))); A.append(put(lathe([(s * .085, .001), (s * .085, .045 * k), (s * .04, .06 * k)], 10, "x")))
            for i in range(5):
                v, n, t = box(min(s * .05, s * .085), -.024, .03 * k, max(s * .05, s * .085), .024, .2 * k)[:3]; a = i * 1.2566; R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); A.append(put((v @ R.T, n @ R.T, t)))
    return {"rubber": join(T), "alloy": join(A), "dark": join(D)}


def dome(n=12, r=.52):
    """An umbrella: a closed dome with eight ribs of cloth, held above the head."""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); e = np.column_stack([np.cos(a), np.sin(a)]); rings = [(.004, 2.10), (.20 * r / .52, 2.07), (.38 * r / .52, 1.98), (r, 1.85)]; v = np.vstack([np.column_stack([e * q + [.10, .12], np.full(n, z)]) for q, z in rings]); m = np.vstack([np.column_stack([e * s, np.full(n, c)]) for s, c in ((0, 1), (.2, .98), (.5, .87), (.62, .78))])
    t = [k for j in range(3) for i in range(n) for k in ((j * n + i, j * n + n + i, j * n + n + (i + 1) % n), (j * n + i, j * n + n + (i + 1) % n, j * n + (i + 1) % n))]; return v, m, np.array(t)


def hatch():
    """A plain hatchback for further away: smooth sections from nose to tail, no make. Looks to +y, 4.1 m long like the full one."""
    # y, half the width, sill, shoulder, glass line, top of the body or roof, half the roof
    S = np.array([(-2.04, .70, .40, .62, .80, .84, .60), (-2.00, .84, .32, .66, .95, 1.00, .68), (-1.86, .92, .26, .70, 1.00, 1.22, .66), (-1.55, .95, .24, .72, 1.00, 1.40, .64), (-1.0, .96, .24, .72, .98, 1.45, .66), (-.2, .96, .24, .72, .96, 1.46, .67), (.35, .96, .24, .72, .94, 1.38, .64), (.80, .96, .24, .70, .92, 1.12, .66), (1.10, .95, .24, .70, .90, .93, .70), (1.55, .93, .26, .68, .82, .85, .66), (1.86, .86, .30, .62, .72, .74, .58), (2.02, .68, .38, .56, .62, .64, .46)])
    P = np.array([[(w * .95, y, a), (w, y, a + .10), (w * 1.0, y, (a + b) / 2), (w * .985, y, b), (w * .94, y, g), (rw + (w * .94 - rw) * .12, y, g + (t - g) * .88), (rw * .8, y, t), (0, y, t + .012)] for y, w, a, b, g, t, rw in S]); n, m = P.shape[:2]; P = np.concatenate([P, P[:, -2::-1] * [-1, 1, 1]], 1); k = P.shape[1]
    N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); c = P - [0, 0, .7]; c[..., 1] *= .3; N *= np.sign((N * c).sum(2, keepdims=True)); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9); by = {}
    for i in range(n - 1):
        for j in range(k - 1):
            q = min(j, k - 2 - j); y = S[i][0]; glass = q == 4 and 2 <= i <= 7 and i != 2 or q in (5, 6) and (6 <= i <= 7 or i in (1, 2)); by.setdefault("plastic" if q == 0 else "darkglass" if glass else "paint", []).extend([(i * k + j, i * k + j + 1, (i + 1) * k + j + 1), (i * k + j, (i + 1) * k + j + 1, (i + 1) * k + j)])
    out = {q: tidy(P.reshape(-1, 3), N.reshape(-1, 3), np.array(t)) for q, t in by.items()}
    for i in (0, n - 1): c = P[i].mean(0); v = np.vstack([P[i], c]); out["paint" if i == 0 else "plastic"] = join([out["paint" if i == 0 else "plastic"], (v, np.tile([0, -1. if i == 0 else 1., 0], (k + 1, 1)), np.array([(a, (a + 1) % k, k) for a in range(k)]))])      # all round, or a notch stays open under the bumper
    out["tail"] = join([box(*sorted((s * .52, s * .86))[:1], -2.055, .74, max(s * .52, s * .86), -1.98, .86) for s in (-1, 1)]); out["headlamp"] = join([box(min(s * .44, s * .76), 1.90, .62, max(s * .44, s * .76), 2.01, .71) for s in (-1, 1)]); out["platey"] = box(-.26, -2.08, .50, .26, -2.04, .61)
    out["rubber"] = join([move(lathe([(-.10, .001), (-.10, .31), (.10, .31), (.10, .001)], 10, "x"), (x, y, .31)) for x in (-.87, .87) for y in (-1.28, 1.27)]); out["alloy"] = join([move(lathe([(-.108, .001), (-.108, .20), (.108, .20), (.108, .001)], 6, "x"), (x, y, .31)) for x in (-.87, .87) for y in (-1.28, 1.27)]); return out
