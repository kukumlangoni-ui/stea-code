const API_BASE = ""; // same-origin — Cloudflare Worker Route handles /api/*

/**
 * Build request headers for an authenticated call.
 *
 * Cloudflare Access owns the session cookie, so there is no token to attach —
 * same-origin GET/POST requests already carry `CF_Authorization`. The Worker
 * resolves the user from `Cf-Access-Authenticated-User-Email`.
 */
async function authHeaders() {
  return { "Content-Type": "application/json" };
}

async function parseResponse(response) {
  const contentType = (response.headers.get("content-type") || "").toLowerCase();

  if (!contentType.includes("application/json")) {
    const textSample = (await response.text().catch(() => "")).slice(0, 120);
    const error = new Error(
      `Invalid response content-type: "${contentType || "none"}" (HTTP ${response.status}). Expected application/json. Response snippet: ${textSample}`
    );
    error.code = "INVALID_RESPONSE_TYPE";
    error.status = response.status;
    throw error;
  }

  let data;
  try {
    data = await response.json();
  } catch (err) {
    const error = new Error(
      `Malformed JSON in response (HTTP ${response.status}): ${err?.message || "parse error"}`
    );
    error.code = "MALFORMED_JSON";
    error.status = response.status;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(data?.message || "Request failed.");
    error.code = data?.code || "REQUEST_FAILED";
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function prepareSteaCodeCheckout({
  productId,
  licenseType = "personal",
  preferredCurrency = "USD",
}) {
  const headers = await authHeaders();

  const response = await fetch(`${API_BASE}/api/stea-code/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      productId,
      licenseType,
      preferredCurrency,
    }),
  });

  return parseResponse(response);
}

export async function getSteaCodeOrder(orderId) {
  const headers = await authHeaders();

  const response = await fetch(
    `${API_BASE}/api/stea-code/orders/${encodeURIComponent(orderId)}`,
    { headers }
  );

  return parseResponse(response);
}

export async function getSteaCodePurchases() {
  const headers = await authHeaders();

  const response = await fetch(`${API_BASE}/api/stea-code/purchases`, {
    headers,
  });

  return parseResponse(response);
}

export async function getSteaCodeProductAccess(productId) {
  const headers = await authHeaders();

  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/access`,
    { headers }
  );

  return parseResponse(response);
}


export async function getSteaCodeProductContent(productId) {
  const headers = await authHeaders();

  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/content`,
    { headers }
  );

  return parseResponse(response);
}

/**
 * eBook 3D cover / sales page. PUBLIC — no auth needed, safe to render for
 * non-buyers on cards and in the product modal.
 */
export async function getSteaCodeEbookSalesPage(productId) {
  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/sales-page`
  );

  return parseResponse(response);
}

/**
 * eBook full chapters + optional PDF/ZIP URL.
 *
 * Auth + entitlement are enforced server-side. The call itself uses optional
 * auth because the Worker serves free books (`pricingType === "free"`) without
 * a token — throwing AUTH_REQUIRED here would wrongly gate a free product.
 * Paid books still come back 401/403 for signed-out or unentitled users.
 */
export async function getSteaCodeEbookContent(productId) {
  const headers = await authHeaders({ optional: true });

  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/book-content`,
    { headers }
  );

  return parseResponse(response);
}

export async function getSteaCodeProductStats(productIds = []) {
  const ids = [...new Set(productIds.map((id) => String(id || "").trim()).filter(Boolean))];
  if (!ids.length) return { stats: {} };

  const response = await fetch(
    `${API_BASE}/api/stea-code/product-stats?ids=${encodeURIComponent(ids.join(","))}`
  );

  return parseResponse(response);
}

export async function registerSteaCodeProductView(productId) {
  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/view`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }
  );

  return parseResponse(response);
}

