"""Makes the iPhone icon, the launch picture and the widget fonts from the web app's own logo and fonts.

    pip install fonttools brotli
    CHROME=... python3 store/tools/assets.py

The results are in the repo; run this again only when the logo or the fonts change. Android draws its icons from
android/app/src/main/res/drawable (same shapes, as vectors).
"""
import json, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tests"))
from browser import Browser

IOS = ROOT / "store/ios/App"
LIGHT = '<circle cx="16" cy="16" r="9.5" fill="{f}"/><path d="M11.6 16.3l3 3 5.8-6.2" fill="none" stroke="{c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">{}</svg>'
INFO = {"author": "xcode", "version": 1}


def shots(b, jobs):
    """(svg, points, scale, path): draws each picture on a see-through page."""
    p = b.page()
    p.call("Emulation.setDefaultBackgroundColorOverride", color={"r": 0, "g": 0, "b": 0, "a": 0})
    for svg, size, scale, path in jobs:
        path.parent.mkdir(parents=True, exist_ok=True)
        p.call("Emulation.setDeviceMetricsOverride", width=size, height=size, deviceScaleFactor=scale, mobile=False)
        html = f"<style>*{{margin:0}}svg{{display:block;width:{size}px;height:{size}px}}</style>{svg}"
        p.call("Page.setDocumentContent", frameId=p.call("Page.getFrameTree")["frameTree"]["frame"]["id"], html=html)
        p.shot(path)


def pictures():
    icon, launch = IOS / "App/Assets.xcassets/AppIcon.appiconset", IOS / "App/Assets.xcassets/Launch.imageset"
    full = '<rect width="32" height="32" fill="#0E1726"/>' + LIGHT.format(f="#19B35C", c="#fff")
    box = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 156"><rect width="156" height="156" rx="44" fill="#18233A"/><circle cx="78" cy="78" r="52" fill="#3A2320"/></svg>'
    jobs = [(SVG.format(full), 1024, 1, icon / "light.png"),
            (SVG.format(LIGHT.format(f="#19B35C", c="#fff")), 1024, 1, icon / "dark.png"),
            (SVG.format('<rect width="32" height="32" fill="#000"/>' + LIGHT.format(f="#d8d8d8", c="#000")), 1024, 1, icon / "tinted.png"),
            (box, 156, 2, launch / "launch@2x.png"), (box, 156, 3, launch / "launch@3x.png")]
    with Browser() as b:
        shots(b, jobs)
    try:  # the store refuses an icon with an alpha channel
        from PIL import Image
        for n in ("light.png", "tinted.png"):
            Image.open(icon / n).convert("RGB").save(icon / n)
    except ImportError:
        sys.exit("pip install pillow: the App Store refuses an icon with transparency")
    def look(v):
        return [{"appearance": "luminosity", "value": v}]
    base = {"idiom": "universal", "platform": "ios", "size": "1024x1024"}
    (icon / "Contents.json").write_text(json.dumps({"images": [dict(base, filename="light.png"), dict(base, filename="dark.png", appearances=look("dark")),
                                                               dict(base, filename="tinted.png", appearances=look("tinted"))], "info": INFO}, indent=2))
    (launch / "Contents.json").write_text(json.dumps({"images": [{"idiom": "universal", "scale": s, **({"filename": f"launch@{s}.png"} if s != "1x" else {})} for s in ("1x", "2x", "3x")], "info": INFO}, indent=2))
    (IOS / "App/Assets.xcassets/Contents.json").write_text(json.dumps({"info": INFO}, indent=2))

    def colour(name, light, dark):
        d = IOS / f"App/Assets.xcassets/{name}.colorset"
        d.mkdir(parents=True, exist_ok=True)
        c = lambda h: {"color-space": "srgb", "components": {"red": f"0x{h[0:2]}", "green": f"0x{h[2:4]}", "blue": f"0x{h[4:6]}", "alpha": "1.000"}}
        (d / "Contents.json").write_text(json.dumps({"colors": [{"idiom": "universal", "color": c(light)}, {"idiom": "universal", "appearances": look("dark"), "color": c(dark)}], "info": INFO}, indent=2))
    colour("AccentColor", "0A7A3C", "6FD79B")
    colour("Ground", "F3F4F1", "0B111B")
    colour("Ink", "0E1726", "0E1726")


def fonts():
    """Widgets cannot use web fonts, so one weight of each becomes a TrueType file (allowed by their licence, fonts/OFL.txt)."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    out = IOS / "Shared/Fonts"
    out.mkdir(parents=True, exist_ok=True)
    for src, wght, ps, family in (("familjen-grotesk-latin", 650, "KlaarDisplay", "Klaar Display"), ("atkinson-next-latin", 500, "KlaarText", "Klaar Text")):
        f = instantiateVariableFont(TTFont(ROOT / f"fonts/{src}.woff2"), {"wght": wght})
        f.flavor = None
        for n in f["name"].names:
            if n.nameID in (1, 16, 4): n.string = family
            if n.nameID in (2, 17): n.string = "Regular"
            if n.nameID in (3, 6): n.string = ps
        f.save(out / f"{ps}.ttf")
    (out / "OFL.txt").write_text((ROOT / "fonts/OFL.txt").read_text())


if __name__ == "__main__":
    pictures()
    fonts()
