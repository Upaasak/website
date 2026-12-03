// Head metadata, structured data and discovery files. Facts come only from the CMS and the pages.
import {JSDOM} from 'jsdom'

const LAB = 'Whistleblower Lab'

export const PAGES = {
  'index.html': {type: 'WebPage', cms: 'home'},
  'research.html': {type: 'CollectionPage', cms: 'research'},
  'projects.html': {type: 'CollectionPage', cms: 'projects'},
  'people.html': {type: 'CollectionPage', description: 'The members of Whistleblower Lab, a student-run ASIC / FPGA hardware verification lab.'},
  'publications.html': {type: 'CollectionPage', cms: 'publications'},
  'news.html': {type: 'CollectionPage', cms: 'news'},
  'project-hft.html': {type: 'TechArticle', slug: 'hft'},
  'project-ipdft.html': {type: 'TechArticle', slug: 'ipdft'},
  'project-power.html': {type: 'TechArticle', slug: 'power', description: 'A synchrophasor publisher built entirely in FPGA fabric: e-IpDFT measurement, STTP session with TSSC compression, and TCP/IP in hardware.'},
  'project-pqc.html': {type: 'TechArticle', slug: 'pqc'},
  'project-secondbrain.html': {type: 'TechArticle', slug: 'secondbrain'},
  'project-sentinel.html': {type: 'TechArticle', slug: 'sentinel'},
  'project-swarm.html': {type: 'TechArticle', slug: 'swarm'},
  'project-tcpip.html': {type: 'TechArticle', slug: 'tcpip'},
}

// Canonical addresses are extensionless, matching the links Netlify serves. `.html` still resolves.
export const pathOf = (file) => (file === 'index.html' ? '/' : '/' + file.replace(/\.html$/, ''))
const urlOf = (siteUrl, file) => siteUrl + pathOf(file)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)))
const project = (data, slug) => data.projects.find((p) => p.slug === slug) || {}
const absolute = (siteUrl, href) => {
  if (!href) return undefined
  const url = new URL(href, siteUrl + '/')
  if (url.origin === new URL(siteUrl).origin) url.pathname = url.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '')
  return url.href
}

function describe(file, fallback, data) {
  const page = PAGES[file]
  const cms = page.cms && data.pages.find((p) => p.page === page.cms)?.seoDescription
  const proj = page.slug && (project(data, page.slug).seoDescription || project(data, page.slug).summary)
  return page.description || cms || proj || fallback
}

function graph({file, title, description, data, siteUrl}) {
  const page = PAGES[file]
  const url = urlOf(siteUrl, file)
  const org = clean({
    '@type': 'ResearchOrganization', '@id': `${siteUrl}/#lab`, name: LAB, url: `${siteUrl}/`,
    logo: `${siteUrl}/assets/brand/apple-touch-icon.png`, email: data.settings.email,
    sameAs: /^https:/.test(data.settings.github || '') ? [data.settings.github] : undefined,
  })
  const site = {'@type': 'WebSite', '@id': `${siteUrl}/#website`, name: LAB, url: `${siteUrl}/`, publisher: {'@id': org['@id']}}
  const node = clean({
    '@type': page.type, '@id': `${url}#page`, url, name: title, headline: page.type === 'TechArticle' ? title : undefined,
    description, inLanguage: 'en', isPartOf: {'@id': site['@id']}, publisher: {'@id': org['@id']}, about: {'@id': org['@id']},
  })
  const out = [org, site, node]
  const list = (items) => ({'@type': 'ItemList', itemListElement: items.map((item, i) => ({'@type': 'ListItem', position: i + 1, item}))})
  if (file === 'people.html') {
    org.member = data.people.filter((p) => p.status === 'member').map((p) => clean({'@type': 'Person', name: p.name, jobTitle: p.role}))
  }
  if (file === 'projects.html') {
    node.mainEntity = list(data.projects.filter((p) => p.listed !== false).map((p) => clean({
      '@type': 'CreativeWork', name: p.title, description: p.summary,
      url: p.caseFile === 'live' && PAGES[`project-${p.design}.html`] ? `${siteUrl}/project-${p.design}` : undefined,
    })))
  }
  if (file === 'publications.html') {
    node.mainEntity = list(data.publications.map((p) => clean({
      '@type': p.category === 'paper' ? 'ScholarlyArticle' : 'TechArticle', name: p.title, headline: p.title,
      datePublished: p.date, abstract: p.abstract, url: absolute(siteUrl, p.pdfUrl || p.url),
      author: (p.authors || []).map((name) => ({'@type': 'Person', name})),
    })))
  }
  if (page.slug) {
    out.push({'@type': 'BreadcrumbList', itemListElement: [
      ['Home', `${siteUrl}/`], ['Projects', `${siteUrl}/projects`], [project(data, page.slug).title || title, url],
    ].map(([name, item], i) => ({'@type': 'ListItem', position: i + 1, name, item}))})
  }
  return {'@context': 'https://schema.org', '@graph': out}
}

