import assert from "node:assert/strict";
import { test } from "node:test";
import { serveTextPreview, TEXT_PREVIEW_IDS, TEXT_PREVIEW_ROUTES } from "../scripts/text-preview-bridge.mjs";
import { onRequest as previewHandler } from "../functions/api/stea-code/products/[id]/preview.js";
import { onRequest as cardHandler } from "../functions/api/stea-code/products/[id]/preview-card.js";

const host = "https://abcd1234.steacode.pages.dev";
const origin = "https://steacode.com";
const id = "marker-sweep";
const base = "/api/stea-code/products/" + id;
const metadata = { product: { id, slug: id, status: "published", pricingType: "free", category: "Text",
  tab: "components", homepageVisible: true } };
const payload = { preview: { productId: id, runtime: "full-html", enabled: true, width: 640,
  height: 480, fullDocument: "<!doctype html><html><body>Original</body></html>",
  scaleMode: "cover", updatedBy: "not forwarded", unknown: "not forwarded" }, internal: "private" };
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status,
  headers: { "Content-Type": "application/json", "Set-Cookie": "private=1", ...headers } });
const next = () => new Response("passthrough", { status: 418 });
const fail = () => assert.fail("Unexpected upstream");
const request = (kind = "preview", extras = "") => new Request(host + base + "/" + kind + extras);
const context = (request, fetch = fail) => ({ request, next, env: { PUBLIC_CATALOG_API: { fetch } } });
const modified = changes => ({ product: { ...metadata.product, ...changes } });
const data = (previewChanges = {}) => ({ ...payload, preview: { ...payload.preview, ...previewChanges } });

test("allowlist has exactly 21 IDs and 42 literal paths; no wildcard or private routes", () => {
  assert.equal(TEXT_PREVIEW_IDS.length, 21);
  assert.equal(new Set(TEXT_PREVIEW_IDS).size, 21);
  assert.equal(TEXT_PREVIEW_ROUTES.length, 42);
  assert.equal(new Set(TEXT_PREVIEW_ROUTES).size, 42);
  assert(TEXT_PREVIEW_ROUTES.every(path => /^\/api\/stea-code\/products\/[a-z0-9-]+\/(preview|preview-card)$/.test(path)));
});

test("both handlers validate public metadata first and build fixed credential-free requests", async () => {
  for (const [kind, handler] of [["preview", previewHandler], ["preview-card", cardHandler]]) {
    const calls = [];
    const req = new Request(host + base + "/" + kind + "?_t=999&auth=ignored&host=evil.invalid", {
      headers: { Cookie: "private=1", Authorization: "Bearer private", Origin: "https://other.invalid" },
    });
    const res = await handler(context(req, async (url, init) => {
      calls.push(url);
      assert.equal(new URL(url).origin, origin);
      assert.equal(new URL(url).search, "");
      assert.equal(init.method, "GET");
      assert.equal(init.redirect, "manual");
      assert.deepEqual(init.headers, { Accept: "application/json" });
      return calls.length === 1 ? json(metadata) : json({ ...payload, ...(kind === "preview-card" ? { id } : {}) });
    }));
    assert.deepEqual(calls, [origin + base, origin + base + "/" + kind]);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("X-Robots-Tag"), "noindex");
    assert.equal(res.headers.get("Cache-Control"), "no-store");
    assert.equal(res.headers.get("Set-Cookie"), null);
    assert.deepEqual(await res.json(), { id, preview: { runtime: "full-html", enabled: true,
      width: 640, height: 480, fullDocument: payload.preview.fullDocument, scaleMode: "cover" } });
  }
});

test("split-runtime previews preserve literal source and valid card metadata", async () => {
  let calls = 0;
  const preview = { runtime: "html-css-js", enabled: true, width: 1600, height: 1100,
    html: "<div>Hello</div>", css: "div {color:#222}", javascript: "console.log('text')", sanitized:false, static:false };
  const res = await cardHandler(context(request("preview-card"), () => ++calls === 1 ? json(metadata) : json({ id, preview })));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id, preview });
});

