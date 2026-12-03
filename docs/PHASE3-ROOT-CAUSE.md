# Phase III: root-cause investigation (2026-12-04)

## Finding
The live deployment (v5.1.4) does not reproduce the reported failure. The quoted strings (`{{ p.title }}`,
`{{ p.summary }}`, `{{ site.email }}`, `PROJECTS UNAVAILABLE`, `did not answer`) are all present in the raw
HTML of v5.0.0, which sent the template to every client. v5.0.0 was the live version until the v5.1.4 push
(apart from the v5.1.0-5.1.2 period).

**Most likely explanation, not proven:** the auditing tool read copies fetched or cached while v5.0.0 was live.
Its fetch times and URLs are not known. A cache keyed by URL would also explain direct and navigated
retrieval differing, because `/research` and `/research.html` are separate keys.

## Evidence (`dev/phase3/probe.py`, results in `probe.json`)
| Check | Result |
|---|---|
| `/x`, `/x.html`, `/x?cb=123` for all 14 pages | 200, byte-identical per page, no `{{`, no error text |
| `/x/`, `/X` (uppercase) | 301 to `/x` |
| `http://` | 301 to `https://` |
| 9 crawler user agents on `/projects` | Same bytes as each other and as a browser |
| Conditional request with ETag | 304 |
| Unknown path, `/_dc/projects.html`, `/version.json` | 404 |
| HTML cache policy | `public,max-age=0,must-revalidate`; Netlify edge cache is cleared on deploy |

Crawler tests send only the user-agent string from one network; they do not prove how the real services
are treated or what they have cached. No service worker or SPA rewrite exists.

## Control
- Ours: deployed files, headers, redirects, canonical URLs, sitemap.
- Not ours: search indexes and AI browsing caches. They refresh on their own schedule.

## Real weaknesses found
1. If Sanity is unreachable, the build silently deploys `snapshot.json` instead of keeping the last good deploy.
   An old snapshot could bring back withdrawn content.
2. Build validation does not require posts or publications to be non-empty, and tests do not assert
   page-specific names.
3. Canonical tags and sitemap use `/x.html`, while the served links use `/x`.
4. `/content/snapshot.json` is public and indexable.
5. With JavaScript, the page re-reads Sanity, so it can differ from the static HTML until a rebuild.
6. `/_dc/*.txt` contains template placeholders by design (marked noindex).
7. No version endpoint, so a stale copy cannot be told apart from a current one.

## Content issues (need the owner; CMS changes are not published without approval)
- Publications: the first two reports both link to `project-ipdft.html`; neither has a PDF. The checklist links to
  the research page; the curriculum has no link.
- News: page copy reads "SAMPLE ENTRIES, send the real log and these get replaced". Whether the three posts are
  real needs confirmation.
- Projects: the CMS has 11, not 10. `ipdft_channel_top` (live case file) is missing from the brief's list.
  "Post-Quantum Cryptography" is titled "POST-QUANTUM CRYPTO IN FPGA".
- Pending: neuromorphic (RTL), systolic (SPEC), bitstream-llm (SPEC).
- People: five members; no profile or CV links supplied.
