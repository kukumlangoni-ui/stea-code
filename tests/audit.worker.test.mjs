// Node 22.13+ with node:sqlite. Real Worker handlers, in-memory SQL, no remote I/O.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { build } from "esbuild";

const base = "workers/stea-api/";
const bundle = await build({ entryPoints: [base + "src/index.ts"], bundle: true, write: false, format: "esm" });
const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync(base + "schema.sql", "utf8"));
for (const file of readdirSync(base + "migrations").sort()) {
  // 004, 006, 007 and 008 overlap the current baseline. No production backfills.
  if (/^(001|002|003|005|009|010|011|013|014|015|016)_/.test(file)) {
    sql.exec(readFileSync(base + "migrations/" + file, "utf8"));
  }
}
const env = { DB: { prepare(query) {
  const stmt = sql.prepare(query);
  let args = [];
  return {
    bind(...values) { args = values; return this; },
    async first() { return stmt.get(...args) ?? null; },
    async all() { return { results: stmt.all(...args) }; },
    async run() { return { meta: stmt.run(...args) }; },
  };
} } };
const cache = new Map();
globalThis.caches = { default: {
  match: (key) => cache.get(key.url)?.clone(),
  put: async (key, value) => cache.set(key.url, value.clone()),
} };
globalThis.fetch = async () => { throw Error("Network disabled"); };
const owner = crypto.randomUUID();
sql.exec("INSERT INTO staff_users(id,email,password_hash,password_salt,role,created_at,updated_at) VALUES('a','staff@example.invalid','','','owner','','')");
sql.prepare("INSERT INTO staff_sessions(token,staff_id,issued_at,expires_at) VALUES(?,'a','','2999-01-01')").run(owner);
function call(path, method = "GET", data, headers = {}) {
  const request = new Request("https://example.invalid/api/" + path, {
    method, headers, body: data && JSON.stringify(data),
  });
  return worker.fetch(request, env, { waitUntil() {} });
}
const admin = "admin/stea-code/products";
const product = "stea-code/products/unit";
const write = (suffix, method, data) => call(admin + suffix, method, data, { Authorization: "Bearer " + owner });
const home = async (query = "") => (await call("stea-code/catalog?scope=homepage&limit=10" + query)).json();

test("publish, filter, edit and withdraw across a warmed cache", async () => {
  assert.equal((await call(admin, "POST", {})).status, 403);
  assert.equal((await home()).total, 0);
  const data = { id: "unit", titleEn: "Amber Button", category: "Buttons", homepageVisible: true,
    status: "published", pricingType: "premium", price: 10, protectedFiles: [{ name: "index.js", content: "fixture" }] };
  assert.equal((await write("", "POST", data)).status, 201);
  assert.equal((await write("", "POST", { ...data, titleEn: "Duplicate" })).status, 409);
  const card = (await home()).products[0];
  assert.equal(card.titleEn, data.titleEn);
  assert.equal(card.price, 0);
  assert.equal(card.pricingType, "free");
  assert.equal((await home("&category=Buttons")).total, 1);
  assert.equal((await home("&search=Amber")).total, 1);
  assert.equal((await home("&category=Other")).total, 0);
  assert.equal((await (await call(product + "/free-content")).json()).product.files[0].content, "fixture");
  assert.equal((await call(product + "/download")).status, 401);
  assert.equal((await write("/unit", "PATCH", { titleEn: "Edited" })).status, 200);
  assert.equal((await home()).products[0].titleEn, "Edited");
  assert.equal((await write("/unit", "PATCH", { status: "draft" })).status, 200);
  assert.equal((await home()).total, 0);
  for (const suffix of ["", "/preview", "/preview-card", "/free-content", "/access", "/sales-page", "/book-content", "/download"]) {
    assert.equal((await call(product + suffix)).status, 404, suffix);
  }
  assert.equal((await write("/unit", "PATCH", { status: "published" })).status, 200);
  assert.equal((await home()).total, 1);
  assert.equal((await write("/unit", "DELETE")).status, 200);
  assert.equal((await home()).total, 0);
  assert.equal((await call(product + "/free-content")).status, 404);
});

test("free-only checkout and package policy", async () => {
  for (const path of ["checkout", "checkout-product", "orders"]) {
    assert.equal((await call("stea-code/" + path, "POST", {})).status, 410);
  }
  assert.equal((await call("stea-code/media/products/unit/packages/test.zip")).status, 404);
});

test("verified sign-in, single consumption, retry limits and session restoration", async () => {
  const email = "reader@example.invalid";
  const send = () => call("auth/send-code", "POST", { email });
  assert.equal((await call("auth/login-email", "POST", { email })).status, 410);
  assert.equal((await send()).status, 503);
  assert.equal((await (await call("auth/me", "GET", undefined, { "Cf-Access-Authenticated-User-Email": email })).json()).email, null);
  let code;
  env.RESEND_API_KEY = "fixture";
  globalThis.fetch = async (_, init) => {
    code = JSON.parse(init.body).text.match(/\d{6}/)[0];
    return Response.json({});
  };
  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 429);
  const verify = (value) => call("auth/verify-code", "POST", { email, code: value });
  const responses = await Promise.all([verify(code), verify(code)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 401]);
  const cookie = responses.find(r => r.ok).headers.get("set-cookie").split(";")[0];
  assert.equal((await (await call("auth/me", "GET", undefined, { cookie })).json()).email, email);
  sql.exec("UPDATE verification_codes SET created_at = '2000-01-01'");
  assert.equal((await send()).status, 200);
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) assert.equal((await verify(wrong)).status, 401);
  assert.equal((await verify(code)).status, 401);
});
