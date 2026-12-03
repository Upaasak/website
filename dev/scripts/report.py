import json, pathlib, subprocess
root = pathlib.Path(__file__).resolve().parents[2]
def row(p):
    if not p.exists(): return None
    r = json.loads(p.read_text(encoding="utf-8")); c = r["categories"]; a = r["audits"]
    return [str(round(c[k]["score"] * 100)) for k in ("performance", "accessibility", "best-practices", "seo")] + [
        f'{a["largest-contentful-paint"]["numericValue"]/1000:.1f}', f'{a["cumulative-layout-shift"]["numericValue"]:.3f}']
out = ["| Page | Perf before/after | A11y | Best practices | SEO | LCP s | CLS |", "|---|---|---|---|---|---|---|"]
for f in sorted((root / "website").glob("*.html")):
    n = f.stem
    b = row(root / f"dev/lighthouse/v5.1.0/before/{n}.json"); a = row(root / f"dev/lighthouse/v5.1.0/after/{n}.json")
    if a: out.append(f"| {n} | " + " | ".join(f"{b[i] if b else '–'} / {a[i]}" for i in range(6)) + " |")
print("\n".join(out))
