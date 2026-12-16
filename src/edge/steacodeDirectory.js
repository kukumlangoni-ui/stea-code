import { steaCodeDirectorySeo } from "../data/stea-code/directorySeo.js";
import { isSteaCodePagesHost } from "../data/stea-code/homeSeo.js";

const set = (name, value) => ({ element(el) { el.setAttribute(name, value); } });
const remove = { element(el) { el.remove(); } };

export async function onRequestGet({ request, env, next }) {
  const url = new URL(request.url);
  const preview = isSteaCodePagesHost(url.hostname);
  const seo = steaCodeDirectorySeo(url.pathname, url.search);
  if (!seo || (url.hostname !== "steacode.com" && !preview)) return next();
  const content = `<main class="sc-initial-directory">
    <h1>${seo.heading}</h1>
    <p>${seo.description}</p>
    ${seo.guide ? `<p>${seo.guide}</p>` : ""}
    <nav aria-label="STEACODE resources and examples"><ul>
      ${seo.links.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("")}
    </ul></nav>
  </main>`;
  const shell = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (shell.status !== 200 || !shell.headers.get("content-type")?.includes("text/html")) return shell;

  const rewrite = new HTMLRewriter()
    .on("html", set("data-steacode-directory", preview ? "preview" : "production"))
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
