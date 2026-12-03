// Regression checks on the built _site/ (run after `npm run build`).
import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {JSDOM} from 'jsdom'
import {PAGES, pathOf} from './seo.mjs'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '_site')
const read = (p) => readFileSync(join(OUT, p), 'utf8')
const problems = []
const seen = {title: new Map(), description: new Map()}
const SITE_URL = (process.env.SITE_URL || 'https://whistle-blower-labs.netlify.app').replace(/\/+$/, '')
const data = JSON.parse(read('content/snapshot.json')) // what this build rendered
const flat = (s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase()
// A site path, as /x, /x.html or x.html, resolves to a built file.
const resolves = (path) => {
  const p = decodeURIComponent(path.split(/[?#]/)[0]).replace(/^\.?\//, '') || 'index.html'
  return existsSync(join(OUT, p)) || existsSync(join(OUT, p + '.html'))
}
// What each page must visibly contain, so a generic shell cannot pass.
const expected = {
  'index.html': [data.settings.email],
  'projects.html': data.projects.filter((p) => p.listed !== false).map((p) => p.title),
  'people.html': data.people.map((p) => p.name),
  'publications.html': data.publications.map((p) => p.title),
  'news.html': data.posts.map((p) => p.title),
  'research.html': data.areas.map((a) => a.title),
}

for (const file of Object.keys(PAGES)) {
  const bad = (m) => problems.push(`${file}: ${m}`)
  if (!existsSync(join(OUT, file))) { bad('not built'); continue }
  const html = read(file)
  const doc = new JSDOM(html).window.document
  if (/\{\{|<sc-(?!interp)|<x-dc/.test(html)) bad('unresolved template markup')
  if (/did not answer|FETCHING /.test(html)) bad('loading or error text')
  const values = {title: doc.title, description: doc.querySelector('meta[name="description"]')?.content}
  for (const [key, value] of Object.entries(values)) {
    if (!value) bad(`missing ${key}`)
    else if (seen[key].has(value)) bad(`${key} duplicates ${seen[key].get(value)}`)
    else seen[key].set(value, file)
  }
  const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href')
  if (canonical !== SITE_URL + pathOf(file)) bad(`canonical is ${canonical}`)
  if (!doc.querySelector('meta[property="og:image"]')) bad('missing og:image')
  if (doc.documentElement.lang !== 'en') bad('missing lang')
  try { JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent) } catch { bad('missing or invalid JSON-LD') }
  const main = doc.querySelector('main')
  if (!main || main.textContent.replace(/\s+/g, ' ').trim().length < 150) bad('empty or missing <main>')
  if (doc.querySelectorAll('h1').length !== 1) bad(`${doc.querySelectorAll('h1').length} h1 elements`)
  if (!doc.querySelector('nav a[href]')) bad('no navigation links')
  const text = flat(doc.body.textContent)
  for (const want of expected[file] || []) if (!text.includes(flat(want))) bad(`expected content missing: ${want}`)
  if (doc.querySelector('a[href*="join" i]')) bad('link to the closed Join page')
  for (const img of doc.querySelectorAll('img')) if (!img.hasAttribute('alt')) bad(`img without alt: ${img.src}`)
  for (const el of doc.querySelectorAll('a[href], img[src], link[href], script[src]')) {
    const ref = el.getAttribute('href') ?? el.getAttribute('src')
    if (!ref || /^([a-z]+:|\/\/|#)/i.test(ref)) continue
    if (!resolves(ref)) bad(`broken link ${ref}`)
  }
  if (!existsSync(join(OUT, '_dc', file.replace('.html', '.txt')))) bad('live template missing')
}

// Netlify rewrites relative links in .html files, so none may live in a subfolder.
for (const f of readdirSync(OUT, {recursive: true})) {
  if (/[\/].*\.html$|^.+[\/].+\.html$/.test(f)) problems.push(`${f}: .html in a subfolder gets its links rewritten by Netlify`)
}

for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'index.json', 'content-index.json', 'version.json', '404.html', 'assets/brand/og.jpg']) {
  if (!existsSync(join(OUT, f))) problems.push(`${f}: missing`)
}
const sitemap = new JSDOM(read('sitemap.xml'), {contentType: 'application/xml'}).window.document // throws if invalid
const locs = [...sitemap.querySelectorAll('loc')].map((n) => n.textContent).sort()
const canonicals = Object.keys(PAGES).map((f) => SITE_URL + pathOf(f)).sort()
if (locs.join() !== canonicals.join()) problems.push('sitemap.xml: differs from the canonical page list')
const robots = read('robots.txt')
if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`) || !/^Allow: \/$/m.test(robots) || /^Disallow: \S/m.test(robots)) {
  problems.push('robots.txt: sitemap line or access rules wrong')
}
const index = JSON.parse(read('content-index.json'))
const discovery = [...read('llms.txt').matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1])
  .concat([...index.pages, ...index.projects, ...index.publications].map((x) => x.url).filter(Boolean))
for (const url of discovery) if (url.startsWith(SITE_URL) && !resolves(url.slice(SITE_URL.length))) problems.push(`discovery files: broken ${url}`)
for (const key of ['version', 'builtAt', 'contentRevision', 'rendering']) {
  if (!JSON.parse(read('version.json'))[key]) problems.push(`version.json: ${key} missing`)
}
// Nothing secret or unpublished may reach the output.
for (const f of readdirSync(OUT, {recursive: true})) {
  if (/(^|[\/])\.env/.test(f)) problems.push(`${f}: environment file published`)
  if (!/\.(html|json|txt|js|xml)$/.test(f) || /vendor|support\.js/.test(f)) continue
  if (/"_id":\s*"drafts\.|\bsk[A-Za-z0-9]{60,}|api\.netlify\.com\/build_hooks|SANITY_AUTH_TOKEN/.test(read(f))) problems.push(`${f}: draft or secret content`)
}
if (/\{\{/.test(read('llms-full.txt'))) problems.push('llms-full.txt: template markup')

console.log(problems.length ? problems.join('\n') : `All checks passed (${Object.keys(PAGES).length} pages).`)
process.exit(problems.length ? 1 : 0)
