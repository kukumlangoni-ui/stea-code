# Release coordination · 15 December 2026

Production baseline faecb12 at https://steacode.com served by Cloudflare Pages project steacode. Main is the production branch. The legacy code.stea.africa domain maps to the same project. The separate stea-code project has no Git provider. The Worker is deployed separately by Wrangler in observed history. No Express deployment target verified.

The recovery parent 1ec0138 has preview https://89fbcc8b.steacode.pages.dev. Its catalog request returned HTML. No isolated Worker, D1, KV or R2 bindings verified for Pages previews. Do not exercise authenticated mutations on preview. Production D1 stea-code-db and R2 steacode remain untouched. No application KV binding is declared. No provider quota headroom, dashboard secret parity or separate staging mail route verified. Use ephemeral Miniflare bindings with intercepted outbound mail and IndexNow until isolation is confirmed.

Validation branch codex/release-validation restores developer tools, prompt copying, strict session initialization and validation checks. Dot should review tool navigation, keyboard access, clipboard feedback, mobile layout and preview isolation. Report the tested SHA and browser. No analytics writes for monitoring. Do not merge authentication changes before migration review.

## 15 December · tools release supersedes baseline

- LIVE https://steacode.com/tools at main f02ae8c56e16c2d9f598ccb6c2afc0b3c28d3438. Restored directory, gradient generator, box shadow generator and JSON formatter. Real assets and interactions passed at 1440, 768 and 390 px. API responses and Firebase analytics config simulated. No production counter writes.
- GITHUB https://github.com/kukumlangoni-ui/stea-code/pull/2 merged. CI now exercises local Worker fixtures. The release tree matches 58c41fd.
- STAGING https://366d312d.steacode.pages.dev/tools verified for the frontend only. Broader recovery preview https://e4e7b3e7.steacode.pages.dev at eb6fb3a. No isolated cloud data plane verified.
- BLOCKED OTP 016, free-only enforcement rollout and Studio backend changes remain separate. Require isolated D1 recovery, email delivery, permissions and signed-download verification before high-risk approval. Dependency upgrades, lint and type repairs remain on codex/release-validation.
- Dot please independently check direct URLs, back navigation, keyboard focus, copy feedback, small-screen touch controls and behavior with tracking protection. Record SHA, browser and viewport. The six SEO fixture checks on Dot's isolated e4f9d0b passed locally. Still verify actual Pages product responses through a working API before release. Keep the earlier recovery-based branch off main.

## 15 December · product indexing

LIVE ad7aa6545438f54213f186674a1c182442b80dfe supersedes the tools baseline. See DEPLOYMENT_LOG.md for the incident, recovery and hosted checks. Dot should verify multiple published slugs including legacy price records, an unknown URL, crawler parity, canonical URLs, sitemap discovery and the mobile modal. No manual indexing submissions made.

GITHUB eacae74023802297f4689d6bc2a31d9ce0adb64d reduces validation advisories to 37 high and 27 moderate. See docs/audit/DEPENDENCY_REVIEW.md. LOCAL registration, OTP reuse rejection, independent sessions, logout revocation, Studio poster/package upload, publish, search, preview, guest source response, signed download generation, unpublish and republish passed in isolated workerd. Provider delivery and signature acceptance remain unverified.

All offered resources stay free through 1,000 genuine registered users and afterward unless explicitly changed by the founder. No automatic activation or new payment requirement. Preserve historical payment records.
