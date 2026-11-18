import puppeteer from "puppeteer";
const browser = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    const m = u.match(/\/api\/stea-code\/media\/poster(\d+)\.svg/);
    if (m) return req.respond({ status: 200, contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="#eee"/><rect x="30" y="40" width="420" height="150" rx="16" fill="#4d5cff"/></svg>` });
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: Array.from({ length: 12 }, (_, i) => ({ id: "p" + i, slug: "s" + i, titleEn: "Real Component " + i, category: "Cards", tab: "components", pricingType: "free", status: "published", homepageVisible: true, previewMode: "poster", posterImageUrl: "/api/stea-code/media/poster" + i + ".svg" })), globalTotal: 12 }) });
  } catch {}
  req.continue();
});
await page.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForFunction(() => document.querySelectorAll(".sc-v5-tc.sc-v5-real").length >= 6, { timeout: 30000 });
for (const frac of [0.08, 0.13, 0.155]) {
  await page.evaluate((f) => {
    const runway = document.querySelector(".sc-v5-runway");
    const top = runway.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + (runway.offsetHeight - innerHeight) * f, behavior: "instant" });
  }, frac);
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: `/tmp/v5-trans-${String(frac).replace(".", "_")}.png` });
}
console.log("ok");
await browser.close().catch(()=>{});
process.exit(0);
