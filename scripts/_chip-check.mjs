import puppeteer from "puppeteer";
const b = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900 });
await p.setRequestInterception(true);
p.on("request", (r) => { const u = r.url(); if (/fundingchoices|googlesyndication|gtag|ezoic|doubleclick|adsbygoogle/.test(u)) return r.abort(); if (u.includes("/api/stea-code/catalog")) return r.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: [], globalTotal: 0 }) }); r.continue(); });
await p.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await new Promise(r => setTimeout(r, 2000));
const chips = await p.evaluate(() => {
  const btns = [...document.querySelectorAll("button, a, span")].map(e => e.textContent.trim()).filter(t => /^(Animations|Overlays)$/i.test(t));
  return [...new Set(btns)];
});
console.log(JSON.stringify(chips));
await b.close();
