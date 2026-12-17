import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { test } from "node:test";
import { load } from "cheerio";
import { onRequestGet } from "../functions/index.js";
import { onRequestGet as blogGet } from "../functions/blog/index.js";
import { onRequestGet as componentsGet } from "../functions/components.js";
import { onRequestGet as templatesGet } from "../functions/templates.js";
import { onRequestGet as iconsGet } from "../functions/icons.js";
import * as Lucide from "lucide-react";
import { iconCategories, iconsData } from "../src/data/iconsData.js";
import { steaCodeDirectorySeo } from "../src/data/stea-code/directorySeo.js";
import { STEACODE_BLOG_SEO as blogSeo } from "../src/data/stea-code/blogSeo.js";
import { STEACODE_HOME_SEO as seo } from "../src/data/stea-code/homeSeo.js";

const shell = await readFile(new URL("../index.html", import.meta.url), "utf8");

class TestHtmlRewriter {
  handlers = [];
  on(selector, handler) {
    this.handlers.push([selector, handler]);
    return this;
  }
  transform(response) {
    const body = response.text().then((source) => {
      const $ = load(source);
      for (const [selector, handler] of this.handlers) {
        $(selector).each((_, node) => {
          const el = $(node);
          handler.element({
            setAttribute: (name, value) => el.attr(name, value),
            setInnerContent: (value, { html } = {}) => html ? el.html(value) : el.text(value),
            after: (html) => el.after(html),
            remove: () => el.remove(),
          });
        });
      }
      return $.html();
    });
    const text = new ReadableStream({
      async start(controller) {
        controller.enqueue(new TextEncoder().encode(await body));
        controller.close();
      },
    });
    return new Response(text, { headers: response.headers, status: response.status, statusText: response.statusText });
  }
}
globalThis.HTMLRewriter = TestHtmlRewriter;

