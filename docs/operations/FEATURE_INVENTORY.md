# Feature inventory
Last reviewed: 2026-12-17. “Source” means the route or implementation exists, not that every visitor can use it.

| Surface | Evidence and state |
|---|---|
| Homepage and scroll rail | Live-verified rotating cards, manual controls, pause/reduced motion, original scene transitions, skip, two CTAs, and search in the V4 release; exact root metadata updated separately. |
| GitHub and library search | PR #39. GitHub stars refresh on each build and disappear on API failure. The mobile link uses the mark alone. Catalog search includes templates and links matching icon terms to the SVG gallery. |
| Trending / catalog | Live category tabs and public catalog reads; search returned real published results. Not every card or filter was tested on mobile. |
| Components and Templates | The exact /components and /templates browse routes have own initial HTML and canonical on production since PR #26. Existing filters still work. PR #27 is a two-filter discovery pilot, not proof that every filter is indexable. |
| Kits, Library and Icons | Catalog source includes kit/library tabs and independent icons data. Public library browsing is different from the account purchase library. Live guest Icons verified at 248 entries across 18 categories. Pinned Lucide renders all entries; some entries reuse glyphs. Guest category, query, and sign-in prompt verified; no actual signed-in SVG copy or separate download verified. The public Library tab is `/?tab=library`; `/library` opens My Library. |
| Blog | Public hub initially wrong-brand; updated exact hub route. Public article API returns 82 unique slugs; 45 have future creation-date fields and no separate public publication timestamp. Article-level metadata/indexability remains unverified. |
| Tools | Tools hub plus gradient, box-shadow, and JSON tools verified on desktop/tablet/mobile in hosted release QA; raw metadata, canonical and worked examples verified live. |
| Product detail / previews / source | Three selected desktop guest previews and copies passed with production writes blocked. Other products and download formats need qualification. |
| User registration, auth, saved resources, profile, purchases | Browser verified guest My Library settles to an empty state, and the free HTML masterclass reader opens the email-code form. The catalog exposes Save to Library controls; signed-in save persistence, registration, PDF delivery, product entitlements, and purchases remain unverified. No email, account, saved item, or purchase was created. |
| Community and footer | Telegram and public footer links appear on the storefront. External community participation and every linked policy/help destination were not exercised. |

### Public Library versus account downloads

- Public browsing: the existing Library tab lists 3 products; the separate account view manages unlocked products. Do not index the account view or a private reader path.
- One guest reader: `/library/read/the-7-day-html-masterclass-2` explicitly says the book is free; it requires email sign-in to read every stage, run exercises or download the PDF. “Sign in to read” opened the email “Send Code” form. No code sent.
- Earlier guest component source proofs were clipboard actions, not proof of ZIP/PDF download, license, production registration, or persistence.

### Deep links and browser history follow-up

Production #34 verified all 10 nested Kits deep links, refresh, Back/Forward and on-page selection with the actual catalog. The public Library remains separate from My Library. Components and template collection filters restore from the URL. Icons restores category and search from query parameters without changing the gallery canonical; those states are not standalone indexing targets. No fake account or sign-in was used for these public checks.
