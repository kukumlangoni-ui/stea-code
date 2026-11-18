import puppeteer from "puppeteer";
const b = await puppeteer.launch({ headless: "new", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900 });
await p.setRequestInterception(true);

const mk = (id, slug, title, views, likes) => ({
  id, slug, titleEn: title, category: "Buttons", tab: "components",
  pricingType: "free", views, likes, posterImageUrl: "",
});
// Homepage catalog: AUTHORITATIVE counts (what homepage cards show)
const HOMEPAGE = [mk("p1", "gear-start-button", "Gear Start Button", 1234, 99), mk("p2", "venom", "Venom Button", 2000, 150)];
// Chat search endpoint: STALE counts (what the bug showed)
const CHAT = [{ id: "p1", slug: "gear-start-button", title: "Gear Start Button", description: "x", category: "Buttons", tab: "components", likes: 45, views: 333, thumb: "" }];

p.on("request", (r) => {
  const u = r.url();
  if (/fundingchoices|googlesyndication|gtag|ezoic|doubleclick|adsbygoogle/.test(u)) return r.abort();
  if (u.includes("/api/stea-code/chat/search")) return r.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: CHAT }) });
  if (u.includes("/api/stea-code/catalog")) return r.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, products: HOMEPAGE, globalTotal: HOMEPAGE.length }) });
  if (/\/api\//.test(u)) return r.respond({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  r.continue();
});
await p.goto("https://c57ed666.steacode.pages.dev/", { waitUntil: "networkidle2", timeout: 90000 });
await new Promise(r => setTimeout(r, 2500));

// open the chat bubble
await p.click(".sc-chat-bubble");
await new Promise(r => setTimeout(r, 1200));
await p.type(".sc-chat-inputrow input", "show me buttons");
await p.keyboard.press("Enter");
await new Promise(r => setTimeout(r, 3500));

const out = await p.evaluate(() => {
  const card = document.querySelector(".sc-chat-card");
  return card ? card.textContent.trim().slice(0, 140) : "NO CARD";
});
console.log("card text:", out);
console.log(/99/.test(out) && /1234/.test(out) ? "PASS: homepage counts shown (99 / 1234)" : "FAIL: mismatched counts");
await p.screenshot({ path: "/tmp/eng-chat.png" });
await b.close();