const routing = JSON.parse(await readFile(new URL("../public/_routes.json", import.meta.url), "utf8"));
const security = "default-src 'self'";
async function run(url, header = {}, handler = onRequestGet) {
  let asset;
  let nextCalls = 0;
  const response = await handler({
    request: new Request(url, { headers: { authorization: "test-no-forward", "if-none-match": "stale" } }),
    env: { ASSETS: { fetch(request) {
      asset = request;
      return new Response(shell, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": security, ETag: "stale", "Content-Length": "999", ...header } });
    } } },
    next() {
      nextCalls += 1;
      return new Response(shell, { headers: { "Content-Type": "text/html" } });
    },
  });
  const html = await response.text();
  return { html, $: load(html), response, asset, nextCalls };
}

test("storefront landing routes are exact; production homepage receives one canonical and crawlable content", async () => {
  assert.deepEqual(routing.include, ["/", "/products/*", "/blog", "/components", "/templates", "/icons"]);
  const { $, response, asset, nextCalls } = await run("https://steacode.com/?utm_source=sample");
  assert.equal(nextCalls, 0);
  assert.equal(asset.url, "https://steacode.com/");
  assert.deepEqual([...asset.headers], []);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-security-policy"), security);
  assert.equal(response.headers.get("x-robots-tag"), null);
  assert.equal(response.headers.get("etag"), null);
  assert.equal(response.headers.get("content-length"), null);
  assert.equal($("head > title").length, 1);
  assert.equal($("head > title").text(), seo.title);
  assert.equal($('meta[name="description"]').attr("content"), seo.description);
  assert.equal($('link[rel="canonical"]').attr("href"), seo.canonical);
  assert.equal($('meta[property="og:url"]').attr("content"), seo.canonical);
  assert.equal($('meta[name="twitter:image"]').attr("content"), seo.image);
  assert.equal($('meta[name="twitter:site"]').length, 0);
  assert.equal(JSON.parse($("#seo-json-ld-static").text()).url, seo.canonical);
  assert.equal($("#root h1").length, 1);
  assert.equal($("#root h1").text(), "Free UI library. Built for developers.");
  assert.equal($('link[imagesrcset]').length, 3);
  assert.match($('link[imagesrcset][fetchpriority=high]').attr('imagesrcset'), /fashion-editorial/);
  for (const path of ["/tools", "/tools/gradient-generator", "/tools/box-shadow-generator", "/tools/json-formatter", "/products/venom-button-2", "/blog"]) {
    assert.equal($("#root a").filter((_, node) => $(node).attr("href") === path).length, 1, path);
  }
  assert.equal($('script[type="module"][src="/src/main.jsx"]').length, 1);
});

test("preview stays noindex, and other hosts/paths are untouched", async () => {
  for (const host of ["preview-id.steacode.pages.dev", "steacode.pages.dev"]) {
    const { $, response } = await run("https://" + host + "/", { "X-Robots-Tag": "noarchive" });
    assert.equal($("html").attr("data-steacode-home"), "preview");
    assert.equal($('meta[name="robots"]').attr("content"), "noindex,nofollow");
    assert.match(response.headers.get("x-robots-tag"), /noarchive.*noindex/);
  }
  for (const url of ["https://stea.africa/", "https://code.stea.africa/", "https://other.pages.dev/", "https://steacode.com/tools", "https://steacode.com/products/venom-button-2", "https://steacode.pages.dev.example.org/"]) {
    const { html, asset, nextCalls } = await run(url);
    assert.equal(html, shell);
    assert.equal(asset, undefined);
    assert.equal(nextCalls, 1);
  }
});

test("bootstrap keeps homepage metadata while still emitting the storefront manifest", async () => {
  const { $ } = await run(seo.canonical);
  const scripts = $("script").map((_, el) => $(el).text()).get();
  const script = scripts.find((source) => source.includes("var hasSteaCodeStaticSeo"));
  const writes = [];
  const doc = {
    title: seo.title,
    documentElement: { hasAttribute: (name) => $("html").attr(name) !== undefined },
    querySelector(selector) {
      const el = $(selector);
      return el.length ? { setAttribute: (name, value) => el.attr(name, value) } : null;
    },
    addEventListener(_name, listener) { listener(); },
    write(html) { writes.push(html); },
  };
  vm.runInNewContext(script, { document: doc, window: { location: new URL(seo.canonical) } });
  assert.equal(doc.title, seo.title);
  assert.equal($('meta[name="description"]').attr("content"), seo.description);
  assert.equal($('meta[property="og:description"]').attr("content"), seo.description);
  assert.equal($('link[rel="canonical"]').attr("href"), seo.canonical);
  assert.match(writes.join(""), /code\.webmanifest/);
  assert.match(writes.join(""), /stea-code-favicon/);
});

test("boot watchdog removes the loader and leaves the static homepage readable on failure", async () => {
  const { $ } = await run(seo.canonical);
  const scripts = $("script").map((_, el) => $(el).text()).get();
  const script = scripts.find((source) => source.includes("root.childElementCount > 0"));
  let removed = false;
  const root = { childElementCount: 1, querySelector: (selector) => selector.includes(":scope > .sc-initial-home") ? {} : null };
  vm.runInNewContext(script, {
    document: { getElementById: (name) => name === "root" ? root : { remove() { removed = true; } } },
    setTimeout: (callback) => callback(),
  });
  assert.equal(removed, true);
  assert.equal(root.innerHTML, undefined);
});

test("blog hub serves its own initial brand metadata with no unreviewed article links", async () => {
  const { $, response, asset } = await run("https://steacode.com/blog?utm_source=sample", {}, blogGet);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-security-policy"), security);
  assert.equal(asset.url, "https://steacode.com/");
  assert.deepEqual([...asset.headers], []);
  assert.equal($("html").attr("data-steacode-blog"), "production");
  assert.equal($("head > title").length, 1);
  assert.equal($("head > title").text(), blogSeo.title);
  assert.equal($('meta[name="description"]').attr("content"), blogSeo.description);
  assert.equal($('meta[property="og:url"]').attr("content"), blogSeo.canonical);
  assert.equal($('link[rel="canonical"]').attr("href"), blogSeo.canonical);
  assert.equal($("#root h1").text(), blogSeo.heading);
  assert.equal($("#root a[href^='/blog/']").length, 0);
  assert.equal($("#root a[href='/tools']").length, 1);
  assert.equal($('script[type="module"][src="/src/main.jsx"]').length, 1);
});

test("blog preview remains noindex and article, home, and other tenant responses are untouched", async () => {
  const { $, response } = await run("https://preview.steacode.pages.dev/blog", {}, blogGet);
  assert.equal($('meta[name="robots"]').attr("content"), "noindex,nofollow");
  assert.equal(response.headers.get("x-robots-tag"), "noindex");
  for (const url of ["https://steacode.com/blog/article", "https://steacode.com/", "https://stea.africa/blog", "https://not-steacode.pages.dev/blog"]) {
    const { html, nextCalls } = await run(url, {}, blogGet);
    assert.equal(html, shell);
    assert.equal(nextCalls, 1);
  }
});

test("directory pages return a distinct clean canonical and crawler-visible examples, independent of filters", async () => {
  for (const [path, handler] of [["/components", componentsGet], ["/templates", templatesGet], ["/icons", iconsGet]]) {
    const expected = steaCodeDirectorySeo(path);
    for (const query of ["", "?category=Buttons&tab=components&utm_source=sample"]) {
      const { $, response, asset } = await run(expected.canonical + query, {}, handler);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("content-security-policy"), security);
      assert.equal(asset.url, "https://steacode.com/");
      assert.deepEqual([...asset.headers], []);
      assert.equal($("head > title").length, 1);
      assert.equal($("head > title").text(), expected.title);
      assert.equal($('meta[name="description"]').attr("content"), expected.description);
      assert.equal($('meta[property="og:url"]').attr("content"), expected.canonical);
      assert.equal($('link[rel="canonical"]').attr("href"), expected.canonical);
      assert.equal($("#root h1").text(), expected.heading);
      assert.deepEqual($("#root a").map((_, el) => [[$(el).attr("href"), $(el).text()]]).get(), expected.links);
      assert.equal($('script[type="module"][src="/src/main.jsx"]').length, 1);
    }
    const preview = await run("https://branch.steacode.pages.dev" + path, { "X-Robots-Tag": "noarchive" }, handler);
    assert.equal(preview.$("html").attr("data-steacode-directory"), "preview");
    assert.equal(preview.$('meta[name="robots"]').attr("content"), "noindex,nofollow");
    assert.match(preview.response.headers.get("x-robots-tag"), /noarchive.*noindex/);
    for (const url of ["https://stea.africa" + path, "https://steacode.pages.dev.example.org" + path, "https://steacode.com" + path + "/sample", "https://steacode.com/kits"]) {
      const { html, nextCalls } = await run(url, {}, handler);
      assert.equal(nextCalls, 1);
      assert.equal(html, shell);
    }
  }
});