export function headTags(args) {
  const {file, title, data, siteUrl} = args
  const description = describe(file, args.description, data)
  const url = urlOf(siteUrl, file)
  const image = `${siteUrl}/assets/brand/og.jpg`
  const meta = (attr, key, value) => `<meta ${attr}="${key}" content="${esc(value)}">`
  return [
    meta('name', 'description', description),
    meta('name', 'robots', 'index, follow, max-image-preview:large'),
    meta('name', 'theme-color', '#05070A'),
    ...(file === 'index.html' ? [['google-site-verification', process.env.GOOGLE_SITE_VERIFICATION], ['msvalidate.01', process.env.BING_SITE_VERIFICATION]]
      .filter(([, v]) => v).map(([k, v]) => meta('name', k, v)) : []),
    `<link rel="canonical" href="${url}">`,
    meta('property', 'og:type', PAGES[file].slug ? 'article' : 'website'),
    meta('property', 'og:site_name', LAB),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    `<script type="application/ld+json">${JSON.stringify(graph({...args, description})).replace(/</g, '\\u003c')}</script>`,
  ].join('\n')
}

// Visible text of a rendered page, one block per line, without navigation or decoration.
function textOf(body) {
  const doc = new JSDOM(body).window.document
  const main = doc.querySelector('main') || doc.body
  main.querySelectorAll('script, style, nav, [aria-hidden="true"]').forEach((el) => el.remove())
  main.querySelectorAll('div, p, li, h1, h2, h3, h4, tr, section, pre, br, a, figcaption').forEach((el) => el.append('\n'))
  return main.textContent.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
}

// The owner allows every crawler, AI training included (2026-12-03). Named for clarity.
const AGENTS = ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User',
  'ClaudeBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'CCBot']

export function discoveryFiles({rendered, data, siteUrl}) {
  const files = Object.keys(PAGES).filter((f) => rendered[f])
  const info = (f) => ({url: urlOf(siteUrl, f), title: rendered[f].title, description: describe(f, rendered[f].description, data)})
  const robots = `# robots.txt is guidance for crawlers, not access control.
${AGENTS.map((a) => `User-agent: ${a}`).join('\n')}
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${files.map((f) => `  <url><loc>${info(f).url}</loc></url>`).join('\n')}
</urlset>
`
  const line = (f) => `- [${info(f).title}](${info(f).url}): ${info(f).description}`
  const pubUrl = (p) => absolute(siteUrl, p.pdfUrl || p.url)
  const pubs = data.publications.map((p) => `- ${pubUrl(p) ? `[${p.title}](${pubUrl(p)})` : p.title}${p.date ? ` (${p.date})` : ''}`)
  const contact = [data.settings.email && `- Email: ${data.settings.email}`, data.settings.github && `- GitHub: ${data.settings.github}`]
  const llms = `# ${LAB}

> ${describe('index.html', rendered['index.html'].description, data)}

## Sections
${files.filter((f) => !PAGES[f].slug).map(line).join('\n')}

## Project case files
${files.filter((f) => PAGES[f].slug).map(line).join('\n')}

## Publications and reports
${pubs.join('\n')}

## Contact
${contact.filter(Boolean).join('\n')}

Full text of every page: ${siteUrl}/llms-full.txt
`
  const full = files.map((f) => `# ${info(f).title}\n${info(f).url}\n\n${textOf(rendered[f].body)}\n`).join('\n---\n\n')
  const updated = Object.values(data).flat().map((d) => d?._updatedAt).filter(Boolean).sort().at(-1)
  // Only fields the pages themselves publish.
  const index = {
    name: LAB, url: `${siteUrl}/`, contentUpdatedAt: updated, contact: clean({email: data.settings.email, github: data.settings.github}), pages: files.map(info),
    researchAreas: data.areas.map((a) => clean({code: a.code, title: a.title, status: a.status, description: a.description})),
    projects: data.projects.filter((p) => p.listed !== false).map((p) => clean({
      title: p.title, code: p.code, stage: p.stage, tags: p.tags, summary: p.summary,
      url: p.caseFile === 'live' && rendered[`project-${p.design}.html`] ? `${siteUrl}/project-${p.design}` : undefined,
      id: p.slug,
    })),
    people: data.people.map((p) => clean({name: p.name, role: p.role, tag: p.tag, status: p.status, researchAreas: (p.areas || []).filter(Boolean)})),
    publications: data.publications.map((p) => clean({title: p.title, date: p.date, category: p.category, kind: p.kind, authors: p.authors, venue: p.venue, url: pubUrl(p)})),
    news: data.posts.map((p) => clean({title: p.title, date: p.date, type: p.type, body: p.body})),
  }
  const json = JSON.stringify(index, null, 1) + '\n'
  return {'content-index.json': json, 'robots.txt': robots, 'sitemap.xml': sitemap, 'llms.txt': llms, 'llms-full.txt': full, 'index.json': json}
}

export function notFoundPage() {
  const links = [['/', 'HOME'], ['/research', 'RESEARCH'], ['/projects', 'PROJECTS'], ['/people', 'PEOPLE'], ['/publications', 'PUBS'], ['/news', 'NEWS']]
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${LAB} — Page not found</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/assets/brand/favicon.png" type="image/png">
<style>body{margin:0;background:#05070A;color:#39FF88;font:14px/1.9 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.1em}main{max-width:1520px;margin:0 auto;padding:56px 28px}h1{color:#ffb000;font-size:20px}a{color:#00D9FF;margin-right:18px;display:inline-block;padding:8px 0}</style>
</head>
<body>
<main>
<h1>ERR 404 · FILE NOT FOUND</h1>
<nav aria-label="Primary">${links.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav>
</main>
</body>
</html>
`
}