export async function toggleSteaCodeProductLike(productId, action = "like") {
  const headers = await authHeaders();

  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/like`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ action }),
      // Let the like finish even if the user closes the modal tab / reloads
      // immediately after clicking. Without this the request is aborted on
      // navigation and the optimistic heart would be rolled back locally
      // while the click never reached D1.
      keepalive: true,
    }
  );

  return parseResponse(response);
}

// Short aliases used by the product detail page.
// viewProduct(key)  → POST /products/:key/view
// likeProduct(key, "like" | "unlike") → POST /products/:key/like
export const viewProduct = registerSteaCodeProductView;
export const likeProduct = toggleSteaCodeProductLike;

// ============================================================
// Copy counter (fire-and-forget)
// ============================================================

export function recordSteaCodeCopy(productId) {
  const cleanId = String(productId || "").trim();
  if (!cleanId) return;
  fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(cleanId)}/copy`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }
  ).catch(() => {
    /* fire-and-forget — never break UI */
  });
}

// ============================================================
// Favorites
// ============================================================

export async function toggleSteaCodeFavorite(productId) {
  const headers = await authHeaders();
  const cleanId = String(productId || "").trim();

  const response = await fetch(
    `${API_BASE}/api/stea-code/favorites/${encodeURIComponent(cleanId)}`,
    {
      method: "POST",
      headers,
    }
  );

  return parseResponse(response);
}

export async function getSteaCodeFavorites() {
  const headers = await authHeaders();

  const response = await fetch(`${API_BASE}/api/stea-code/favorites`, {
    headers,
  });

  return parseResponse(response);
}

async function downloadSteaCodeFile(productId, kind = "download") {
  const headers = await authHeaders();
  const endpoint = kind === "pdf" ? "code-pdf" : "download";
  const url = `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/${endpoint}`;

  const response = await fetch(url, { headers, redirect: "follow" });

  // The download endpoint returns a 302 redirect to a signed R2 URL.
  // fetch with redirect:"follow" follows it and returns the file blob.
  // If the server returns a JSON error instead, parse and throw.
  const contentType = response.headers.get("content-type") || "";
  if (!response.ok || contentType.includes("application/json")) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data?.error || data?.message || "Download failed. Please try again.");
    error.code = data?.code || "DOWNLOAD_FAILED";
    error.status = response.status;
    throw error;
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename =
    match?.[1] ||
    `stea-code-${String(productId || "product")}.${kind === "pdf" ? "pdf" : "zip"}`;

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

  return { filename };
}

export function downloadSteaCodeSource(productId) {
  return downloadSteaCodeFile(productId, "download");
}

export function downloadSteaCodePdf(productId) {
  return downloadSteaCodeFile(productId, "pdf");
}

// LocalStorage cache for catalog responses. Always served instantly on repeat
// visits; stale entries are refreshed in the background.
// Bumping the version forces every browser to discard a previously cached
// catalog (e.g. one that still listed a now-free book as premium).
const CATALOG_CACHE_KEY_PREFIX = "stea_code_catalog_v2_";

function getCatalogCacheKey(scope) {
  return CATALOG_CACHE_KEY_PREFIX + (scope || "all");
}

function readCatalogCache(scope) {
  try {
    const raw = localStorage.getItem(getCatalogCacheKey(scope));
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!Array.isArray(entry?.data?.products) || !Number.isFinite(entry.timestamp) || Date.now() - entry.timestamp > 300_000) return null;
    return entry;
  } catch {
    return null;
  }
}

function writeCatalogCache(scope, data) {
  try {
    localStorage.setItem(
      getCatalogCacheKey(scope),
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {
    // localStorage full or disabled — ignore
  }
}

export function invalidateSteaCodeCatalogCache() {
  try {
    localStorage.removeItem(getCatalogCacheKey("homepage"));
    localStorage.removeItem(getCatalogCacheKey("all"));
    localStorage.removeItem(getCatalogCacheKey(""));
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith(CATALOG_CACHE_KEY_PREFIX)) {
        localStorage.removeItem(k);
      }
    });
  } catch {
    // Ignore storage errors
  }
}

