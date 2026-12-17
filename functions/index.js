import { featured } from "../src/data/stea-code/featured.js";
import { isSteaCodePagesHost, STEACODE_HOME_SEO as seo } from "../src/data/stea-code/homeSeo.js";

const content = `<main class="sc-initial-home">
  <div class="sc-first-view">
    <div>
      <h1>Free UI library. <br>Built for <span>developers.<svg viewBox="0 0 360 20" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="initial-line"><stop stop-color="#e65a32"/><stop offset="1" stop-color="#803cff"/></linearGradient></defs><path d="M2 17 Q180 -2 358 16" stroke="url(#initial-line)" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg></span></h1>
      <p>Discover, customize and build with premium UI components, website templates, icons, animations and developer tools — all in one place.</p>
    </div>
    <div class="sc-first-designs" aria-hidden="true">
      ${featured.slice(0, 3).map((image, index) => `<img alt="" width="${image.width}" height="${image.height}" sizes="${image.sizes}" srcset="${image.srcSet}" src="${image.src}" fetchpriority="${index ? "auto" : "high"}" ${index ? "" : 'elementtiming="initial-fashion"'}>`).join("")}
    </div>
  </div>
  <nav aria-label="Explore STEACODE">
    <ul>
      <li><a href="/products/venom-button-2">Venom Button component</a></li>
      <li><a href="/products/spotify-currently-playing-card">Spotify Currently Playing Card component</a></li>
      <li><a href="/tools">Developer tools</a></li>
      <li><a href="/tools/gradient-generator">CSS Gradient Generator</a></li>
      <li><a href="/tools/box-shadow-generator">CSS Box Shadow Generator</a></li>
      <li><a href="/tools/json-formatter">JSON Formatter and Validator</a></li>
      <li><a href="/blog">Developer tutorials</a></li>
    </ul>
  </nav>
</main>`;

const siteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: seo.siteName,
  url: seo.canonical,
  description: seo.description,
};

const setAttr = (attribute, value) => ({ element(el) { el.setAttribute(attribute, value); } });
const remove = { element(el) { el.remove(); } };

export async function onRequestGet({ request, env, next }) {
  const url = new URL(request.url);
  const preview = isSteaCodePagesHost(url.hostname);
  if (url.pathname !== "/" || !(url.hostname === "steacode.com" || preview)) return next();

  // Read the static shell without forwarding request headers or query parameters.
  const shell = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (shell.status !== 200 || !shell.headers.get("Content-Type")?.includes("text/html")) return shell;

  const rewrite = new HTMLRewriter()
    .on("html", setAttr("data-steacode-home", preview ? "preview" : "production"))
    .on('head > meta[name="viewport"]', { element(el) {
      for (const [index, image] of featured.slice(0, 3).entries()) {
        el.after(`<link rel="preload" as="image" type="image/webp" imagesrcset="${image.srcSet}" imagesizes="${image.sizes}" fetchpriority="${index ? "auto" : "high"}">`, { html: true });
      }
    } })
    .on("head > title", { element(el) { el.setInnerContent(seo.title); } })
    .on('head > link[rel="canonical"]', setAttr("href", seo.canonical))
    .on('head > meta[name="description"], head > meta[property="og:description"], head > meta[name="twitter:description"]', setAttr("content", seo.description))
    .on('head > meta[property="og:title"], head > meta[name="twitter:title"]', setAttr("content", seo.title))
    .on('head > meta[property="og:image"], head > meta[name="twitter:image"]', setAttr("content", seo.image))
    .on('head > meta[property="og:site_name"], head > meta[name="application-name"], head > meta[name="apple-mobile-web-app-title"], head > meta[name="author"]', setAttr("content", seo.siteName))
    .on('head > meta[property="og:url"]', setAttr("content", seo.canonical))
    .on('head > meta[name="twitter:site"], head > meta[name="keywords"]', remove)
    .on('head > #seo-json-ld-static', { element(el) {
      el.setInnerContent(JSON.stringify(siteSchema).replace(/</g, "\\u003c"), { html: true });
    } })
    .on("#root", { element(el) { el.setInnerContent(content, { html: true }); } });
  if (preview) rewrite.on('head > meta[name="robots"]', setAttr("content", "noindex,nofollow"));

  const rewritten = rewrite.transform(shell);
  const headers = new Headers(rewritten.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  if (preview && !/\bnoindex\b/i.test(headers.get("X-Robots-Tag") || "")) {
    headers.append("X-Robots-Tag", "noindex");
  }
  return new Response(rewritten.body, { status: rewritten.status, statusText: rewritten.statusText, headers });
}
