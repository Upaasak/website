"""Fails if any update in incoming/ has not been dealt with.

  python tools/check_incoming.py                               check every drop
  python tools/check_incoming.py --mark <folder> integrated    record a drop as merged
  python tools/check_incoming.py --mark <folder> rejected      record a drop as not wanted

A drop's STATUS.md stores a fingerprint of its files, so files added or changed after
it was marked make the check fail again."""
import hashlib, pathlib, re, sys

INCOMING = pathlib.Path(__file__).resolve().parent.parent / "incoming"


def fingerprint(drop):
    h = hashlib.sha256()
    for f in sorted(p for p in drop.rglob("*") if p.is_file() and p.name != "STATUS.md"):
        h.update(f.relative_to(drop).as_posix().encode() + b"\0")
        h.update(f.read_bytes().replace(b"\r\n", b"\n") + b"\0")
    return h.hexdigest()[:16]


def mark(name, status):
    drop = INCOMING / name
    if status not in ("integrated", "rejected") or not drop.is_dir():
        sys.exit(__doc__)
    (drop / "STATUS.md").write_text(f"status: {status}\nfingerprint: {fingerprint(drop)}\n", encoding="utf-8")
    print(f"{name}: marked {status}")


def check():
    problems = []
    for item in sorted(INCOMING.iterdir()) if INCOMING.is_dir() else []:
        if item.name == "README.md":
            continue
        if not item.is_dir():
            problems.append(f"{item.name}: loose file; put it in a dated folder")
            continue
        status = item / "STATUS.md"
        text = status.read_text(encoding="utf-8") if status.exists() else ""
        if not re.search(r"^status: (integrated|rejected)$", text, re.M):
            problems.append(f"{item.name}: PENDING, not merged into website/ yet")
        elif f"fingerprint: {fingerprint(item)}" not in text:
            problems.append(f"{item.name}: files changed after it was marked")
    for p in problems:
        print("incoming/" + p)
    print("incoming: OK" if not problems else f"incoming: {len(problems)} problem(s)")
    return 1 if problems else 0


if len(sys.argv) == 4 and sys.argv[1] == "--mark":
    mark(sys.argv[2], sys.argv[3])
else:
    sys.exit(check())
