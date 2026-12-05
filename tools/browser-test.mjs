// Browser release checks on _site/ (or BASE=https://... for a deployed copy):
// every page with JavaScript off and on, navigation, accessibility (axe, WCAG 2.2 AA) and load metrics.
//   node browser-test.mjs [report.json]
import {spawn} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium, devices} from 'playwright'
import {PAGES, pathOf} from './seo.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const BASE = process.env.BASE || 'http://localhost:5511'
const server = process.env.BASE ? null : spawn(process.execPath, [join(HERE, 'preview.mjs')], {env: {...process.env, PORT: '5511'}, stdio: 'ignore'})
for (let i = 0; i < 50; i++) {
  if (await fetch(BASE).then((r) => r.ok, () => false)) break
  await new Promise((r) => setTimeout(r, 200))
}

const problems = []
const report = {base: BASE, at: new Date().toISOString(), pages: {}}
const browser = await chromium.launch()
const headings = (p) => p.$$eval('main h1, main h2, main h3', (els) => els.filter((e) => e.closest('#dc-root, #wb-static'))
  .map((e) => e.textContent.replace(/\s+/g, ' ').trim().toLowerCase()).filter(Boolean))
const live = (p) => p.waitForFunction(() => !document.getElementById('wb-static'), null, {timeout: 20000})
const start = async (p) => { await p.mouse.move(50, 50); await p.mouse.move(300, 300) }

for (const [name, options] of [['desktop', devices['Desktop Chrome']], ['mobile', devices['Pixel 7']]]) {
  for (const file of Object.keys(PAGES)) {
    const row = (report.pages[`${pathOf(file)} ${name}`] = {})
    const bad = (m) => problems.push(`${pathOf(file)} ${name}: ${m}`)
    const off = await browser.newContext({...options, javaScriptEnabled: false})
    const q = await off.newPage()
    const res = await q.goto(BASE + pathOf(file))
    if (res.status() !== 200) bad(`status ${res.status()}`)
    const before = await headings(q)
    row.words = (await q.locator('body').innerText()).split(/\s+/).length
    if (row.words < 60) bad(`only ${row.words} words without JavaScript`)
    if (!(await q.locator('nav a[href]').count())) bad('no navigation without JavaScript')
    await off.close()

    const on = await browser.newContext(options)
    const p = await on.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(() => {
      window.__v = {lcp: 0, cls: 0}
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__v.lcp = e.startTime))).observe({type: 'largest-contentful-paint', buffered: true})
      new PerformanceObserver((l) => l.getEntries().forEach((e) => e.hadRecentInput || (window.__v.cls += e.value))).observe({type: 'layout-shift', buffered: true})
    })
    await p.goto(BASE + pathOf(file))
    await p.waitForTimeout(500)
    row.lcpMs = Math.round(await p.evaluate(() => window.__v.lcp))
    await start(p)
    if (await p.locator('script[src="/enhance.js"]').count()) await live(p).catch(() => bad('interactive version never took over'))
    await p.waitForTimeout(500)
    row.cls = Number((await p.evaluate(() => window.__v.cls)).toFixed(3))
    const after = await headings(p)
    const lost = before.filter((h) => !after.includes(h))
    if (lost.length) bad(`headings differ with JavaScript: ${lost.slice(0, 3).join(' / ')}`)
    if (/\{\{|FETCHING |did not answer/.test(await p.locator('body').innerText())) bad('template or loading text visible')
    await p.addScriptTag({path: axe})
    const found = await p.evaluate(async () => (await window.axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']}))
      .violations.map((v) => ({id: v.id, impact: v.impact, count: v.nodes.length, first: v.nodes[0].target.join(' ')})))
    row.axe = found
    for (const v of found) if (/serious|critical/.test(v.impact)) bad(`axe ${v.id} (${v.count}) at ${v.first}`)
    await p.keyboard.press('Tab')
    row.firstTab = await p.evaluate(() => document.activeElement?.textContent.trim().slice(0, 30))
    if (errors.length) bad(`script error: ${errors[0]}`)
    await on.close()
  }
}

// Walking the menu and a project card, with and without JavaScript.
for (const js of [false, true]) {
  const context = await browser.newContext({javaScriptEnabled: js, viewport: {width: 1366, height: 850}})
  const p = await context.newPage()
  await p.goto(BASE + '/')
  const trail = []
  for (const label of ['RESEARCH', 'PROJECTS', 'PEOPLE', 'PUBS', 'NEWS', 'HOME', 'PROJECTS', null]) {
    if (js) { await start(p); if (await p.locator('script[src="/enhance.js"]').count()) await live(p).catch(() => {}) }
    const link = label ? p.locator(`nav a[aria-label="${label}"]`).first() : p.locator('main a[href*="project-"]').first()
    await Promise.all([p.waitForNavigation(), link.click()])
    trail.push(new URL(p.url()).pathname)
    if (!(await p.locator('h1').count()) || p.url().includes('/_dc/')) problems.push(`walk js=${js}: broken at ${p.url()}`)
  }
  report[js ? 'walkWithJs' : 'walkWithoutJs'] = trail
  await context.close()
}

await browser.close()
server?.kill()
report.problems = problems
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(report, null, 1) + '\n')
console.log(problems.length ? problems.join('\n') : `Browser checks passed (${Object.keys(PAGES).length} pages, desktop and mobile).`)
process.exit(problems.length ? 1 : 0)
