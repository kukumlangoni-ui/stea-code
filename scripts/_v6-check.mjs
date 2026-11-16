// Verify the 4 fixes: frameless premium image cards, broken-image fallback,
// flashlight preview iframe in scene 2, and the locked/fading portal handoff.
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

const COLORS = ["#4d5cff", "#9a5cf6", "#d84fa5", "#f0ac3e", "#14935c", "#0d0b1a"];
const svgPoster = (i) => `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="${COLORS[i % COLORS.length]}22"/><rect x="30" y="40" width="420" height="150" rx="16" fill="${COLORS[i % COLORS.length]}"/><text x="240" y="240" font-family="Arial" font-size="30" font-weight="bold" fill="#0d0b1a" text-anchor="middle">Real Component ${i}</text></svg>`;

await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    const m = u.match(/\/api\/stea-code\/media\/poster(\d+)\.svg/);
    if (m) {
      // poster 2 deliberately 404s → must fall back to the gradient tile
      if (Number(m[1]) === 2) return req.respond({ status: 404, body: "nope" });
      return req.respond({ status: 200, contentType: "image/svg+xml", body: svgPoster(Number(m[1])) });
    }
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: Array.from({ length: 6 }, (_, i) => ({ id: "p" + i, slug: "s" + i, titleEn: "Real Component " + i, category: "Cards", tab: "components", pricingType: "free", status: "published", homepageVisible: true, previewMode: "poster", posterImageUrl: "/api/stea-code/media/poster" + i + ".svg" })), globalTotal: 387 }) });
  } catch {}
  req.continue();
});

const wd = setTimeout(() => { console.error("WATCHDOG"); process.exit(2); }, 200000);
wd.unref?.();

const go = async (f, wait = 1700) => {
  await page.evaluate((fr) => {
    const runway = document.querySelector(".sc-v5-runway");
    const top = runway.getBoundingClientRect().top + scrollY;
    const h = runway.offsetHeight - innerHeight;
    window.scrollTo({ top: top + h * fr, behavior: "instant" });
  }, f);
  await new Promise((r) => setTimeout(r, wait));
};

