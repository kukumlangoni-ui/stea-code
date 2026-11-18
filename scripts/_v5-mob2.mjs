import puppeteer from "puppeteer";
const browser = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    const m = u.match(/\/api\/stea-code\/media\/poster(\d+)\.svg/);
    if (m) return req.respond({ status: 200, contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="#eef"/><rect x="30" y="40" width="420" height="150" rx="16" fill="#9a5cf6"/></svg>` });
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: Array.from({ length: 12 }, (_, i) => ({ id: "p" + i, slug: "s" + i, titleEn: "Real Component " + i, category: "Cards", tab: "components", pricingType: "free", status: "published", homepageVisible: true, previewMode: "poster", posterImageUrl: "/api/stea-code/media/poster" + i + ".svg" })), globalTotal: 12 }) });
  } catch {}
  req.continue();
});
// mobile with real cards: tunnel scene
await page.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForFunction(() => document.querySelectorAll(".sc-v5-tc.sc-v5-real").length >= 6, { timeout: 30000 });
await page.evaluate(() => {
  const runway = document.querySelector(".sc-v5-runway");
  const top = runway.getBoundingClientRect().top + scrollY;
  window.scrollTo({ top: top + (runway.offsetHeight - innerHeight) * 0.3, behavior: "instant" });
});
await new Promise(r => setTimeout(r, 1500));
await page.screenshot({ path: "/tmp/v5-mob-tunnel.png" });
// sheet rise mobile
await page.evaluate(() => {
  const runway = document.querySelector(".sc-v5-runway");
  const top = runway.getBoundingClientRect().top + scrollY;
  window.scrollTo({ top: top + (runway.offsetHeight - innerHeight) * 0.99, behavior: "instant" });
});
await new Promise(r => setTimeout(r, 1500));
await page.screenshot({ path: "/tmp/v5-mob-sheet.png" });
// reduced motion static
const page2 = await browser.newPage();
await page2.setViewport({ width: 1440, height: 900 });
await page2.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
await page2.setRequestInterception(true);
page2.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    const m = u.match(/\/api\/stea-code\/media\/poster(\d+)\.svg/);
    if (m) return req.respond({ status: 200, contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="#eef"/><rect x="30" y="40" width="420" height="150" rx="16" fill="#4d5cff"/></svg>` });
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: Array.from({ length: 12 }, (_, i) => ({ id: "p" + i, slug: "s" + i, titleEn: "Real Component " + i, category: "Cards", tab: "components", pricingType: "free", status: "published", homepageVisible: true, previewMode: "poster", posterImageUrl: "/api/stea-code/media/poster" + i + ".svg" })), globalTotal: 12 }) });
  } catch {}
  req.continue();
});
await page2.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await page2.waitForFunction(() => document.querySelectorAll(".sc-v5-tc.sc-v5-real").length >= 6, { timeout: 30000 });
const rm = await page2.evaluate(() => ({
  rmClass: document.querySelector(".sc-v5-runway")?.classList.contains("sc-v5-rm"),
  realCardsVisible: Array.from(document.querySelectorAll(".sc-v5-real")).slice(0,3).every(el => getComputedStyle(el).opacity === "1"),
}));
console.log("reduced-motion:", JSON.stringify(rm));
await page2.evaluate(() => document.querySelector(".sc-v5-real")?.scrollIntoView({ block: "center" }));
await new Promise(r => setTimeout(r, 800));
await page2.screenshot({ path: "/tmp/v5-rm-cards.png" });
console.log("ok");
await browser.close().catch(()=>{});
process.exit(0);
