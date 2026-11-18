import puppeteer from "puppeteer";
const browser = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
  req.continue();
});
await page.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForSelector(".sc-v5-stage", { timeout: 30000 });
await page.evaluate(() => {
  const runway = document.querySelector(".sc-v5-runway");
  const top = runway.getBoundingClientRect().top + scrollY;
  window.scrollTo({ top: top + (runway.offsetHeight - innerHeight) * 0.3, behavior: "instant" });
});
await new Promise(r => setTimeout(r, 1800));
const dbg = await page.evaluate(() => {
  const stage = document.querySelector(".sc-v5-stage");
  const sr = stage.getBoundingClientRect();
  const big = document.querySelector(".sc-v5-big");
  const scene = document.querySelector(".sc-v5-s1");
  const cs = big ? getComputedStyle(big) : null;
  const scs = scene ? getComputedStyle(scene) : null;
  const cnt = document.querySelector(".sc-v5-count");
  const cr = cnt?.getBoundingClientRect();
  const hero = document.querySelector(".sc-hero-v4");
  return {
    stageRect: { top: sr.top, height: sr.height },
    sceneRect: scene?.getBoundingClientRect().top,
    sceneOpacity: scs?.opacity,
    sceneVisibility: scs?.visibility,
    bigExists: Boolean(big),
    bigFill: cs?.webkitTextFillColor,
    bigColor: cs?.color,
    bigFont: cs?.fontSize,
    bigBgImage: cs?.backgroundImage.slice(0, 60),
    countRect: cr ? { top: cr.top, h: cr.height, w: cr.width } : null,
    heroOpacity: hero ? getComputedStyle(hero).opacity : null,
    heroVisibility: hero ? getComputedStyle(hero).visibility : null,
  };
});
console.log(JSON.stringify(dbg, null, 2));
await browser.close().catch(()=>{});
process.exit(0);
