// Verify the PRODUCTION deployment of the hero scroll showcase.
import puppeteer from "puppeteer";

const URL = "https://steacode.pages.dev/";
const browser = await puppeteer.launch({
  headless: "new",
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
page.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 160)));

await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick|gatekeeperconsent|ezojs/.test(u)) return req.abort();
  req.continue();
});

const wd = setTimeout(() => { console.error("WATCHDOG"); process.exit(2); }, 150000);
wd.unref?.();

try {
  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector(".sc-v5-stage", { timeout: 40000 });
  await new Promise((r) => setTimeout(r, 3000));

  const go = async (f) => {
    await page.evaluate((fr) => {
      const runway = document.querySelector(".sc-v5-runway");
      const top = runway.getBoundingClientRect().top + scrollY;
      const h = runway.offsetHeight - innerHeight;
      window.scrollTo({ top: top + h * fr, behavior: "instant" });
    }, f);
    await new Promise((r) => setTimeout(r, 1800));
  };

  await go(0.42);
  const live = await page.evaluate(() => ({
    liveCards: document.querySelectorAll(".sc-v5-tc.sc-v5-live").length,
    liveLoaded: Array.from(document.querySelectorAll(".sc-v5-live iframe")).filter((f) => {
      const s = f.getAttribute("src") || "";
      return s.includes("/hero-live/");
    }).length,
    shotCards: document.querySelectorAll(".sc-v5-tc.sc-v5-shot").length,
    realCards: document.querySelectorAll(".sc-v5-tc.sc-v5-real").length,
    counter: document.querySelector(".sc-v5-cnt")?.textContent,
  }));
  console.log("tunnel:", JSON.stringify(live));
  await page.screenshot({ path: "/tmp/prod-tunnel.png" });

  // release past the runway: iframes must be released (about:blank) and the
  // products section must be in normal flow.
  await page.evaluate(() => {
    const runway = document.querySelector(".sc-v5-runway");
    const top = runway.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + runway.offsetHeight - innerHeight + 520, behavior: "instant" });
  });
  await new Promise((r) => setTimeout(r, 1800));
  const rel = await page.evaluate(() => ({
    releasedIframes: Array.from(document.querySelectorAll(".sc-v5-live iframe")).every((f) => f.getAttribute("src") === "about:blank"),
    trendingTop: Math.round(document.getElementById("trending").getBoundingClientRect().top),
    cardCount: document.querySelectorAll(".sc-code-card").length,
  }));
  console.log("release:", JSON.stringify(rel));
  await page.screenshot({ path: "/tmp/prod-release.png" });

  const mem = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null));
  console.log("heapMB:", mem);
} finally {
  await browser.close();
}
