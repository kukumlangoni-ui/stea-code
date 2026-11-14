import puppeteer from "puppeteer";

const FIXTURE = {
  ok: true,
  product: {
    id: "p1", slug: "aurora-pricing-table",
    titleEn: "Aurora Pricing Table", titleZh: "",
    shortDescriptionEn: "Three-tier SaaS pricing.",
    category: "Portfolios", subcategory: "", tab: "layouts",
    productType: "template", pricingType: "free",
    tags: [], frameworks: ["React"], views: 10, likes: 5, featured: false,
    posterImageUrl: "/api/stea-code/media/products/p1/poster/poster-1.png",
    status: "published",
  },
};

const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  defaultViewport: { width: 1400, height: 900 },
});
const page = await browser.newPage();
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
await page.setRequestInterception(true);
page.on("request", (req) => {
  const url = req.url();
  try {
    if (url.includes("/api/stea-code/media/")) return req.respond({ status: 200, contentType: "image/png", body: PIXEL });
    if (url.includes("/api/stea-code/products/aurora-pricing-table")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify(FIXTURE) });
  } catch {}
  req.continue();
});
page.on("console", (m) => { const t = m.text(); if (/copy-image|download-image|Failed|error/i.test(t)) console.log("[console]", t.slice(0, 200)); });

await page.goto("http://127.0.0.1:4173/products/aurora-pricing-table", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForSelector(".sc-detail-action--image", { timeout: 20000 });
await new Promise((r) => setTimeout(r, 1000));

// Click Copy Image while signed out → member gate should open
await page.click(".sc-detail-action--image");
await new Promise((r) => setTimeout(r, 1200));
const gate1 = await page.evaluate(() => document.body.innerText.match(/sign in|continue with email|welcome back|email address/i)?.[0] || "NO GATE TEXT");
console.log("after Copy Image click (signed out):", gate1);

// Close gate if possible
await page.keyboard.press("Escape");
await new Promise((r) => setTimeout(r, 800));

// Click Download Image signed out
await page.click(".sc-detail-action--download");
await new Promise((r) => setTimeout(r, 1200));
const gate2 = await page.evaluate(() => document.body.innerText.match(/sign in|continue with email|welcome back|email address/i)?.[0] || "NO GATE TEXT");
console.log("after Download Image click (signed out):", gate2);

// Now simulate a signed-in user by injecting into the auth hook — check what the hook reads.
// We'll instead directly call the pipeline: evaluate fetch+blob+download inside the page context.
console.log("--- simulating signed-in download pipeline in page context ---");
const dlResult = await page.evaluate(async () => {
  try {
    const resp = await fetch("/api/stea-code/media/products/p1/poster/poster-1.png", { credentials: "same-origin" });
    if (!resp.ok) return "fetch failed " + resp.status;
    const blob = await resp.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl; a.download = "test-poster.png";
    document.body.appendChild(a); a.click(); a.remove();
    return "anchor download triggered, blob size " + blob.size + " type " + blob.type;
  } catch (e) { return "error: " + e.message; }
});
console.log("pipeline:", dlResult);

// clipboard write test in this context
const clipResult = await page.evaluate(async () => {
  try {
    const resp = await fetch("/api/stea-code/media/products/p1/poster/poster-1.png");
    const blob = await resp.blob();
    if (typeof ClipboardItem === "undefined") return "ClipboardItem undefined";
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return "clipboard write OK";
  } catch (e) { return "clipboard error: " + e.name + " " + e.message; }
});
console.log("clipboard:", clipResult);
await browser.close();
