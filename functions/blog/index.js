import { STEACODE_BLOG_SEO as seo } from "../../src/data/stea-code/blogSeo.js";
import { isSteaCodePagesHost } from "../../src/data/stea-code/homeSeo.js";

const content = `<main class="sc-initial-blog">
  <h1>${seo.heading}</h1>
  <p>${seo.description}</p>
  <p>Learn how to build interface effects, write reusable React components, and improve the speed and accessibility of your pages.</p>
  <nav aria-label="STEACODE resources">
    <ul>
      <li><a href="/">Browse free UI components</a></li>
      <li><a href="/tools">Explore developer tools</a></li>
      <li><a href="/tools/gradient-generator">Try the CSS Gradient Generator</a></li>
      <li><a href="/tools/box-shadow-generator">Try the CSS Box Shadow Generator</a></li>
    </ul>
  </nav>
</main>`;
const set = (name, value) => ({ element(el) { el.setAttribute(name, value); } });
const remove = { element(el) { el.remove(); } };

export async function onRequestGet({ request, env, next }) {
  const url = new URL(request.url);
  const preview = isSteaCodePagesHost(url.hostname);
  if (url.pathname !== "/blog" || (url.hostname !== "steacode.com" && !preview)) return next();
  const shell = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (shell.status !== 200 || !shell.headers.get("content-type")?.includes("text/html")) return shell;

  const rewrite = new HTMLRewriter()
    .on("html", set("data-steacode-blog", preview ? "preview" : "production"))
    .on("head > title", { element(el) { el.setInnerContent(seo.title); } })
    .on('head > link[rel="canonical"]', set("href", seo.canonical))
    .on('head > meta[name="description"], head > meta[property="og:description"], head > meta[name="twitter:description"]', set("content", seo.description))
    .on('head > meta[property="og:title"], head > meta[name="twitter:title"]', set("content", seo.title))
    .on('head > meta[property="og:image"], head > meta[name="twitter:image"]', set("content", seo.image))
    .on('head > meta[property="og:url"]', set("content", seo.canonical))
    .on('head > meta[property="og:site_name"], head > meta[name="application-name"], head > meta[name="apple-mobile-web-app-title"], head > meta[name="author"]', set("content", "STEACODE"))
    .on('head > meta[name="twitter:site"], head > meta[name="keywords"], head > #seo-json-ld-static', remove)
    .on("#root", { element(el) { el.setInnerContent(content, { html: true }); } });
  if (preview) rewrite.on('head > meta[name="robots"]', set("content", "noindex,nofollow"));

  const rewritten = rewrite.transform(shell);
  const headers = new Headers(rewritten.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  if (preview && !/\bnoindex\b/i.test(headers.get("X-Robots-Tag") || "")) {
    headers.append("X-Robots-Tag", "noindex");
  }
  return new Response(rewritten.body, { status: rewritten.status, statusText: rewritten.statusText, headers });
}
