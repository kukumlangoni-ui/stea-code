# Release decision · hold

1. Confirm Git integrations, preview isolation and currently deployed revisions. Verify the exact target hosts and any other STEA consumers. No push to main or production deployment without owner approval.
2. Restore green validation gates. Reconcile D1 schema, migration history and indexes on a disposable clone. Back up D1, R2 inventory and deployment manifests. Test restore. Verify meta, tab and counters. Apply 016 exactly once after 011 in staging before the new Worker. Never deploy local firestore.rules.
3. Stage Worker, Pages assets and product function with isolated bindings and email test delivery. Confirm staff sign-in, owner/approver/editor restrictions, challenge limits, returning-user sign-in and signed downloads. Confirm 410 on checkout, zero-price metadata, no live payment links and preserved history.
4. Run the test matrix and security follow-ups. Validate sitemap against published slugs, robots headers, canonical links, blog metadata and cache purge. Reconcile engagement counts without production writes. Obtain explicit release approval.
5. Only after approval, apply reviewed additive migrations, release the Worker then frontend, purge stale public metadata and monitor auth failures, 5xx, catalog totals, downloads, write conflicts and delivery. Release Express separately only if a live consumer is verified.

## Rollback

Stop rollout on unexpected writes, auth failures, private content exposure or missing catalog rows. Freeze affected writes. Restore known-safe immutable artifacts, retain additive columns and preserve new data. Keep unverified login and checkout blocked even during rollback. Never restore the insecure authentication path. If no safe previous Worker exists, isolate affected endpoints and roll forward a targeted fix. Invalidate affected caches, verify guest and owner checks and reconcile writes before reopening.
