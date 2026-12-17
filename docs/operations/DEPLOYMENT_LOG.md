# Deployment log
Last reviewed: 2026-12-17. Main merges and Cloudflare rollouts are verified independently.

| PR | Production commitment | Evidence |
|---|---|---|
| [#17](https://github.com/kukumlangoni-ui/stea-code/pull/17) | `0e40999` approved V4 homepage hero. | Live desktop/mobile, original scenes, catalog search. |
| [#18](https://github.com/kukumlangoni-ui/stea-code/pull/18) | `8323ac8` truthful product structured data. | Published Venom page remains 200 with canonical, H1 and no unsupported offer. |
| [#19](https://github.com/kukumlangoni-ui/stea-code/pull/19) | `3d73c6e` tool examples. | Twelve hosted browser cases; four live pages checked. |
| [#20](https://github.com/kukumlangoni-ui/stea-code/pull/20) | `dacd3e6` homepage canonical and initial content. | Live exact root with semantic content and seven anchors. |
| [#21](https://github.com/kukumlangoni-ui/stea-code/pull/21) | `662253b` exact homepage title and description. | Hosted noindex preview and live root metadata verified. |
| [#22](https://github.com/kukumlangoni-ui/stea-code/pull/22) | `15a3ae7` blog hub SEO. | Hosted raw+hydrated and live initial HTML, canonical, one title/H1; no article URLs added to XML. |
| [#23](https://github.com/kukumlangoni-ui/stea-code/pull/23) | `a7fe62c` complete Unicode product HTML. | Hosted preview passed; [Cloudflare production](https://dash.cloudflare.com/?to=/6055d433dd3690fe74f80e19ad5dff13/pages/view/steacode/a5bac7d4-a96a-4321-9a46-8098b08d56dd) verified complete product HTML. |
| [#24](https://github.com/kukumlangoni-ui/stea-code/pull/24) | `ab7a5a9` initial Operations handbook. | Verified eight files on remote main. No app behavior changed. |
| [#26](https://github.com/kukumlangoni-ui/stea-code/pull/26) | `c36fcd1` crawlable Components and Templates hubs. | Hosted noindex preview; existing filters verified; [Cloudflare production](https://dash.cloudflare.com/?to=/6055d433dd3690fe74f80e19ad5dff13/pages/view/steacode/855d8586-6d67-4acf-8307-24111ecf6f74) routes independently verified. |
| [#27](https://github.com/kukumlangoni-ui/stea-code/pull/27) | `b831aec` Hero Sections and Pricing Tables first template category release. | Exact noindex preview and CI passed. [Cloudflare production](https://dash.cloudflare.com/?to=/6055d433dd3690fe74f80e19ad5dff13/pages/view/steacode/4956a181-e077-44d9-9f17-5dcb58514837) passed both direct first-render, raw/hydrated canonical, link and filter tests. |
| [#34](https://github.com/kukumlangoni-ui/stea-code/pull/34) | `8f9724c` shared catalog filter restore. | [Production deployment](https://dash.cloudflare.com/?to=/6055d433dd3690fe74f80e19ad5dff13/pages/view/steacode/cf78b50d-7d9a-4c88-a39a-36d9a0d0bb17); ten Kits subfilters, reload, history, public Library and Icons verified. |
| [#35](https://github.com/kukumlangoni-ui/stea-code/pull/35) | `c2fe91a` verified Portfolio design examples. | [Production deployment](https://dash.cloudflare.com/?to=/6055d433dd3690fe74f80e19ad5dff13/pages/view/steacode/fa8f2d9b-30b1-4343-9216-feb293b78a8b); laptop and mobile verified exact first filter, metadata, guide and product links. |
| [#39](https://github.com/kukumlangoni-ui/stea-code/pull/39) | `6998b8d` library hero, responsive cards, GitHub and icon discovery. | [Preview](https://df49da30.steacode.pages.dev/) at `c2219b6` passed noindex, all four scenes, controls, pause, touch, missing image, reduced motion and blocked catalog checks. Pages production `ec86eed3` served the new [homepage](https://steacode.com/). |
| [#40](https://github.com/kukumlangoni-ui/stea-code/pull/40) | `3fc5820` free-access wording and footer. | [Preview](https://85b496c4.steacode.pages.dev/) passed CI and browser checks. Live WebKit confirmed both repository links, usage wording, one H1 and the canonical on Pages production `a1b93262`. |

## Library release verification · 2026-12-17

Live WebKit checks covered the [desktop](library-desktop.png) and [mobile](library-mobile.png) header, rotating images, six discovery tabs, Mail icon search and tools. In the regular browser, Enter returned Venom Button and multiple portfolio templates. Some automated requests encountered Cloudflare challenges. Repeat in Safari and Firefox and check the signed-in header separately.

Chrome lab samples used an empty browser cache, 10 Mbps download and 80 ms added latency. Each row compares one original production run to the matching noindex release preview. Edge conditions varied. Post-release Chrome automation received challenges, so these are preliminary comparisons only.

| Viewport | First image before → preview | LCP before → preview | CLS |
| --- | --- | --- | --- |
| 1440 × 960, 1× | 5.992 → 2.636 s | 5.336 → 3.384 s | 0 |
| 390 × 844, 2× | 3.744 → 0.612 s | 3.744 → 1.588 s | 0 |
| 820 × 1100, 2× | 8.048 → 0.624 s | 8.048 → 1.732 s | 0 |

The first desktop request previously began at 4.886 s when React mounted. The HTML now includes responsive image hints and the three designs. Chrome fetched each once. WebKit could also fetch the fallback before React assigned the display size. In a local reproduction, setting sizes first reduced the front image to one transfer on both desktop and mobile. Combined WebP file sizes were 120,396 bytes for the original 960px candidates, 68,422 for desktop 480px and 39,486 for mobile and tablet 640px. Desktop LCP remains above target. Recheck with real visitor data before drawing field conclusions.