// ------------------------------------------------------------------
// ENGAGEMENT REGISTRY — the freshest { views, likes } the client has
// seen for every product, keyed by id AND slug. `getSteaCodeCatalog`
// (the exact fetch the homepage cards render from) indexes every
// payload here, so other surfaces (chatbot result cards, etc.) can
// display the SAME counters as the homepage instead of whatever a
// different endpoint happened to return. In-memory per page load;
// seeded instantly from any catalog cache/fetch.
// ------------------------------------------------------------------
const engagementRegistry = new Map(); // key → { views, likes }

function indexCatalogEngagement(data) {
  const products = Array.isArray(data?.products)
    ? data.products
    : Array.isArray(data)
      ? data
      : [];
  for (const p of products) {
    const entry = { views: Number(p?.views) || 0, likes: Number(p?.likes) || 0 };
    for (const key of [p?.id, p?.slug]) {
      const k = String(key || "").trim();
      if (k) engagementRegistry.set(k, entry);
    }
  }
}

export function getSteaCodeEngagementMap() {
  return engagementRegistry;
}

export async function getSteaCodeCatalog(options = {}) {
  /**
   * scope:
   *   "homepage" → only published products that are explicitly approved for
   *                the Explore Code homepage (homepageVisible=true). This is
   *                the final safety gate.
   *   undefined / any other value → all published products (used for search,
   *                category filtering, direct-link product detail loading,
   *                etc. — so a published-but-not-yet-approved product can
   *                still be reached if you know the link).
   * category:
   *   forwarded as `?category=` so the Worker filters in SQL (WHERE category = ?)
   *   BEFORE LIMIT/OFFSET — server-side pagination is only correct when the
   *   WHERE clause runs before the page is cut.
   * activeTab:
   *   forwarded as `?tab=` (the Worker's parameter name) so the Worker applies
   *   the matching tab WHERE clause the same way.
   *   NOTE: category and activeTab MUST be part of the cache key below — a
   *   cached page fetched for one filter would otherwise be served for another
   *   (this is what made category clicks appear to do nothing).
   * onFresh: optional callback fired when background refresh completes
   *          (stale-while-revalidate pattern).
   */
  const scope = options?.scope === "homepage" ? "homepage" : "";
  const onFresh = typeof options?.onFresh === "function" ? options.onFresh : null;
  const limit = scope === "homepage"
    ? Math.max(0, Number(options?.limit) || 0)
    : 0;
  const offset = scope === "homepage"
    ? Math.max(0, Number(options?.offset) || 0)
    : 0;
  // An empty category ("") or "All" simply omits the param — the caller uses
  // "" for the Library "Cheat Sheets & Notes" combined pill, which the API
  // cannot express as a single `category = ?` and is filtered client-side
  // instead; "All" means "no category filter" on both sides.
  const rawCategory = String(options?.category ?? "").trim();
  const category = rawCategory && rawCategory !== "All" ? rawCategory : "";
  const activeTab = String(options?.activeTab ?? "").trim();
  const rawSearch = String(options?.search ?? "").trim();
  const search = rawSearch.length >= 1 ? rawSearch : "";
  // When the user is searching, we send an empty tab/category to the Worker
  // so that the SQL ignores those columns and finds "book" everywhere —
  // component tabs, library tabs, all productTypes. The UI tab pills remain
  // visible (they still reflect the user's current section) but don't filter.
  const effectiveTab = search ? "" : activeTab;
  const effectiveCategory = search ? "" : category;
  const cacheScope = scope === "homepage"
    ? `${scope}:${limit}:${offset}:${effectiveCategory}:${effectiveTab}:${search}`
    : scope;
  const homepageQuery = limit > 0
    ? `?scope=homepage&limit=${limit}&offset=${offset}${effectiveCategory ? `&category=${encodeURIComponent(effectiveCategory)}` : ""}${effectiveTab ? `&tab=${encodeURIComponent(effectiveTab)}` : ""}${search ? `&search=${encodeURIComponent(search)}` : ""}`
    : `?scope=homepage${effectiveCategory ? `&category=${encodeURIComponent(effectiveCategory)}` : ""}${effectiveTab ? `&tab=${encodeURIComponent(effectiveTab)}` : ""}${search ? `&search=${encodeURIComponent(search)}` : ""}`;
  const baseUrl = scope
    ? `${API_BASE}/api/stea-code/catalog${homepageQuery}`
    : `${API_BASE}/api/stea-code/catalog`;

  // Try cache first for instant response unless forceFresh is set
  const cachedEntry = options?.forceFresh || !onFresh ? null : readCatalogCache(cacheScope);

  const fetchFresh = async () => {
    const sep = baseUrl.includes("?") ? "&" : "?";
    // Only a deliberate force-refresh should bypass the CDN cache. Normal
    // homepage requests use the Worker's cache headers so the first visitor
    // warms the response for everyone else.
    const freshUrl = options?.forceFresh
      ? `${baseUrl}${sep}_t=${Date.now()}`
      : baseUrl;
    const requestOnce = async () => {
      const response = await fetch(freshUrl, {
        cache: options?.forceFresh ? "no-cache" : "default",
        headers: {
          Accept: "application/json",
        },
      });
      return parseResponse(response);
    };

    let data;
    try {
      data = await requestOnce();
    } catch {
      // A cold Worker tab (notably the first visit to /layouts) can close the
      // connection mid-body, which surfaces as "Malformed JSON in response".
      // Retry once — the first request usually finishes warming the edge cache,
      // so the retry returns the complete payload.
      data = await requestOnce();
    }
    if (!Array.isArray(data?.products)) throw new Error("Invalid catalog response");
    if (onFresh) writeCatalogCache(cacheScope, data);
    indexCatalogEngagement(data);
    if (onFresh) onFresh(data);
    return data;
  };

  // If we have cached data, return it immediately and ALWAYS refresh in the
  // background. Views/likes change on every visit, so even an entry younger
  // than CATALOG_CACHE_TTL can carry stale counters — gating the revalidate on
  // staleness left homepage cards showing outdated (e.g. 0) numbers until the
  // user opened a product. The edge cache absorbs the extra request.
  if (cachedEntry) {
    indexCatalogEngagement(cachedEntry.data);
    fetchFresh().catch(() => {});
    return cachedEntry.data;
  }

  // No cache — wait for the network
  return fetchFresh();
}