try {
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 90000 });
  await page.waitForSelector(".sc-v5-stage", { timeout: 30000 });
  await page.waitForFunction(() => document.querySelectorAll(".sc-v5-tc.sc-v5-real").length >= 6, { timeout: 30000 });
  await new Promise((r) => setTimeout(r, 1800));

  // ── 1. tunnel card treatment ──────────────────────────────────────────
  await go(0.36);
  const cards = await page.evaluate(() => {
    const first = document.querySelector(".sc-v5-tc.sc-v5-real");
    const img = first?.querySelector("img");
    const cap = first?.querySelector(".sc-v5-real-cap");
    const cs = first ? getComputedStyle(first) : null;
    const ics = img ? getComputedStyle(img) : null;
    return {
      real: document.querySelectorAll(".sc-v5-tc.sc-v5-real").length,
      shots: document.querySelectorAll(".sc-v5-tc.sc-v5-shot").length,
      capped: document.querySelectorAll(".sc-v5-real .sc-v5-real-cap").length,
      cardPadding: cs?.padding,
      cardBg: cs?.backgroundColor,
      cardBorder: cs?.borderTopWidth,
      imgRadius: ics?.borderTopLeftRadius,
      imgShadow: ics?.boxShadow?.slice(0, 60),
      capPosition: cap ? getComputedStyle(cap).position : null,
      capRadius: cap ? getComputedStyle(cap).borderTopLeftRadius : null,
      brokenVisible: Array.from(document.querySelectorAll(".sc-v5-real img, .sc-v5-shot img"))
        .filter((i) => i.style.display !== "none" && i.complete && i.naturalWidth === 0).length,
      nopic: document.querySelectorAll(".sc-v5-nopic").length,
      imgLoaded: Array.from(document.querySelectorAll(".sc-v5-real img")).filter((i) => i.naturalWidth > 0).length,
    };
  });
  console.log("cards:", JSON.stringify(cards));
  await page.screenshot({ path: "/tmp/v6-cards.png" });

  // ── 2. scene 2 flashlight preview ─────────────────────────────────────
  await go(0.63);
  const pv = await page.evaluate(() => {
    const f = document.querySelector(".sc-v5-pv-frame iframe");
    return {
      frame: Boolean(document.querySelector(".sc-v5-pv-frame")),
      src: f?.getAttribute("src"),
      rect: f ? { w: Math.round(f.getBoundingClientRect().width), h: Math.round(f.getBoundingClientRect().height) } : null,
      oldGlow: Boolean(document.querySelector(".sc-v5-glow")),
      url: document.querySelector(".sc-v5-url")?.textContent,
    };
  });
  console.log("scene2:", JSON.stringify(pv));
  const frames = page.frames().filter((fr) => fr.url().includes("flashlight-city"));
  if (frames[0]) {
    const inner = await frames[0].evaluate(() => ({
      stage: Boolean(document.querySelector(".stea-stage")),
      container: Boolean(document.querySelector(".container")),
      anim: getComputedStyle(document.querySelector(".container"), "::before").animationName,
      h: Math.round(document.querySelector(".stea-stage").getBoundingClientRect().height),
    }));
    console.log("flashlight-inner:", JSON.stringify(inner));
  } else {
    console.log("flashlight-inner: FRAME NOT LOADED");
  }
  await page.screenshot({ path: "/tmp/v6-scene2.png" });

  // ── 3. portal handoff: locked + fades, sheet never drops ──────────────
  const handoff = async (deltaFromEnd) => page.evaluate((d) => {
    const runway = document.querySelector(".sc-v5-runway");
    const top = runway.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + runway.offsetHeight - innerHeight + d, behavior: "instant" });
    return null;
  }, deltaFromEnd);

  await go(0.97);
  const atPortal = await page.evaluate(() => {
    const st = document.querySelector(".sc-v5-stage");
    const s3 = document.querySelector(".sc-v5-s3");
    return {
      stageOpacity: getComputedStyle(st).opacity,
      stageVisibility: getComputedStyle(st).visibility,
      portalOpacity: getComputedStyle(s3).opacity,
      sheetTf: document.getElementById("trending").style.transform || "(none)",
      sheetMt: document.getElementById("trending").style.marginTop || "(none)",
    };
  });
  console.log("at-portal:", JSON.stringify(atPortal));

  // step through the end in 40px increments and record sheet position deltas;
  // it must only ever move UP (top decreasing) — never drop back down.
  const path = [];
  await handoff(-300);
  await new Promise((r) => setTimeout(r, 900));
  for (let i = 0; i < 16; i++) {
    await handoff(-300 + i * 70);
    await new Promise((r) => setTimeout(r, 260));
    const s = await page.evaluate(() => ({
      top: Math.round(document.getElementById("trending").getBoundingClientRect().top),
      op: Number(getComputedStyle(document.querySelector(".sc-v5-stage")).opacity).toFixed(2),
      scroll: Math.round(scrollY),
    }));
    path.push(s);
  }
  const drops = path.filter((p, i) => i > 0 && p.top > path[i - 1].top + 2);
  console.log("handoff-path:", JSON.stringify(path));
  console.log("drops(down-moves):", drops.length);
  await page.screenshot({ path: "/tmp/v6-handoff.png" });

  await handoff(900);
  await new Promise((r) => setTimeout(r, 1200));
  const after = await page.evaluate(() => ({
    sheetMt: document.getElementById("trending").style.marginTop || "(none)",
    sheetTf: document.getElementById("trending").style.transform || "(none)",
    stageVisible: getComputedStyle(document.querySelector(".sc-v5-stage")).visibility,
    trendingTop: Math.round(document.getElementById("trending").getBoundingClientRect().top),
    cards: document.querySelectorAll(".sc-code-card").length,
  }));
  console.log("after:", JSON.stringify(after));
  await page.screenshot({ path: "/tmp/v6-after.png" });

  // scroll back up — everything must restore
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await new Promise((r) => setTimeout(r, 1200));
  const back = await page.evaluate(() => ({
    stageVisible: getComputedStyle(document.querySelector(".sc-v5-stage")).visibility,
    stageOpacity: getComputedStyle(document.querySelector(".sc-v5-stage")).opacity,
    sheetMt: document.getElementById("trending").style.marginTop || "(none)",
    sheetTf: document.getElementById("trending").style.transform || "(none)",
  }));
  console.log("back-up:", JSON.stringify(back));

  clearTimeout(wd);
  await browser.close().catch(() => {});
  process.exit(0);
} catch (e) {
  console.error("FAIL", e.message);
  process.exit(1);
}
