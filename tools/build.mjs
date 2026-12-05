// Builds _site/ from website/: every page is rendered to complete HTML at build time.
//   cd tools && npm ci && npm run build
// SITE_URL (env) sets canonical URLs; change it when a custom domain arrives.
// WB_OFFLINE=1 skips Sanity and uses website/content/snapshot.json.
import {createHash} from 'node:crypto'
import {cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import {JSDOM, VirtualConsole} from 'jsdom'
import {fontSheet} from './fontname.mjs'
import {headTags, discoveryFiles, notFoundPage, PAGES} from './seo.mjs'

const require = createRequire(import.meta.url)
const HERE = dirname(fileURLToPath(import.meta.url))
const SRC = join(HERE, '..', 'website')
const OUT = join(HERE, '..', '_site')
const SITE_URL = (process.env.SITE_URL || 'https://whistle-blower-labs.netlify.app').replace(/\/+$/, '')

const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const mobileCss = read(join(HERE, 'mobile.css'))
const sandbox = {window: {}}
runInNewContext(read(join(SRC, 'cms.js')), sandbox)
const {query, config} = sandbox.window.WB

// On Netlify a failed or incomplete content read must fail the build, so the last good deploy stays
// live. Elsewhere the committed snapshot is an acceptable fallback.
const STRICT = Boolean(process.env.NETLIFY || process.env.WB_REQUIRE_CMS)

function invalid(d) {
  if (!d?.settings?.email) return 'site settings or contact email missing'
  const empty = ['pages', 'projects', 'people', 'publications', 'areas'].filter((k) => !d[k]?.length)
  if (!Array.isArray(d.posts)) empty.push('posts')
  if (empty.length) return `empty collections: ${empty.join(', ')}`
  if (d.projects.some((p) => !p.slug || !p.title)) return 'a project has no slug or title'
  if (d.people.some((p) => !p.name)) return 'a person has no name'
  const blank = d.projects.filter((p) => p.caseFile === 'live' && !p.sections?.length)
  if (blank.length) return `live case files without sections: ${blank.map((p) => p.slug).join(', ')}`
}

async function fromSanity() {
  const url = `https://${config.projectId}.apicdn.sanity.io/v${config.apiVersion}/data/query/${config.dataset}` +
    `?perspective=published&query=${encodeURIComponent(query)}`
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {signal: AbortSignal.timeout(15000)})
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const data = (await res.json()).result
      const why = invalid(data)
      if (why) throw new Error(why)
      return data
    } catch (e) {
      if (attempt === 3) throw e
      await new Promise((r) => setTimeout(r, attempt * 2000))
    }
  }
}

async function content() {
  if (!process.env.WB_OFFLINE) {
    try {
      return {data: await fromSanity(), from: 'sanity'}
    } catch (e) {
      if (STRICT) throw new Error(`Sanity content unavailable or incomplete (${e.message}); keeping the last deploy`)
      console.warn(`! Sanity unavailable (${e.message}); building from the snapshot`)
    }
  }
  const snapshot = JSON.parse(read(join(SRC, 'content', 'snapshot.json')))
  const why = invalid(snapshot)
  if (why) throw new Error(`snapshot.json is invalid (${why}); refusing to build`)
  return {data: snapshot, from: 'snapshot'}
}

const scripts = {
  react: read(join(dirname(require.resolve('react/package.json')), 'umd', 'react.production.min.js')),
  reactDom: read(join(dirname(require.resolve('react-dom/package.json')), 'umd', 'react-dom.production.min.js')),
  support: read(join(SRC, 'support.js')),
  cms: read(join(SRC, 'cms.js')),
  ascii: read(join(SRC, 'wb-ascii.js')),
}

// jsdom has no canvas; page logic only needs calls on it to be harmless.
const noopContext = () => new Proxy({}, {
  get: (t, k) => {
    if (k in t) return t[k]
    if (k === 'measureText') return () => ({width: 0})
    if (k === 'getImageData' || k === 'createImageData') return () => ({data: [], width: 0, height: 0})
    return () => ({addColorStop() {}})
  },
  set: (t, k, v) => ((t[k] = v), true),
})

