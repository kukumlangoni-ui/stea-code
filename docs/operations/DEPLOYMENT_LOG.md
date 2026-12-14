# Deployment log

## 15 December 2026 · observed baseline

- Production Pages deployment d1ccb766-fe27-42a4-8c0e-5562f33980f5, main faecb12. Homepage HTTP 200. Existing deployment only.
- Recovery preview 89fbcc8b-71fe-462e-a73b-65323c766650, 1ec0138. Catalog responded with HTML. This is incomplete staging.
- No Worker release, cloud migration or storage changes. Local tests and migration gates are in docs/audit. Do not infer a Worker SHA from a Pages deployment.
- Rollback reference for frontend validation is the observed production Pages deployment. Preserve the existing Worker and database until independently approved.
