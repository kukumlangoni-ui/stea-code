# Release decision · hold

1. Confirm Git integrations, preview isolation and currently deployed revisions. Verify the exact target hosts and any other STEA consumers. No push to main or production deployment without owner approval.
2. Restore green validation gates. Reconcile D1 schema, migration history and indexes on a disposable clone. Back up D1, R2 inventory and deployment manifests. Test restore. Verify meta, tab and counters. Apply 016 exactly once after 011 in staging before the new Worker. Never deploy local firestore.rules.
3. Stage Worker, Pages assets and product function with isolated bindings and email test delivery. Confirm staff sign-in, owner/approver/editor restrictions, challenge limits, returning-user sign-in and signed downloads. Confirm 410 on checkout, zero-price metadata, no live payment links and preserved history.
4. Run the test matrix and security follow-ups. Validate sitemap against published slugs, robots headers, canonical links, blog metadata and cache purge. Reconcile engagement counts without production writes. Obtain explicit release approval.
5. Only after approval, ship compatible session-expiry handling, apply reviewed additive migrations, verify schema and release the Worker, purge stale public metadata and monitor auth failures, 5xx, catalog totals, downloads, write conflicts and delivery. Release Express separately only if a live consumer is verified.

## Rollback

Stop rollout on unexpected writes, auth failures, private content exposure or missing catalog rows. Freeze affected writes. Restore known-safe immutable artifacts, retain additive columns and preserve new data. Keep unverified login and checkout blocked even during rollback. Never restore the insecure authentication path. If no safe previous Worker exists, isolate affected endpoints and roll forward a targeted fix. Invalidate affected caches, verify guest and owner checks and reconcile writes before reopening.

## OTP 016 change assessment

Routine isolated frontend releases may proceed after verification. Keep OTP rollout separate. Existing 011 tables gain a default-zero non-null integer attempts column and latest-code index. ALTER is single-use. D1 emulation preserved the complete synthetic existing user row, rejected a second ALTER, verified challenge login to the same ID and rejected expired sessions. Local tests use selected migrations and do not simulate production volume or actual mail delivery.

Before approval, inspect table columns, index, migration ledger, active session volume and recent backup timestamp. Export a protected snapshot and rehearse restoration on an isolated copy, compare row counts and integrity, record a D1 recovery bookmark. Budget index build time and notify users of one-time reauthentication. Verified-session hashes invalidate legacy logins. Ship frontend expiry handling first, then apply 016 once, confirm schema, deploy compatible Worker and test isolated verified sign-in. Never deploy Worker first. A failed release should keep the additive column, suspend login if necessary and restore only a compatible secure version. Database restoration requires explicit approval and reconciliation of intervening writes. Full backup rehearsal, real mailbox and provider verification are outstanding.

Local recovery rehearsal passed with Node 26 using node --test workers/stea-api/otp-recovery.test.mjs. The test backs up migrations 010 and 011 with a disabled account, session and pending verification row. It verifies snapshot integrity, restores to a separate file, compares all rows, reapplies 016 and compares migrated data including the zero default. This covers SQLite recovery only. Production D1 restore and ledger reconciliation still require a separate isolated provider rehearsal.