const GOOGLE_CSS = /https:\/\/fonts\.googleapis\.com\/css2?\?[^"']+/g

function localSheet(url) {
  const path = join(SRC, 'assets', 'fonts', fontSheet(url))
  if (!existsSync(path)) throw new Error(`font not downloaded (run: node tools/fonts.mjs): ${url}`)
  return read(path)
}

// Inline the font rules and preload the Latin file of each family, so text does not reflow late.
function selfHostFonts(head) {
  const preload = new Map()
  let out = head.replace(/<link\b[^>]*href="(https:\/\/fonts\.googleapis\.com\/css[^"]+)"[^>]*>/g, (tag, url) => {
    const css = localSheet(url)
    for (const [, face] of css.matchAll(/@font-face\s*{([^}]+)}/g)) {
      if (!/unicode-range:\s*U\+0000-00FF/.test(face)) continue
      const family = /font-family:\s*'([^']+)'/.exec(face)[1]
      if (!preload.has(family)) preload.set(family, /url\(([^)]+)\)/.exec(face)[1])
    }
    return `<style>${css}</style>`
  })
  out = out.replace(/<link\b[^>]*href="https:\/\/fonts\.(googleapis|gstatic)\.com\/?"[^>]*>/g, '')
  const links = [...preload.values()].map((href) => `<link rel="preload" as="font" type="font/woff2" href="${href}" crossorigin>`)
  return links.join('\n') + '\n' + out
}

async function render(file, data) {
  const html = read(join(SRC, file))
  const errors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('error', (...a) => errors.push(a.join(' ')))
  virtualConsole.on('jsdomError', (e) => errors.push(e.message))
  const bare = html.replace(/<script src="\.\/(cms|support)\.js[^"]*"><\/script>\n?/g, '')
  const dom = new JSDOM(bare, {url: `${SITE_URL}/${file}`, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole})
  const w = dom.window
  w.HTMLCanvasElement.prototype.getContext = noopContext
  w.requestAnimationFrame = () => 0
  w.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}})
  w.ResizeObserver = w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  w.__resources = {} // stops the runtime re-fetching its own page
  w.fetch = async (url) => {
    const u = String(url)
    if (u.includes('apicdn.sanity.io')) return new Response(JSON.stringify({result: data}))
    if (u.endsWith('content/snapshot.json')) return new Response(JSON.stringify(data))
    return new Response('', {status: 404}) // e.g. the large ASCII art, left to the browser
  }
  w.eval(scripts.react)
  w.eval(scripts.reactDom)
  if (/src="\.\/cms\.js/.test(html)) w.eval(scripts.cms)
  w.eval(scripts.support)

  const doc = w.document
  const ready = () => {
    const root = doc.getElementById('dc-root')
    return root && root.querySelector('a[href]') && !root.querySelector('[data-screen-label="Loading"]')
  }
  for (let i = 0; i < 200 && !ready(); i++) await new Promise((r) => setTimeout(r, 25))
  await new Promise((r) => setTimeout(r, 100))
  // Draw the block-letter header now, so it shows without JavaScript.
  w.matchMedia = () => ({matches: true})
  w.eval(scripts.ascii)
  const root = doc.getElementById('dc-root')
  if (!ready() || root.querySelector('[data-screen-label="Error"], .sc-logic-error')) {
    throw new Error(`${file} did not render: ${errors.slice(0, 3).join(' | ')}`)
  }

  // style-hover rules live only in the CSSOM; write them out as text.
  for (const style of doc.querySelectorAll('style')) {
    if (!style.textContent.trim() && style.sheet) style.textContent = [...style.sheet.cssRules].map((r) => r.cssText).join('\n')
  }
  root.querySelectorAll('[data-dc-tpl]').forEach((el) => el.removeAttribute('data-dc-tpl'))
  // The first images are usually the largest paint: fetch them straight away.
  ;[...root.querySelectorAll('img')].slice(0, 2).forEach((img, i) => {
    img.removeAttribute('loading')
    if (i === 0) img.setAttribute('fetchpriority', 'high')
  })
  const body = root.innerHTML
  const rawTitle = /<title>([^<]*)<\/title>/.exec(html)?.[1] || 'Whistleblower Lab'
  const title = new JSDOM(`<p>${rawTitle}</p>`).window.document.querySelector('p').textContent
  const description = doc.querySelector('meta[name="description"]')?.getAttribute('content') || ''

  doc.head.querySelectorAll('title, script, meta[name="description"], meta[charset], meta[name="viewport"]').forEach((el) => el.remove())
  const keep = new Set()
  doc.head.querySelectorAll('style, link').forEach((el) => {
    const key = el.outerHTML
    if (keep.has(key) || (el.tagName === 'STYLE' && !el.textContent.trim())) return el.remove()
    keep.add(key)
    // The runtime adds its own copy of every style on boot, so these go at swap time.
    if (el.tagName === 'STYLE') el.setAttribute('data-wb-static', '')
  })
  const head = selfHostFonts(doc.head.innerHTML.trim().replace(/\sdata-dc-tpl="\d+"/g, ''))
  w.close()
  return {html, head, body, title, description}
}