export async function getSteaCodeProduct(productId) {
  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}?_t=${Date.now()}`,
    {
      cache: "no-cache",
      headers: { Accept: "application/json" },
    }
  );
  const data = await parseResponse(response);
  return data?.product || data;
}

// In-memory cache for public STEA Code preview fetches. Short TTL (30s)
// prevents refetch storms during fast scroll while allowing admin edits to reflect quickly.
const PREVIEW_CACHE_TTL = 30 * 1000;
const previewCache = new Map(); // productId -> { data, expiresAt, inFlight }

export async function getSteaCodeProductPreview(productId, options = {}) {
  const cleanId = String(productId || "").trim();

  // 1. Return fresh cached entry if available.
  if (cleanId && !options?.forceFresh) {
    const hit = previewCache.get(cleanId);
    if (hit && hit.data && hit.expiresAt > Date.now()) {
      return hit.data;
    }
    // 2. Reuse an in-flight request so parallel callers don't double-fetch —
    //    but only when the caller does NOT pass its own AbortSignal. Sharing a
    //    promise across two controllers lets one caller's abort (e.g. React
    //    StrictMode dev double-invoke, or a navigation cleanup) reject the
    //    other caller's request with an AbortError that isn't tied to its own
    //    signal, which surfaces as a spurious "Preview unavailable" card.
    if (hit && hit.inFlight && !options?.signal) {
      return hit.inFlight;
    }
  }

  const fetchPromise = fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(cleanId)}/preview?_t=${Date.now()}`,
    {
      cache: "no-cache",
      headers: { Accept: "application/json" },
      signal: options?.signal,
    }
  )
    .then(parseResponse)
    .then((data) => {
      if (cleanId) {
        previewCache.set(cleanId, {
          data,
          expiresAt: Date.now() + PREVIEW_CACHE_TTL,
          inFlight: null,
        });
      }
      return data;
    })
    .catch((err) => {
      // Don't cache failures. Clear the in-flight slot so the next caller can retry.
      if (cleanId) {
        const slot = previewCache.get(cleanId);
        if (slot && slot.inFlight === fetchPromise) {
          slot.inFlight = null;
        }
      }
      throw err;
    });

  if (cleanId) {
    const slot = previewCache.get(cleanId) || { data: null, expiresAt: 0, inFlight: null };
    slot.inFlight = fetchPromise;
    previewCache.set(cleanId, slot);
  }

  return fetchPromise;
}

