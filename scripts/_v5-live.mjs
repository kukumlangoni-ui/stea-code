import puppeteer from "puppeteer";
const browser = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
page.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 200)));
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
await page.waitForFunction(() => document.querySelectorAll(".sc-v5-tc.sc-v5-live").length >= 4, { timeout: 30000 });
await page.evaluate(() => {
  const runway = document.querySelector(".sc-v5-runway");
  const top = runway.getBoundingClientRect().top + scrollY;
  window.scrollTo({ top: top + (runway.offsetHeight - innerHeight) * 0.3, behavior: "instant" });
});
await new Promise((r) => setTimeout(r, 3000));
const state = await page.evaluate(() => ({
  liveSrc: Array.from(document.querySelectorAll(".sc-v5-live iframe")).map((f) => f.getAttribute("src")),
  loaded: Array.from(document.querySelectorAll(".sc-v5-live iframe")).map((f) => { try { return f.contentDocument ? "same-origin-ok" : "cross"; } catch { return "loaded"; } }),
}));
console.log(JSON.stringify(state, null, 1));
await page.screenshot({ path: "/tmp/v5-live-tunnel.png" });
const mem = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
console.log("heapMB:", mem);
await browser.close().catch(() => {});
process.exit(0);
