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
const dbg = await page.evaluate(() => {
  const runway = document.querySelector(".sc-v5-runway");
  const next = runway.nextElementSibling;
  const cs = getComputedStyle(next);
  return {
    nextTag: next.tagName,
    nextId: next.id,
    nextClass: next.className,
    bg: cs.backgroundColor,
    bgImage: cs.backgroundImage.slice(0, 80),
    radius: cs.borderRadius,
    margin: cs.marginTop,
    zIndex: cs.zIndex,
    position: cs.position,
  };
});
console.log(JSON.stringify(dbg, null, 2));
await browser.close().catch(()=>{});
process.exit(0);
