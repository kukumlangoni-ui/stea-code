/**
 * Chatbot search API — natural-language product retrieval for the "Stea"
 * assistant.
 *
 *   GET /api/stea-code/chat/search?q=<free text>&limit=6
 *   GET /api/stea-code/chat/trending   → 3 dynamic suggested prompts
 *
 * Why a dedicated route instead of reusing /catalog?q= :
 *   - /catalog search is a single LIKE over the raw query. People type full
 *     sentences ("i need a pricing section for a saas"), which a LIKE cannot
 *     match, so the assistant would look blind.
 *   - Here the query is tokenized, stopwords dropped, domain synonyms mapped
 *     ("navbar" → Navigation, "popup" → Overlays), and every token is scored
 *     against title / category / subcategory / tags / description with
 *     different weights. Popularity (likes, views) breaks ties.
 *   - Payload stays tiny: at most `limit` (≤12) slim card objects, no preview
 *     markup, no source blobs, so the chat stays fast and never touches the
 *     initial page load.
 *
 * The client never blocks on this: it is fetched lazily when the user sends a
 * message (or opens the chat for trending prompts), with a local fallback.
 */

import { Env } from "../firestore";

const PRODUCTS_TABLE = "products";

/** Slim columns — searchable text + card fields only. */
const SEARCH_COLUMNS = [
  "id",
  "slug",
  "titleEn",
  "titleZh",
  "shortDescriptionEn",
  "shortDescriptionZh",
  "category",
  "subcategory",
  "tab",
  "productType",
  "pricingType",
  "tags",
  "frameworks",
  "views",
  "likes",
  "featured",
  "posterImageUrl",
  "createdAt",
];

interface SlimProduct {
  id: string;
  slug: string;
  titleEn: string;
  titleZh: string;
  descriptionEn: string;
  descriptionZh: string;
  category: string;
  subcategory: string;
  tab: string;
  productType: string;
  pricingType: string;
  tags: string[];
  frameworks: string[];
  views: number;
  likes: number;
  featured: boolean;
  posterImageUrl: string;
  createdAt: string;
}

/* ------------------------------ text utils ------------------------------ */

const STOPWORDS = new Set([
  "i", "im", "i'm", "me", "my", "we", "you", "your", "it", "its",
  "a", "an", "the", "some", "any", "this", "that", "these", "those",
  "need", "needs", "want", "wants", "would", "like", "looking", "look",
  "show", "showing", "find", "search", "get", "give", "see", "browse",
  "for", "with", "without", "of", "to", "in", "on", "at", "from", "by",
  "and", "or", "but", "please", "pls", "can", "could", "do", "does", "is",
  "are", "was", "be", "have", "has", "about", "similar", "something",
  "anything", "best", "good", "great", "nice", "cool", "new", "more",
  "using", "use", "used", "make", "made", "build", "building", "create",
  "example", "examples", "demo", "demos", "template", "templates", "component",
  "components", "section", "sections", "page", "pages", "ui", "design",
  "website", "site", "app", "application", "project", "projects",
  "help", "help me", "hey", "hi", "hello", "there", "now", "today",
  // Chinese particles / verbs
  "我", "要", "想", "需要", "找", "帮", "帮我", "看看", "一下", "一个",
  "给", "的", "了", "有", "有吗", "吗", "呢", "个", "什么", "怎么", "哪里",
  "有没有", "请", "可以", "能", "和", "跟", "或者", "上", "里", "中",
]);

