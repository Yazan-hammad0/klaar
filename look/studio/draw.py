"""Renders meshes with Mitsuba 3 and cleans the picture with Open Image Denoise."""
import os, sys, time, pickle, hashlib
import numpy as np
import mitsuba as mi
mi.set_variant("llvm_ad_rgb")
from mitsuba import ScalarTransform4f as T

CACHE = os.environ.get("KLAAR_CACHE", "/tmp/klaar-look")
os.makedirs(CACHE, exist_ok=True)


def cached(name, make, *files):
    """Keeps slow shapes until their source changes."""
    here = os.path.dirname(os.path.abspath(__file__))
    key = hashlib.md5(b"".join(open(os.path.join(here, f), "rb").read() for f in files)).hexdigest()[:10]
    p = f"{CACHE}/{name}-{key}.pkl"
    if os.path.exists(p): return pickle.load(open(p, "rb"))
    v = make(); pickle.dump(v, open(p, "wb")); return v


def srgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return list(np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))


def rgb(c, k=1.):
    return {"type": "rgb", "value": [float(x * k) for x in (srgb(c) if isinstance(c, str) else c)]}


def pbr(c, rough=.5, metal=0., spec=.5, coat=0., coatgloss=.95, **more):
    d = {"type": "principled", "base_color": rgb(c) if isinstance(c, (str, list, tuple)) else c, "roughness": rough, "metallic": metal, "specular": spec}
    if coat: d |= {"clearcoat": coat, "clearcoat_gloss": coatgloss}
    return d | more


def two(b):
    return {"type": "twosided", "bsdf": b}


def lamp(c, k):
    return {"type": "area", "radiance": rgb(c, k)}


def tex(a, raw=False, wrap="repeat"):
    a = np.asarray(a, np.float32)
    return {"type": "bitmap", "bitmap": mi.Bitmap(a if a.ndim == 3 else a[..., None]), "raw": raw, "wrap_mode": wrap}


def mesh(m, bsdf, emitter=None, uv=None):
    """Writes the mesh as a binary PLY and hands it to Mitsuba."""
    v, n, t = m[:3]; uv = m[3] if len(m) > 3 else uv
    cols = np.hstack([v, n] + ([uv] if uv is not None else [])).astype("<f4"); key = hashlib.md5(cols.tobytes()).hexdigest()[:16]; p = f"{CACHE}/{key}.ply"
    if not os.path.exists(p):
        f = np.empty(len(t), dtype=[("n", "u1"), ("i", "<i4", 3)]); f["n"] = 3; f["i"] = t
        head = "ply\nformat binary_little_endian 1.0\nelement vertex %d\n" % len(v) + "".join("property float %s\n" % k for k in ["x", "y", "z", "nx", "ny", "nz"] + (["u", "v"] if uv is not None else [])) + "element face %d\nproperty list uchar int vertex_indices\nend_header\n" % len(t)
        with open(p, "wb") as o: o.write(head.encode()); o.write(cols.tobytes()); o.write(f.tobytes())
    return {"type": "ply", "filename": p, "bsdf": bsdf} | ({"emitter": emitter} if emitter else {})


def camera(eye, at, vfov, size, shift=0., spp=64, up=(0, 0, 1)):
    return {"type": "perspective", "fov": vfov, "fov_axis": "y", "near_clip": .05, "far_clip": 9000, "to_world": T().look_at(origin=list(eye), target=list(at), up=list(up)),
            "principal_point_offset_y": shift, "film": {"type": "hdrfilm", "width": size[0], "height": size[1], "rfilter": {"type": "box"}, "pixel_format": "rgb"}, "sampler": {"type": "independent", "sample_count": spp}}


def render(scene, sensor, spp=64, depth=8, passes=None, limit=None):
    """Returns light, albedo, normal, distance as arrays. The picture is cleaned with the other three as guides."""
    t0 = time.time()
    aov = mi.load_dict({"type": "aov", "aovs": "al:albedo,nn:sh_normal,dd:depth", "img": {"type": "path", "max_depth": depth}})
    s = mi.load_dict(sensor); per = max(1, min(spp, passes or 16)); acc = None; k = 0
    while k < spp and not (limit and time.time() - t0 > limit):
        a = np.array(mi.render(scene, sensor=s, integrator=aov, spp=per, seed=k)); acc = a if acc is None else acc + a; k += per
    a = (acc / (k / per)).astype(np.float32); print("  %d samples, %.0f s" % (k, time.time() - t0), flush=True)
    light, al, nn, dd = np.nan_to_num(a[..., :3]), a[..., 3:6], a[..., 6:9], a[..., 9]
    return clean(np.minimum(light, 400), al, nn), al, nn, dd


def clean(light, al, nn):
    import pyoidn as o
    try:
        d = o.Device(); d.commit(); f = o.Filter(d, "RT"); light = np.ascontiguousarray(light, np.float32); out = np.zeros(light.shape, np.float32)
        keep = {n: np.array(x, np.float32, order="C") for n, x in (("color", light), ("albedo", np.clip(al, 0, 1)), ("normal", nn))}   # the filter only holds pointers, so these must live until it has run
        for n, x in keep.items(): f.set_image(n, x, o.OIDN_FORMAT_FLOAT3, x.shape[1], x.shape[0])
        f.set_image("output", out, o.OIDN_FORMAT_FLOAT3, out.shape[1], out.shape[0]); f.set_bool("hdr", True); f.commit(); f.execute(); return out
    except Exception as e:
        print("  not cleaned:", repr(e)); return light


def film(x, exposure=1.):
    """A filmic curve (Hable-like shoulder, by Narkowicz's fit) and sRGB."""
    x = np.maximum(x * exposure * .6, 0); x = np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1)
    return np.where(x < .0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - .055)


def save(path, x):
    from PIL import Image
    Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)).save(path)
