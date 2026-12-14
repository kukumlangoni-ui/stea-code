# STEACODE engineering audit · 15 December 2026

**Release blocked.** This is the first recovery checkpoint. Local verification covers a subset of production behavior. No deployment, remote data changes, payment, email delivery or indexing submission was attempted.

The owner selected a free catalog with paid checkout disabled. Preserve historical purchases, licenses and accounting records. Use negative checkout tests in place of buying a premium item. Keep authenticated reading and package downloads where already required.

## Baseline

- Fetched kukumlangoni-ui/stea-code. Local main and origin/main both pointed at faecb12 (0 ahead, 0 behind). Earlier changes include 6bbc4e0, 0a6b00e and ccbb16a. Local backup branches were left alone. The existing public/sitemap.xml edit is excluded.
- The Git archive of src contains 112,590 JSX, 22,518 JS and 44,023 CSS newline characters. That gives 135,108 and 179,131, respectively. The working checkout also contains ignored scripts. Tracked repository-wide totals at intake were 136,862 and 180,961.
- React, Vite, Tailwind, Express and Stripe are present. The Worker package has dev, typecheck and deploy scripts. Its D1 adapter supersedes the Firestore REST description in the Worker README. Firebase still handles legacy identities and Express data.
- Reviewed earlier homepage, Firestore and Worker reports against the current entry points. The root deployment guide's partial rules instruction was removed. Never deploy the local rules file.
- The only tracked Actions workflow runs checks. No production deploy step found. External Pages/Workers Git integration and production revisions remain unknown. Keep changes on codex/steacode-audit pending confirmation and release approval.

## Decisions

D1 is the configured catalog authority. Publishing, homepage visibility and deletion are distinct. A direct link can show a published item deliberately excluded from the homepage. An admin save must be durable before it reports success. The public API reports zero price independently of historical pricing metadata.

Read [architecture](ARCHITECTURE_MAP.md), [inventory](FEATURE_INVENTORY.md), [issues](BUG_TRACKER.md), [security](SECURITY_AUDIT.md), [performance](PERFORMANCE_REPORT.md), [legacy](LEGACY_CODE_INVENTORY.md), [tests](TEST_MATRIX.md), [release gates](PRODUCTION_READINESS.md) and [progress](PROGRESS.md).