/** Domain synonyms: natural-language concept → words actually used in data. */
const SYNONYMS: Record<string, string[]> = {
  navbar: ["navigation"], nav: ["navigation"], navs: ["navigation"],
  menu: ["navigation"], header: ["navigation", "hero"],
  modal: ["overlays", "modal"], dialog: ["overlays", "modal"],
  popup: ["overlays", "modal"], lightbox: ["overlays"], drawer: ["overlays"],
  sheet: ["overlays", "drawer"], tooltip: ["overlays", "tooltip"],
  pricing: ["pricing tables", "pricing"], plans: ["pricing tables", "pricing"],
  tiers: ["pricing tables"], subscription: ["pricing tables"],
  hero: ["hero sections", "hero"], banner: ["hero sections", "hero"],
  jumbotron: ["hero sections"], headline: ["hero sections"],
  landing: ["landing pages", "landing"], "landing-page": ["landing pages"],
  dashboard: ["dashboards", "dashboard"], admin: ["dashboards"],
  analytics: ["dashboards"],
  login: ["forms", "login"], signup: ["forms", "signup"],
  "sign-up": ["forms", "signup"], subscribe: ["forms", "newsletter"],
  newsletter: ["forms", "newsletter"],
  cta: ["buttons", "button"], button: ["buttons", "button"],
  btns: ["buttons"], btn: ["buttons"],
  card: ["cards", "card"], tile: ["cards"], tiles: ["cards"],
  loader: ["feedback", "loader"], spinner: ["feedback", "spinner"],
  skeleton: ["feedback", "skeleton"], toast: ["feedback", "toast"],
  notification: ["feedback", "toast"], alert: ["feedback"],
  particles: ["backgrounds", "particles"], gradient: ["backgrounds", "gradient"],
  waves: ["backgrounds", "wave"], mesh: ["backgrounds"],
  typography: ["text", "typography"], heading: ["text"],
  input: ["inputs", "input"], field: ["inputs", "input"],
  select: ["inputs", "select"], checkbox: ["inputs", "checkbox"],
  toggle: ["toggle switches", "toggle"], switch: ["toggle switches", "switch"],
  footer: ["footers", "footer"], faq: ["faq blocks", "faq"],
  accordion: ["faq blocks", "accordion"],
  testimonial: ["testimonials", "testimonial"],
  reviews: ["testimonials", "review"],
  portfolio: ["portfolios", "portfolio"],
  ecommerce: ["e-commerce", "ecommerce"], shop: ["e-commerce", "shop"],
  store: ["e-commerce", "store"], cart: ["e-commerce", "cart"],
  checkout: ["e-commerce", "checkout"],
  game: ["games", "game"], games: ["games", "game"],
  arcade: ["games", "arcade"], puzzle: ["games", "puzzle"],
  ebook: ["ebooks", "ebook"], book: ["ebooks", "ebook"],
  pdf: ["ebooks", "pdf"], guide: ["ebooks", "guide", "learn"],
  course: ["courses", "course"], tutorial: ["courses", "tutorial"],
  cheatsheet: ["cheat sheets"], "cheat-sheet": ["cheat sheets"],
  notes: ["cheat sheets", "notes"],
  icon: ["icons", "icon"], icons: ["icons", "icon"], svg: ["icons", "svg"],
  saas: ["landing pages", "pricing tables", "dashboard"],
  startup: ["landing pages"],
  onboarding: ["onboarding"], illustration: ["illustrations"],
  animations: ["animations"], animation: ["animations"],
  mobile: ["mobile apps"], parallax: ["backgrounds"],
  accessibility: ["accessibility"], a11y: ["accessibility"],
  glass: ["glassmorphism"], glassmorphism: ["glassmorphism"],
  dark: ["dark"], light: ["light"],
};

function normalizeText(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[_/|]+/g, " ")
    .replace(/[^\p{L}\p{N}\s+#.-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseStringList(value: any): string[] {
  if (value === null || value === undefined) return [];
  let v: any = value;
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (!trimmed || trimmed === "null") return [];
    if (trimmed.startsWith("[") || trimmed.startsWith('"')) {
      try { v = JSON.parse(trimmed); } catch { v = trimmed; }
    } else {
      v = trimmed.split("\n");
    }
  }
  const list = Array.isArray(v) ? v : [v];
  return list
    .flatMap((s) => String(s).split("\n"))
    .map((s) => s.trim())
    .filter(Boolean);
}

