// Node 22.13+ with node:sqlite. Real Worker handlers, in-memory SQL, no remote I/O.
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
  if (/^(001|002|003|005|014|015)_/.test(file)) {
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
// Old baseline databases were provisioned with this column outside migrations.
if (!sql.prepare("PRAGMA table_info(products)").all().some(column => column.name === "tab")) {
  sql.exec("ALTER TABLE products ADD COLUMN tab TEXT DEFAULT 'components'");
}
sql.exec("INSERT INTO products(id,slug,status,homepageVisible,views,likes) VALUES('demo','fixture','published',1,1,1)");
process.env.STEA_API_BASE = "https://fixture.invalid";
globalThis.fetch = async (url, options) => {
  if (new URL(url).origin !== process.env.STEA_API_BASE) throw Error("External traffic disabled");
  return worker.fetch(new Request(url,options),env,{waitUntil() {}});
};
await import("../scripts/verify-engagement.mjs");
