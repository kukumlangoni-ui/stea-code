# STEACODE public catalog category inventory

Checked 2026-12-16T02:23:22.419515+00:00 (UTC). Counts are a point-in-time inventory, not sales or access entitlements.

## Method

- Public GET https://steacode.com/api/stea-code/catalog for all published product records, plus HTTPS GETs to the same API with scope=homepage, limit=100 and sequential offsets. Requests were serialized with a two-second gap between homepage pages; no logins, database writes or product interactions. Only ID, slug, actual category/subcategory, tab, product type, featured and visibility fields are retained.
- Catalog categories are explicit fields, not tags, keywords, frameworks, title words or slugs. All is a no-filter control, not a category. Exact labels/IDs and the browse rules are cross-referenced against src/data/stea-code/tabs.js, SteaCodeHomeV2.jsx, and Workers catalog filtering.
- Published counts below are exact stored tab/category counts from the published API. Browse counts are derived from complete homepage-visible rows using the same tab/category predicates as the client/Worker; they are not DOM card totals on initial paginated load. Components includes featured items from other tabs; Library includes book-like types outside the stored tab. Totals by tab are therefore not necessarily additive.
- A numeric zero means the complete relevant sample contained no matching records; “Unknown” means that completeness or a source could not be established. For Icons, use the app asset count instead of pretending there are zero catalog products.

| API dataset | Complete? | Records |
|---|---|---:|
| All public published products | Yes | 388 |
| Homepage-browsable catalog | Yes | 388 |

| Source | Status | Items on page | Reported total | Has more |
|---|---:|---:|---:|---|
| /api/stea-code/catalog | 200 | 388 | 388 | false |
| /api/stea-code/catalog?scope=homepage&limit=100&offset=0 | 200 | 100 | 388 | true |
| /api/stea-code/catalog?scope=homepage&limit=100&offset=100 | 200 | 100 | 388 | true |
| /api/stea-code/catalog?scope=homepage&limit=100&offset=200 | 200 | 100 | 388 | true |
| /api/stea-code/catalog?scope=homepage&limit=100&offset=300 | 200 | 88 | 388 | false |

The two datasets have exactly the same 388 product IDs in this snapshot.

## Components (/components)

| UI category | Stored ID | Published, stored tab/category | Homepage browse |
|---|---|---:|---:|
| All | — | 207 | 213 |
| Buttons | Buttons | 35 | 35 |
| Inputs | Inputs | 18 | 18 |
| Forms | Forms | 22 | 22 |
| Toggle Switches | Toggle Switches | 12 | 12 |
| Feedback | Feedback | 18 | 18 |
| Text | Text | 15 | 15 |
| Cards | Cards | 43 | 43 |
| Navigation | Navigation | 21 | 21 |
| Animations | Overlays | 0 | 0 |
| Backgrounds | Backgrounds | 23 | 23 |
| Unlisted/blank stored categories | See below | 0 | 6 |

Featured cross-tab overlap in Components → All: layouts / Hero Sections (2), layouts / Portfolios (2), library / Ebooks (1), kits / Websites (1). This reflects intended presentation overlap, not missing category assignments.

## Templates (/templates)

| UI category | Stored ID | Published, stored tab/category | Homepage browse |
|---|---|---:|---:|
| All | — | 171 | 171 |
| Pricing Tables | Pricing Tables | 20 | 20 |
| Hero Sections | Hero Sections | 23 | 23 |
| Feature Grids | Feature Grids | 2 | 2 |
| Testimonials | Testimonials | 26 | 26 |
| FAQ Blocks | FAQ Blocks | 0 | 0 |
| Footers | Footers | 26 | 26 |
| Dashboards | Dashboards | 33 | 33 |
| Landing Pages | Landing Pages | 1 | 1 |
| E-commerce | E-commerce | 0 | 0 |
| Portfolios | Portfolios | 21 | 21 |
| Onboarding | Onboarding | 0 | 0 |
| Illustrations | Illustrations | 0 | 0 |
| Animations | Animations | 0 | 0 |
| Mobile Apps | Mobile Apps | 19 | 19 |
| Unlisted/blank stored categories | See below | 0 | 0 |

## Kits (/kits)

