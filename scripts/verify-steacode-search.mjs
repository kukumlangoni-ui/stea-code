import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { onRequestGet } from "../functions/products/[slug].js";

const shell = await readFile(new URL("../index.html", import.meta.url), "utf8");
const json = (body, status = 200) => Response.json(body, { status });
function render({ url = "https://steacode.com/products/sidebar?utm_source=test", slug = "sidebar", api, html = shell, assetError = false }) {
  globalThis.fetch = async (upstream, options) => {
    assert.equal(new URL(upstream).origin, "https://stea-api.kukumlangoni.workers.dev");
    assert.equal(new URL(upstream).search, "");
    assert.equal(options.method, "GET");
    assert.equal(options.redirect, "manual");
    assert.deepEqual(options.headers, { Accept: "application/json" });
    assert.equal(new URL(upstream).pathname, "/api/stea-code/products/" + slug);
    return api();
  };
  globalThis.HTMLRewriter = class {
    handlers = [];
    on(selector, handler) { this.handlers.push([selector, handler]); return this; }
    transform(response) {
      const ops = {};
      for (const [selector, handler] of this.handlers) {
        ops[selector] = {};
        handler.element({
          setAttribute(k, v) { ops[selector][k] = v; },
          setInnerContent(v) { ops[selector].body = v; },
          append(v) { ops[selector].append = v; },
          remove() { ops[selector].removed = true; },
        });
      }
      return Response.json(ops, { headers: response.headers });
    }
  };
  return onRequestGet({ request: new Request(url), params: { slug }, env: {
    ASSETS: { fetch: async (req) => {
      assert.equal(new URL(req.url).pathname, "/");
      if (assetError) throw new Error("asset unavailable");
      return new Response(html, { headers: { "content-type": "text/html" } });
    } },
  } });
}
const product = { titleEn: "Sidebar <example>", shortDescriptionEn: "Useful & clear", status: "published", slug: "sidebar", price: 0 };
test("renders metadata, plain product body and canonical; prevents shell overrides", async () => {
  const res = await render({ api: () => json({ product }) });
  assert.equal(res.status, 200);
  const ops = await res.json();
  assert.match(ops.title.body, /Sidebar/);
  assert.equal(ops['link[rel="canonical"]'].href, "https://steacode.com/products/sidebar");
  assert.equal(ops["#seo-json-ld-static"].removed, true);
  assert.match(ops["#root"].body, /<h1>Sidebar &lt;example&gt;<\/h1>/);
  assert.match(ops["#root"].body, /Useful &amp; clear/);
  assert.match(ops.head.append, /SoftwareApplication/);
  assert.doesNotMatch(ops.head.append, /Sidebar <example>/);
  assert.equal(ops.html["data-steacode-product"], "true");
  assert.match(shell, /hasAttribute\('data-steacode-product'\)/);
});
test("only explicit missing product returns a real 404", async () => {
  const res = await render({ api: () => json({ error: "Product not found" }, 404) });
  assert.equal(res.status, 404);
  assert.match(await res.text(), /Component not found/);
});
test("HTML masquerading as API, throttles, and unrelated API 404s are retryable", async () => {
  for (const api of [() => new Response("<html>Generic</html>"), () => json({}, 429), () => json({}, 404), () => { throw Error("offline"); }]) {
    const res = await render({ api });
    assert.equal(res.status, 503);
    assert.equal(res.headers.get("retry-after"), "60");
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
});
test("non-production rendering is noindex", async () => {
  const res = await render({ url: "https://fixture.pages.dev/products/sidebar", api: () => json({ product }) });
  assert.equal(res.headers.get("x-robots-tag"), "noindex");
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("nonpublic records never become crawlable product HTML", async () => {
  for (const state of [{ status: "draft" }, { status: "unpublished" }, { status: "archived" }, { deleted_at: "timestamp" }]) {
    const res = await render({ api: () => json({ product: { ...product, ...state } }) });
    assert.equal(res.status, 404);
    assert.doesNotMatch(await res.text(), /Sidebar/);
  }
});
test("ambiguous publication state and missing assets fail closed with 503", async () => {
  for (const status of [undefined, null, "", 1]) {
    const res = await render({ api: () => json({ product: { ...product, status } }) });
    assert.equal(res.status, 503);
    assert.doesNotMatch(await res.text(), /Sidebar/);
  }
  const res = await render({ api: () => json({ product }), assetError: true });
  assert.equal(res.status, 503);
  assert.equal(res.headers.get("retry-after"), "60");
});
