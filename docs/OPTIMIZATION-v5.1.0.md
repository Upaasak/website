# v5.1.0: accessibility, SEO and AI discoverability

## Root cause
Pages were templates filled in only by browser JavaScript (`support.js` + `cms.js`). A client that does not
run JavaScript received the template itself: `{{ }}` placeholders, plus the loading and error blocks at once.

## Architecture

| | Before | After |
|---|---|---|
| Served HTML | Template | Finished content, rendered at build time (`tools/build.mjs`, jsdom) |
| Without JavaScript | Placeholders | Full text and links |
| With JavaScript | Render from template | Static page first; live runtime boots hidden and swaps in (`tools/enhance.js`) |
| Template | Inside each page | `/_dc/<page>.html`, marked noindex |
| React | unpkg CDN | Self-hosted `/vendor/` |
| Sanity down | Browser fell back to snapshot | Build falls back to `content/snapshot.json`; a failed render or check stops the deploy |

CMS edits still appear to visitors with JavaScript. **Crawlers see them only after a rebuild** (see Maintenance).

## What was added
- Per page: title, description, canonical, Open Graph, Twitter card, robots, JSON-LD, share image.
- `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `index.json`, `404.html`, all generated.
- JSON-LD types: ResearchOrganization, WebSite, WebPage, CollectionPage, TechArticle, ItemList, Person,
  ScholarlyArticle, CreativeWork, BreadcrumbList.
- Semantics and accessibility in the 14 pages: landmarks, headings, skip link, keyboard-visible overlays,
  reduced motion, descriptions for canvases and ASCII art, contrast and tap-target fixes.
- `/join` and `/join.html` redirect to the home page.

Visible changes: a few text colours darkened for contrast on `project-power` and `project-pqc`; slightly
larger navigation tap areas on some case files.

## Crawlers
Search and user-requested fetches are allowed. Training agents are blocked: `GPTBot`, `ClaudeBot`,
`Google-Extended`, `Applebot-Extended`, `CCBot`. The first three were checked against vendor documentation;
Apple and Common Crawl were not. `Google-Extended` also controls Gemini grounding, not Google Search.
To change this, edit `TRAINING` in `tools/seo.mjs`.

## Verification

| Check | Result |
|---|---|
| `npm test` (placeholders, titles, descriptions, canonical, main, h1, internal links, sitemap, JSON-LD parses) | 14/14 pass, from Sanity and from the snapshot |
| Browser, JavaScript off | 14/14 show content |
| Browser, Sanity query blocked | 14/14 still show content |
| Browser, normal | 14/14 swap to the live page, no page errors |
| axe-core | Last full run had one failure (`project-pqc` contrast); fixed, page rechecked at desktop width |
| Screenshots | `dev/screenshots/v5.1.0/` before and after, 3 widths; only some pairs were inspected by eye |

**Not done:** HTML validator, Schema.org validator, external link check, crawler user-agent requests against a
deployed build, real-device INP.

## Lighthouse (mobile)
"Before" is the live Netlify site; "after" is a local gzip preview, so performance numbers are only roughly
comparable. Six pages have a "before". Full reports are in `dev/lighthouse/v5.1.0/`; the table is in
`summary.md` there. Runs vary by several points.

- Accessibility 95-100 and SEO 100 on all 14 pages: target met. Best practices 96-100.
- **Performance 55-85 (projects reached 98 in one run): the 90 target is not met.** LCP is mostly 3-5 s
  (target 2.5 s). Home and People scored lower than before.
- **Layout shift:** `project-sentinel` measures 0.239 on some runs (target 0.1) when web fonts load.

Next steps for performance: self-host and preload fonts (also fixes the shift), preload the largest image per
page, delay the second-brain canvas.

## Files
| File | Why |
|---|---|
| `website/*.html` (14) | Semantics and accessibility |
| `website/assets/brand/og.jpg` | Social share image |
| `tools/build.mjs`, `enhance.js`, `seo.mjs` | Pre-render, enhancement, metadata and discovery files |
| `tools/test.mjs`, `preview.mjs`, `package*.json` | Checks, local preview, dependencies |
| `netlify.toml` | Build command, headers, redirects |
| `.github/workflows/check.yml` | Build and test on every push |
| `dev/scripts/lh.sh`, `compare_shots.py`, `report.py` | Measurement helpers |

## Maintenance
- Preview: `cd tools && npm ci && npm run build && npm test && npm run preview`, then http://localhost:5500.
- New page: add it to `PAGES` in `tools/seo.mjs` (the build fails otherwise).
- Custom domain: set `SITE_URL` in Netlify and add the domain to Sanity CORS.
- **Owner action:** create a Netlify build hook and a Sanity webhook that calls it on publish, so crawlers get
  CMS changes.
- Old Cloudflare host (`wrangler.jsonc`) still serves `website/` unrendered. Recommended: switch it off.
- `tools/import_export.py --apply` replaces whole pages and would undo these accessibility edits; merge by hand.
