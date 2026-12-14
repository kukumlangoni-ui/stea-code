# Feature inventory

“Working” is limited to the named local observation. See the dispatch map for routes.

| Area | Classification | Evidence and limits |
|---|---|---|
| Home, component detail, templates, kits, library, icons | Active and working | Chrome mounted fixture pages. Card/modal sync and recovery passed. Worker SQL search/category tested separately. |
| Publishing | Partially implemented | Synthetic staff owner created, edited and withdrew products in the Worker. UI authoring, uploads and approval queues need staging. |
| Admin | Active and working for guest guards | Both admin roots redirected to staff login. The deployed build identity is unknown. |
| Studio | Legacy but still required for V2 | SteaCodeProductStudioPage selects V3 by default and V2 by override. SteaCodeCommercePanel remains a separate management surface. |
| Identity | Partially implemented | Local challenge and session restoration passed. Real delivery, staff password reset and revocation require staging. |
| Free store, book reader and previews | Partially implemented | Store routes mounted. Author documents, progress bridge, actual clipboard, PDF and ZIP delivery require interactive QA. |
| Paid checkout | Confirmed unused in active Worker dispatch | Owner retired checkout. Three POST routes return 410. Keep historical orders and receipts. |
| Blog, service, contact, legal, error pages | Active and working for route rendering | Fixtures exercise empty and missing items. Real article metadata and submissions unverified. |
| Analytics | Partially implemented | Views and likes sync in fixtures. Copy, download, search, active and returning user counts lack full reconciliation. |
| Chatbot | Requires further investigation | Chat search/trending use D1 and a client engagement registry. Freshness and query quality need cross-page tests. |
| SEO | Partially implemented | Product Pages function, sitemap, robots and IndexNow hooks exist. Crawler output and redirects need staging. |
| Legacy test suite | Active but broken | Five files fail. See test matrix. |
| Classroom, Sites, CEO and old admin | Requires further investigation | No ownership or deletion decision inferred from directory names. |

## Administration

Both /admin/* and /code-admin/* mount StaffAuthGate and SteaCodeAdminApp. Product create and edit paths are products/new and products/:productId/edit. Segment dispatch covers dashboard, products, categories, orders, payments, users, entitlements, team, approvals, activity, resources, hosting, inspiration and legacy. Orders, payments, users, entitlements and team are owner UI segments. Staff middleware reloads role and status. Notifications, blog administration, analytics, settings and chatbot configuration require separate action and permission verification. No standalone profile or subscription manager was established from App.jsx.
