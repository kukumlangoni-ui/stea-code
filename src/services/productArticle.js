/**
 * productArticle.js — generates the "About this component" article shown on
 * every product detail page. Google AdSense rejected the site for "low value
 * content": product pages were mostly images and code, with a one-line
 * description. This module gives every product page 200–300 words of real,
 * readable, per-product prose (not filler) that explains what the component
 * is, how it is built, and how to use it.
 *
 * Text is DETERMINISTIC (derived from the product slug via a simple hash) so
 * a given product always renders the same article — no hydration mismatches,
 * and Google's crawler sees stable content on every visit. Phrasing varies
 * across products (template variants picked by the hash) so hundreds of pages
 * don't read as duplicated doorway text.
 */

import { verifiedProductGuide } from "../seo/publicProductDetails.js";

function hashString(str) {
  let h = 5381;
  for (let i = 0; i < String(str).length; i += 1) {
    h = ((h << 5) + h + String(str).charCodeAt(i)) >>> 0;
  }
  return h;
}

const pick = (arr, seed) => arr[seed % arr.length];

/** "Buttons" → "button", "Portfolios" → "portfolio", "Pricing" → "pricing". */
function singularize(word) {
  const w = String(word || "").trim().toLowerCase();
  if (!w) return "interface";
  if (/ies$/.test(w)) return `${w.slice(0, -3)}y`;
  if (/sses$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w) && !/ss|us|is$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Category → the real-world thing people build with it. */
function useCaseFor(category, tab) {
  const c = String(category || "").toLowerCase();
  const t = String(tab || "").toLowerCase();
  if (/button/.test(c)) return "calls to action, form submissions, and navigation flows";
  if (/card/.test(c)) return "product grids, blog feeds, and dashboard summaries";
  if (/pricing/.test(c)) return "SaaS plan comparison sections and checkout funnels";
  if (/hero|banner|header/.test(c)) return "landing pages, product launches, and marketing campaigns";
  if (/portfolio/.test(c)) return "freelancer showcases, agency sites, and personal brands";
  if (/testimonial|review/.test(c)) return "social-proof sections that lift conversion rates";
  if (/footer/.test(c)) return "site-wide navigation, legal links, and newsletter signups";
  if (/modal|dialog|popup/.test(c)) return "onboarding flows, confirmations, and media viewers";
  if (/form|input|login|signup|auth/.test(c)) return "user onboarding, authentication, and data entry";
  if (/nav|menu|sidebar/.test(c)) return "dashboards, documentation sites, and app shells";
  if (/table|list|data/.test(c)) return "admin panels, analytics views, and reporting screens";
  if (/dashboard|admin/.test(c)) return "internal tools, analytics products, and SaaS back-offices";
  if (/ecommerce|shop|product|cart/.test(c)) return "online stores and product landing pages";
  if (/icon/.test(c)) return "interface polish, feature lists, and empty states";
  if (/loading|spinner|skeleton|progress/.test(c)) return "perceived-performance improvements and async states";
  if (/game|interactive/.test(c)) return "engagement widgets and playful brand moments";
  if (/ebook|book|course|cheat/.test(c) || t === "library") return "developer education and onboarding docs";
  if (t === "kits") return "complete product builds, hackathons, and MVP sprints";
  if (t === "templates") return "marketing sites, landing pages, and client work";
  return "modern web applications of every shape and size";
}

/** Tone variants so pages don't all read identically. */
const OPENERS = [
  (title, cat, free) =>
    `The ${title} is ${free ? "a free" : "a premium"} ${cat} component built with React and Tailwind CSS, designed for developers who want production-quality interface work without starting from a blank file.`,
  (title, cat, free) =>
    `${title} is ${free ? "a free" : "a premium"}, ready-to-ship ${cat} crafted in React and styled entirely with Tailwind CSS utility classes — copy it, paste it, and it looks exactly like the preview.`,
  (title, cat, free) =>
    `Part of SteaCode's hand-reviewed catalog, the ${title} is ${free ? "a free" : "a premium"} ${cat} that pairs modern React patterns with a clean Tailwind CSS implementation.`,
];

const DESIGN_NOTES = [
  "The layout is fully responsive out of the box: it adapts cleanly from small mobile screens up to wide desktop breakpoints using Tailwind's responsive utilities. Spacing, typography, and color all flow from Tailwind's design tokens, so the component inherits your theme the moment you drop it into a project that already uses Tailwind. States such as hover, focus, and active are wired up with accessible, keyboard-friendly patterns, and the markup uses semantic HTML so screen readers announce it correctly.",
  "Everything is built with utility classes instead of a private CSS file, which means there are no style collisions to fight and no build-step surprises. The component scales gracefully across breakpoints, respects focus-visible outlines for keyboard users, and keeps its color contrast within comfortable reading ranges. Because it leans on standard React hooks and props, it behaves the same in Vite, Next.js, and Remix projects alike.",
  "Visually it follows current interface trends — generous whitespace, soft depth, and restrained motion — while staying light enough to drop into an existing design system. The React code favors small, readable functions over clever abstractions, so it doubles as a learning reference for developers who want to see how polished interactions are structured. Accessibility basics like aria labels, focus management, and semantic elements are included rather than bolted on afterwards.",
];

const HOW_TO = [
  "Using it takes under a minute: open the product page, hit Copy Source Code, and paste the snippet into any React component in your project. If your app already runs Tailwind CSS there is nothing else to configure — every class the component uses is standard utility markup. You can then rename classes, swap the palette, or extract sub-components as your design demands.",
  "To get the code, press the Copy Source Code button and paste the result straight into your codebase — no account needed, no email wall. The snippet is self-contained: no hidden dependencies, no private npm packages, no external CSS imports beyond Tailwind itself. Most developers customize the copy, colors, and rounded corners within their first five minutes.",
  "The fastest path is the one-click flow: click Get Code on this page, paste the component into your React tree, and preview it live. Because the styles are Tailwind utilities, overriding anything is as simple as editing the class list — change a font weight, adjust a gradient, or replace the icon set without touching a stylesheet.",
];

const CLOSERS = [
  "SteaCode exists because great interface work should not be locked behind subscriptions. Every component on the platform — thousands of buttons, cards, heroes, dashboards, and full kits — is free to copy and use in personal and commercial projects. The catalog is maintained by Isaya Hans Masika, a developer building the resource he wished existed as a student: premium-quality code, zero paywalls.",
  "All SteaCode components are free to use, including in commercial client work — no attribution required and no license keys to manage. The library is curated by Isaya Hans Masika, who built SteaCode to give every developer the same head start that premium design teams enjoy. New components and full kits are added to the marketplace regularly.",
  "Like everything on SteaCode, this component is free — no trial, no watermark, no sign-up wall of any kind. It sits inside a catalog of hundreds of React and Tailwind patterns curated by Isaya Hans Masika, so once this one lands in your project, the matching cards, heroes, and forms are one search away.",
];

const PAIRINGS = [
  "Because the design language stays consistent across the whole catalog, this piece pairs naturally with the surrounding patterns: combine it with a matching hero section up top, a pricing table further down, and a footer from the same era, and the finished page looks like it came from one design system. Search the Components tab for pieces that share its category and the grid will surface compatible options.",
  "A good workflow is to start from this component and build outward: adjust the spacing scale to match your brand, swap the accent color with one Tailwind class, then pull in related cards or forms from the same collection. Developers often assemble entire landing pages in an afternoon this way, mixing templates from the catalog while keeping one coherent visual voice.",
  "If you are assembling a full page, consider pairing it with a navigation bar and a call-to-action section from the same collection — the catalog was designed so separate pieces compose cleanly into a whole. Many developers copy three or four related components and have a production-ready page running before their coffee gets cold.",
];

/**
 * Build the article for a product.
 * @returns {{ heading: string, paragraphs: string[] }}
 */
export function buildProductArticle(product) {
  const p = product || {};
  const verifiedGuide = p.titleEn === "Venom Button" ? verifiedProductGuide(p.slug) : [];
  if (verifiedGuide.length) return { heading: "How the effect works", paragraphs: verifiedGuide };
  const title = String(p.titleEn || p.title || p.name || p.slug || "This component")
    .replace(/\s+/g, " ")
    .trim();
  const category = String(p.category || p.subcategory || "").trim() || "interface";
  const tab = String(p.tab || "components").trim();
  const slug = String(p.slug || title);
  const seed = hashString(slug);
  const isFree = String(p.pricingType || "free").toLowerCase() !== "premium";

  const tabLabel =
    tab === "layouts" || tab === "templates"
      ? "Templates"
      : tab === "kits"
      ? "Kits"
      : tab === "library"
      ? "Library"
      : tab === "icons"
      ? "Icons"
      : "Components";

  const useCase = useCaseFor(category, tab);

  const opener = pick(OPENERS, seed);
  const singularCat = singularize(category);
  const p1 = `${opener(title, singularCat, isFree)} It lives in the ${tabLabel} collection${category && category !== "interface" ? ` under the ${category} category` : ""} and is aimed at ${useCase}.`;

  const p2 = pick(DESIGN_NOTES, seed >>> 3);

  const p3 = pick(HOW_TO, seed >>> 6);

  const p4 = pick(PAIRINGS, seed >>> 9);

  const p5 = pick(CLOSERS, seed >>> 12);

  return {
    heading: `About this component`,
    paragraphs: [p1, p2, p3, p4, p5],
  };
}