test("only curated template categories have query canonicals; aliases, conflicts and unknowns do not", async () => {
  for (const name of ["Hero Sections", "Pricing Tables"]) {
    const encoded = encodeURIComponent(name);
    for (const search of ["?category=" + encoded, "?tab=layouts&utm_source=demo&category=" + encoded]) {
      const { $, response } = await run("https://example.steacode.pages.dev/templates" + search, {}, templatesGet);
      assert.equal(response.headers.get("x-robots-tag"), "noindex");
      assert.equal($('link[rel="canonical"]').attr("href"), "https://steacode.com/templates?category=" + encoded);
      assert.match($("#root h1").text(), new RegExp(name === "Hero Sections" ? "Hero Sections" : "Pricing Table"));
      assert.equal($("#root p").length, 2);
      assert.equal($('#root a[href^="/products/"]').length, 2);
    }
  }
  for (const query of ["category=Landing+Pages", "category=Dashboards", "category=Portfolios&tab=components", "category=Hero+Sections&tab=components", "category=Hero+Sections&category=All", "category=Pricing+Tables&sub=Other", "category=Hero+Sections&sort=latest"]) {
    const { $ } = await run("https://steacode.com/templates?" + query, {}, templatesGet);
    assert.equal($('link[rel="canonical"]').attr("href"), "https://steacode.com/templates");
  }
});

test("the SVG directory is covered by Pages routing and every pinned icon is renderable", async () => {
  const routes = JSON.parse(await readFile(new URL("../public/_routes.json", import.meta.url), "utf8"));
  assert.ok(routes.include.includes("/icons"));
  assert.equal(new Set(iconsData.map(icon => icon.id)).size, iconsData.length);
  assert.ok(iconsData.every(icon => Lucide[icon.lucide] && iconCategories.includes(icon.category)));
});


test("Portfolio is a distinct design-reference collection with exact examples and a clean canonical", async () => {
  const canonical = "https://steacode.com/templates?category=Portfolios";
  for (const url of [canonical, canonical + "&utm_source=example", canonical.replace("steacode.com", "example.steacode.pages.dev")]) {
    const { $, response } = await run(url, {}, templatesGet);
    assert.equal(response.status, 200);
    assert.equal($('head > title').length, 1);
    assert.equal($('link[rel="canonical"]').length, 1);
    assert.equal($('link[rel="canonical"]').attr("href"), canonical);
    assert.equal($("#root h1").text(), "Portfolio Website Design Examples");
    assert.match($("#root").text(), /project-first gallery/i);
    assert.deepEqual($('#root a[href^="/products/"]').map((_, el) => $(el).attr("href")).get(), [
      "/products/dark-mode-portfolio-grid", "/products/bento-grid-designer-portfolio",
    ]);
    if (url.includes(".pages.dev")) assert.equal(response.headers.get("x-robots-tag"), "noindex");
  }
  const directory = await run("https://steacode.com/templates", {}, templatesGet);
  assert.equal(directory.$('#root a[href="/templates?category=Portfolios"]').length, 1);
});
