import puppeteer from "puppeteer";
const BASE = "http://127.0.0.1:4173";
const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new", args: ["--no-sandbox"], defaultViewport: { width: 1440, height: 940 },
});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  if (/fundingchoices|googlesyndication|doubleclick|googleadservices|adservice|pagead|consent|gtag|googletagmanager|analytics/.test(u) || u.includes("/api/log-error")) {
    return req.abort();
  }
  req.continue();
});
await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
await new Promise((r) => setTimeout(r, 4000));
// report any remaining fixed overlays, then nuke them
const overlays = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll("body > *").forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.position === "fixed" && el.offsetHeight > 100) out.push(el.tagName + "." + String(el.className).slice(0, 60));
  });
  document.querySelectorAll("body > *").forEach((el) => {
    const cs = getComputedStyle(el);
    const isHero = el.classList && String(el.className).includes("sc-market-hero");
    if (cs.position === "fixed" && !isHero && el.offsetHeight > 100) el.remove();
  });
  document.querySelectorAll("*").forEach((el) => {
    if (el.id === "trending") return;
  });
  return out;
});
console.log("removed overlays:", JSON.stringify(overlays));
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: "/tmp/hero-v3-desktop.png" });
await page.setViewport({ width: 390, height: 844 });
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: "/tmp/hero-v3-mobile.png" });
await browser.close();