| UI category | Stored ID | Published, stored tab/category | Homepage browse |
|---|---|---:|---:|
| All | — | 7 | 7 |
| Apps | Apps | 2 | 2 |
| Websites | Websites | 5 | 5 |
| Games | Games | 0 | 0 |
| Unlisted/blank stored categories | See below | 0 | 0 |

Kits subcategories (nested stored keys):

| Category | Subcategory | Published | Homepage browse |
|---|---|---:|---:|
| Apps | Mobile | 1 | 1 |
| Apps | Desktop | 1 | 1 |
| Apps | Unlisted / blank | 0 | 0 |
| Websites | Dashboards | 0 | 0 |
| Websites | Landing Pages | 3 | 3 |
| Websites | Portfolios | 0 | 0 |
| Websites | E-commerce | 2 | 2 |
| Websites | Auth Flows | 0 | 0 |
| Websites | Unlisted / blank | 0 | 0 |
| Games | Arcade | 0 | 0 |
| Games | Puzzle | 0 | 0 |
| Games | Interactive | 0 | 0 |
| Games | Unlisted / blank | 0 | 0 |

## Library (/?tab=library)

| UI category | Stored ID | Published, stored tab/category | Homepage browse |
|---|---|---:|---:|
| All | — | 3 | 3 |
| Ebooks | Ebooks | 1 | 1 |
| Courses | Courses | 0 | 0 |
| Cheat Sheets & Notes | Cheat Sheets | 2 | 2 |
| Unlisted/blank stored categories | See below | 0 | 0 |

Cheat Sheets & Notes combines productType cheatsheet/note or the legacy category Cheat Sheets in the browse view. The published column for that row is strict stored category Cheat Sheets only; parentheses or title strings do not classify a record.

## Icons (/icons)

Static source catalog count: 248 distinct entries across 18 configured categories; not included in the public product API. Counts match the icon category filter arithmetic in IconGallery.jsx. Browsing and copying are separate gates; copied SVG is sign-in-gated in source (no sign-in test performed).

| Category | App dataset entries |
|---|---:|
| Essentials | 29 |
| Arrows | 21 |
| User & Auth | 10 |
| Communication | 10 |
| Media | 22 |
| Interface | 28 |
| Files | 8 |
| Editing | 7 |
| Code | 15 |
| Finance | 16 |
| Weather | 6 |
| Nature | 6 |
| Travel | 5 |
| Devices | 9 |
| Shapes | 6 |
| Text | 10 |
| Sports & Food | 33 |
| Status & Spinners | 7 |

## Live guest navigation sample

- /library: 200; no public category controls observed. Main excerpt: MY LIBRARY My Library Your unlocked steacode products, source files, and developer resources. Loading your library….
- /icons: 200; browser sample not confirmed (Waiting for selector `[aria-label="Icon categories"]` failed).
- /templates: 200; active Templates; category controls: All, Pricing Tables, Hero Sections, Feature Grids, Testimonials, FAQ Blocks, Footers, Dashboards, Landing Pages, E-commerce, Portfolios, Onboarding, Illustrations, Animations, Mobile Apps.
- /?tab=library: 200; active Library; category controls: All, Ebooks, Courses, Cheat Sheets & Notes.
- /icons (independent repeat): 200; active Icons; category controls: All 248, Essentials 29, Arrows 21, User & Auth 10, Communication 10, Media 22, Interface 28, Files 8, Editing 7, Code 15, Finance 16, Weather 6, Nature 6, Travel 5, Devices 9, Shapes 6, Text 10, Sports & Food 33, Status & Spinners 7.

App routes configured in inspected source: /components, /templates, /kits, /icons and /library. /layouts redirects to /templates; Library public browse has a query route (/?tab=library) while /library enters the account-library/purchases view. These are different views. This is a sample, not a certification of every category or product card.

## Operational recommendations

- Separate public “Browse Library” from account “My Library” in navigation before promoting the catalog publicly. The existing top-level Library links to the account view in inspected source.
- Keep the true-zero category labels descriptive but avoid indexing or ad-driving users to empty filters. Start browsing campaigns with categories that have inventory and independently verified product functionality/licensing.
- Keep the mutable public category count independent of static SVG inventory and do not add them together as a product total.
