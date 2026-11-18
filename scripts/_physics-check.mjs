import puppeteer from "puppeteer";
const BASE = "http://127.0.0.1:4173";
const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new", args: ["--no-sandbox"], defaultViewport: { width: 1440, height: 940 },
});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on("request", (req) => {
  if (/fundingchoices|googlesyndication|doubleclick|googleadservices|adservice|pagead|consent|gtag|googletagmanager|analytics/.test(req.url()) || req.url().includes("/api/log-error")) return req.abort();
  req.continue();
});
await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
await new Promise((r) => setTimeout(r, 4000));
const readMax = () => page.evaluate(() => {
  let max = 0;
  document.querySelectorAll(".sc-v4-tile").forEach((t) => {
    const m = new DOMMatrixReadOnly(t.style.transform === "" ? "none" : t.style.transform.replace(/calc\(var\([^)]+\)\s*\+\s*/g, "").replace("deg))", "deg)"));
    max = Math.max(max, Math.hypot(m.m41 || 0, m.m42 || 0));
  });
  return Math.round(max);
});
// sweep the cursor through the hero, sampling DURING the motion
let peak = 0;
await page.mouse.move(180, 180);
for (let i = 0; i <= 30; i++) {
  await page.mouse.move(180 + i * 38, 200 + Math.sin(i / 2.6) * 150, { steps: 2 });
  await new Promise((r) => setTimeout(r, 24));
  peak = Math.max(peak, await readMax());
}
console.log("peak sticker displacement during sweep:", peak, "px");
await page.screenshot({ path: "/tmp/hero-physics-mid.png" });
// let everything spring home, then confirm rest state
await new Promise((r) => setTimeout(r, 3000));
const rest = await page.evaluate(() => {
  const t = document.querySelector(".sc-v4-tile.t1");
  const m = new DOMMatrixReadOnly(t.style.transform === "" ? "none" : t.style.transform.replace(/calc\(var\([^)]+\)\s*\+\s*/g, "").replace("deg))", "deg)"));
  return Math.round(Math.hypot(m.m41 || 0, m.m42 || 0));
});
console.log("displacement after settle:", rest, "px (should be ~0)");
await page.screenshot({ path: "/tmp/hero-v3-desktop.png" });
await page.setViewport({ width: 390, height: 844 });
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: "/tmp/hero-v3-mobile.png" });
await browser.close().catch(() => {});
process.exit(0);
