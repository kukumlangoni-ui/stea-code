# Deployment log

## 15 December 2026 · observed baseline

- Production Pages deployment d1ccb766-fe27-42a4-8c0e-5562f33980f5, main faecb12. Homepage HTTP 200. Existing deployment only.
- Recovery preview 89fbcc8b-71fe-462e-a73b-65323c766650, 1ec0138. Catalog responded with HTML. This is incomplete staging.
- No Worker release, cloud migration or storage changes. Local tests and migration gates are in docs/audit. Do not infer a Worker SHA from a Pages deployment.
- Rollback reference for frontend validation is the observed production Pages deployment. Preserve the existing Worker and database until independently approved.

## 15 December 2026 · free tools LIVE

- GitHub PR 2 head 58c41fd, successful Actions run 49416265347, Pages preview https://366d312d.steacode.pages.dev/tools. Initial preview 404 cleared after publishing.
- Main f02ae8c56e16c2d9f598ccb6c2afc0b3c28d3438 matched the preview tree. Production deployment 5120f0f1-e5ca-48f1-b688-f589727b72f9 and https://steacode.com/tools both served assets/index-BvQBruzx.js.
- Chrome passed 12/12 on preview and live. Initial external request blocking caused Firebase webConfig fetch errors. A synthetic config allowed analytics initialization while preventing telemetry. Provider delivery is unverified.
- Scope includes offline CI and tool navigation only. No database, Worker, storage or payment rollout. Prior frontend restore point d1ccb766-fe27-42a4-8c0e-5562f33980f5. Prefer reverting just the affected routes if a regression is confirmed. Keep CI isolated.

## 15 December 2026 · product discovery LIVE

- PR 3 merged as 38d0982cdf5c08686cbb3da0ad9bf00c0b0a4f9c. Preview 38f93273 served correct product HTML. Production f159aa77-d0e7-4bbf-8088-b5447ff759e0 returned HTTP 503 for a published product. The same-domain API request did not deliver metadata. PR 10 restored the validated product handler at 0174d90bfffc44f19bfff27785455bd7b5b3c125, deployment 1aa6955a-9aa3-4788-a58b-95a5733676fc. Chrome confirmed modal recovery.
- With founder approval, attached production-only PUBLIC_PRODUCT_API to stea-api on Cloudflare Standard. No subscription change. The Pages preview has no service, D1, R2, KV or configured environment variables. It reads anonymous public product metadata only. Preview Firebase is unconfigured and interactive product loading falls back to the rendered summary. Avoid all authenticated writes on previews.
- PR 11 head b1ca02a97f3450a7b8953892909835adb64e1b73 at https://9fa45ea9.steacode.pages.dev/products/spotify-currently-playing-card. An initial transient 503 was followed by successful hosted checks. Merged as ad7aa6545438f54213f186674a1c182442b80dfe. Cloudflare 44aa33fa-42aa-4c1c-a8f8-a8c1a668ef59. Verified https://steacode.com/products/spotify-currently-playing-card with browser and crawler GETs, a single canonical, matching product schema and text, indexability and interactive modal. Missing slug returned 404. Discovery files returned 200. Tools passed 12 checks. Browser telemetry blocked. Dependency outage, draft and redirect cases tested locally.
- Worker version 1f1964b9-4267-415f-b704-a22f08852402 at 100 percent. No version tag or source commit in version metadata. Direct workers.dev disabled. No Worker deploy or migration. Keep 0174d90 as frontend recovery point. Verify product HTTP response and rendered modal after every Pages release.
