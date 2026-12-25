"""The three moments of the test drive as fully rendered pictures: python3 still.py evening 1 780 48   (mood, moment 1 to 3, width, samples)"""
import sys, time
from bake import *
import street
from cast import put_car, put_rider

MOMENT = {1: dict(eye=(2.0, -22.2, 4.9), at=(4.6, -1, 1.7), car=(1.6, -8.4, 0), bike=(6.1, -10.6, 0)), 2: dict(eye=(63.2, -.2, 5.2), at=(84, -2.9, .9), car=(80, -1.35, -90), bike=(74.4, -3.72, -90)), 3: dict(eye=(122.6, -3.6, 7.2), at=(147, 3.9, .9), car=(143.4, -1.35, -90), tram=21.6)}


def things(m, mood):
    n = mood == "night"; D = put_car((*m["car"][:2], 0), np.radians(m["car"][2]), 0., night=n, blink=1. if m is MOMENT[1] else 0, brake=1.)
    if "bike" in m: D |= put_rider((*m["bike"][:2], .006), np.radians(m["bike"][2]), wind=.15, night=n)
    if "tram" in m:
        F = street.finishes(mood)
        for k, q in cached("tram", city.tram, "city.py", "shapes.py").items(): D["tr-" + k] = mesh(move(q, (148.35, m["tram"], .02)), two(F[k][0]), F[k][1] if len(F[k]) > 1 else None)
    if n: x, y, a = m["car"]; a = np.radians(a); f = np.array([-np.sin(a), np.cos(a)]); D["beam"] = {"type": "spot", "to_world": T().look_at(origin=[x + f[0] * 2.2, y + f[1] * 2.2, .7], target=[x + f[0] * 17, y + f[1] * 17, 0], up=[0, 0, 1]), "intensity": rgb("#FFF1DC", 270.), "cutoff_angle": 34, "beam_width": 12}
    return D


def film(path, mood, w, spp):
    """What a rendered clip with a moving camera costs: the same frames as the drive, from a list that drive.js makes (camera, car, cyclist)."""
    frames = json.load(open(path)); D = {k: (v if isinstance(v, str) else mi.load_dict(v)) for k, v in scene(mood, grass=False).items()}; car = put_car((0, 0, 0), 0, 0., night=mood == "night", blink=0, brake=0.); os.makedirs(f"{CACHE}/film", exist_ok=True)
    for i, (eye, at, shift, th) in enumerate(frames):
        if os.path.exists(f"{CACHE}/film/{i:03d}.png"): continue
        t0 = time.time(); X = {}
        for m, x, y, z, turn in th:
            to = T().translate([x, y, z]).rotate([0, 0, 1], -np.degrees(turn))
            if m == "car" and "car-paint" not in X: X |= {k: d | {"to_world": to} for k, d in car.items()}
            if m[:4] == "bike": X |= {k: d | {"to_world": to} for k, d in put_rider((0, 0, 0), 0, wind=.15, night=mood == "night", pedal=round(int(m[4:]) / 8 * 6.283, 3)).items()}
        l, al, nn, dd = render(mi.load_dict({**D, **X}), camera(eye, at, 60, (w, w * 844 // 390), shift), spp, 6); save(f"{CACHE}/film/{i:03d}.png", street.grade(l, dd, mood)); print(i, round(time.time() - t0, 1), "s", flush=True)


if __name__ == "__main__":
    if sys.argv[1] == "film": film(sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])); sys.exit()
    mood, k, w, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); m = MOMENT[k]; t0 = time.time(); sc = mi.load_dict(scene(mood, things(m, mood), grass=k == 1))
    l, al, nn, dd = render(sc, camera(m["eye"], m["at"], 60, (w, w * 844 // 390), .085), spp, 7, passes=8); save(f"{CACHE}/still-{mood}-{k}.png", street.grade(l, dd, mood)); print(mood, k, round(time.time() - t0), "s")