// Allow admin save flows to invalidate the cache for a product after edits.
export function invalidateSteaCodeProductPreviewCache(productId) {
  const cleanId = String(productId || "").trim();
  if (cleanId) previewCache.delete(cleanId);
}

// ─── Card Preview (sanitized, lazy-loaded per card in Explore grid) ───
//
// Returns a lightweight preview suitable for card rendering:
//   - Free products: full preview (HTML + CSS + JS)
//   - Premium, buyer: full preview
//   - Premium, non-buyer: sanitized (HTML + CSS only, no JS — shows the design)
//
// Has its own cache (separate from the full preview cache) since the data
// shape and access model differ.

const CARD_PREVIEW_CACHE_TTL = 5 * 60 * 1000; // 5 min
const cardPreviewCache = new Map(); // id -> { data, expiresAt, inFlight }

export async function getSteaCodeProductCardPreview(productId, options = {}) {
  const cleanId = String(productId || "").trim();

  // 1. Return fresh cached entry if available.
  if (cleanId && !options?.forceFresh) {
    const hit = cardPreviewCache.get(cleanId);
    if (hit && hit.data && hit.expiresAt > Date.now()) {
      return hit.data;
    }
    // Share an in-flight request only for signal-less callers — see the
    // comment in getSteaCodeProductPreview for the cross-controller abort race.
    if (hit && hit.inFlight && !options?.signal) {
      return hit.inFlight;
    }
  }

  // 2. Same-origin request — the Access cookie identifies the user when present.
  const headers = { Accept: "application/json" };

  const fetchPromise = fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(cleanId)}/preview-card?_t=${Date.now()}`,
    {
      cache: "no-cache",
      headers,
      signal: options?.signal,
    }
  )
    .then(parseResponse)
    .then((data) => {
      if (cleanId) {
        cardPreviewCache.set(cleanId, {
          data,
          expiresAt: Date.now() + CARD_PREVIEW_CACHE_TTL,
          inFlight: null,
        });
      }
      return data;
    })
    .catch((err) => {
      if (cleanId) {
        const slot = cardPreviewCache.get(cleanId);
        if (slot && slot.inFlight === fetchPromise) {
          slot.inFlight = null;
        }
      }
      throw err;
    });

  if (cleanId) {
    const slot = cardPreviewCache.get(cleanId) || { data: null, expiresAt: 0, inFlight: null };
    slot.inFlight = fetchPromise;
    cardPreviewCache.set(cleanId, slot);
  }

  return fetchPromise;
}

export function invalidateSteaCodeProductCardPreviewCache(productId) {
  const cleanId = String(productId || "").trim();
  if (cleanId) cardPreviewCache.delete(cleanId);
}

export async function getSteaCodeFreeProductContent(productId) {
  const headers = await authHeaders();

  const response = await fetch(
    `${API_BASE}/api/stea-code/products/${encodeURIComponent(productId)}/free-content`,
    { headers }
  );

  return parseResponse(response);
}
