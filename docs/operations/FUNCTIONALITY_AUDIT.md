# Functionality audit
Last reviewed: 2026-12-16.

| Finding | Evidence | Disposition |
|---|---|---|
| Old root canonical/title | Pre-fix raw HTML used STEA Africa and had no semantic body. | #20 added the homepage canonical, H1 and seven anchors; #21 applied the requested exact title/description. |
| Existing Components/Templates entry pages | Both responded 200 but served empty, wrong-brand initial HTML. | Fix these real routes before creating more category URLs. |
| Older Google redirects and soft 404s | All 33 reported redirects and eight historical soft 404s returned live 200; synthetic missing product was 404. | Keep working pages; don't delete based on stale reports. |
| Ten inconclusive initial responses | Targeted rerun: all ten HTTP 200; nine full product documents. Heart Like ended in the head because its emoji crossed a UTF-16 cutoff. | Unicode correction in #23; confirm exact Cloudflare deployment. |
| Gradient duplicate-title report | Current raw and hydrated pages had exactly one title across all four tools. | No speculative title rewrite; monitor fresh Bing report. |
| Copy and mobile | Clean Sign Up, File Upload Dropzone, Liquid Glow exact desktop guest previews and Copy passed with POSTs blocked; these three plus Newsletter fit 390px. | Newsletter actual Copy timed out; Bento Designer Portfolio has no source. Embedded mobile interaction and licensing not signed off. |
| Demo scroll jump and blank sponsored placeholders | Catalog demo focus pulled the page past the hero during earlier cold-load QA; sponsored placeholder was visible in browser diagnostics. | Track separately from the approved hero; confirm scope before changing behavior. |

Do not treat mobile viewport metadata or an HTTP response as usability verification. Never run analytics-incrementing or account-mutating tests on live without separate scope.
