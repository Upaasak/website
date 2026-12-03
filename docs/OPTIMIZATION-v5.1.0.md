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
Every crawler is allowed, AI training agents included (owner decision, 2026-12-03). The list is `AGENTS` in
`tools/seo.mjs`.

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

- Accessibility 95-100, SEO 100, best practices 96-100 on all 14 pages.
- Performance 91-100 on 13 pages. `project-secondbrain` is 84 (target 90).
- Layout shift is at most 0.042 on every page (target 0.1).
- Largest paint is within 2.5 s on 7 pages; the others are 2.8-4.5 s in simulated mobile conditions.

## How performance was reached
- Fonts are served by the site (`website/assets/fonts/`, refreshed with `node tools/fonts.mjs`), inlined and
  preloaded. Google Fonts is no longer contacted.
- The first two images of a page load eagerly.
- Pages with canvas drawings (home, IPDFT, second brain) start the live runtime once loaded. The other
  pages start it on the first pointer, touch, key or scroll, or after 10 s. Until then the static page shows
  the content as of the last build, and click-only extras (SENTINEL fullscreen button) are not yet active.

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
- **Owner action (once), so crawlers get CMS changes:**
  1. Netlify > the site > Project configuration > Build & deploy > Build hooks > Add build hook,
     branch `main`. Copy the URL (keep it private).
  2. sanity.io/manage > project `7h6avsoz` > API > Webhooks > Create. Paste the URL, dataset `production`,
     trigger on create, update and delete, filter `!(_id in path("drafts.**"))`, method POST.
- **Old Cloudflare host:** Cloudflare dashboard > Workers & Pages > `website` > Settings: disconnect the Git
  repository, then disable the `workers.dev` route (or delete the Worker). Afterwards remove `wrangler.jsonc`.
- `tools/import_export.py --apply` replaces whole pages and would undo these accessibility edits; merge by hand.
