// Regression checks on the built _site/ (run after `npm run build`).
import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {JSDOM} from 'jsdom'
import {PAGES} from './seo.mjs'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '_site')
const read = (p) => readFileSync(join(OUT, p), 'utf8')
const problems = []
const seen = {title: new Map(), description: new Map()}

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
  if (!doc.querySelector('link[rel="canonical"]')) bad('missing canonical')
  if (!doc.querySelector('meta[property="og:image"]')) bad('missing og:image')
  if (doc.documentElement.lang !== 'en') bad('missing lang')
  try { JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent) } catch { bad('missing or invalid JSON-LD') }
  const main = doc.querySelector('main')
  if (!main || main.textContent.replace(/\s+/g, ' ').trim().length < 150) bad('empty or missing <main>')
  if (doc.querySelectorAll('h1').length !== 1) bad(`${doc.querySelectorAll('h1').length} h1 elements`)
  if (!doc.querySelector('nav a[href]')) bad('no navigation links')
  for (const img of doc.querySelectorAll('img')) if (!img.hasAttribute('alt')) bad(`img without alt: ${img.src}`)
  for (const el of doc.querySelectorAll('a[href], img[src], link[href], script[src]')) {
    const ref = el.getAttribute('href') ?? el.getAttribute('src')
    if (!ref || /^([a-z]+:|\/\/|#)/i.test(ref)) continue
    const path = decodeURIComponent(ref.split(/[?#]/)[0]).replace(/^\.?\//, '') || 'index.html'
    if (!existsSync(join(OUT, path))) bad(`broken link ${ref}`)
  }
  if (!existsSync(join(OUT, '_dc', file.replace('.html', '.txt')))) bad('live template missing')
}

// Netlify rewrites relative links in .html files, so none may live in a subfolder.
for (const f of readdirSync(OUT, {recursive: true})) {
  if (/[\/].*\.html$|^.+[\/].+\.html$/.test(f)) problems.push(`${f}: .html in a subfolder gets its links rewritten by Netlify`)
}

for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'index.json', '404.html', 'assets/brand/og.jpg']) {
  if (!existsSync(join(OUT, f))) problems.push(`${f}: missing`)
}
const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.slice(1) || 'index.html')
if (locs.length !== Object.keys(PAGES).length) problems.push('sitemap.xml: page count differs')
for (const p of locs) if (!existsSync(join(OUT, p))) problems.push(`sitemap.xml: ${p} does not exist`)
if (/\{\{/.test(read('llms-full.txt'))) problems.push('llms-full.txt: template markup')

console.log(problems.length ? problems.join('\n') : `All checks passed (${Object.keys(PAGES).length} pages).`)
process.exit(problems.length ? 1 : 0)
