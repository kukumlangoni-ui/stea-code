import puppeteer from "puppeteer";
const b = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await p.setRequestInterception(true);
const PRODUCTS = Array.from({ length: 412 }, (_, i) => ({ id: "p" + i, slug: "p" + i, titleEn: "Comp " + i, posterImageUrl: "/x.svg", category: "Overlays", tab: "components" }));
p.on("request", (r) => {
  const u = r.url();
  if (/fundingchoices|googlesyndication|gtag|ezoic|doubleclick|adsbygoogle/.test(u)) return r.abort();
  if (u.includes("/api/stea-code/catalog")) return r.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: PRODUCTS.slice(0, 12), globalTotal: PRODUCTS.length }) });
  r.continue();
});
await p.goto("http://localhost:5199/", { waitUntil: "networkidle2", timeout: 90000 });
await new Promise(r => setTimeout(r, 2500));

// 1. lands at top
const land = await p.evaluate(() => ({ y: Math.round(scrollY), hash: location.hash }));

// 2. counter live: scroll into tunnel scene, read the big number
const rw = await p.evaluate(() => {
  const el = document.querySelector(".sc-v5-runway");
  return { top: el.getBoundingClientRect().top + scrollY, h: el.offsetHeight };
});
const counterAt = async (frac) => {
  await p.evaluate((t) => window.scrollTo({ top: t, behavior: "instant" }), Math.round(rw.top + rw.h * frac));
  await new Promise(r => setTimeout(r, 900));
  return p.evaluate(() => document.querySelector(".sc-v5-big")?.textContent || "");
};
const mid = await counterAt(0.30);
const end = await counterAt(0.42);
const endTxt = end;

// 3. portal: no ring elements
await p.evaluate((t) => window.scrollTo({ top: t, behavior: "instant" }), Math.round(rw.top + rw.h * 0.93));
await new Promise(r => setTimeout(r, 900));
const portal = await p.evaluate(() => ({
  rings: document.querySelectorAll(".sc-v5-r, .sc-v5-ringc").length,
  halo: document.querySelectorAll(".sc-v5-halo").length,
}));
await p.screenshot({ path: "/tmp/v9-portal.png" });

// 4. category chip label
await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
await new Promise(r => setTimeout(r, 700));
const chips = await p.evaluate(() => {
  const els = [...document.querySelectorAll("[class*=chip], [class*=cat]")].map(e => e.textContent.trim()).filter(t => /Animation|Overlay/i.test(t));
  return [...new Set(els)].slice(0, 5);
});
console.log(JSON.stringify({ land, mid, endTxt, portal, chips }, null, 1));
await b.close();
