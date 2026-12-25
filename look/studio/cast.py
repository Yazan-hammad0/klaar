"""What the car is made of."""
from draw import *
import car, rider

PAINT = "#DB9A1A"
WIDER = np.array([1.06, 1., .97])          # 1.91 m wide without the mirrors, 1.45 m high


def car_materials(night=False, wet=0., blink=1., brake=0., paint=PAINT):
    glass = pbr("#0A1013", .03, 0, .6, spec_trans=.0) if False else {"type": "thindielectric", "int_ior": 1.55, "specular_transmittance": rgb("#A9B4B4")}
    m = {"paint": (pbr(paint, .26, .30, .6, 1., .995),), "glass": (glass,), "piano": (pbr("#07090B", .06, 0, .6, 1.),), "trim": (pbr("#0B0D10", .16, 0, .5, .6),), "plastic": (pbr("#2B2F32", .5),),
         "seam": (pbr("#030303", .9),), "mirror": (pbr("#7E868B", .04, 1.),), "plate": (pbr("#E9B41C", .45),), "reflector": (pbr("#7A0D0B", .12),), "inside": (pbr("#8E8D89", .7),), "person": (pbr("#5B4A40", .8),),
         "dark": (pbr("#050505", .95),), "lboard": (pbr("#1B4E9B", .35),), "letter": (pbr("#F2F2EE", .5),), "headlamp": (pbr("#C6CED6", .08, .6),), "rubber": (pbr("#303234", .85),), "groove": (pbr("#040404", .95),), "alloy": (pbr("#8E9499", .26, 1.),), "steel": (pbr("#5A5550", .4, 1.),),
         "tail": (pbr("#8E0E0C", .10, 0, .6, 1.), lamp("#FF1408", (.35 if night else .5) + (.35 if night else 1.0) * brake)), "blinkR": (pbr("#B65A12", .1, 0, .6, 1.), lamp("#FF8200", (1.15 if night else 3.4) * blink) if blink else None), "blinkL": (pbr("#7A3A10", .1, 0, .6, 1.),)}
    return m


def plate():
    """The number plate: made up, not a number that can exist."""
    v = np.array([(-.26, -2.0535, .657), (.26, -2.0535, .657), (.26, -2.0535, .767), (-.26, -2.0535, .767)]); return v, np.tile([0, -1., 0], (4, 1)), np.array([[0, 1, 2], [0, 2, 3]]), np.array([(0, 0), (1, 0), (1, 1), (0, 1.)])


def plate_picture():
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGB", (1040, 220), "#EDB51E"); d = ImageDraw.Draw(im); d.rectangle((0, 0, 92, 220), fill="#1C4A9C"); f = ImageFont.load_default(200); d.text((570, 104), "KLAAR", font=f, fill="#111111", anchor="mm", stroke_width=5, stroke_fill="#111111")
    a = np.asarray(im)[::-1] / 255.; return tex(np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype(np.float32))


def put_car(at, turn=0, steer=0, **k):
    from shapes import move
    c = dict(cached("car", car.build, "car.py", "shapes.py")); w = cached("wheels%.2f" % steer, lambda: car.wheels(steer), "car.py", "shapes.py"); mats = car_materials(**k); out = {}
    for n, m in {**c, **w}.items():
        m = (m[0] * WIDER, m[1], m[2])
        if n == "plate": m = plate(); m = (m[0] * WIDER, *m[1:]); out["car-plate"] = mesh(move(m[:3], at, turn) + (m[3],), two(pbr(plate_picture(), .4))); continue
        b = mats[n]; out["car-" + n] = mesh(move(m, at, turn), b[0] if n == "glass" else two(b[0]), b[1] if len(b) > 1 else None)
    return out


def rider_materials(night=False, coat="#2F9088"):
    return {"coat": (pbr(coat, .62, 0, .35),), "trousers": (pbr("#23272F", .85),), "shoes": (pbr("#7A4B2C", .5),), "skin": (pbr("#C98F6B", .48),), "hair": (pbr("#4A2A1B", .42),), "scarf": (pbr("#D8B15A", .9),),
            "tyre": (pbr("#141414", .8),), "chrome": (pbr("#A9AEB2", .2, 1.),), "spoke": (pbr("#B9BEC2", .25, 1.),), "frame": (pbr("#161A1D", .25, 0, .5, 1.),), "rack": (pbr("#1A1D20", .4),), "grip": (pbr("#5A3A26", .6),),
            "guard": (pbr("#15181B", .22, 0, .5, 1.),), "bag": (pbr("#7C4A2C", .7),), "taillight": (pbr("#7A0D0B", .2), lamp("#FF150A", 40.) if night else lamp("#FF150A", 1.5)), "headlight": (pbr("#EEEEEE", .1), lamp("#FFF1D8", 60. if night else 2.))}


def put_rider(at, turn=0, wind=0., look=0., pedal=.35, **k):
    from shapes import move
    p = cached("anna%.2f-%.2f-%.2f" % (pedal, wind, look), lambda: rider.person(pedal, wind, look), "rider.py", "shapes.py"); b = cached("bike%.2f" % pedal, lambda: rider.bike(0, .3, pedal), "rider.py", "shapes.py"); mats = rider_materials(**k)
    return {"bike-" + n: mesh(move(m, at, turn), two(mats[n][0]), mats[n][1] if len(mats[n]) > 1 else None) for n, m in {**p, **b}.items()}


if __name__ == "__main__":
    which = sys.argv[1]
    views = {"back": ((-3.2, -6.6, 1.9), (0, .1, .62), 30, (720, 460)), "side": ((6.6, -2.8, 1.3), (0, .1, .62), 30, (720, 460)), "anna": ((-1.6, -4.2, 1.9), (0, 0, .92), 28, (440, 620)), "anna2": ((3.6, 1.6, 1.6), (0, 0, .92), 28, (440, 620))}
    eye, at, fov, size = views[which]
    who = put_rider((0, 0, 0)) if "anna" in which else put_car((0, 0, 0))
    scene = mi.load_dict({"type": "scene", "sky": {"type": "sunsky", "sun_direction": [-.75, -.35, .42], "turbidity": 4., "sky_scale": 1., "sun_scale": .6}, "floor": {"type": "rectangle", "to_world": T().scale(60), "bsdf": pbr("#55585C", .5)}, **who})
    l, *_ = render(scene, camera(eye, at, fov, size), 48); save(f"{CACHE}/{which}.png", film(l, .35 / max(np.median(l), 1e-6) * .5))
