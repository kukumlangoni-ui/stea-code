# Feature inventory
Last reviewed: 2026-12-16. “Source” means the route or implementation exists, not that every visitor can use it.

| Surface | Evidence and state |
|---|---|
| Homepage and scroll rail | Live-verified rotating cards, manual controls, pause/reduced motion, original scene transitions, skip, two CTAs, and search in the V4 release; exact root metadata updated separately. |
| Trending / catalog | Live category tabs and public catalog reads; search returned real published results. Not every card or filter was tested on mobile. |
| Components and Templates | Existing browse routes; initial HTML/canonical problems confirmed on both. See category inventory for catalog distribution. Dedicated child category URL behavior still needs browser verification. |
| Kits, Library and Icons | Catalog source includes kit/library tabs and independent icons data. Public library browsing is different from the account purchase library. Live guest Icons verified at 248 across 18 categories. The public Library tab is `/?tab=library`; `/library` opens My Library. |
| Blog | Public hub initially wrong-brand; updated exact hub route. Public article API returns 82 unique slugs; 45 have future creation-date fields and no separate public publication timestamp. Article-level metadata/indexability remains unverified. |
| Tools | Tools hub plus gradient, box-shadow, and JSON tools verified on desktop/tablet/mobile in hosted release QA; raw metadata, canonical and worked examples verified live. |
| Product detail / previews / source | Three selected desktop guest previews and copies passed with production writes blocked. Other products and download formats need qualification. |
| User registration, auth, saved resources, profile, purchases | Account-related code/routes exist; no authenticated end-to-end account or purchase testing in this guest audit. Do not infer guest access from route status. |
| Community and footer | Telegram and public footer links appear on the storefront. External community participation and every linked policy/help destination were not exercised. |
