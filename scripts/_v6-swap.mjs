import puppeteer from "puppeteer";
const b = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900 });
await p.setRequestInterception(true);
p.on("request", (r) => { const u = r.url(); if (/fundingchoices|googlesyndication|gtag|ezoic|doubleclick|adsbygoogle/.test(u)) return r.abort(); r.continue(); });
await p.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await p.waitForSelector(".sc-v5-stage", { timeout: 30000 });
await new Promise(r => setTimeout(r, 2500));

const set = (d) => p.evaluate((dd) => {
  const rw = document.querySelector(".sc-v5-runway");
  const top = rw.getBoundingClientRect().top + scrollY;
  window.scrollTo({ top: top + rw.offsetHeight - innerHeight + dd, behavior: "instant" });
}, d);

// walk across the transform→margin swap threshold (over ≈ vh) in small steps
const rows = [];
for (let d = 780; d <= 1400; d += 40) {
  await set(d);
  await new Promise(r => setTimeout(r, 320));
  rows.push(await p.evaluate(() => ({
    d: Math.round(scrollY),
    top: Math.round(document.getElementById("trending").getBoundingClientRect().top),
    tf: document.getElementById("trending").style.transform || "-",
    mt: document.getElementById("trending").style.marginTop || "-",
  })));
}
const jumps = rows.filter((r, i) => i > 0 && Math.abs((r.top - rows[i-1].top) - (rows[i-1].d - r.d)) > 30);
console.log(JSON.stringify(rows));
console.log("jumps:", jumps.length);
await b.close();
