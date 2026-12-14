// Paid initiation retired by owner. Keep historical fulfillment and reads covered.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const server = readFileSync("server.ts", "utf8");
const worker = readFileSync("workers/stea-api/src/index.ts", "utf8");

test("checkout is retired before Express can proxy writes", () => {
  const disabled = server.indexOf("CHECKOUT_DISABLED");
  assert.ok(disabled > 0 && disabled < server.indexOf('app.use("/api/stea-code"'));
  assert.doesNotMatch(server, /stripe\.paymentIntents\.create/);
  assert.doesNotMatch(worker, /import .*from ".\/routes\/checkout/);
});
test("historical webhook authenticates and deduplicates before fulfillment", () => {
  const webhook = server.slice(server.indexOf('app.post("/api/stea-code/stripe/webhook"'), server.indexOf('app.post("/api/stea-code/webhook"'));
  assert.match(webhook, /if \(!webhookSecret\).*503/);
  assert.match(webhook, /if \(!sig\).*400/);
  assert.match(webhook, /constructEvent[\s\S]+runTransaction[\s\S]+tx.get\(eventRef\)[\s\S]+order.stripePaymentIntentId !== intent.id[\s\S]+status: "paid"[\s\S]+stea_code_entitlements[\s\S]+tx.create\(eventRef/);
});
test("historical order reads enforce ownership and the purchases endpoint remains", () => {
  assert.match(server, /order.userId !== user.uid[\s\S]*?status\(403\)/);
  assert.match(worker, /apiPath === "\/stea-code\/purchases" && method === "GET"/);
});
