import assert from "node:assert/strict";
import { test } from "node:test";
import { onRequest } from "../functions/api/stea-code/catalog.js";

const path = "/api/stea-code/catalog";
const preview = "https://abcd1234.steacode.pages.dev";
const query = "?scope=homepage&search=gradient";
const published = { id: "gradient", status: "published", homepageVisible: true };
const next = () => new Response("passthrough", { status: 418 });
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json", "set-cookie": "must-not-forward=1" },
});

test("preview forwards only a credential-free GET of the fixed public catalog", async () => {
  const request = new Request(preview + path + query + "&limit=1000&_t=999&host=evil.invalid", {
    headers: { cookie: "not-forwarded=1", authorization: "Bearer not-forwarded" },
  });
  const res = await onRequest({ request, next, env: { PUBLIC_CATALOG_API: {
    async fetch(raw, init) {
      const url = new URL(raw);
      assert.equal(url.origin, "https://steacode.com");
      assert.equal(url.pathname, path);
      assert.deepEqual(Object.fromEntries(url.searchParams), { scope: "homepage", limit: "100", offset: "0", search: "gradient" });
      assert.equal(init.method, "GET");
      assert.equal(init.redirect, "manual");
      assert.deepEqual(init.headers, { Accept: "application/json" });
      return json({ products: [published], total: 1, globalTotal: 4, privateField: "not-forwarded" });
    },
  } } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-robots-tag"), "noindex");
  assert.equal(res.headers.get("set-cookie"), null);
  assert.deepEqual(await res.json(), { products: [published], total: 1, globalTotal: 4 });
});

test("rejects writes and non-homepage scopes before touching the Worker", async () => {
  const env = { PUBLIC_CATALOG_API: { fetch: () => assert.fail("unexpected upstream call") } };
  const post = await onRequest({ request: new Request(preview + path + query, { method: "POST" }), env, next });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET");
  assert.equal((await onRequest({ request: new Request(preview + path), env, next })).status, 400);
});

test("passes through production hosts", async () => {
  for (const host of ["steacode.com", "www.steacode.com", "steacode.pages.dev"]) {
    const res = await onRequest({ request: new Request("https://" + host + path + query), env: {}, next });
    assert.equal(res.status, 418);
  }
});

test("fails closed for bad data, unpublished cards, redirects and HTML", async () => {
  for (const upstream of [
    json({ products: [{ ...published, status: "draft" }] }),
    json({ products: [{ ...published, homepageVisible: false }] }),
    json({ products: [{ ...published, deleted_at: 1 }] }),
    new Response("", { status: 302 }),
    new Response("<html>SPA</html>", { headers: { "content-type": "text/html" } }),
  ]) {
    const res = await onRequest({ request: new Request(preview + path + query), next,
      env: { PUBLIC_CATALOG_API: { fetch: () => upstream } } });
    assert.equal(res.status, 503);
  }
});
