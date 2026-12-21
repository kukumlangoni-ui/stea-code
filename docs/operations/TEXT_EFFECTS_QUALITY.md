# Text Effects quality — December 21, 2026

## Catalog corrections (live Product Studio)

Six existing free Text components were corrected in place: Marker Sweep,
Elastic Typography, Rolling Numbers, Letter Fold, Animated Underline, and
Typewriter Cursor. The existing 640 × 480 design canvas remains unchanged;
preview settings are 1600 × 1100. Full-bleed ivory replaces nested card chrome.
Visible fallback markup prevents blank scriptless cards; the editable standalone
source and Replay are retained. No product ID, category, pricing, routes,
authentication, database schema, API, or homepage scene changed.

All six public Copy Source Code buttons were tested after correction and
returned the exact verified HTML. A follow-up gives all six automatic repeat cycles
with a readable dwell and fade, pausing when offscreen/hidden, during editing,
and under reduced motion. Live grid sampling confirmed changing animation
states for all six; GET preview and free-content responses matched the exact
loop-enabled HTML for all six. The 15 previously lightened effects remain in
the same Text collection.

## Shared editor candidate

- Explicit allowlist of 21 product IDs and exact authored default literals.
- Detail-only text/number inputs, Replay, Reset; no controls on catalog cards.
- Safe script/markup escaping and fail-closed literal matching. Free source copy
  remains the original authored component, not the visitor's transient demo.
- Reduced-motion static text is available; blank scriptless Text cards receive
  readable fallback only when required. Preserve existing carousel/scene and
  non-Text preview behavior.
- Scope artboard background/shadow correction only to supported Text details.
- No new dependency or external service.

## Verification

Isolated actual React route tests with catalog and preview snapshots:
21/21 detail interactions, Replay, Reset, reduced-motion and uncaught runtime
error checks passed; 21/21 reduced-motion grid cards were readable, and 21/21
customized source animations produced distinct frames without JS errors or
horizontal document overflow. Mobile detail tests covered Elastic Typography
and Split Flap at 390 × 844. These are local fixture-backed checks, not hosted
production confirmation. The original six standalone previews also passed
640 × 480 and 390-pixel input/replay/width checks and no-JS fallback checks.

Run `node --test tests/text-effect-customization.test.mjs` for the exact-source
matcher, validation, escaping and scope regression suite. The shared application
lint has existing diagnostics unrelated to the change; compare changed-file
diagnostics to the baseline before release. Verify the actual hosted Cloudflare
preview against the published catalog and preserve the previous deployment.

## Hosted preview routing

The initial hosted PR preview used the existing public catalog bridge, but
its per-product preview endpoints returned SPA HTML instead of JSON. The
fixed isolated preview adds only the 42 exact GET paths for the 21 named
Text demos. Requests reuse the existing public catalog service binding;
each checks matching published, visible, free Text metadata before loading
preview source. No credentials, arbitrary destination, write methods or
redirects are forwarded. Responses are no-store/noindex. Production build
routes do not include these preview-only paths; non-preview hosts pass
through unchanged. No Worker, auth, D1, R2 or product API changes.
