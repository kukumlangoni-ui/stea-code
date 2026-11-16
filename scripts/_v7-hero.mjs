import puppeteer from "puppeteer";
const b = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await p.setRequestInterception(true);
p.on("request", (r) => { const u = r.url(); if (/fundingchoices|googlesyndication|gtag|ezoic|doubleclick|adsbygoogle/.test(u)) return r.abort(); r.continue(); });
await p.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await p.waitForSelector(".sc-hero-v4", { timeout: 30000 });
await new Promise(r => setTimeout(r, 2500));
const state = await p.evaluate(() => ({
  tiles: document.querySelectorAll(".sc-v4-tile").length,
  tilesBox: document.querySelectorAll(".sc-v4-tiles").length,
  stack: document.querySelectorAll(".sc-v4-stack").length,
  searchVisible: Boolean(document.querySelector(".sc-v4-center input, .sc-v4-center form, .sc-v4-search")),
  ctas: document.querySelectorAll(".sc-v4-ctas a, .sc-v4-center a").length,
  cardImages404: performance.getEntriesByType("resource").filter(e => e.name.includes("card-") && e.responseStatus >= 400).length,
}));
console.log(JSON.stringify(state));
await p.screenshot({ path: "/tmp/v7-hero.png" });
await b.close();
