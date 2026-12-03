// Downloads every Google Font the pages use into website/assets/fonts/, so the site serves them itself.
// Run after a page adds or changes a font:  node tools/fonts.mjs   (then commit the new files)
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {fontSheet} from './fontname.mjs'

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..', 'website')
const OUT = join(SITE, 'assets', 'fonts')
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36' // gets woff2

mkdirSync(OUT, {recursive: true})
const urls = new Set()
for (const f of readdirSync(SITE).filter((f) => f.endsWith('.html'))) {
  for (const m of readFileSync(join(SITE, f), 'utf8').matchAll(/https:\/\/fonts\.googleapis\.com\/css2?\?[^"']+/g)) urls.add(m[0].replace(/&amp;/g, '&'))
}
for (const url of urls) {
  const res = await fetch(url, {headers: {'user-agent': UA}})
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  let css = await res.text()
  for (const [, src] of css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)) {
    const name = createHash('sha1').update(src).digest('hex').slice(0, 12) + '.woff2'
    if (!existsSync(join(OUT, name))) writeFileSync(join(OUT, name), Buffer.from(await (await fetch(src)).arrayBuffer()))
    css = css.replaceAll(src, `/assets/fonts/${name}`)
  }
  writeFileSync(join(OUT, fontSheet(url)), css)
  console.log(fontSheet(url), url.slice(36, 100))
}