function tokenize(q: string): string[] {
  const base = normalizeText(q).split(" ").filter(Boolean);
  const tokens: string[] = [];
  for (const raw of base) {
    if (STOPWORDS.has(raw)) continue;
    // keep 1-char CJK tokens (they carry meaning), drop 1-char latin noise
    if (raw.length < 2 && !/[\u4e00-\u9fff]/.test(raw)) continue;
    tokens.push(raw);
    if (raw.endsWith("s") && raw.length > 3) tokens.push(raw.slice(0, -1));
    const syn = SYNONYMS[raw];
    if (syn) tokens.push(...syn);
  }
  return [...new Set(tokens)];
}

/* ------------------------------ scoring -------------------------------- */

interface Scored {
  product: SlimProduct;
  score: number;
}

function scoreProduct(p: SlimProduct, tokens: string[], phrase: string): number {
  const title = normalizeText(`${p.titleEn} ${p.titleZh}`);
  const category = normalizeText(`${p.category} ${p.subcategory}`);
  const tags = normalizeText(p.tags.join(" "));
  const desc = normalizeText(`${p.descriptionEn} ${p.descriptionZh}`);
  const tab = normalizeText(`${p.tab} ${p.productType}`);
  const frameworks = normalizeText(p.frameworks.join(" "));

  let score = 0;

  // Whole-phrase match is the strongest signal.
  if (phrase.length >= 4) {
    if (title.includes(phrase)) score += 22;
    if (category.includes(phrase)) score += 16;
    if (tags.includes(phrase)) score += 14;
    if (desc.includes(phrase)) score += 8;
  }

  for (const token of tokens) {
    const w = Math.min(1, token.length / 5); // long tokens are more specific
    if (title.includes(token)) score += 9 * w + 3;
    if (category.includes(token)) score += 7 * w + 2;
    if (tags.includes(token)) score += 6 * w + 2;
    if (tab.includes(token)) score += 4 * w + 1;
    if (frameworks.includes(token)) score += 3 * w;
    if (desc.includes(token)) score += 2 * w;
  }

  if (score <= 0) return 0;

  // Popularity tiebreak — logarithmic so a 900-like hero doesn't bury an
  // exact-tag match on a newer product.
  score += Math.log1p(p.likes) * 1.1;
  score += Math.log1p(p.views) * 0.55;
  if (p.featured) score += 1.5;

  // Freshness nudge (12 months half-life-ish, capped).
  const created = Date.parse(p.createdAt || "");
  if (Number.isFinite(created)) {
    const ageDays = (Date.now() - created) / 86_400_000;
    if (ageDays < 120) score += (120 - ageDays) / 120;
  }

  return score;
}

/* ------------------------------ data access ---------------------------- */

function rowToSlim(row: any): SlimProduct {
  return {
    id: String(row.id || ""),
    slug: String(row.slug || row.id || ""),
    titleEn: String(row.titleEn || ""),
    titleZh: String(row.titleZh || ""),
    descriptionEn: String(row.shortDescriptionEn || ""),
    descriptionZh: String(row.shortDescriptionZh || ""),
    category: String(row.category || ""),
    subcategory: String(row.subcategory || ""),
    tab: String(row.tab || ""),
    productType: String(row.productType || ""),
    pricingType: String(row.pricingType || "free"),
    tags: parseStringList(row.tags),
    frameworks: parseStringList(row.frameworks),
    views: Number(row.views) || 0,
    likes: Number(row.likes) || 0,
    featured: row.featured === 1 || row.featured === true,
    posterImageUrl: String(row.posterImageUrl || ""),
    createdAt: String(row.createdAt || ""),
  };
}

async function loadPublishedProducts(env: Env): Promise<SlimProduct[]> {
  const columns = [...new Set(SEARCH_COLUMNS)].join(", ");
  const result = await env.DB.prepare(
    `SELECT ${columns}
       FROM ${PRODUCTS_TABLE}
      WHERE status = 'published' AND deleted_at IS NULL
      ORDER BY likes DESC, views DESC
      LIMIT 600`
  ).all();
  return (result.results || []).map(rowToSlim);
}

