"""Request every URL variant of the live site; record status, redirects, headers, hash and template leaks."""
import hashlib, json, re, sys, urllib.request, urllib.error
B = 'https://whistle-blower-labs.netlify.app'
ROUTES = ['', 'research', 'projects', 'people', 'publications', 'news'] + ['project-' + p for p in
          'sentinel tcpip pqc power secondbrain swarm hft ipdft'.split()]
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None
op = urllib.request.build_opener(NoRedirect)
def get(url, headers=None):
    try:
        with op.open(urllib.request.Request(url, headers=headers or {'User-Agent': 'Mozilla/5.0'}), timeout=30) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()
out = []
for r in ROUTES:
    variants = ['/' + r] if not r else ['/' + r, '/' + r + '/', '/' + r + '.html', '/' + r.upper()]
    for v in variants + ['/' + r + '?cb=123', ] + ([] if r else ['/index.html', '/index']):
        s, h, b = get(B + v)
        t = b.decode('utf-8', 'replace')
        vis = re.sub(r'(?s)<(script|style)\b.*?</\1>|<[^>]+>', ' ', t)
        out.append(dict(url=v, status=s, to=h.get('Location'), sha=hashlib.sha256(b).hexdigest()[:10], n=len(b),
                        tpl=len(re.findall(r'\{\{', vis)), err=int('did not answer' in vis), cc=h.get('Cache-Control'), etag=h.get('Etag'),
                        canon=(re.findall(r'rel="canonical" href="([^"]+)"', t) or [''])[0].replace(B, '')))
for o in out:
    print(o['url'], o['status'], o['to'] or '', o['sha'], o['n'], 'tpl=%d err=%d' % (o['tpl'], o['err']), o['canon'])
print('cache-control:', {o['cc'] for o in out})
s, h, b = get(B + '/projects'); print('HEADERS', h)
print('304 test', get(B + '/projects', {'User-Agent': 'x', 'If-None-Match': h.get('Etag', '')})[0])
for ua in ['Googlebot', 'bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User']:
    s, h, b = get(B + '/projects', {'User-Agent': ua}); print(ua, s, hashlib.sha256(b).hexdigest()[:10])
for u in ['http://whistle-blower-labs.netlify.app/projects', B + '/nope-xyz', B + '/_dc/projects.txt', B + '/_dc/projects.html', B + '/content/snapshot.json', B + '/join', B + '/version.json', B+'/cms.js']:
    s, h, b = get(u); print(u, s, h.get('Location') or '', h.get('Content-Type'), h.get('X-Robots-Tag') or '', len(b))
json.dump(out, open('dev/phase3/probe.json', 'w'), indent=1)
