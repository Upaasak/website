# Search engine setup (owner)

Sitemap to submit: `https://whistle-blower-labs.netlify.app/sitemap.xml`

## Verify ownership
- Google Search Console: add a **URL prefix** property (a netlify.app address cannot be domain-verified), choose
  **HTML tag**, copy only the `content` value into the Netlify variable `GOOGLE_SITE_VERIFICATION`, redeploy, verify.
- Bing Webmaster Tools: add the site, choose the meta tag, put its value in `BING_SITE_VERIFICATION`, redeploy, verify.

## Then
- Submit the sitemap in each tool (Sitemaps).
- Inspect a page with URL Inspection; it shows the indexed copy, crawl errors and the canonical chosen.
- Request indexing there for important pages.
- Monthly: review indexing errors and search performance. A stale result shows an old crawl date; compare
  `/version.json` with the live page, then request indexing again.

AI browsing caches have no such controls here. Nothing guarantees indexing or ranking.
