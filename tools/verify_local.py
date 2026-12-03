"""Local verification: serve the site, fetch every page, check local assets/links and banned wording.
Run from repo root: python tools/verify_local.py"""
import http.server, threading, socketserver, re, os, sys, urllib.request, urllib.error
from urllib.parse import urljoin, urlparse, unquote

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website"))
ROOT = os.getcwd()
PAGES = sorted(f for f in os.listdir(ROOT) if f.endswith(".html"))
BANNED = [r"join the lab", r"join us", r"artix", r".dc.html"]

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 0), Q)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{port}/"

problems = 0
for p in PAGES:
    try:
        html = urllib.request.urlopen(base + p).read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        print(f"FAIL {p}: HTTP {e.code}"); problems += 1; continue
    refs = re.findall(r'(?:src|href)=["\']([^"\'#?]+)', html)
    missing = []
    for r in refs:
        if re.match(r"^(https?:|mailto:|tel:|data:|//|\{\{)", r): continue
        path = os.path.join(ROOT, unquote(urlparse(urljoin("/" + p, r)).path.lstrip("/")))
        if not os.path.exists(path): missing.append(r)
    hits = [b for b in BANNED if re.search(b, html, re.I)]
    status = "ok" if not missing and not hits else "ISSUE"
    if status != "ok": problems += 1
    print(f"{status:5} {p:26} {len(html):>8}B refs={len(refs)} missing={missing} banned={hits}")

# Assets referenced by CSS/JS in assets/ and people images
for f in ("support.js", "cms.js"):
    print("exists" if os.path.exists(f) else "MISSING", f)
srv.shutdown()
print("PROBLEMS:", problems)
sys.exit(1 if problems else 0)
