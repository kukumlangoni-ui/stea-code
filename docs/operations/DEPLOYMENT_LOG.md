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