function cardPayload(p: SlimProduct, locale: string) {
  const title = (locale === "zhCN" && p.titleZh) || p.titleEn || p.titleZh || "Untitled";
  const description = (locale === "zhCN" && p.descriptionZh) || p.descriptionEn || "";
  return {
    id: p.id,
    slug: p.slug,
    title,
    description: description.slice(0, 110),
    category: p.category || p.subcategory || "",
    tab: p.tab,
    pricingType: p.pricingType,
    likes: p.likes,
    views: p.views,
    thumb: p.posterImageUrl || "",
  };
}

function json(data: any, status = 200, cache = "public, max-age=30, s-maxage=120") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cache,
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/* ------------------------------ handlers ------------------------------- */

export async function handleChatSearch(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 200);
  const locale = url.searchParams.get("locale") === "zhCN" ? "zhCN" : "en";
  const limit = Math.min(12, Math.max(1, Number(url.searchParams.get("limit")) || 6));

  if (!q) {
    return json({ ok: true, query: "", products: [], total: 0 });
  }

  try {
    const products = await loadPublishedProducts(env);
    const tokens = tokenize(q);
    const phrase = normalizeText(q);

    const scored: Scored[] = [];
    for (const p of products) {
      const s = scoreProduct(p, tokens, phrase);
      if (s > 0) scored.push({ product: p, score: s });
    }
    scored.sort((a, b) => b.score - a.score);

    // Weak matches are noise — better to let the assistant suggest a tab.
    const top = scored[0]?.score || 0;
    const cutoff = Math.max(5, top * 0.45);
    const hits = scored.filter((s) => s.score >= cutoff).slice(0, limit);

    return json({
      ok: true,
      query: q,
      tokens,
      total: hits.length,
      products: hits.map((h) => ({ ...cardPayload(h.product, locale), score: Math.round(h.score) })),
    });
  } catch (error: any) {
    return json({ ok: false, error: String(error?.message || error), products: [] }, 500, "no-store");
  }
}

/**
 * Three suggested prompts derived from what is actually popular right now:
 * the top product overall, plus its category and a sibling from another tab —
 * so the prompts show breadth, not three copies of the same thing.
 */
export async function handleChatTrending(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const locale = url.searchParams.get("locale") === "zhCN" ? "zhCN" : "en";

  try {
    const products = await loadPublishedProducts(env);
    if (!products.length) return json({ ok: true, prompts: [] });

    const byPopularity = [...products].sort(
      (a, b) => (b.likes * 3 + b.views) - (a.likes * 3 + a.views)
    );
    const top = byPopularity[0];
    const topCat = top.category || "";
    const sibling = byPopularity.find(
      (p) => p.tab !== top.tab || (p.category && p.category !== topCat)
    ) || byPopularity[1] || top;

    const titleOf = (p: SlimProduct) =>
      (locale === "zhCN" && p.titleZh) || p.titleEn || "Untitled";

    const tabLabel = (tab: string) =>
      ({ components: "Components", layouts: "Templates", kits: "Kits", library: "Library", icons: "Icons", blog: "Blog" } as Record<string, string>)[tab] || tab;

    const prompts = [
      {
        label: locale === "zhCN"
          ? `关于「${titleOf(top)}」`
          : `Tell me about ${titleOf(top)}`,
        query: titleOf(top),
        slug: top.slug,
      },
      {
        label: locale === "zhCN"
          ? `更多 ${topCat || tabLabel(top.tab)}`
          : `More ${topCat || tabLabel(top.tab)}`,
        query: `show me ${(topCat || tabLabel(top.tab)).toLowerCase()}`,
        tab: top.tab,
        category: topCat || undefined,
      },
      {
        label: locale === "zhCN"
          ? `浏览 ${tabLabel(sibling.tab)}`
          : `Browse ${tabLabel(sibling.tab)}`,
        query: `open ${sibling.tab}`,
        tab: sibling.tab,
      },
    ];

    return json({ ok: true, prompts, generatedFrom: top.slug }, 200, "public, max-age=120, s-maxage=600");
  } catch (error: any) {
    return json({ ok: false, error: String(error?.message || error), prompts: [] }, 500, "no-store");
  }
}