test("reject non-GET, unknown IDs, encoded IDs, extra paths, and mismatched handler before touching upstream", async () => {
  for (const method of ["POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"]) {
    const res = await previewHandler(context(new Request(host + base + "/preview", { method })));
    assert.equal(res.status, 405);
    assert.equal(res.headers.get("Allow"), "GET");
  }
  for (const pathname of ["/api/stea-code/products/other-product/preview", "/api/stea-code/products/%6darker-sweep/preview",
    base + "/preview-card", base + "/free-content", base + "/preview/extra", base + "/preview/"]) {
    assert.equal((await previewHandler(context(new Request(host + pathname)))).status, 404);
  }
});

test("production and every non-preview host pass through without reading the binding", async () => {
  for (const hostname of ["steacode.com", "www.steacode.com", "steacode.pages.dev", "other.pages.dev",
    "abcd.steacode.pages.dev.evil.invalid", "a.b.steacode.pages.dev"]) {
    assert.equal((await previewHandler(context(new Request("https://" + hostname + base + "/preview")))).status, 418);
  }
});

test("deny unpublished, premium, non-Text, hidden, deleted, malformed or different product metadata before source call", async () => {
  for (const invalid of [
    modified({ status:"draft" }), modified({ pricingType:"premium" }), modified({ category:"Cards" }),
    modified({ tab:"templates" }), modified({ homepageVisible:false }), modified({ deleted_at:"now" }),
    modified({ id:"other" }), modified({ slug:"other" }), modified({ status:undefined }),
    { product: null }, { product: [] }, { status:"published" },
  ]) {
    let count=0;
    const res=await previewHandler(context(request(),()=>{assert.equal(++count,1);return json(invalid)}));
    assert.equal(res.status,404);
  }
});

test("reject malformed previews, wrong IDs, external runtime/assets, unsupported fields, and empty content", async () => {
  for (const invalid of [
    { preview: null }, { preview: [] }, data({ productId:"other" }), { ...payload, id:"other" },
    data({ runtime:"external" }), data({ externalUrl:"https://other.invalid" }), data({ baseUrl:"https://other.invalid" }),
    data({ enabled:false }), data({ width:0 }), data({ height:90000 }), data({ fullDocument:"" }),
    data({ html:{} }), data({ scaleMode:"<script>" }), data({ sanitized:"yes" }),
  ]) {
    let n=0;
    const res=await previewHandler(context(request(),()=>++n===1?json(metadata):json(invalid)));
    assert.equal(res.status,503);
  }
  let n=0;
  assert.equal((await cardHandler(context(request("preview-card"),()=>++n===1?json(metadata):json(payload)))).status,503);
});

test("fail closed if binding absent, rejects/redirects/HTML/malformed JSON/oversize, including missing content length", async () => {
  assert.equal((await serveTextPreview({ request:request(), next, env:{} }, "preview")).status,503);
  for (const makeResponse of [
    () => new Response("",{status:302,headers:{location:"https://other.invalid"}}),
    () => new Response("<html>",{headers:{"Content-Type":"text/html"}}),
    () => new Response("{bad",{headers:{"Content-Type":"application/json"}}),
    () => json(metadata, 401),
    () => json(metadata,200,{"Content-Length":"1000001"}),
    () => json({ data:"x".repeat(1_100_000) }),
    () => { throw new Error("private upstream error"); },
  ]) {
    const first=await previewHandler(context(request(),makeResponse));
    assert.equal(first.status,503);
    assert.deepEqual(await first.json(),{error:"Preview unavailable"});
    let n=0;
    const second=await previewHandler(context(request(),()=>++n===1?json(metadata):makeResponse()));
    assert.equal(second.status,503);
  }
});
