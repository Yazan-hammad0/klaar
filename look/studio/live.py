"""The same scene for live 3D: the same meshes, thinned out for a phone, packed in one file with small textures."""
import json, os, sys, struct
import numpy as np
from draw import CACHE, cached
import street, ground, sky, draw
from PIL import Image

BUDGET = {"car": 22000, "bike": 16000, "pb": 2500, "w": 1500, "tram": 3000, "leaf": 1.0}


def read_ply(p):
    b = open(p, "rb").read(); i = b.index(b"end_header\n") + 11; h = b[:i].decode(); nv = int(h.split("element vertex ")[1].split()[0]); nf = int(h.split("element face ")[1].split()[0]); uv = "property float u" in h; c = 8 if uv else 6
    v = np.frombuffer(b, "<f4", nv * c, i).reshape(nv, c); f = np.frombuffer(b, np.dtype([("n", "u1"), ("i", "<i4", 3)]), nf, i + nv * c * 4)["i"]; return v, f, uv


def thin(v, f, target):
    import fast_simplification as fs
    if len(f) <= target: return v, f
    q, t = fs.simplify(v[:, :3].astype(np.float32), f.astype(np.int32), target_reduction=1 - target / len(f)); from scipy.spatial import cKDTree
    _, k = cKDTree(v[:, :3]).query(q); return np.column_stack([q, v[k][:, 3:]]), t


def main(mood):
    spec = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "right_turn.json"))); D = street.build(spec, mood); out, blob, tris = [], bytearray(), 0; groups = {}
    for name, d in D.items():
        if isinstance(d, dict) and d.get("type") == "ply": groups.setdefault(name.split("-")[0], []).append((name, d))
    for g, items in groups.items():
        tot = 0; data = []
        for name, d in items:
            v, f, uv = read_ply(d["filename"]); data.append([name, d, v, f, uv]); tot += len(f)
        lim = next((n for k, n in BUDGET.items() if g.startswith(k) and n > 1), None) if g in ("car", "bike") or g[:2] == "pb" or (g[0] == "w" and g[1:].isdigit()) or g.startswith("tram") else None
        for name, d, v, f, uv in data:
            if g.startswith("blade"): f = f[::6]; u, i = np.unique(f, return_inverse=True); v, f = v[u], i.reshape(-1, 3)
            if g.startswith("leaf"): f = f.reshape(-1, 6)[::2].reshape(-1, 3); u, i = np.unique(f, return_inverse=True); v, f = v[u], i.reshape(-1, 3)
            if lim and len(f) > 200: v, f = thin(v, f, max(60, int(lim * len(f) / tot)))
            b = d["bsdf"]; two = b.get("bsdf", b) if b["type"] == "twosided" else b
            if "bsdf" not in b and b["type"] == "twosided": two = next(x for x in b.values() if isinstance(x, dict))
            m = {}; tx = next((k for k in ("asphalt", "redasphalt", "tiles", "clinkers", "brick", "brick2", "brick3", "grass") if two is street_s.get(k)), None)
            if two["type"] == "thindielectric": m = {"c": [.03, .04, .045], "r": .04, "o": .72}
            elif tx: m = {"t": tx}
            else: m = {"c": two["base_color"]["value"], "r": two["roughness"], "m": two["metallic"]}
            if d.get("emitter"): m["e"] = d["emitter"]["radiance"]["value"]
            if len(v) == 0: continue
            pos = v[:, :3].astype("<f4"); nor = np.clip(v[:, 3:6] * 127, -127, 127).astype("i1"); nor = np.column_stack([nor, np.zeros(len(nor), "i1")]); tris += len(f); r = {"n": name, "v": len(v), "i": f.size, "w": 2 if len(v) < 65536 else 4, "at": len(blob), "uv": int(uv and bool(tx)), "m": m}
            blob += pos.tobytes() + nor.tobytes() + (v[:, 6:8].astype("<f4").tobytes() if r["uv"] else b""); blob += f.astype("<u2" if r["w"] == 2 else "<u4").tobytes(); blob += b"\0" * (-len(blob) % 4); out.append(r)
    o = f"{CACHE}/live"; os.makedirs(o, exist_ok=True); open(f"{o}/{mood}.bin", "wb").write(blob); json.dump(out, open(f"{o}/{mood}.json", "w")); print(mood, "triangles", tris, "MB", round(len(blob) / 1e6, 1), "parts", len(out))
    e = cached("sky-" + mood, lambda: sky.make(mood, 1024), "sky.py", "ground.py")[::2, ::2]; rgbe(f"{o}/{mood}.hdr", np.minimum(e, 60))
    for n, f, s in (("asphalt", None, 1024), ("redasphalt", None, 1024), ("tiles", None, 1024), ("clinkers", None, 1024), ("brick", None, 512), ("brick2", None, 512), ("brick3", None, 512)):
        c, r, h = [np.load(x) if isinstance(x, str) else x for x in cached("tx-" + n, lambda: 1 / 0, "ground.py")]; k = c.shape[0] // s; c = c.reshape(s, k, s, k, 3).mean((1, 3)); h = h.reshape(s, k, s, k).mean((1, 3)); size = {"asphalt": 4, "redasphalt": 4, "tiles": 2.4, "clinkers": 1.6}.get(n, 2.1)
        gx, gy = (np.roll(h, -1, a) - np.roll(h, 1, a) for a in (1, 0)); q = size / s * 2; nn = np.stack([-gx / q, -gy / q, np.ones_like(h)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        Image.fromarray((np.where(c < .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055) * 255).clip(0, 255).astype("u1")).save(f"{o}/{n}.jpg", quality=80); Image.fromarray(((nn * .5 + .5) * 255).astype("u1")).save(f"{o}/{n}-n.jpg", quality=80)


def rgbe(p, a):
    m = a.max(-1); f, e = np.frexp(np.maximum(m, 1e-9)); q = np.zeros((*m.shape, 4), "u1"); s = np.where(m > 1e-8, f * 256 / np.maximum(m, 1e-9), 0); q[..., :3] = np.clip(a * s[..., None], 0, 255); q[..., 3] = np.where(m > 1e-8, e + 128, 0)
    open(p, "wb").write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n" % m.shape + q.tobytes())


street_s = {}
_make = street.surfaces
def _keep(mood): street_s.clear(); s = _make(mood); street_s.update(s); return s
street.surfaces = _keep
if __name__ == "__main__":
    for m in sys.argv[1:]: main(m)
