import puppeteer from "puppeteer";
const browser = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.setRequestInterception(true);
page.on("request", (req) => {
  const u = req.url();
  try {
    if (/fundingchoices|googlesyndication|googletagmanager|ezoic|adsbygoogle|doubleclick/.test(u)) return req.abort();
    if (u.includes("/api/stea-code/media/")) return req.respond({ status: 200, contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
    if (u.includes("/api/stea-code/catalog")) return req.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: Array.from({length:4},(_,i)=>({id:"p"+i,slug:"s"+i,titleEn:"Test Component "+i,category:"Cards",tab:"components",pricingType:"free",status:"published",homepageVisible:true,previewMode:"poster",posterImageUrl:"/x"+i+".png"})), globalTotal: 4 }) });
  } catch {}
  req.continue();
});
await page.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 60000 });
await page.waitForSelector(".sc-code-card--v2", { timeout: 30000 });
await page.evaluate(() => document.querySelector(".sc-code-card--v2").scrollIntoView({ block: "center" }));
await new Promise(r => setTimeout(r, 1500));
await page.screenshot({ path: "/tmp/premium-mobile.png" });
console.log("ok, cards:", await page.evaluate(() => document.querySelectorAll(".sc-code-card--v2").length));
await browser.close().catch(()=>{});
process.exit(0);
