# Security checkpoint

Block release until P0 staging checks pass. Review the issue register for file paths and evidence. No customer records or production credentials were used in the fixtures.

- OTP requires 011 and 016. A mailbox can request five sends per ten minutes with a 30-second cooldown. Five attempts are permitted on the latest challenge. Existing storefront sessions will require sign-in. Confirm recovery and session expiry across devices. Verify Access audience binding, staff session storage, logout revocation, disabled users and broader IP throttling.
- Worker admin routes use staff sessions or verified Firebase identities. Unknown roles fail closed. Test editor, approver, owner, revoked and anonymous behavior per operation, particularly revisions, uploads, deletes, notifications and owner-only reports.
- Opaque frames still run scripts. Review external requests, message listeners, author assets that depend on storage, CSP, media MIME validation, alternate R2 hosts and CORS allowlists. Public package denial alone does not prove all objects private.
- Verify historical signed webhook retries and amount/currency matching with local fixtures before exposing Express. Keep paid entry points off. Check existing provider-side links separately.
- Dependency advisory audit, full history secret scan, SQL validation review, rate limits and logging redaction remain open. The local Firestore rules cover analytics only. Never deploy them.
