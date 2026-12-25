"""Packs one place: a small street of its own that borrows the car, the people, the surfaces and the skies of the drive.
python3 place.py <name> shared evening night morning misty    writes to look/a2/places/<name>/ (sizes are printed).
A place is one module, place_<name>.py, with the same names as drive.py: ROUTE, LINES, REF, TREES, LAMPS, BAYS, GLOW,
items(mood, web) and props(); and check(), what the test measures against. extra() may bring vehicles of its own."""
import glob, gzip, importlib, json, os, re, sys
import numpy as np
import bake, drive, homes
from draw import *

PLACES = os.path.join(bake.HERE, "..", "a2", "places"); DATA = os.path.join(bake.HERE, "..", "a2", "drive", "data")


def open_place(name):
    """Loads the place and lets bake.py see it where it sees the drive."""
    P = importlib.import_module("place_" + name)
    drive.items("evening", True)                     # the far fronts of the drive keep their names, new ones get new names
    drive.FAR = dict(drive.FAR); drive.ROUTE = P.ROUTE; P.FAR = drive.FAR
    homes.FINISH.update(getattr(P, "FINISH", {}))
    P.PROBES = [(x + ux * s * i, y + uy * s * i) for x, y, ux, uy, s, n in P.LINES for i in range(n)]; assert len(P.PROBES) == 31, "the phone reads 31 mirror pictures"
    P.WATER = False; bake.drive = P; bake.PROBES = P.PROBES; bake.OUT = os.environ.get("KLAAR_OUT", os.path.join(PLACES, name)); os.makedirs(bake.OUT, exist_ok=True)
    return P


def cells(mid):
    """The street in pieces, so the phone can skip what it does not see: the middle, and each way out near and far."""
    r = np.hypot(mid[:, 0], mid[:, 1]); q = np.round(np.arctan2(mid[:, 1], mid[:, 0]) / (np.pi / 2)).astype(int) % 4
    return np.where(r < 34, 0, 1 + q * 2 + (r > 75))


def shared(P, name):
    D = json.load(open(os.path.join(DATA, "shared.json"))); v, n, u, m, t, names = bake.static(); mats = list(D["mats"])
    for k in names:
        if k not in mats: mats.append(k)
    m = np.array([mats.index(k) for k in names])[m]; info = {"mats": mats, "live": {}}; size = {}
    size["street"], t = bake.street_pack(f"{bake.OUT}/street.bin.gz", v, n, u, m, t, getattr(P, "cells", cells)(v[t].mean(1)), info)
    own = P.extra() if hasattr(P, "extra") else []
    if own: size["own vehicles"] = bake.live_pack(f"{bake.OUT}/live.bin.gz", own, info, mats)
    assert len(mats) <= 255, "too many materials"
    new = mats[len(D["mats"]):]; info["mats"] = new; bake.placed(info, P)
    info |= {"lines": P.LINES, "ref": P.REF, "signs": [[c, round(x, 2), round(y, 2), round(f, 4)] for c, x, y, f in P.check()["signs"]], "drive": len(D["mats"])}
    json.dump(info, open(f"{bake.OUT}/place.json", "w"), separators=(",", ":")); size["list"] = os.path.getsize(f"{bake.OUT}/place.json")
    for mood in ("evening", "night", "morning", "misty"):
        rows = bake.pal(new, mood)
        for k, r in zip(new, rows):                                                            # NIGHT: what a place darkens or cools after dark
            f = getattr(P, "NIGHT", {}).get(k.removeprefix("g:")) if mood == "night" else None
            if f: r[0:3] = [round(x * y, 4) for x, y in zip(r[0:3], f)]
        json.dump(rows, open(f"{bake.OUT}/{mood}-mats.json", "w"), separators=(",", ":"))
    json.dump(P.check(), open(os.path.join(bake.HERE, "..", "..", "tests", f"places_{name}.json"), "w"), separators=(",", ":"))
    print(name, "shared", {k: round(x / 1024) for k, x in size.items()}, "KB together", round(sum(size.values()) / 1024), "| street", len(t), "triangles, own materials", len(new), new)


def names():
    """place.js lists the places that are built."""
    p = os.path.join(PLACES, "place.js"); built = sorted(os.path.basename(os.path.dirname(f)) for f in glob.glob(os.path.join(PLACES, "*", "place.json")))
    order = ["roundabout", "shops", "homes"]; built.sort(key=lambda k: (order.index(k) if k in order else 9, k))
    if os.path.exists(p): s = open(p).read(); open(p, "w").write(re.sub(r"names:\[[^\]]*\]", "names:" + json.dumps(built, separators=(",", ":")), s, count=1))


if __name__ == "__main__":
    name = sys.argv[1]; P = open_place(name)
    for q in sys.argv[2:]:
        if q == "shared": shared(P, name)
        else:
            bake.bake(q); os.remove(f"{bake.OUT}/{q}-sky.webp")          # the sky is the drive's
    if "KLAAR_OUT" not in os.environ: names()
