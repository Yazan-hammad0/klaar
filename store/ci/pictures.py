#!/usr/bin/env python3
"""Prints small copies of the pictures into the job's own log, so they can be read with the log alone (gh api .../jobs/ID/logs).
The full-size ones are in the artifact.   store/ci/pictures.py store/ci-out"""
import base64
import io
import sys
from pathlib import Path

from PIL import Image

print("::group::Pictures, one line each: PICTURE name webp-in-base64")
for f in sorted(Path(sys.argv[1]).rglob("*.png")):
    im = Image.open(f).convert("RGB")
    im.thumbnail((760, 1240))
    out = io.BytesIO()
    im.save(out, "WEBP", quality=70)
    print("PICTURE", f.stem, base64.b64encode(out.getvalue()).decode())
print("::endgroup::")
