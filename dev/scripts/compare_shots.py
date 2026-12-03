"""Compare before/after screenshots: height difference and share of changed pixels."""
import pathlib, sys
from PIL import Image, ImageChops
base = pathlib.Path(__file__).resolve().parents[1] / "screenshots" / sys.argv[1]
for b in sorted((base / "before").glob("*.jpg")):
    a = base / "after" / b.name
    if not a.exists():
        continue
    x, y = Image.open(b).convert("RGB"), Image.open(a).convert("RGB")
    w, h = min(x.width, y.width), min(x.height, y.height)
    d = ImageChops.difference(x.crop((0, 0, w, h)), y.crop((0, 0, w, h))).convert("L").point(lambda v: 255 if v > 40 else 0)
    pct = 100 * sum(1 for v in d.getdata() if v) / (w * h)
    print(f"{b.stem:34} height {x.height:>6} -> {y.height:<6} changed {pct:5.1f}%")
