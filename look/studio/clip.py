"""What moving costs: the good ending (she goes first, then you turn) as a short film from the same scene. The street is loaded once."""
import json, os, sys, time
import numpy as np
from draw import *
import street
from cast import put_car, put_rider


def way(t):
    """Where both are at time t (seconds). She keeps her speed; the car waits until she has passed, then turns with a radius of 3.8 m into the near half of the side street."""
    her = (6.1, -9.5 + 4.4 * t); s = max(0, t - 1.5); d = min(.9 * s * s, 99); R = 3.8; y0 = -1.42 - R; a = y0 + 8.4
    if d < a: return her, (1.6, -8.4 + d), 0.
    k = min((d - a) / R, np.pi / 2); return her, (1.6 + R - R * np.cos(k) + max(0, d - a - R * np.pi / 2), y0 + R * np.sin(k)), k


def main(mood, w, n, fps, spp):
    spec = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "right_turn.json"))); people = spec["who"]; spec["who"] = []; t0 = time.time(); D = street.build(spec, mood); D = {k: (v if isinstance(v, str) else mi.load_dict(v)) for k, v in D.items()}; print("street loaded", round(time.time() - t0), "s", flush=True)
    night = mood == "night"; car = put_car((0, 0, 0), 0, 0., night=night, blink=1.); dark = put_car((0, 0, 0), 0, 0., night=night, blink=0)["car-blinkR"]; V = street.VIEW; os.makedirs(f"{CACHE}/clip-{mood}", exist_ok=True); size = (w, w * 844 // 390)
    for i in range(int(sys.argv[6]) if len(sys.argv) > 6 else 0, n, int(sys.argv[7]) if len(sys.argv) > 7 else 1):
        t1 = time.time(); t = i / fps; her, me, k = way(t); X = {}
        for q, d in put_rider((0, 0, 0), 0, wind=.15, night=night, pedal=round((.35 + t * 5.2) % 6.283 / 6.283 * 10) / 10 * 6.283).items(): X[q] = d | {"to_world": T().translate([*her, .006])}
        for q, d in car.items(): X[q] = (dark if q == "car-blinkR" and int(t / .36) % 2 else d) | {"to_world": T().translate([*me, 0]).rotate([0, 0, 1], -np.degrees(k))}
        l, al, nn, dd = render(mi.load_dict({**D, **X}), camera(V["eye"], V["at"], V["vfov"], size, V["shift"]), spp, 6); save(f"{CACHE}/clip-{mood}/{i:03d}.png", street.grade(l, dd, mood)); print(i, round(time.time() - t1, 1), "s", flush=True)


if __name__ == "__main__": main(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]))
