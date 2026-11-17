/* ======================================================================
 * Chatbot product search — client side.
 *
 * Talks to the Worker's /api/stea-code/chat/* routes (built for the
 * assistant: tokenized + synonym-aware ranking over title / category /
 * tags / description). Nothing here runs on page load: the first request
 * only happens when the user opens the chat or sends a message.
 *
 * If the API is slow or unreachable, we fall back to scoring the public
 * catalog locally (same weights, reduced synonym table) so the assistant
 * keeps answering instead of dying.
 * =================================================================== */

const API_BASE = "";

import { getSteaCodeCatalog, getSteaCodeEngagementMap } from "./steaCodeCommerce.js";

const SEARCH_TIMEOUT_MS = 4500;
const TRENDING_TIMEOUT_MS = 4500;

const searchCache = new Map(); // key → { at, data }
const SEARCH_TTL = 60_000; // 1 min in-memory

const TRENDING_KEY = "stea-code:chatbot-trending-v1";
const TRENDING_TTL = 10 * 60_000; // 10 min in sessionStorage

function fetchJson(url, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  return fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => clearTimeout(timer));
}

/* ------------------------------ synonyms ------------------------------ */
/* Small mirror of the Worker's table — only what pays for itself locally. */

const SYNONYMS = {
  navbar: ["navigation"], nav: ["navigation"], menu: ["navigation"],
  modal: ["overlays"], dialog: ["overlays"], popup: ["overlays"],
  drawer: ["overlays"], tooltip: ["overlays"],
  pricing: ["pricing tables"], plans: ["pricing tables"],
  hero: ["hero sections"], banner: ["hero sections"],
  landing: ["landing pages"], dashboard: ["dashboards"],
  login: ["forms"], signup: ["forms"], subscribe: ["forms"],
  cta: ["buttons"], button: ["buttons"], card: ["cards"], cards: ["cards"],
  loader: ["feedback"], spinner: ["feedback"], toast: ["feedback"],
  background: ["backgrounds"], gradient: ["backgrounds"], particles: ["backgrounds"],
  input: ["inputs"], toggle: ["toggle switches"], switch: ["toggle switches"],
  footer: ["footers"], faq: ["faq blocks"], testimonial: ["testimonials"],
  portfolio: ["portfolios"], ecommerce: ["e-commerce"], shop: ["e-commerce"],
  game: ["games"], games: ["games"], ebook: ["ebooks"], book: ["ebooks"],
  course: ["courses"], cheatsheet: ["cheat sheets"], icon: ["icons"], svg: ["icons"],
  saas: ["landing pages", "pricing tables"],
};

const STOP = new Set([
  "i", "me", "my", "we", "you", "your", "a", "an", "the", "some", "any",
  "this", "that", "need", "want", "would", "like", "looking", "look", "show",
  "find", "search", "get", "give", "see", "browse", "for", "with", "of",
  "to", "in", "on", "at", "from", "by", "and", "or", "please", "can",
  "could", "do", "is", "are", "be", "have", "about", "similar", "something",
  "best", "good", "new", "more", "using", "use", "make", "build", "create",
  "example", "examples", "template", "templates", "component", "components",
  "section", "sections", "page", "pages", "ui", "website", "site", "app",
  "我", "要", "想", "需要", "找", "帮", "帮我", "看看", "一下", "一个",
  "的", "了", "有", "吗", "呢", "个", "什么", "怎么", "哪里", "请", "可以",
]);