// The live template, served separately so no {{ }} appears in any public page.
function template(html) {
  const start = html.indexOf('<x-dc>')
  const end = html.lastIndexOf('</x-dc>') + '</x-dc>'.length
  const logic = /<script type="text\/x-dc"[\s\S]*?<\/script>/.exec(html.slice(end))
  if (start < 0 || !logic) throw new Error('template or logic script missing')
  // The live page uses the same local font files; Google is never contacted.
  const local = html.slice(start, end)
    .replace(GOOGLE_CSS, (url) => (localSheet(url), `/assets/fonts/${fontSheet(url)}`))
    .replace(/<link[^>]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com\/?"[^>]*>\n?/g, '')
  return local + '\n' + logic[0] + '\n'
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const {data, from} = await content()
rmSync(OUT, {recursive: true, force: true})
cpSync(SRC, OUT, {recursive: true})
mkdirSync(join(OUT, '_dc'), {recursive: true})
mkdirSync(join(OUT, 'vendor'), {recursive: true})
writeFileSync(join(OUT, 'vendor', 'react.js'), scripts.react)
writeFileSync(join(OUT, 'vendor', 'react-dom.js'), scripts.reactDom)
cpSync(join(HERE, 'enhance.js'), join(OUT, 'enhance.js'))

// The browser's fallback copy is exactly what this build rendered, never an older one.
writeFileSync(join(OUT, 'content', 'snapshot.json'), JSON.stringify(data))

const files = readdirSync(SRC).filter((f) => f.endsWith('.html'))
for (const f of files) if (!PAGES[f]) throw new Error(`add ${f} to PAGES in tools/seo.mjs`)
const rendered = {}
for (const file of files) {
  const page = await render(file, data)
  const needsCms = /src="\.\/cms\.js/.test(page.html)
  const meta = headTags({file, title: page.title, description: page.description, data, siteUrl: SITE_URL})
  // .txt, not .html: Netlify rewrites links inside .html files, which broke the menu (v5.1.0-5.1.2).
  writeFileSync(join(OUT, '_dc', file.replace('.html', '.txt')), template(page.html))
  // A page with no CMS content and nothing interactive is already final: no live runtime.
  const isStatic = !needsCms && !/<iframe|<canvas|onClick=/i.test(page.html)
  writeFileSync(join(OUT, file), `<!DOCTYPE html>
<html lang="en" data-wb-page="${file.slice(0, -5)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
${meta}
${page.head}
${isStatic ? '<style>body{margin:0}</style>' : `<style data-wb-static>html,body{height:100%;margin:0}#wb-static,#wb-static>.sc-host{height:100%}</style>
<style>.wb-pending #dc-root{position:absolute;left:0;top:0;width:100%;visibility:hidden}</style>`}
<style>${mobileCss}</style>
</head>
<body>
<div id="wb-static">${page.body}</div>
<script src="/wb-ascii.js" defer></script>
${isStatic ? '' : `<script src="/enhance.js"${needsCms ? ' data-cms' : ''}${/<canvas/.test(page.html) ? ' data-eager' : ''} defer></script>`}
</body>
</html>
`)
  rendered[file] = page
  console.log('rendered', file)
}
for (const [path, text] of Object.entries(discoveryFiles({rendered, data, siteUrl: SITE_URL}))) writeFileSync(join(OUT, path), text)
writeFileSync(join(OUT, '404.html'), notFoundPage())

// Public deployment identity: tells a stale cached copy apart from the current one.
const stamps = Object.values(data).flat().map((d) => d?._updatedAt).filter(Boolean).sort()
writeFileSync(join(OUT, 'version.json'), JSON.stringify({
  site: 'Whistleblower Lab',
  version: require('./package.json').version,
  builtAt: new Date().toISOString(),
  contentRevision: createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 12),
  contentUpdatedAt: stamps.at(-1) || null,
  contentSource: from,
  rendering: 'static pre-render with progressive enhancement',
}, null, 1) + '\n')
console.log(`Built ${files.length} pages from ${from} into _site/`)
process.exit(0)
