# STEACODE blog article recovery evidence

Observed 16 December 2026. This is a read-only baseline, not publication approval or evidence of indexing.

- The public `/api/blog` returned 82 distinct slugs: CSS 29, React 26, Tailwind 10, SVG 6, Performance 6, and Design Systems 5. 45 creation dates were after December 16 and one was on December 16.
- Executing tracked `013_blog.sql` in isolated in-memory SQLite reproduced all 82 public slugs and every creation date exactly; all 82 seeded rows have `status = published`. This verifies the origin of the 45 future stamps without consulting or changing production storage.
- Listing and detail SQL select by `status = 'published'` and return `created_at`. That field is not a publication timestamp; neither article availability nor its creation date demonstrates historical editorial publication. Preserve original stored dates, omit Schema.org `datePublished` until verified, and do not declare articles scheduled merely from these dates. The date display correction is already live; this does not resolve publication provenance.
- Independent raw document GETs for `/blog/glassmorphism-button`, `/blog/svg-icon-recolor-currentcolor`, and a deliberately synthetic missing slug all returned 200 HTML, had no initial H1, and had actual canonical `https://stea.africa/` plus `index,follow,max-image-preview:large` in the head. A documented normal HTML/XML response on the hub or sitemap does not validate detail routes. The live sitemap did not list blog detail URLs.
- Current Pages routes include the exact blog hub but not article details. The detail SPA fetches the API after loading the shared shell, so the existing Worker API's published-only behavior neither creates a crawlable article document nor turns a missing browser document into a genuine 404.

## Pilot recommendations

1. `glassmorphism-button`: connect to verified `/tools/box-shadow-generator` (layered shadow) and `/tools/gradient-generator` (lighting recipe), only when each can serve the proposed demonstration and with no license claims.
2. `react-localstorage-json-parse-safely`: keep the existing related-article path and add an editorial `/tools/json-formatter` link for a small synthetic malformed JSON example. Never recommend pasting credentials or personal data in a formatter.
3. `aspect-ratio-flex-grid-fails`: use as a troubleshooting example linked to `css-aspect-ratio` after both pages pass release gates. Link to a verified layout template or component only if it illustrates the actual issue.
4. Hold the strong SVG currentColor tutorial as an option until its 2027 creation stamp has publication intent confirmation; an editorial link from `/icons` could then illustrate theming rather than imply distribution rights.
5. Keep fluid-type variants distinct by user intent (fluid sizing vs 200% zoom accessibility), or choose one leading URL to avoid duplicate search intent; do not apply a redirect without editorial review.

## Release gates

- Recover explicitly intended pilot slugs; distinguish genuinely public content from verified original publication date. No historical dates are proposed.
- Add a narrowly scoped Cloudflare Pages article response on the current app; safe allowlisted rich HTML with accurate per-article H1, internal links, canonical, and matching hydrated metadata. Use existing read-only API/binding, not production writes or a new service. Keep Preview noindex; prove Preview actually reaches JSON, rather than its SPA fallback.
- Test known pilot 200 HTML, unavailable upstream retryable 503/no-store and confirmed missing/nonpublic real 404. Test canonical, mobile, existing hub, and title/H1/link behavior before and after React hydration. Preserve current article slug URLs and homepage.
- Keep non-reviewed URLs out of sitemap and indexing submissions. Consider selective inclusion only after live code and editorial proof. No index requests or runtime changes were made by this audit.

## Completed production record sweep

[The article inventory CSV](BLOG_ARTICLE_INVENTORY.csv) contains the result of bounded read-only requests to every public detail ID. All **82/82** returned 200 `application/json` and matched the exact list slug, with a real code block and distinct normalized prose in each. Eleven had fewer than 150 non-code words (a review queue, not an exclusion rule); 67 had links. No API payload had a verified publication date.

Checked all **65 distinct first-party article-body hrefs**: 64 returned HTTP 200 and the two links to `/products/payment-checkout-modal` in `react-accessible-modal-dialog` returned 404. HTTP 200 is a transport result, not proof the linked article was crawlable; the known article template has the canonical/initial HTML defect above. Twenty external hrefs are in the [external link check](BLOG_EXTERNAL_LINK_CHECK.csv): 12 complete HTTP 200 responses (five followed redirects), one 200 with an incomplete timed-out body, and seven without an HTTP response before timeout. None of those eight incomplete checks proves a broken link. Three real browser-document URLs and one deliberately missing URL were sampled; detail API coverage is complete, but this is not an individual check of all 82 browser documents. All 82 remain out of the immediate indexing cohort until template and editorial release gates pass.

## Content ownership and update path

The current API has only published list and detail GET handlers; there is no supported blog content update endpoint or Admin editor identified in current main. The source files are `scripts/blog/batch-*.mjs`; `scripts/build-blog-sql.cjs` generates `workers/stea-api/migrations/013_blog.sql`. Do not hand-edit or reapply that migration to fix one broken article link: it uses `INSERT OR REPLACE` across the seed and could overwrite current rows. Source corrections by themselves will not update live D1. A separately authorized, targeted content update should snapshot the affected slug first and preserve creation date, publication status and all unrelated rows. A presentation-only source override, if ever necessary, must be narrowly verified across API/client/initial HTML, rather than showing crawlers mismatched content. No candidate replacement was published.

## Hosted Preview gate

On [the previously verified category deployment](https://9a2388e3.steacode.pages.dev), both /api/blog and /api/blog/glassmorphism-button returned **200 text/html** (the SPA), unlike production JSON. Current main contains the scoped production catalog binding bridge, but no first-party blog read bridge. Do not release an article renderer against the current Preview path or change the catalog bridge to accept arbitrary paths. A future narrow, read-only design can use the existing service binding for fixed GET-only, cookie-free requests to public blog endpoints once separately implemented and verified. No renderer or blog route is included in these documents.
