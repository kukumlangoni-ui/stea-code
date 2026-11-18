// Scroll-through verification for the hero scroll showcase (sc-v5).
// Scrolls the runway in steps, screenshots each scene, checks scene states.
import puppeteer from "puppeteer";

const URL = "http://localhost:5199/";
const browser = await puppeteer.launch({
  headless: "new",
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
page.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 200)));

const COLORS = ["#4d5cff", "#9a5cf6", "#d84fa5", "#f0ac3e", "#14935c", "#0d0b1a", "#7db4ff", "#db2777", "#22c55e", "#7c3aed", "#e19623", "#2563eb"];
const svgPoster = (i) => `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="${COLORS[i % COLORS.length]}22"/><rect x="30" y="40" width="420" height="150" rx="16" fill="${COLORS[i % COLORS.length]}"/><text x="240" y="240" font-family="Arial" font-size="30" font-weight="bold" fill="#0d0b1a" text-anchor="middle">Real Component ${i}</text></svg>`;

await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    const m = u.match(/\/api\/stea-code\/media\/poster(\d+)\.svg/);
    if (m) return req.respond({ status: 200, contentType: "image/svg+xml", body: svgPoster(Number(m[1])) });
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: Array.from({ length: 12 }, (_, i) => ({ id: "p" + i, slug: "s" + i, titleEn: "Real Component " + i, category: "Cards", tab: "components", pricingType: "free", status: "published", homepageVisible: true, previewMode: "poster", posterImageUrl: "/api/stea-code/media/poster" + i + ".svg" })), globalTotal: 12 }) });
  } catch {}
  req.continue();
});

const watchdog = setTimeout(() => { console.error("WATCHDOG"); process.exit(2); }, 180000);
watchdog.unref?.();

try {
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 90000 });
  await page.waitForSelector(".sc-v5-stage", { timeout: 30000 });
  // wait until the engine has re-captured the real catalog cards
  await page.waitForFunction(() => document.querySelectorAll(".sc-v5-tc.sc-v5-real").length >= 6, { timeout: 30000 });
  await new Promise((r) => setTimeout(r, 1500));

  const info = await page.evaluate(() => ({
    runwayHeight: document.querySelector(".sc-v5-runway")?.offsetHeight,
    stagePosition: getComputedStyle(document.querySelector(".sc-v5-stage")).position,
    scenes: document.querySelectorAll(".sc-v5-scene").length,
    tunnelCards: document.querySelectorAll(".sc-v5-tc").length,
    realCards: document.querySelectorAll(".sc-v5-tc.sc-v5-real").length,
    pvImg: Boolean(document.querySelector(".sc-v5-pv-img")),
    pvImgSrc: document.querySelector(".sc-v5-pv-img")?.getAttribute("src") || null,
    urlLabel: document.querySelector(".sc-v5-url")?.textContent,
    pillGone: !document.querySelector(".sc-v4-pill"),
    wordFilter: getComputedStyle(document.querySelector(".sc-v4-word")).filter,
    liveCards: document.querySelectorAll(".sc-v5-tc.sc-v5-live").length,
    liveSrc: Array.from(document.querySelectorAll(".sc-v5-live iframe")).map((f) => f.getAttribute("src")),
    shotCards: document.querySelectorAll(".sc-v5-tc.sc-v5-shot").length,
  }));
  console.log("info:", JSON.stringify(info));

  const stops = [
    [0.02, "s0-hero"],
    [0.3, "s1-tunnel"],
    [0.42, "s1-counter"],
    [0.62, "s2-build"],
    [0.72, "s2-copied"],
    [0.93, "s3-portal"],
    [0.985, "s3-sheetrise"],
  ];
  for (const [frac, name] of stops) {
    await page.evaluate((f) => {
      const runway = document.querySelector(".sc-v5-runway");
      const top = runway.getBoundingClientRect().top + scrollY;
      const h = runway.offsetHeight - innerHeight;
      window.scrollTo({ top: top + h * f, behavior: "instant" });
    }, frac);
    await new Promise((r) => setTimeout(r, 1600));
    await page.screenshot({ path: `/tmp/v5-${name}.png` });
    const state = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const vis = (s) => { const el = q(s); return el ? getComputedStyle(el).opacity : "none"; };
      return {
        s0: vis(".sc-hero-v4"),
        s1: vis(".sc-v5-s1"),
        s2: vis(".sc-v5-s2"),
        s3: vis(".sc-v5-s3"),
        cnt: q(".sc-v5-cnt")?.textContent,
        copied: q(".sc-v5-s2")?.classList.contains("copied"),
        sheetTf: document.getElementById("trending")?.style.transform || "(none)",
      };
    });
    console.log(name, JSON.stringify(state));
  }

  // FAST-SCROLL glitch test: jump instantly to the end of the runway. The
  // sheet rise is gated by smoothed progress, so within a moment the portal
  // must be fully revealed AND the sheet risen — no blank/cut frame.
  await page.evaluate(() => {
    const runway = document.querySelector(".sc-v5-runway");
    const top = runway.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + (runway.offsetHeight - innerHeight) * 0.999, behavior: "instant" });
  });
  await new Promise((r) => setTimeout(r, 1400));
  const fast = await page.evaluate(() => {
    const s3 = document.querySelector(".sc-v5-s3");
    const rv = document.querySelector(".sc-v5-s3 .sc-v5-rv");
    return {
      s3opacity: getComputedStyle(s3).opacity,
      rvOpacity: rv ? getComputedStyle(rv).opacity : "none",
      sheetTf: document.getElementById("trending")?.style.transform || "(none)",
    };
  });
  console.log("fast-scroll", JSON.stringify(fast));
  await page.screenshot({ path: "/tmp/v5-fast-end.png" });

  // release: scroll 500px past the runway end — sheet must be back in flow
  await page.evaluate(() => {
    const runway = document.querySelector(".sc-v5-runway");
    const top = runway.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + runway.offsetHeight - innerHeight + 500, behavior: "instant" });
  });
  await new Promise((r) => setTimeout(r, 1600));
  await page.screenshot({ path: "/tmp/v5-after-release.png" });
  const released = await page.evaluate(() => ({
    sheetTf: document.getElementById("trending")?.style.transform || "(none)",
    trendingTop: document.getElementById("trending")?.getBoundingClientRect().top,
    liveSrc: Array.from(document.querySelectorAll(".sc-v5-live iframe")).map((f) => f.getAttribute("src")),
  }));
  console.log("release", JSON.stringify(released));
  clearTimeout(watchdog);
  await browser.close().catch(() => {});
  process.exit(0);
} catch (e) {
  console.error("FAIL", e.message);
  process.exit(1);
}