function tokenize(q) {
  const base = String(q || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s+#.-]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const out = [];
  for (const raw of base) {
    if (STOP.has(raw)) continue;
    if (raw.length < 2 && !/[\u4e00-\u9fff]/.test(raw)) continue;
    out.push(raw);
    if (raw.endsWith("s") && raw.length > 3) out.push(raw.slice(0, -1));
    if (SYNONYMS[raw]) out.push(...SYNONYMS[raw]);
  }
  return [...new Set(out)];
}

function scoreProduct(p, tokens) {
  const title = String(p.title || p.titleEn || "").toLowerCase();
  const category = `${p.category || ""} ${p.subcategory || ""}`.toLowerCase();
  const tags = Array.isArray(p.tags) ? p.tags.join(" ").toLowerCase() : "";
  const desc = String(p.description || p.shortDescriptionEn || p.shortDescription || "").toLowerCase();
  const tab = `${p.tab || ""} ${p.productType || ""}`.toLowerCase();

  let score = 0;
  for (const token of tokens) {
    const w = Math.min(1, token.length / 5);
    if (title.includes(token)) score += 9 * w + 3;
    if (category.includes(token)) score += 7 * w + 2;
    if (tags.includes(token)) score += 6 * w + 2;
    if (tab.includes(token)) score += 4 * w + 1;
    if (desc.includes(token)) score += 2 * w;
  }
  if (score <= 0) return 0;
  score += Math.log1p(Number(p.likes) || 0) * 1.1;
  score += Math.log1p(Number(p.views) || 0) * 0.55;
  if (p.featured) score += 1.5;
  return score;
}

/* --------------------------- local fallback --------------------------- */

let localCatalogPromise = null;

function loadLocalCatalog() {
  if (localCatalogPromise) return localCatalogPromise;
  localCatalogPromise = fetchJson(`${API_BASE}/api/stea-code/catalog?scope=homepage&limit=250`, 8000)
    .then((data) => (Array.isArray(data?.products) ? data.products : []))
    .catch(() => []);
  return localCatalogPromise;
}

async function searchLocally(query, locale, limit) {
  const products = await loadLocalCatalog();
  if (!products.length) return [];
  const tokens = tokenize(query);
  if (!tokens.length) return [];
  const scored = products
    .map((p) => ({ p, s: scoreProduct(p, tokens) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  const top = scored[0]?.s || 0;
  const cutoff = Math.max(5, top * 0.45);
  return scored
    .filter((x) => x.s >= cutoff)
    .slice(0, limit)
    .map(({ p }) => normalizeCard({
      ...p,
      title: (locale === "zhCN" && p.titleZh) || p.titleEn || "Untitled",
      description: String(p.shortDescriptionEn || "").slice(0, 110),
      thumbFull: p.posterImageUrl || "",
    }, locale));
}

/* --------------------------- card normalizing ------------------------- */

const MEDIA_PREFIX = "/api/stea-code/media/";

/**
 * Optimized thumbnail for chat cards.
 *
 * Posters in R2 are full-resolution screenshots (often 2000px+, ~300KB).
 * A chat card renders them at 48px, so we ask R2 for a resized WebP when
 * the media route can serve one (`?width`, `?format`, `?quality`). If the
 * zone doesn't have image transforms enabled the parameter is a harmless
 * no-op and the original is served — the component then keeps the plain
 * URL as an on-error fallback.
 *
 * Products that already expose a dedicated thumbnail field always win.
 */
export function chatThumbUrl(url, width = 176) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (!raw.startsWith(MEDIA_PREFIX)) return raw;
  if (/[?&](width|w)=/i.test(raw)) return raw;
  const sep = raw.includes("?") ? "&" : "?";
  return `${raw}${sep}width=${width}&format=webp&quality=72`;
}

/** Shape an API/local product into the slim card the chat renders. */
function normalizeCard(p, locale) {
  const full = String(
    p.thumbFull || p.posterImageUrl || p.thumbnailUrl || p.thumb || ""
  ).trim();
  const small = String(p.thumbSmall || p.thumbnailSmall || p.thumbnail || "").trim();

  return {
    id: p.id,
    slug: p.slug,
    title: p.title || (locale === "zhCN" && p.titleZh) || p.titleEn || "Untitled",
    description: p.description || String(p.shortDescriptionEn || "").slice(0, 110),
    category: p.category || p.subcategory || "",
    tab: p.tab || "",
    pricingType: p.pricingType || "free",
    likes: Number(p.likes) || 0,
    views: Number(p.views) || 0,
    thumb: small || chatThumbUrl(full),
    thumbFull: full,
  };
}

/* ------------------------- engagement reconcile ----------------------- */

/**
 * Patch a card's likes/views with the SAME numbers the homepage cards
 * display. The homepage renders from `getSteaCodeCatalog` payloads, which
 * index every product into the engagement registry — the chat/search
 * endpoint, by contrast, is a separate Worker route whose counters can be
 * stale or computed differently, which made chat result cards disagree with
 * the homepage for the same product.
 *
 * If a result isn't in the registry yet (e.g. the chat opened before the
 * homepage fetched a product, or it's not homepage-visible), one full
 * catalog fetch (`scope=all`) populates the registry; it hits the Worker's
 * own cache, so it's cheap and future searches reconcile instantly.
 */
async function reconcileEngagement(cards) {
  if (!Array.isArray(cards) || !cards.length) return cards;
  try {
    let map = getSteaCodeEngagementMap();
    const known = (c) => map.get(String(c.id || "").trim()) || map.get(String(c.slug || "").trim());
    if (cards.some((c) => !known(c))) {
      await getSteaCodeCatalog({});
      map = getSteaCodeEngagementMap();
    }
    if (!map.size) return cards;
    return cards.map((c) => {
      const hit = known(c);
      if (!hit) return c;
      return {
        ...c,
        views: hit.views || c.views,
        likes: hit.likes || c.likes,
      };
    });
  } catch {
    return cards; // never let counter reconciliation break an answer
  }
}

/* ------------------------------ public API ---------------------------- */

/**
 * Natural-language product search.
 * @param {string} query
 * @param {{locale?: string, limit?: number}} [opts]
 * @returns {Promise<Array<{id,slug,title,description,category,tab,likes,views,thumb}>>}
 */
export async function searchProducts(query, opts = {}) {
  const q = String(query || "").trim().slice(0, 200);
  if (!q) return [];
  const locale = opts.locale === "zhCN" ? "zhCN" : "en";
  const limit = Math.min(12, Math.max(1, opts.limit || 6));

  const key = `${locale}|${limit}|${q.toLowerCase()}`;
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.at < SEARCH_TTL) return reconcileEngagement(hit.data);

  const data = await fetchJson(
    `${API_BASE}/api/stea-code/chat/search?q=${encodeURIComponent(q)}&limit=${limit}&locale=${locale}`,
    SEARCH_TIMEOUT_MS
  );

  let products = Array.isArray(data?.products) ? data.products : null;
  if (!products) products = await searchLocally(q, locale, limit);
  else products = products.map((p) => normalizeCard(p, locale));

  products = await reconcileEngagement(products);

  // Cache even empty results to avoid hammering on repeated misses.
  if (searchCache.size > 60) searchCache.clear();
  searchCache.set(key, { at: Date.now(), data: products });
  return products;
}

const FALLBACK_PROMPTS = {
  en: [
    { label: "Show me hero sections", query: "hero section" },
    { label: "Pricing tables for SaaS", query: "pricing table saas" },
    { label: "Dark mode navbars", query: "dark navbar" },
  ],
  zhCN: [
    { label: "看看 Hero 区", query: "hero 区" },
    { label: "SaaS 定价表", query: "定价表 saas" },
    { label: "深色导航栏", query: "深色 导航" },
  ],
};

/**
 * Three prompts derived from what's popular right now. Cached in
 * sessionStorage so opening/closing the chat doesn't refetch.
 * @param {string} locale
 */
export async function getTrendingPrompts(locale = "en") {
  const loc = locale === "zhCN" ? "zhCN" : "en";

  try {
    const raw = sessionStorage.getItem(TRENDING_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.at && Date.now() - parsed.at < TRENDING_TTL && Array.isArray(parsed.prompts)) {
        return parsed.prompts;
      }
    }
  } catch { /* ignore */ }

  const data = await fetchJson(
    `${API_BASE}/api/stea-code/chat/trending?locale=${loc}`,
    TRENDING_TIMEOUT_MS
  );

  let prompts = Array.isArray(data?.prompts) && data.prompts.length
    ? data.prompts
    : FALLBACK_PROMPTS[loc];

  prompts = prompts
    .filter((p) => p && p.label)
    .slice(0, 3)
    .map((p) => ({
      label: String(p.label),
      query: String(p.query || p.label),
      slug: p.slug || null,
      tab: p.tab || null,
      category: p.category || null,
    }));

  try {
    sessionStorage.setItem(TRENDING_KEY, JSON.stringify({ at: Date.now(), prompts }));
  } catch { /* ignore */ }

  return prompts;
}
