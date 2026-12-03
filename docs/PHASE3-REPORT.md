# Phase III report (v5.2.0, on `preview`, not deployed)

Root cause: `PHASE3-ROOT-CAUSE.md`. Links and crawlers: `AUDIT-links-crawlers.md`.

## Architecture
Before and after: `website/` + Sanity -> `tools/build.mjs` -> static HTML in `_site/` -> `tools/test.mjs` -> Netlify.
With JavaScript, `enhance.js` then swaps in the live page, which re-reads Sanity.

New in v5.2.0:
- On Netlify, unreadable or incomplete content fails the build (3 attempts); the last good deploy stays live.
- Only published content is queried. `content/snapshot.json` in the output is the content that build rendered.
- `/version.json`, `/content-index.json` (`/index.json` kept).
- Canonical, sitemap, structured data and discovery files use extensionless URLs. `.html` addresses still return
  200 and declare the extensionless canonical; they are not redirected.
- Release tests assert page-specific names, canonicals, sitemap, robots, discovery links and no secrets or drafts.
- `tools/browser-test.mjs` (CI): JavaScript off and on, menu walk, axe WCAG 2.2 AA, desktop and mobile.

Limits: Netlify runs `build` and `test` only. The browser checks run in GitHub CI, which does not itself block a
Netlify deploy, so check CI is green on `preview` before merging. With JavaScript, a visitor can see newer CMS
content than the static HTML until the rebuild finishes.

## Status
| Requirement | Status |
|---|---|
| 3 Root cause | Verified; the external cache explanation is likely, not proven |
| 4 Complete initial HTML | Implemented and verified (14 pages) |
| 5 Deterministic delivery, canonicals | Implemented but requires deployment |
| 6 Sanity pipeline | Implemented, outage simulated locally; requires deployment. No separate approval step beyond Sanity drafts |
| 7 version.json | Implemented but requires deployment |
| 8 Routing and caching | Existing verified; new headers require deployment |
| 9 Metadata | Implemented and verified |
| 10 Sitemap | Implemented; requires deployment. No lastmod: no reliable per-page change date |
| 11 robots.txt | Verified, rules unchanged (all crawlers, owner decision). Bing documentation could not be read |
| 12 llms.txt, llms-full.txt, content-index.json | Implemented but requires deployment |
| 13 Structured data | Parses; not run through the Schema.org validator. No project-publication links (CMS has no such field), no NewsArticle (no news pages) |
| 14 Pending case files | Requires research documentation; no empty links exist |
| 15 Content corrections | Requires editorial approval (register below) |
| 16 Raw HTML tests | Implemented and verified |
| 17 JavaScript off and on | Implemented and verified (headings and menu; not every sentence compared) |
| 18 Crawler matrix | Verified against live v5.1.4 with simulated user agents |
| 19 Link audit | Verified; ResearchGate returns 403 to scripts, check by hand |
| 20 Accessibility, performance | axe passes; LCP target missed on some pages (below); INP and real-user data not measured |
| 21 Release gates | Implemented; see limits above |
| 22 Search verification | Support implemented; requires external accounts (`SEARCH-INDEXING.md`) |
| 23 Editorial workflow | `EDITING.md`. Gaps: no patent type; three case files and one News post are edited in code |
| 24 Deliverables | These documents; HTML validator not run |

## Lighthouse 12.8.2, mobile, local preview (laboratory, one run each)
| Page | Perf | A11y | BP | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| index | 99 | 100 | 96 | 100 | 2.2 s | 0 |\n| news | 100 | 100 | 100 | 100 | 1.4 s | 0.008 |\n| people | 97 | 100 | 100 | 100 | 2.7 s | 0.001 |\n| project-hft | 99 | 100 | 100 | 100 | 2.0 s | 0 |\n| project-ipdft | 100 | 100 | 100 | 100 | 1.4 s | 0 |\n| project-power | 98 | 100 | 100 | 100 | 2.3 s | 0 |\n| project-pqc | 96 | 100 | 100 | 100 | 2.7 s | 0 |\n| project-secondbrain | 94 | 100 | 100 | 100 | 3.0 s | 0 |\n| project-sentinel | 99 | 100 | 100 | 100 | 2.0 s | 0 |\n| project-swarm | 94 | 100 | 100 | 100 | 3.0 s | 0 |\n| project-tcpip | 98 | 100 | 100 | 100 | 2.4 s | 0 |\n| projects | 99 | 100 | 100 | 100 | 2.2 s | 0 |\n| publications | 100 | 100 | 100 | 100 | 1.4 s | 0.001 |\n| research | 100 | 100 | 100 | 100 | 1.4 s | 0.001 |

## Visible changes to approve
- Swarm: the mirrored Italian line is darker (opacity 0.7 to 0.95).
- Power, SENTINEL, TCP/IP: navigation rows are 1px further apart.

## Content register (owner or research team)
| Item | Needed |
|---|---|
| ipdft verification report; sliding-DFT note | PDFs, or correct separate links (both point to `/project-ipdft`) |
| RTL review checklist | The document (links to `/research`) |
| Intake curriculum | The document, or withdraw it: it has no link and mentions intake while recruitment is closed |
| ResearchGate paper | Open the link and confirm it is the right one |
| News | Confirm which of the three posts are real; remove the "SAMPLE ENTRIES" page text in Sanity |
| Neuromorphic, systolic array, bitstream LLM | Approved overview and documentation |
| People | Consented profile or CV links (People -> links) |
| Research areas | Related projects or reports per area |
| Project list | Confirm `ipdft_channel_top` belongs (11 projects in the CMS) |

## Deploy and roll back
1. Push `preview`; wait for CI. 2. With approval, merge to `main`. 3. Check `/version.json` shows 5.2.0 and
click through the menu on the live site. Roll back: Netlify -> Deploys -> previous deploy -> Publish deploy,
or `git revert` the merge on `main`.

## Files changed
`tools/build.mjs`, `seo.mjs`, `test.mjs`, `package.json`, `package-lock.json`; new `tools/browser-test.mjs`,
`audit.py`; `netlify.toml`; `.github/workflows/check.yml`; `website/project-{power,sentinel,swarm,tcpip}.html`;
`docs/`; evidence in `dev/phase3/` and `dev/lighthouse/v5.2.0/`.
