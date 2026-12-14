# Progress · 15 December 2026

1. Fetched origin, verified faecb12 parity, isolated codex/steacode-audit and preserved the pre-existing sitemap change.
2. Mapped frontend routes, Worker dispatch, Express handlers, migrations and legacy dependencies. Recorded the owner's free-only policy.
3. Repaired publication, cache, identity, frame isolation, storage and checkout issues. Added local SQL and browser regressions. Replaced the production-writing CI job.
4. Build, Worker typing and local fixtures passed. Root typing, lint and legacy tests remain red. See TEST_MATRIX.md. No release approved.
5. Next verify the actual hosting pipeline and stage migration 016, authentication, Studio publishing and R2 delivery with isolated accounts. Continue remaining checks from the issue register. Use Git history for the checkpoint SHA.

## Release validation · 15 December

The owner's controlled release policy supersedes the blanket hold for routine verified changes. High-risk changes still require approval. GitHub issue search and remote review found no pending Dot work at intake. See docs/operations.

Kept multer declarations for Express and the Capacitor CLI for its typed mobile config. Removed the unsupported bundledWebRuntime flag. Replaced the provisional CLI 7 with 8.7.1 for Node 22+ and patched tar. Updated the lockfile within existing ranges for multer, cross-spawn, websocket-driver and its extensions. npm ci dry run passed. Advisory counts fell from 2 critical, 46 high and 28 moderate to 0 critical, 44 high and 28 moderate. Remaining direct families include Firebase, Cheerio, Jimp, Sharp, Puppeteer, React Router and Vite. Review dependency paths before further upgrades. No automatic major-version audit fix.

Root tsc now checks the web and Express project. npm run typecheck also checks the Worker with its own Cloudflare globals. Fixed React dependencies, unstable component definitions, render-time side effects, preview string escapes and cached identity initialization. No rule disabled.

## First independent production release

PR 2 merged at f02ae8c after CI and preview verification. Live tools verified in Chrome. The deployment log records the artifact and limits. Recovery-only validation now includes a disposable SQLite snapshot rehearsal, network-isolated CI and stable pointer interaction. Dot's SEO-only branch is separate. No migration or production Worker change.
