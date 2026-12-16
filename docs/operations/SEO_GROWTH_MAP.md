# STEACODE SEO growth map

Goal: help developers find useful pages, use a tool or verified component as a guest, and give them a reason to return or register. STEACODE remains free until the first 1,000 genuine registered users. Do not equate crawled URLs, dashboard visits, or account rows with that milestone.

## Ship first: four existing tools

These are search-intent hypotheses, not volume data, rank predictions, or a reason to create new URLs.

| Canonical page | Primary intent | On-page proof |
|---|---|---|
| [/tools](https://steacode.com/tools) | Free frontend developer tools | Ordinary HTML links to all three working tools, when to use each, and guest access. |
| [/tools/gradient-generator](https://steacode.com/tools/gradient-generator) | CSS gradient generator; linear and radial gradients | Real preview and copied output; an exact two-color example; show how to check contrast at the least readable point. |
| [/tools/box-shadow-generator](https://steacode.com/tools/box-shadow-generator) | CSS box shadow generator; inset shadow CSS | Exact example plus offset, blur, spread and opacity; demonstrate inset; do not imply multilayer UI support unless verified. |
| [/tools/json-formatter](https://steacode.com/tools/json-formatter) | JSON formatter, validator, minifier | Show failed parsing and corrected synthetic input. Distinguish syntax validation from schema validation. Do not ask users to paste secrets. |

## Curate before creating category URLs

All new destinations below are ideas, not asserted live routes. Start with one canonical destination per distinct intent. Reuse an existing page if it fits. Link the hub and detail pages to each other in crawlable HTML; never index every sort, filter or tag combination. Ship the first category with enough verified examples and original guidance to stand on its own.

| Order | Opportunity | Seed pages or next evidence |
|---|---|---|
| 1 | Animated buttons and backgrounds | [Liquid Glow Button](https://steacode.com/products/liquid-glow-button), [Chrome Glow Button](https://steacode.com/products/chrome-glow-button), [Splash Cursor](https://steacode.com/products/splash-cursor). [Venom](https://steacode.com/products/venom-button-2) is a WebGL-intent candidate, not a React claim; hold promotion until the copy-format issue and dependency/fallback behavior are checked. |
| 1 | Frontend forms and interface components | [Clean Sign Up Form](https://steacode.com/products/clean-sign-up-form), [File Upload Dropzone](https://steacode.com/products/file-upload-dropzone), [Newsletter Subscribe Form](https://steacode.com/products/newsletter-subscribe-form). Distinguish visual demos from working backends; verify label, keyboard and validation behavior. |
| 2 | Website templates and hero sections | [SYNTH ERA Floating Jacket Hero](https://steacode.com/products/synth-era-floating-jacket-hero), [Bento Grid Designer Portfolio](https://steacode.com/products/bento-grid-designer-portfolio), [Tommy Hans Photography Portfolio](https://steacode.com/products/tommy-hans-photography-portfolio). Separate standalone hero snippets from complete downloadable templates. |
| 2 | Design inspiration | Curated editorial pages organized around a use case (e.g. fashion storefront heroes or photography portfolios), with unique design rationale, mobile previews and direct links to usable designs. Do not duplicate the template taxonomy or claim the existing featured hero is a standalone gallery. |
| 3 | React components | Only publish a React destination when it has a verified runnable selection. Test exact React versions, CSS/Tailwind requirements, copy/import behavior and dependencies; prove accessibility and reduced motion where relevant. |
| 3 | SVG, icons and UI kits | Define which assets are editable SVG, icon sets, and multicomponent kits. Verify provenance, commercial/use/redistribution terms, accessible handling of decorative vs functional icons, and real package downloads before promoting a collection. If inventory is thin, start with one useful tutorial, not three category shells. |

## Two original tutorials

1. **Make a CSS hero gradient without losing text contrast.** Use two actual hex stops with the [Gradient Generator](https://steacode.com/tools/gradient-generator); show a before/after scrim, test the least readable point, and link to one verified template. If a tutorial covering the same intent already exists, improve it rather than duplicating it.
2. **Fix trailing commas and single quotes in a JSON theme file.** Use synthetic inputs with one error at a time; show corrected output and syntax vs schema. Cross-link to the [JSON Formatter](https://steacode.com/tools/json-formatter).

## Competitive evidence and STEACODE's angle

- [React Bits](https://reactbits.dev/): editable animated examples and alternative code/style formats.
- [Aceternity UI](https://ui.aceternity.com/): distinct components, blocks, and complete pages. [Magic UI](https://magicui.design/docs/components) shows an installation path alongside specific effects.
- [Uiverse](https://uiverse.io/) exposes source formats and discovery tags. [shadcn/ui](https://ui.shadcn.com/docs) explains source ownership, installation and the registry.
- [CSS Gradient](https://cssgradient.io/) pairs a utility with examples and guides. [JSONLint](https://jsonlint.com/) anchors the experience on parsing and readable errors.

Earn clicks with working demos, an exact tested paste example, real prerequisites and supported framework, guest-access rules, attribution/license, and mobile/keyboard/reduced-motion notes. Never advertise a limitation away.

## Blog and Hugo: hold bulk submission

Dec 16 public API snapshot: [blog API](https://steacode.com/api/blog) returned 82 unique records, 45 with future `created_at`; list/detail payloads do not provide an editorial publication date. Backend filtering uses `published`, while the seed builder marks seeded records published. Public exposure is not approval; dates are not a publishing schedule. The [hub-only PR #22](https://github.com/kukumlangoni-ui/stea-code/pull/22) addresses initial HTML for `/blog` only. Sample article URLs and a nonexistent URL shared the generic SPA 200 shell and cross-site canonical at audit time; verify again before promoting any article. Do not bulk-submit these records, edit visibility, backdate them or add sitemap entries based on seed status. Select articles with confirmed editorial approval and original working examples, then separately verify article HTML, real 404s and dates.

Hugo's hosting, robots.txt, rendered/header robots directives, canonical destination and sitemap inclusion are **unverified**. Do not say Hugo is noindex, indexed, or safe to submit; confirm its exact hostname and public URLs first. Let at most one production URL represent equivalent content. If an alternate Hugo deployment must stay private, use access control; noindex is not a privacy control.

## Release and eligibility gates

1. Check public production GET: exact settled URL returns meaningful initial HTML and 200, self-canonical, no unexpected redirect/noindex, correct title and matching hydrated metadata. Missing/deleted URLs must not serve an indexable soft-404 shell.
2. Ensure normal HTML anchors can discover the page, links use production canonicals, and sitemap contains only approved canonical URLs with accurate optional lastmod. Match structured data to visibly verified facts; no invented license, price or ratings.
3. Prove real guest output/copy/download behavior and test mobile, keyboard, reduced motion and failure states as applicable. Never promote blocked or incorrectly represented samples.
4. Isolated Cloudflare preview stays noindex. Check changed-file lint, build and targeted tests; review and verify the exact remote commit and preview. Deploy only within the authorized scope after verification, retain rollback, and repeat page-level production checks.
5. Inspect a small set in [Google Search Console](https://search.google.com/search-console?resource_id=sc-domain%3Asteacode.com) and [Bing Webmaster Tools](https://www.bing.com/webmasters/); request indexing only for eligible priority URLs. Submission is not indexing and technical eligibility is not ranking. Track separately by engine.

Historical baseline captured Dec 16: Google storefront sitemap report (updated Dec 11) showed 1 indexed and 388 not indexed; Bing Site Explorer showed 247 indexed with different scope; do not compare these as equivalent or treat them as current. Report priority-page index status, identifiable branded versus non-brand impressions and clicks, and storefront organic landings by page, keeping unknown queries separate. Measure genuine verified registrations (exclude staff/test/bots) and first successful copy/download or tool output as separate cohort metrics. Report missing instrumentation as unmeasured, not zero.

References: [Google crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Google robots meta directives](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
