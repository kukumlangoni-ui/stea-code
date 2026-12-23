/**
 * Cloudflare Pages Function — pre-renders SEO tags for /products/:slug.
 *
 * The React app is client-side rendered, so Googlebot would otherwise need to
 * execute JS before it can see <title>, <meta>, canonical, or JSON-LD. This
 * Function intercepts product page requests, fetches the product from the
 * existing Worker API, and injects everything into the static index.html
 * shell at the edge — first byte already contains the final SEO tags.
 *
 * Invoked only for /products/* (see public/_routes.json). React still mounts
 * the same shell afterwards, so the SPA is unaffected.
 */

import { publicProductDetails } from "../../src/seo/publicProductDetails.js";
import { steacodeProductSchema } from "../../src/seo/steacodeProductSchema.js";

const SITE_ORIGIN = "https://steacode.com";
const SITE_NAME = "STEA Code";
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/stea-code-logo.png`;
const DESCRIPTION_LIMIT = 160;
const TITLE_LIMIT = 60;

export function truncate(text, limit) {
  const value = String(text || "").replace(/\p{Surrogate}/gu, "�").replace(/\s+/g, " ").trim();
  // HTMLRewriter rejects broken Unicode. Slice code points, not UTF-16 units,
  // so an emoji at the title/description boundary cannot truncate the stream.
  const points = Array.from(value);
  if (points.length <= limit) return value;
  return points.slice(0, limit - 1).join("").replace(/[\s,;:.!?—-]*$/, "") + "…";
}

function absoluteUrl(value, origin) {
  if (!value) return null;
  try {
    const url = new URL(value, origin);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

class SetContentAttribute {
  constructor(value) {
    this.value = value;
  }
  element(element) {
    if (this.value) element.setAttribute("content", this.value);
  }
}

class SetHrefAttribute {
  constructor(value) {
    this.value = value;
  }
  element(element) {
    if (this.value) element.setAttribute("href", this.value);
  }
}

class SetTitleText {
  constructor(value) {
    this.value = value;
  }
  element(element) {
    element.setInnerContent(this.value);
  }
}

class AppendJsonLd {
  constructor(jsonLd) {
    // Escape "<" so the payload can never break out of the <script> tag.
    this.json = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
  }
  element(element) {
    element.append(`<script id="seo-page-json-ld" type="application/ld+json">${this.json}</script>`, { html: true });
  }
}

// Avoid the Pages custom domain routing back to the SPA. Read only public metadata,
// never forwarding the incoming host, credentials, query, or redirects.
async function fetchProduct(slug, service) {
  try {
    const url = `${SITE_ORIGIN}/api/stea-code/products/${encodeURIComponent(slug)}`;
    const options = {
      method: "GET",
      headers: { Accept: "application/json" },
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    };
    const res = service ? await service.fetch(url, options) : await fetch(url, options);
    if (res.status >= 300 && res.status < 400) return { status: 503, stage: "metadata-redirect" };
    if (!res.headers.get("content-type")?.includes("application/json")) return { status: 503, stage: `metadata-http-${res.status}` };
    const data = await res.json();
    if (res.status === 404 && data?.error === "Product not found") return { status: 404 };
    const product = data?.product;
    if (!res.ok || !product || typeof product !== "object" ||
        typeof product.status !== "string" || !product.status.trim()) return { status: 503, stage: "publication" };
    // Do not depend on the upstream deployment to enforce publication.
    if (product.status !== "published" || product.deleted_at) return { status: 404 };
    if (![product.titleEn, product.title, product.titleZh].some((title) =>
      typeof title === "string" && title.trim())) return { status: 503, stage: "title" };
    return { status: 200, product };
  } catch {
    return { status: 503, stage: "metadata-read" };
  }
}

function buildSeoPayload(product, slug) {
  const name =
    String(product.titleEn || product.title || product.titleZh || "").trim() ||
    "Web component";
  const title = truncate(`${name} — ${SITE_NAME}`, TITLE_LIMIT);
  const description = truncate(
    product.shortDescriptionEn ||
      product.description ||
      product.shortDescriptionZh ||
      product.descriptionZh ||
      `${name} — a free web component from ${SITE_NAME}.`,
    DESCRIPTION_LIMIT
  );
  const productSlug = /^[A-Za-z0-9][A-Za-z0-9_-]{0,190}$/.test(product.slug || "") ? product.slug : slug;
  const canonical = `${SITE_ORIGIN}/products/${encodeURIComponent(productSlug)}`;
  const image = absoluteUrl(product.posterImageUrl, SITE_ORIGIN) || DEFAULT_OG_IMAGE;

  const jsonLd = steacodeProductSchema(product, { name, description, canonical, image });

  return { name, title, description, canonical, image, jsonLd };
}

export function renderPublicProductShell(seo, detail) {
  const escape = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<main style="max-width:760px;margin:2rem auto;padding:1rem"><h1>${escape(seo.name)}</h1><p>${escape(detail.description || seo.description)}</p>
  ${detail.category ? `<p data-product-category>Category: <span>${escape(detail.category)}</span></p>` : ""}
  ${detail.frameworks.length ? `<p data-product-frameworks>Frameworks: ${detail.frameworks.map(f => `<span>${escape(f)}</span>`).join(", ")}</p>` : ""}
  ${detail.demo ? `<figure data-product-demo><img src="/product-preview/venom-button.webp" width="720" height="420" style="width:100%;height:auto;border-radius:12px" alt="Black Venom Button with liquid tendrils stretching toward the glove"><figcaption>Actual Venom Button demo frame. <a href="/hero-live/venom-button">Try the interactive demo</a>.</figcaption></figure>
    <section data-product-guide><h2>How the effect works</h2>${detail.guide.map(p => `<p>${escape(p)}</p>`).join("")}</section>
    <p><a href="/products/liquid-glow-button">Compare Liquid Glow Button</a></p>` : ""}
  <p><a href="/">Browse STEACODE components</a> · <a href="/components">Explore UI components</a></p></main>`;
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const slug = String(params?.slug || "").trim();

  // Only metadata from the published-product endpoint enters this document.
  const statusPage = (status, stage = "shell") => {
    const title = status === 404 ? "Component not found" : "Component temporarily unavailable";
    const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
    if (status === 503) {
      headers["Retry-After"] = "60";
      if (new URL(request.url).hostname.endsWith(".pages.dev")) headers["X-Product-Stage"] = stage;
    }
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>${title} | STEACODE</title><main><h1>${title}</h1><p><a href="/">Browse STEACODE components</a></p></main></html>`, { status, headers });
  };
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,190}$/.test(slug)) return statusPage(404);
  // Preview has no production bindings. On the custom domain a same-zone
  // fetch can return the SPA instead of reaching the API Worker.
  const service = new URL(request.url).hostname === "steacode.com" ? env.PUBLIC_PRODUCT_API : undefined;
  const result = await fetchProduct(slug, service);
  if (result.status !== 200) return statusPage(result.status, result.stage);

  let assetResponse;
  try {
    assetResponse = await env.ASSETS.fetch(new Request(new URL("/", request.url)));
  } catch {
    return statusPage(503);
  }
  if (!assetResponse.ok || !assetResponse.headers.get("content-type")?.includes("text/html")) return statusPage(503);
  const product = result.product;

  // 3. Inject SEO tags into the shell.
  const seo = buildSeoPayload(product, slug);
  const detail = publicProductDetails(product, slug);

  const transformed = new HTMLRewriter()
    .on("title", new SetTitleText(seo.title))
    .on('meta[name="description"]', new SetContentAttribute(seo.description))
    .on('link[rel="canonical"]', new SetHrefAttribute(seo.canonical))
    .on('meta[property="og:site_name"]', new SetContentAttribute(SITE_NAME))
    .on('meta[name="keywords"]', { element(element) { element.remove(); } })
    .on('meta[property="og:title"]', new SetContentAttribute(seo.title))
    .on('meta[property="og:description"]', new SetContentAttribute(seo.description))
    .on('meta[property="og:url"]', new SetContentAttribute(seo.canonical))
    .on('meta[property="og:image"]', new SetContentAttribute(seo.image))
    .on('meta[property="og:type"]', new SetContentAttribute("product"))
    .on('meta[name="twitter:title"]', new SetContentAttribute(seo.title))
    .on('meta[property="twitter:title"]', new SetContentAttribute(seo.title))
    .on('meta[name="twitter:description"]', new SetContentAttribute(seo.description))
    .on('meta[property="twitter:description"]', new SetContentAttribute(seo.description))
    .on('meta[name="twitter:url"]', new SetContentAttribute(seo.canonical))
    .on('meta[property="twitter:url"]', new SetContentAttribute(seo.canonical))
    .on('meta[name="twitter:image"]', new SetContentAttribute(seo.image))
    .on('meta[property="twitter:image"]', new SetContentAttribute(seo.image))
    .on("#seo-json-ld-static", { element(element) { element.remove(); } })
    .on("html", { element(element) { element.setAttribute("data-steacode-product", "true"); } })
    .on("#root", {
      element(element) {
        element.setInnerContent(renderPublicProductShell(seo, detail), { html: true });
      },
    })
    .on("head", new AppendJsonLd(seo.jsonLd))
    .transform(assetResponse);

  const headers = new Headers(transformed.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  const isProduction = new URL(request.url).hostname === "steacode.com";
  headers.set("Cache-Control", "no-store");
  if (!isProduction) headers.set("X-Robots-Tag", "noindex");
  return new Response(transformed.body, {
    status: transformed.status,
    statusText: transformed.statusText,
    headers,
  });
}
