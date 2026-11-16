import puppeteer from "puppeteer";
const b = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await p.setRequestInterception(true);
p.on("request", (r) => { const u = r.url(); if (/fundingchoices|googlesyndication|gtag|ezoic|doubleclick|adsbygoogle/.test(u)) return r.abort(); r.continue(); });
await p.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await p.waitForSelector(".sc-v4-title", { timeout: 30000 });
await new Promise(r => setTimeout(r, 2500));
const t = await p.evaluate(() => ({
  title: document.querySelector(".sc-v4-title")?.innerText,
  rotator: document.querySelectorAll(".sc-v4-rotator, .sc-v4-word").length,
}));
console.log(JSON.stringify(t));
await p.screenshot({ path: "/tmp/v8-hero.png" });
await b.close();
