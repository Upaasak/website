"""Compares (or applies) a design-tool export in incoming/ with the live pages in website/.

  python tools/import_export.py incoming/<folder>            show what differs
  python tools/import_export.py incoming/<folder> --apply project-power.html news.html
                                                            overwrite only the named pages

Export file names (Home.dc.html, "Project Power.dc.html") are mapped to the site's URLs.
--apply replaces whole pages, so read the diff first: the live page may hold newer edits."""
import difflib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "website"


def site_name(export_name):
    stem = export_name[: -len(".dc.html")]
    if stem == "Home":
        return "index.html"
    return stem.lower().replace("project ", "project-") + ".html"


def normalise(text):
    text = re.sub(r"Home\.dc\.html", "index.html", text)
    text = re.sub(r"Project(?:%20| )(\w+)\.dc\.html", lambda m: f"project-{m[1].lower()}.html", text)
    text = re.sub(r"(Research|Projects|People|Publications|News)\.dc\.html", lambda m: m[1].lower() + ".html", text)
    return text.replace("support.js?v=2", "support.js").replace("\r\n", "\n")


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    drop = ROOT / args[0]
    apply = args[args.index("--apply") + 1 :] if "--apply" in args else []
    pages = {site_name(p.name): p for p in drop.rglob("*.dc.html") if "archive" not in p.parts}
    if not pages:
        sys.exit(f"no .dc.html pages found under {drop}")
    for name, src in sorted(pages.items()):
        new = normalise(src.read_text(encoding="utf-8"))
        target = SITE / name
        old = target.read_text(encoding="utf-8").replace("\r\n", "\n") if target.exists() else ""
        changed = sum(1 for l in difflib.ndiff(old.splitlines(), new.splitlines()) if l[:1] in "+-")
        print(f"{name:28} {'new page' if not old else 'same' if old == new else f'{changed} changed lines'}")
        if name in apply:
            target.write_text(new, encoding="utf-8")
            print(f"{'':28} applied")
    export_root = next(iter(pages.values())).parent
    for f in sorted((export_root / "assets").rglob("*")):
        rel = f.relative_to(export_root)
        if f.is_file() and not (SITE / rel).exists():
            print(f"new asset (copy by hand): {rel.as_posix()}")


main()
