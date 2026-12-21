// Preview-only, narrowly allowlisted read-only access to published Text demos.
// Deliberately independent from arbitrary user input and the UI's future catalog.
const PREVIEW_HOST = /^[a-z0-9-]+\.steacode\.pages\.dev$/;
const PUBLIC_PRODUCTS = "https://steacode.com/api/stea-code/products/";
export const TEXT_PREVIEW_IDS = Object.freeze([
  "marker-sweep", "elastic-typography", "rolling-numbers", "letter-fold",
  "animated-underline", "typewriter-cursor", "blurtext-word-reveal-headline",
  "countup-animated-number", "decryptedtext-long-sentence-scramble",
  "depthtext-3d-extruded-wordmark", "echotext-motion-echo-trails",
  "fuzzytext-404-not-found", "glitchtext-rgb-split", "particletext-scatter-reform",
  "scrollvelocity-edge-to-edge-marquee", "shuffle-letter-scramble-reveal",
  "split-flap-text-airport-board-wordmark", "splittext-character-stagger-reveal",
  "techtext-interactive-vector-wordmark", "truefocus-focus-frame-reveal",
  "warptext-glass-refraction-headline",
]);
const IDS = new Set(TEXT_PREVIEW_IDS);
const KINDS = ["preview", "preview-card"];
export const TEXT_PREVIEW_ROUTES = Object.freeze(TEXT_PREVIEW_IDS.flatMap(id =>
  KINDS.map(kind => "/api/stea-code/products/" + id + "/" + kind)));
const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "X-Content-Type-Options": "nosniff",
};
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...headers } });
const unavailable = () => json({ error: "Preview unavailable" }, 503);
const notFound = () => json({ error: "Preview not found" }, 404);
const object = x => x !== null && typeof x === "object" && !Array.isArray(x);
const MAX_RESPONSE_BYTES = 1_000_000;
async function readJSON(binding, url) {
  // Construct a new credential-free request. Never forward caller cookies,
  // Authorization, origin, query params, path fragments, or redirects.
  const response = await binding.fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    redirect: "manual",
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok || !/^application\/json\b/i.test(response.headers.get("Content-Type") || "")) return null;
  const declaredLength = Number(response.headers.get("Content-Length") || 0);
  if (declaredLength > MAX_RESPONSE_BYTES) return null;
  // Bound the actual body as well, even if Content-Length is absent or false.
  const reader = response.body?.getReader();
  if (!reader) return null;
  let size = 0;
  const decoder = new TextDecoder();
  let serialized = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) { await reader.cancel(); return null; }
    serialized += decoder.decode(value, { stream: true });
  }
  serialized += decoder.decode();
  const data = JSON.parse(serialized);
  return object(data) ? data : null;
}
const publicText = (product, id) => object(product) &&
  product.id === id && product.slug === id && product.status === "published" &&
  product.pricingType === "free" && product.category === "Text" &&
  product.tab === "components" && product.homepageVisible === true && !product.deleted_at;

function safePreview(data, id, kind) {
  if (!object(data) || !object(data.preview)) return null;
  if (kind === "preview-card" && data.id !== id) return null;
  if (data.id != null && data.id !== id) return null;
  const p = data.preview;
  if (p.productId != null && p.productId !== id) return null;
  if (!["full-html", "html-css-js"].includes(p.runtime) || p.enabled !== true || p.externalUrl || p.baseUrl) return null;
  const safe = { runtime: p.runtime, enabled: true };
  for (const field of ["width", "height"]) {
    if (!Number.isInteger(p[field]) || p[field] < 1 || p[field] > 5000) return null;
    safe[field] = p[field];
  }
  for (const name of ["fullDocument", "html", "css", "javascript", "jsx", "tsx"]) {
    if (p[name] == null) continue;
    if (typeof p[name] !== "string") return null;
    safe[name] = p[name];
  }
  if (!(safe.fullDocument?.trim() || safe.html?.trim())) return null;
  if (p.runtime === "full-html" && !safe.fullDocument?.trim()) return null;
  for (const field of ["viewportMode", "scaleMode"]) {
    if (p[field] == null || p[field] === "") continue;
    if (typeof p[field] !== "string" || !/^[a-z-]{1,30}$/.test(p[field])) return null;
    safe[field] = p[field];
  }
  for (const field of ["sanitized", "static"]) {
    if (p[field] == null) continue;
    if (typeof p[field] !== "boolean") return null;
    safe[field] = p[field];
  }
  // Never propagate private author IDs, keys, raw metadata, extra response
  // properties, headers or upstream error messages.
  return { id, preview: safe };
}

export async function serveTextPreview({ request, env, next }, kind) {
  const url = new URL(request.url);
  if (!PREVIEW_HOST.test(url.hostname)) return next();
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, { Allow: "GET" });
  const match = /^\/api\/stea-code\/products\/([a-z0-9-]+)\/(preview|preview-card)$/.exec(url.pathname);
  if (!match || match[2] !== kind || !KINDS.includes(kind) || !IDS.has(match[1])) return notFound();
  const id = match[1];
  if (!env.PUBLIC_CATALOG_API || typeof env.PUBLIC_CATALOG_API.fetch !== "function") return unavailable();
  try {
    const binding = env.PUBLIC_CATALOG_API;
    const productURL = PUBLIC_PRODUCTS + id;
    // Enforce publication/free/category/identity before requesting the source,
    // independently of the existing public preview endpoint's permissions.
    const metadata = await readJSON(binding, productURL);
    if (!metadata) return unavailable();
    if (!publicText(metadata.product, id)) return notFound();
    const data = await readJSON(binding, productURL + "/" + kind);
    const output = safePreview(data, id, kind);
    if (!output) return unavailable();
    return json(output);
  } catch {
    return unavailable();
  }
}
