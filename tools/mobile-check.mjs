// Phone-width measurements and screenshots of _site/ (live, interactive version).
//   node mobile-check.mjs <screenshot-folder>
import {spawn} from 'node:child_process'
import {chromium, devices} from 'playwright'
import {PAGES, pathOf} from './seo.mjs'

const shots = process.argv[2]
const server = spawn(process.execPath, ['preview.mjs'], {env: {...process.env, PORT: '5513'}, stdio: 'ignore'})
await new Promise((r) => setTimeout(r, 1000))
const browser = await chromium.launch()
for (const width of [320, 390]) {
  for (const file of Object.keys(PAGES)) {
    const context = await browser.newContext({...devices['Pixel 7'], viewport: {width, height: 780}, deviceScaleFactor: 1})
    const p = await context.newPage()
    await p.goto('http://localhost:5513' + pathOf(file))
    await p.mouse.move(20, 20); await p.mouse.move(100, 100)
    if (await p.locator('script[src="/enhance.js"]').count()) await p.waitForFunction(() => !document.getElementById('wb-static'), null, {timeout: 20000})
    await p.waitForTimeout(600)
    const m = await p.evaluate(() => {
      const W = document.documentElement.clientWidth
      const name = (e) => `${e.tagName.toLowerCase()} "${(e.textContent || e.alt || '').replace(/\s+/g, ' ').trim().slice(0, 28)}"`
      const scrolls = (e) => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(n).overflowX) && n.getBoundingClientRect().right <= W + 1) return true; return false }
      const all = [...document.querySelectorAll('#dc-root *, #wb-static *')]
      const wide = all.filter((e) => e.getBoundingClientRect().right > W + 1 && e.getBoundingClientRect().width > 0 && !scrolls(e))
      const text = all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2) && e.getBoundingClientRect().width > 0 && !e.closest('[aria-hidden="true"]'))
      const tiny = text.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 11)
      const nav = document.querySelector('nav')?.getBoundingClientRect().height
      return {overflow: document.documentElement.scrollWidth - W, wide: [...new Set(wide.slice(0, 4).map(name))], tiny: tiny.length,
        tinyEg: [...new Set(tiny.map((e) => parseFloat(getComputedStyle(e).fontSize) + 'px ' + name(e)))].slice(0, 3), nav: Math.round(nav || 0),
        height: Math.round(document.body.scrollHeight / 780)}
    })
    console.log(width, pathOf(file), JSON.stringify(m))
    if (width === 390 && shots) await p.screenshot({path: `${shots}/${file.slice(0, -5)}.png`})
    await context.close()
  }
}
await browser.close()
server.kill()
