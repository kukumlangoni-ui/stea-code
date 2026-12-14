# Issue register

Paths under routes/ refer to workers/stea-api/src/routes. Run tests/audit.worker.test.mjs with node --test. Never reproduce against production.

| ID | Reproduction and affected files | Expected and observed evidence | Correction and verification |
|---|---|---|---|
| P0-01 | Exercise the local identity tests against index.ts, routes/auth.ts, auth.ts, otp.ts and session.ts | Verified identity required. Legacy login minted sessions from an address alone. OTP could be logged, reused concurrently and guessed without attempt bounds. | Retire route, require verified claims, rotate session hash domain, cap attempts and sends, consume atomically. SQLite tests passed. Migration 016 and staging delivery required. |
| P0-02 | Run the duplicate creation fixture against routes/admin.ts and firestore.ts. Inspect server.ts create. | New ID required. Both create paths could update existing data. | Insert-only writes and 409. Worker test passed. Express needs emulator validation. |
| P0-03 | Check draft fixture across routes/catalog.ts, content.ts, download.ts and entitlements.ts | Only published rows should resolve. Several direct reads checked existence alone. | Require published, undeleted records. Draft and soft-delete tests passed. Verify cached URLs and R2 separately. |
| P0-04 | Inspect src/components/stea-code/{LivePreview,SteaCodeProductLivePreview,BookProductPreview} and pages/stea-code readers and samples | Scripted author frames should have opaque origins. Sandbox granted scripts and same origin together. | Allow scripts only, bind reader and purchase events to the frame, move resizing inside. DOM smoke passed. Authored book interactions pending. |
| P0-05 | Review historical order and webhook handlers in server.ts | No new charges. Only verified historical events should write. Express could create payment intents and parse unsigned events. | Retire checkout before proxy. Require signature, match order and transact deduplication. Worker retirement tested. Express Stripe fixture pending. |
| P1-01 | Warm homepage then create, edit and withdraw using routes/admin.ts, staff.ts, revisions.ts and firestore.ts | Cache must follow mutations. Create and approval paths missed version updates. | Centralize generation change. SQLite warmed-cache lifecycle passed. Staff approval UI pending. |
| P1-02 | Run offline browser stale-card case in SteaCodeHomeV2 and steaCodeCommerce.js | Refresh should remove stale products. Map union retained old IDs. Seed document could outrank authored preview in SteaCodeProductLivePreview. | Replace page one, bound cache age, prioritize authored content. Chrome withdrawal passed. Verify pagination under slow networks. |
| P1-03 | Inspect server.ts Firestore failure branches | Save must persist. Memory fallbacks reported success and seed rows hid outages. | Return storage errors, invalidate cache on writes and soft delete. Built, emulator pending. |
| P1-04 | Compare schema.sql with migrations 004, 006, 007, 010 and routes/catalog.ts | Fresh schema should support tab filtering. Missing tab, duplicates and ordering assumptions. | Added baseline tab. Selected local migration subset passed. Reconcile existing installations independently. |
| P1-05 | Compare historical priced fixture in catalog.ts, chatbot.ts and functions/products/[slug].js | Owner requires zero price. Responses and offers could retain old prices. | Normalize public output without rewriting stored values. Worker passed. Validate rendered structured data on staging. |
| P1-06 | Inspect routes/media.ts with package fixture | Packages require login. Generic media read did not exclude packages. | Block package directory and sandbox media. Negative test passed. Test other object classes and purge policy. |
| P1-07 | Run npm run lint, root tsc and legacy suites | Expected green. See matrix for failures and missing files. | Repair assertions against current routes, separate Worker type environment, reconcile type dependencies. Open. |
| P2-01 | Compare .github/workflows/engagement-check.yml with routes/engagement.ts | Tests should leave metrics untouched. Previous job added production views. Anonymous counts are repeatable. | Replaced live job with local tests. CI run pending. Add server deduplication and traffic controls. |
| P2-02 | Inspect build sizes and headers in public/_headers | Large home chunk and no explicit private route indexing headers. | Added noindex headers. Verify Pages behavior and profile lazy loading. Open. |
| P3-01 | Inspect root package and deployment docs | Classroom name persists and old guide recommended partial rules. | Removed unsafe deploy step. Defer rename pending consumer inventory. |

## Validation follow-up

- P1-07 local gates now pass. See TEST_MATRIX for disposition. Warnings and package advisories remain.
- P1-08 open /tools and each generator URL in App.jsx. Redirect and missing routes prevented tool use. Restored lazy routing and corrected links in SteaCodeToolsPage. Local Chrome exercised all four paths at three widths.
- P1-09 compare Studio's optional prompt with the public detail and server.ts. The public copy action and Express mapping were missing. Restored string mapping and conditional copy with existing clipboard fallback. Browser clipboard confirmation still needed.
- P1-10 load the SPA after an expired session. useCloudflareAuth previously trusted saved identity while checking. Start signed out with loading and require a fresh session response. Worker returns no user after expiry. Verify customer messaging during staged rollout.
