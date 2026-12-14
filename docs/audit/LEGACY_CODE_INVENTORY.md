# Retention and cleanup proposal

- Keep src/admin-v2. App.jsx imports it for two route roots. Preserve V2 override and V3 default, the commerce panel and staff workflow.
- Preserve src/admin, src/sites/admin, src/ceo, attendance, classroom, exams, marketplace and subscription managers. Legacy SPA aliases redirect, while Express still registers NECTA, orders and user handlers. Establish host ownership, build inputs, imports, scheduled jobs and data consumers before proposing deletion.
- Keep Firebase. Staff fallback, Express Firestore, legacy services and messaging references remain. The Worker firestore.ts name describes a compatibility adapter backed by D1.
- Keep dormant checkout modules and purchase records pending accounting review. Active checkout is disabled. Audit existing external links and old clients independently.
- Keep steaclassroom until package consumers, Capacitor workflows, lockfile and hosting build configuration are verified. No major modules removed. Fixes in Attendance restore missing imports only.
- Require a dependency graph, named owner, staging parity and a reversible commit per retirement. Do not infer production use or disuse from a directory name.
