# Changelog

Each round of work is one or more commits plus a **tag**, so any earlier state can be restored.
To see a version: `git checkout <tag>`. To roll the live site back: see "Rolling back" in the README.

| Tag | Date | What changed |
|---|---|---|
| `v0-original` | 2026-09-25 | Original static site (design-tool exports, hard-coded content). What was live until 2026-11-15. |
| `v1-cms` | 2026-10-13 | Sanity CMS added: Studio (`studio/`), content import, `cms.js` loader with snapshot fallback. Every main page (Home, Research, Projects, People, Publications, News, Join) reads its text, lists and images from the CMS. Contact email set to `whistleblowerlabs@gmail.com`; GitHub links removed from main pages; nav wraps on narrow screens. |
| `v2-polish` | 2026-10-13 | Round 2: faster loading (image sizes and priorities, preconnect), accessibility fixes (contrast, labels, focus), SEO descriptions, layout fixes across all pages. Review: `dev/reviews/round2/round2-review.html`. |
| `v2.1-tracker` | 2026-10-13 | SENTINEL page: embedded RASO IMM Console replay (widthmissmatch.github.io/Tracker) in the UKF + IMM section. |
| `v2.2-mobile` | 2026-10-13 | Phones: two-column grids that clipped content now stack. |
| — | 2026-11-15 | Repository organized: development history moved into `dev/` (kept off the website), docs added. No change to any page. |
| — | 2026-11-15 | Netlify hosting: `netlify.toml` publishes only the website files (studio, dev, docs stay private) and adds basic security headers. Went live on `main` at https://whistle-blower-labs.netlify.app; Sanity CORS allows it and its branch/preview URLs. |
| `v3-project-pages` | 2026-11-15 | Round 3: all 8 project case-file pages read their content from Sanity (Sidebar → Project pages), designs unchanged. Content source files in `content/projects/`, loaded with `npm run seed-projects`. SENTINEL embed address is a CMS field. GitHub links removed from project pages. New "Search & share description" per project. Blank-page guard: a case file with no sections borrows them from the snapshot. |
| `v3.1-no-join` | 2026-11-15 | Every "join the lab" reference removed: JOIN in the nav and footer of all pages, the Join page (`join.html` now redirects to the home page), the home "Join the lab / open positions" block, the INTAKE OPEN badge and JOIN button, the People "Apply" card, the Research and Projects join buttons, and the intake news post. In Sanity the intake post, the Join page text and the open positions were unpublished (kept as drafts); the Studio no longer lists Join or Open positions. Script: `studio/scripts/remove-join.ts`. |
| `v4-portfolio-tone` | 2026-11-15 | Professional-portfolio pass. Self-critical wording (honest limits, open defects, fails, not proven, not reproduced) removed or restated as tested, across all project pages, news, research and publications. Artix-7 replaced by the lab hardware: ZCU106 (XCZU7EV), a custom 17EV board and ZedBoards. Sections removed in Sanity: SENTINEL det(S)/gate/verdict, TCP/IP missing-features list, PQC dealer + compress-bug chart, Power open security cards, Second Brain limits, Swarm hard-floor + flaw, iDFT open defect; DEF-014 news post unpublished. Script: `studio/scripts/round4-tone.ts`; full backup of the previous text in `dev/backups/round4-before.json`. |
| `v4.1-roster` | 2026-11-15 | People: the roster is the five members, each with a post: Whistleblower (Senex), FastTrack (Protagonist), NimbleNova (Jester), GrandPrix (Usurper), ZoomTrail (Scapegoat). Placeholder people, the advisor, alumni and the roster notice were unpublished (kept as drafts); the advisor/alumni box hides when empty. Home status shows 5 ACTIVE. Script: `studio/scripts/roster-five.ts`. |
| `v4.2-member-icons` | 2026-11-15 | People: each member card shows a portrait icon (Senex, Protagonist, Jester, Usurper, Scapegoat artwork) beside the rank and name, in full colour. Images in `assets/people/`, uploaded as each person's photo in Sanity by `studio/scripts/roster-photos.ts`; replace one in the dashboard (People → photo). Empty role/bio/area lines no longer leave gaps. |
| `v4.3-member-hover` | 2026-11-15 | People cards now work like the Projects cards: the full portrait shows uncropped, and the name is always shown at the bottom and the rank appears at the top on hover (tap or keyboard focus on phones). The Senex member is renamed nboruv. |

## v5.4.0

Publishes v5.3.0 together with: Projects is section 01 on the home page; the whole project photo on the Projects page
links to the case file; Power and TCP/IP case files show achievements and next steps only.

## v5.3.0

New look from `incoming/2026-12-04/`: block-letter header (`wb-ascii.js`), new fonts and section badges on the six
main pages, home hero title removed, rewritten Power and TCP/IP case files. CMS bindings kept. Phones get a scaled
wordmark and plain-text menu. Power and TCP/IP ship as plain HTML (no live runtime).

Power and TCP/IP case files now show achievements and next steps only: defect, anomaly, limitation and failed-attempt
sections and wording removed; unfinished items are kept as "next" / roadmap entries.

Lighthouse on this machine was noisy; Power, TCP/IP and Second Brain score below 90 for performance.

## v5.2.1 (preview)

Phone layout (`tools/mobile.css`): compact two-row menu without the tagline, labels at least 11px.
`tools/mobile-check.mjs` measures phone widths.

## v5.2.0 (preview)

Phase III reliability: content failures stop a deploy, `version.json`, extensionless canonicals, stronger release
and browser tests, small contrast and tap-spacing fixes. See `PHASE3-REPORT.md`.

## v5.1.4

Fixes menu links hanging on FETCHING: Netlify rewrote the links inside the `/_dc/*.html` templates. They are
now `.txt`, and the local preview rewrites links the way Netlify does.

## v5.1.3 (2026-12-03)

Live site rolled back to v5.0.0.

## v5.1.2 (2026-12-03)

Old Cloudflare host switched off and its config removed; Netlify build hook and Sanity webhook are in place.

## v5.1.1 (2026-12-03)

All crawlers allowed (AI training included); fonts served by the site; faster first paint.

## v5.1.0 (2026-12-03)

Pages are pre-rendered at build time; SEO metadata, structured data, sitemap, robots.txt, llms.txt and
accessibility fixes. Details and open items: [OPTIMIZATION-v5.1.0.md](OPTIMIZATION-v5.1.0.md).

## v5.0.0 (2026-12-03)

First release numbered `MAJOR.MINOR.PATCH` (see WORKFLOW.md). Older tags keep their original names.

- Merged the 2026-11-18 export. Rewritten Power, SENTINEL and TCP/IP case files (content
  in the page), pinned SENTINEL post on News.
- Site moved to `website/`; added `incoming/`, `tools/`, a pre-push check and `docs/WORKFLOW.md`.

## Next (planned)

- Open Graph / link-preview tags.
- Bring `docs/EDITING.md` fully in line with the dashboard (e.g. it still mentions a GitHub field in Site settings).
- Optional: menu button for phones.
