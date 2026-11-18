// Screenshots the homepage product grid with the premium card skin.
// Stubs the catalog API with fixture products; blocks consent/ads noise.
import puppeteer from "puppeteer";

const URL = "http://localhost:5199/";
const out = process.argv[2] || "/tmp/premium-skin";

const FIXTURES = Array.from({ length: 9 }, (_, i) => ({
  id: `p${i}`, slug: `slug-${i}`,
  titleEn: ["Action Menu Card", "Radial Tool Menu", "Neumorphic Social Post", "Interactive Flip Card", "6-Digit OTP Card", "Enterprise Dashboard", "Glow Button", "Pricing Panel", "Floating Input"][i] + " — Premium Component",
  category: ["Navigation", "Navigation", "Forms", "Cards", "Forms", "Cards", "Buttons", "Cards", "Inputs"][i],
  tab: "components", pricingType: i % 3 === 0 ? "free" : "paid",
  price: i % 3 === 0 ? 0 : 12 + i,
  status: "published", homepageVisible: true,
  likes: 17 + i * 3, views: 103 + i * 51,
  previewMode: "poster",
  posterImageUrl: `/api/stea-code/media/products/p${i}/poster/poster-1.png`,
}));

const PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

const browser = await puppeteer.launch({
  headless: "new",
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });

await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    if (u.includes("/api/stea-code/media/")) return req.respond({ status: 200, contentType: "image/png", body: PIXEL_PNG });
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: FIXTURES, globalTotal: FIXTURES.length }) });
  } catch { /* fall through */ }
  return req.continue();
});

const watchdog = setTimeout(() => { console.error("WATCHDOG"); process.exit(2); }, 150000);
watchdog.unref?.();

try {
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 90000 });
  await page.waitForSelector(".sc-code-card--v2", { timeout: 30000 });
  await new Promise((r) => setTimeout(r, 2000));
  await page.evaluate(() => document.querySelector(".sc-code-card--v2")?.scrollIntoView({ block: "center" }));
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: `${out}-grid.png` });

  const cards = await page.$$(".sc-code-card--v2");
  console.log("cards:", cards.length);
  if (cards[2]) {
    await cards[2].hover();
    await new Promise((r) => setTimeout(r, 900));
    await page.screenshot({ path: `${out}-hover.png` });
    const styles = await page.evaluate(() => {
      const c = document.querySelectorAll(".sc-code-card--v2")[2];
      const w = getComputedStyle(c);
      const p = c.querySelector(".sc-code-card__preview-wrap");
      const pw = p ? getComputedStyle(p) : null;
      const t = c.querySelector(".sc-code-card__title");
      const cat = c.querySelector(".sc-code-card__category");
      const cap = c.querySelector(".sc-code-card__caption");
      return {
        card: { radius: w.borderRadius, border: w.borderColor, overflow: w.overflow, shadow: w.boxShadow.slice(0, 100) },
        wrap: pw ? { radius: pw.borderRadius, border: pw.borderWidth } : null,
        title: t ? getComputedStyle(t).color : null,
        category: cat ? getComputedStyle(cat).textTransform + " / " + getComputedStyle(cat).color : null,
        captionPad: cap ? getComputedStyle(cap).padding : null,
      };
    });
    console.log(JSON.stringify(styles, null, 2));
  }
  clearTimeout(watchdog);
  await browser.close().catch(() => {});
  process.exit(0);
} catch (e) {
  console.error("FAIL", e.message);
  process.exit(1);
}
