"""Crawler-agent matrix and link audit for a deployed site or local preview.
   python tools/audit.py https://whistle-blower-labs.netlify.app out.md
User-agent strings are simulated: this does not show what the real services fetched or indexed."""
import collections, hashlib, json, re, sys, time, urllib.request, urllib.error, urllib.robotparser
from urllib.parse import urljoin, urlsplit

BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]
PAGE = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; '
AGENTS = {  # token: string (vendor-documented; Bing, Anthropic and browser strings are representative)
    'Desktop browser': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
    'Mobile browser': 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36',
    'Googlebot': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Bingbot': 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'OAI-SearchBot': PAGE + 'OAI-SearchBot/1.4; +https://openai.com/searchbot',
    'ChatGPT-User': PAGE + 'ChatGPT-User/1.0; +https://openai.com/bot',
    'GPTBot': PAGE + 'GPTBot/1.4; +https://openai.com/gptbot',
    'Claude-SearchBot': 'Claude-SearchBot', 'Claude-User': 'Claude-User', 'ClaudeBot': 'ClaudeBot',
    'PerplexityBot': 'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
    'Perplexity-User': 'Mozilla/5.0 (compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
}

class Chain(urllib.request.HTTPRedirectHandler):
    max_redirections = 5

def get(url, ua=AGENTS['Desktop browser']):
    try:
        with urllib.request.build_opener(Chain).open(urllib.request.Request(url, headers={'User-Agent': ua}), timeout=30) as r:
            return r.status, r.geturl(), r.headers.get('Content-Type', ''), r.read()
    except urllib.error.HTTPError as e:
        return e.code, url, e.headers.get('Content-Type', ''), b''
    except Exception as e:
        return 0, url, type(e).__name__, b''

pages = [BASE + urlsplit(u).path for u in re.findall(r'<loc>(.*?)</loc>', get(BASE + '/sitemap.xml')[3].decode())]
robots = urllib.robotparser.RobotFileParser()
robots.parse(get(BASE + '/robots.txt')[3].decode().splitlines())
baseline = {u: hashlib.sha256(get(u)[3]).hexdigest() for u in pages}
lines = [f'# Crawler and link audit: {BASE}', time.strftime('Run %Y-%m-%d.'), '',
         'Simulated user-agent strings from one network. Not proof of real crawling or indexing.', '',
         '| Agent | 200 | Same bytes as browser | Canonical present | Allowed by robots.txt | Redirected or challenged |', '|---|---|---|---|---|---|']
for name, ua in AGENTS.items():
    ok = same = canon = allowed = odd = 0
    for u in pages:
        s, final, ct, body = get(u, ua)
        ok += s == 200; same += hashlib.sha256(body).hexdigest() == baseline[u]; canon += b'rel="canonical"' in body
        allowed += robots.can_fetch(name, u); odd += final != u or s in (401, 403, 429, 503)
        time.sleep(0.15)
    n = len(pages)
    lines.append(f'| {name} | {ok}/{n} | {same}/{n} | {canon}/{n} | {allowed}/{n} | {odd} |')

refs = collections.defaultdict(set)
for u in pages:
    html = re.sub(r'(?s)<(script|style)\b.*?</\1>', '', get(u)[3].decode('utf-8', 'replace'))
    for tag, ref in re.findall(r'<(a|img|link|source|video)\b[^>]*?(?:href|src)=["\']([^"\']*)', html):
        if ref.startswith(('data:', 'mailto:', 'tel:')) or (tag == 'link' and 'fonts' in ref):
            continue
        refs[urljoin(u, ref.replace('&amp;', '&')).split('#')[0] if ref and ref != '#' else f'(empty) on {u}'].add(urlsplit(u).path or '/')
for name in ('llms.txt', 'content-index.json', 'index.json'):
    s, _, _, body = get(f'{BASE}/{name}')
    for ref in re.findall(r'https?://[^\s)"\']+', body.decode('utf-8', 'replace')):
        refs[ref].add('/' + name)
site = 'https://whistle-blower-labs.netlify.app'
bad, external = [], []
for url, where in sorted(refs.items()):
    if url.startswith('(empty)'):
        bad.append((url, 'empty link', where)); continue
    local = url.replace(site, BASE) if url.startswith(site) else url
    s, final, ct, _ = get(local)
    if not local.startswith(BASE):
        external.append((url, s, ct.split(';')[0], where)); time.sleep(1)
    elif s != 200:
        bad.append((url, s, where))
    elif final != local:
        bad.append((url, 'redirects to ' + final, where))
lines += ['', f'## Internal links and assets: {len(refs) - len(external)} checked, {len(bad)} problems']
lines += [f'- `{u}`: {why} (on {", ".join(sorted(w))})' for u, why, w in bad]
lines += ['', f'## External links: {len(external)}', '| URL | Status | Type | Used on |', '|---|---|---|---|']
lines += [f'| {u} | {s} | {t} | {", ".join(sorted(w))} |' for u, s, t, w in external]
pubs = collections.defaultdict(list)
for p in json.loads(get(BASE + '/index.json')[3])['publications']:
    pubs[p.get('url') or '(no link)'].append(p['title'])
lines += ['', '## Publication destinations to review by hand']
lines += [f'- {dest}: ' + ' // '.join(t) + (' **(shared)**' if len(t) > 1 and dest != '(no link)' else '') for dest, t in pubs.items()]
open(OUT, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('\n'.join(lines))
