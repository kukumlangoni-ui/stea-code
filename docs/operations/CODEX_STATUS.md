# Release coordination · 15 December 2026

Production baseline faecb12 at https://steacode.com served by Cloudflare Pages project steacode. Main is the production branch. The legacy code.stea.africa domain maps to the same project. The separate stea-code project has no Git provider. The Worker is deployed separately by Wrangler in observed history. No Express deployment target verified.

The recovery parent 1ec0138 has preview https://89fbcc8b.steacode.pages.dev. Its catalog request returned HTML. No isolated Worker, D1, KV or R2 bindings verified for Pages previews. Do not exercise authenticated mutations on preview. Production D1 stea-code-db and R2 steacode remain untouched. No application KV binding is declared. No provider quota headroom, dashboard secret parity or separate staging mail route verified. Use ephemeral Miniflare bindings with intercepted outbound mail and IndexNow until isolation is confirmed.

Validation branch codex/release-validation restores developer tools, prompt copying, strict session initialization and validation checks. Dot should review tool navigation, keyboard access, clipboard feedback, mobile layout and preview isolation. Report the tested SHA and browser. No analytics writes for monitoring. Do not merge authentication changes before migration review.
