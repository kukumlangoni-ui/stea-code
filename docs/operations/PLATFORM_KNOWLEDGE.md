# STEACODE platform knowledge
Last reviewed: 2026-12-16. This is a working inventory, not a claim that every guest and account flow passed.

STEACODE is a free-first discovery site for UI components, website templates, animations, icons, developer tools, kits and learning material. The goal is 1,000 genuine registered users. Traffic, impressions and crawl requests are not registrations.

- Production: [steacode.com](https://steacode.com/). The approved homepage is the rotating V4 design showcase followed by Intro, Library, Build and Free scroll scenes, then the catalog.
- Delivery: GitHub main deploys to Cloudflare Pages. The existing public Worker serves catalog and blog APIs; Pages functions supply initial HTML on selected routes. Reuse these systems and keep previews noindex. No Firebase additions, security bypasses, production test writes, or force pushes.
- Retrieval: first use the [route map](PUBLIC_ROUTE_MAP.md) and [category inventory](CATEGORY_INVENTORY.md). Distinguish live-verified, initial-HTML-only, source-only, and unresolved. Do not equate HTTP 200 with a working app or indexing.
- Release gates: focused branch, diff review, lint/build/regression tests, verified remote commit, exact hosted preview, production verification and a retained rollback. Preserve the approved hero and scroll behavior.

See [feature inventory](FEATURE_INVENTORY.md), [functionality audit](FUNCTIONALITY_AUDIT.md), [SEO growth map](SEO_GROWTH_MAP.md), [indexing tracker](INDEXING_TRACKER.md) and [deployment log](DEPLOYMENT_LOG.md).
