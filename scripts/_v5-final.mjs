import puppeteer from "puppeteer";
const browser = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    if (u.includes("/api/stea-code/media/")) return req.respond({ status: 200, contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: Array.from({ length: 6 }, (_, i) => ({ id: "p" + i, slug: "s" + i, titleEn: "Test Component " + i, category: "Cards", tab: "components", pricingType: "free", status: "published", homepageVisible: true, previewMode: "poster", posterImageUrl: "/x" + i + ".png" })), globalTotal: 6 }) });
  } catch {}
  req.continue();
});
await page.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForSelector(".sc-v5-stage", { timeout: 30000 });
await new Promise(r => setTimeout(r, 2500));
await page.screenshot({ path: "/tmp/v5-start.png" });
// end of runway + 300px into the grid
await page.evaluate(() => {
  const runway = document.querySelector(".sc-v5-runway");
  const top = runway.getBoundingClientRect().top + scrollY;
  window.scrollTo({ top: top + runway.offsetHeight - innerHeight + 300, behavior: "instant" });
});
await new Promise(r => setTimeout(r, 1800));
await page.screenshot({ path: "/tmp/v5-grid.png" });
console.log("done");
await browser.close().catch(()=>{});
process.exit(0);
