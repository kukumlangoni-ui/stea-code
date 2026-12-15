// Only Pages previews may use this read-only bridge. The production custom
// domain continues to serve the catalog directly from its existing Worker.
const PREVIEW_HOST = /^[a-z0-9-]+\.steacode\.pages\.dev$/;
const CATALOG_URL = "https://steacode.com/api/stea-code/catalog";
const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
};
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...headers } });

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (!PREVIEW_HOST.test(url.hostname)) return next();
  if (request.method !== "GET") {
    return json({ error: "Method not allowed" }, 405, { Allow: "GET" });
  }
  if (url.searchParams.get("scope") !== "homepage") {
    return json({ error: "Only the public homepage catalog is available in Preview" }, 400);
  }
  if (!env.PUBLIC_CATALOG_API) return json({ error: "Preview catalog unavailable" }, 503);

  const upstream = new URL(CATALOG_URL);
  upstream.searchParams.set("scope", "homepage");
  const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get("limit"), 10) || 100));
  const offset = Math.max(0, Math.min(10000, parseInt(url.searchParams.get("offset"), 10) || 0));
  upstream.searchParams.set("limit", String(limit));
  upstream.searchParams.set("offset", String(offset));
  for (const key of ["tab", "category", "subcategory", "search"]) {
    const value = url.searchParams.get(key)?.trim();
    if (value) upstream.searchParams.set(key, value.slice(0, 160));
  }

  try {
    // Construct the request. Never forward cookies, auth, arbitrary paths,
    // headers, methods, cache busters, or redirects from the caller.
    const response = await env.PUBLIC_CATALOG_API.fetch(upstream.href, {
      method: "GET",
      headers: { Accept: "application/json" },
      redirect: "manual",
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok || !/^application\/json\b/i.test(response.headers.get("Content-Type") || "")) {
      return json({ error: "Preview catalog unavailable" }, 503);
    }
    const data = await response.json();
    if (!Array.isArray(data?.products) || data.products.some(
      (product) => product?.status !== "published" || product.homepageVisible !== true || product.deleted_at
    )) {
      return json({ error: "Invalid public catalog response" }, 503);
    }
    return json({
      products: data.products,
      total: data.total,
      globalTotal: data.globalTotal,
      offset: data.offset,
      limit: data.limit,
      nextOffset: data.nextOffset,
      hasMore: data.hasMore,
    });
  } catch {
    return json({ error: "Preview catalog unavailable" }, 503);
  }
}
