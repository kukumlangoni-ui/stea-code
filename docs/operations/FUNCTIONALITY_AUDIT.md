# Functionality audit
Last reviewed: 2026-12-16.

| Finding | Evidence | Disposition |
|---|---|---|
| Old root canonical/title | Pre-fix raw HTML used STEA Africa and had no semantic body. | #20 added the homepage canonical, H1 and seven anchors; #21 applied the requested exact title/description. |
| Existing Components/Templates entry pages | Both responded 200 but served empty, wrong-brand initial HTML. | Fixed on production in PR #26; treat its initial observation as historical. |
| Older Google redirects and soft 404s | All 33 reported redirects and eight historical soft 404s returned live 200; synthetic missing product was 404. | Keep working pages; don't delete based on stale reports. |
| Ten inconclusive initial responses | Targeted rerun: all ten HTTP 200; nine full product documents. Heart Like ended in the head because its emoji crossed a UTF-16 cutoff. | PR #23 verified on Cloudflare production: complete HTML, canonical, valid emoji/schema. |
| Gradient duplicate-title report | Current raw and hydrated pages had exactly one title across all four tools. | No speculative title rewrite; monitor fresh Bing report. |
| Copy and mobile | Clean Sign Up, File Upload Dropzone, Liquid Glow exact desktop guest previews and Copy passed with POSTs blocked; these three plus Newsletter fit 390px. | The desktop Newsletter copy attempt timed out; later 390 px guest copy captured 2,972 HTML characters. Bento exposes no source. Embedded mobile interactions and licensing remain unverified. |
| Demo scroll jump and blank sponsored placeholders | Catalog demo focus pulled the page past the hero during earlier cold-load QA; sponsored placeholder was visible in browser diagnostics. | Track separately from the approved hero; confirm scope before changing behavior. |

Do not treat mobile viewport metadata or an HTTP response as usability verification. Never run analytics-incrementing or account-mutating tests on live without separate scope.

### Follow-up evidence

- In the live Components grid, the in-feed Sponsored placeholder had its generic label, no creative content, and took a 400 × 264 px tile at the sampled desktop viewport. Project source has no active in-feed creative mapped to that placeholder; active ad paths are separate.
- My Library footer sent both All Components and UI Kits to the root instead of their existing dedicated views. No problem was inferred for E-books & Notes from its correct distinct Store link.
- The public Blog, article and latest cards displayed future seed dates; the actual SVG recolor article was public with real content on Dec 16 but showed Jan 30, 2027. Neither public API response exposes `published_at`. Do not equate this with approved scheduled publication.
- Free-download rights are unverified for the pilot. Site Terms link to default Licensing, which currently discusses purchases. Lucide uses upstream ISC and applicable Feather MIT terms; do not call the icon catalog original or infer a STEACODE-owned asset license from free access.
