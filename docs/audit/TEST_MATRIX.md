# Verification matrix

| Command or scenario | Baseline | Checkpoint |
|---|---|---|
| npm run lint | 73 errors, 111 warnings | 69 errors, 111 warnings. React compiler, render purity and escaping issues remain. |
| node_modules/.bin/tsc --noEmit | 61 errors | 7 errors. Capacitor CLI, multer declarations and Worker code under DOM types. |
| npm --prefix workers/stea-api run typecheck | Passed | Passed |
| npm run build | Passed | Passed with warnings including CommonJS import.meta. Forced offline sitemap fallback preserved 389 URLs. Live generation unverified. |
| node --test tests/steaCode*.js | Five failing files | Five failing files. Missing functions/server.cjs and SteaCodePaymentReturnPage.jsx, plus old markup, route, pricing and publication assumptions. Triage individually. |
| node --test tests/audit.worker.test.mjs | Absent | Three suites passed with esbuild, node:sqlite, D1 shim, simulated cache, staff session and mail transport. |
| npm run test:engagement:offline | No comparable baseline | 40 passed. Seven engagement/cache checks and 33 Chrome route samples. |

Worker coverage includes authenticated owner API create, duplicate rejection, category, search, free file payload, edit, unpublish, republish, soft delete, guest download denial, retired checkout, challenge replay, attempt limits and session restoration. No provider traffic is required.

Chrome exercised guest discovery, likes, modal state and reload. Desktop samples cover home tabs, both product forms, blog, store, readers, legal and contact routes, guest admin guards and unknown paths. Tablet and phone samples cover home, detail, store and login. Text presence, uncaught page errors, iframe attributes and document overflow are smoke checks. They do not validate every control, content correctness, HTTP response or accessibility.

Pending end-to-end work includes real registration and delivery, role matrix, browser publishing, preview interaction, copy/clipboard, actual free downloads, media upload, reader progress, historical access after device changes, analytics attribution, phone menus, keyboard navigation and full error-state handling. New purchases, subscriptions and mobile payment are out of scope under the free-only decision.

## Release-validation results

Build with preserved sitemap, npm run typecheck and lint pass. 0 errors and 111 warnings. node --test tests/steaCode*.js tests/audit.worker.test.mjs passed 10 runner entries. tests/tools.browser.mjs exercised 12 page/viewport combinations, including CSS changes and valid and invalid JSON. Run node --test workers/stea-api/integration.test.mjs after installing both lockfiles. It exercises local workerd D1, simulated mail, staff login, R2 byte round-trip, publish/search, view and unpublish. No remote delivery, signed provider downloads or full interactive Studio workflow verified.

| Legacy suite | Disposition |
|---|---|
| homepageVisibility | Unused missing generated server import removed. Keep visibility truth table plus SQL coverage. |
| publishingFlow | Publish intent now flows through isPublishing and nextHomepageVisible. Retain both state assertions. |
| regression | Updated stale host, dual-fetch, toolbar, insert, filtering, preview and audit contracts. |
| v1 | Retired hero buttons replaced by search. Real defects in tools and prompt mapping repaired. |
| moneyFlow | Paid initiation and payment return retired. Prior assertions retained in Git at 1ec0138. Test disabled initiation, signed transactional fulfillment, ownership and purchases. No real payments. |

## Post-release validation

Node 26 passed 12 runner entries including workerd and SQLite backup recovery, nine isolated engagement API assertions and 40 offline browser assertions. Build and both type checks passed. Lint returned zero errors and 111 warnings. The independent tools release passed scoped lint, Worker types, build, PR CI, 12 preview and 12 live browser checks. Main-based whole-project lint and root typing still have 73 and 59 errors respectively in the local release checkout. Do not infer those broad fixes shipped. See docs/operations/DEPLOYMENT_LOG.md for scope.
