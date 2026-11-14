/* ======================================================================
 * Headless verification for the steacode chatbot ("Stea").
 *
 * Runs against `vite preview` on :4173 with the chatbot API mocked, so it
 * exercises the real widget + brain + product cards without depending on
 * the live network:
 *   - bubble renders / teaser / wander / drag
 *   - white panel opens with welcome + dynamic (trending) chips
 *   - natural-language query renders product cards from /chat/search
 *   - clicking a card deep-links to the product modal
 *   - site FAQ answers instantly, Chinese replies in Chinese
 * =================================================================== */
import puppeteer from "puppeteer";

const BASE = "http://127.0.0.1:4173";
const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok, extra });
  console.log(`${ok ? "PASS" : "FAIL"} — ${name}${extra ? ` (${extra})` : ""}`);
};

const FIXTURE_PRODUCTS = [
  {
    id: "p1", slug: "aurora-pricing-table", title: "Aurora Pricing Table",
    description: "Three-tier SaaS pricing with monthly toggle.",
    category: "Pricing Tables", tab: "layouts", pricingType: "free",
    likes: 128, views: 1450, thumb: "",
  },
  {
    id: "p2", slug: "nebula-pricing-cards", title: "Nebula Pricing Cards",
    description: "Glassmorphism pricing cards.",
    category: "Pricing Tables", tab: "layouts", pricingType: "free",
    likes: 64, views: 880, thumb: "",
  },
  {
    id: "p3", slug: "orbit-pricing-hero", title: "Orbit Pricing + Hero",
    description: "Hero section with pricing anchor.",
    category: "Hero Sections", tab: "layouts", pricingType: "free",
    likes: 41, views: 512, thumb: "",
  },
];

const FIXTURE_PROMPTS = [
  { label: "Tell me about Aurora Pricing Table", query: "Aurora Pricing Table" },
  { label: "More Pricing Tables components", query: "show me pricing tables" },
  { label: "Hero Sections picks", query: "hero sections" },
];

const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--window-size=1400,900"],
  defaultViewport: { width: 1400, height: 900 },
});
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("PAGE ERROR:", String(e).slice(0, 200)));

// Mock only the chatbot API; everything else goes through untouched.
await page.setRequestInterception(true);
page.on("request", (req) => {
  const url = req.url();
  try {
    if (url.includes("/api/stea-code/chat/trending")) {
      return req.respond({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, prompts: FIXTURE_PROMPTS }),
      });
    }
    if (url.includes("/api/stea-code/chat/search")) {
      const q = new URL(url).searchParams.get("q") || "";
      const hits = /pricing/i.test(q) ? FIXTURE_PRODUCTS : [];
      return req.respond({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, query: q, products: hits }),
      });
    }
  } catch { /* fall through */ }
  return req.continue();
});

const askAndAwait = async (question, minCount) => {
  const before = await page.evaluate(() => document.querySelectorAll(".sc-chat-msg").length);
  await page.type(".sc-chat-input", question);
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    (n) => {
      const typing = Boolean(document.querySelector(".sc-chat-typing"));
      const count = document.querySelectorAll(".sc-chat-msg").length;
      return !typing && count >= n;
    },
    { timeout: 12000 },
    Math.max(minCount, before + 2)
  );
};

try {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForSelector(".sc-chat-bubble", { timeout: 15000 });
  check("floating bubble renders", true);

  // FAB must be the bare glyph: no white disc, no box-shadow, glow on the SVG
  const fabStyle = await page.$eval(".sc-chat-bubble", (el) => {
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, shadow: cs.boxShadow, border: cs.borderTopWidth };
  });
  check(
    "FAB has no white disc / box-shadow",
    /rgba\(0,\s*0,\s*0,\s*0\)|transparent/.test(fabStyle.bg) && fabStyle.shadow === "none",
    `${fabStyle.bg} shadow=${fabStyle.shadow}`
  );

  const glyphFilter = await page.$eval(".sc-chat-bubble-glyph", (el) => getComputedStyle(el).filter);
  check("blue glow is a drop-shadow on the glyph", /drop-shadow/.test(glyphFilter), glyphFilter.slice(0, 46));

  const bob = await page.$eval(".sc-chat-bubble-fx", (el) => {
    const cs = getComputedStyle(el);
    return { name: cs.animationName, dur: cs.animationDuration };
  });
  check("glyph bobs continuously", bob.name !== "none" && /^\d/.test(bob.dur), `${bob.name} ${bob.dur}`);

  const eyeAnimation = await page.$eval(".sc-chat-eye", (el) => {
    const cs = getComputedStyle(el);
    return { name: cs.animationName, dur: cs.animationDuration };
  });
  check(
    "eyes blink on a 4s loop",
    eyeAnimation.name !== "none" && Math.abs(parseFloat(eyeAnimation.dur) - 4.2) < 0.6,
    `${eyeAnimation.name} ${eyeAnimation.dur}`
  );

  await new Promise((r) => setTimeout(r, 5000));
  check("teaser bubble shows", Boolean(await page.$(".sc-chat-teaser")));

  const pos1 = await page.$eval(".sc-chat-bubble", (el) => el.style.left + el.style.top);
  await new Promise((r) => setTimeout(r, 12000));
  const pos2 = await page.$eval(".sc-chat-bubble", (el) => el.style.left + el.style.top);
  check("bubble wanders around", pos1 !== pos2, `${pos1} -> ${pos2}`);

  await page.click(".sc-chat-bubble");
  await page.waitForSelector(".sc-chat-panel", { timeout: 5000 });
  check("panel opens on click", true);

  // let the open animation settle before measuring geometry
  await new Promise((r) => setTimeout(r, 450));

  const panelStyle = await page.$eval(".sc-chat-panel", (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      bg: cs.backgroundColor,
      radius: cs.borderRadius,
      shadow: cs.boxShadow,
      w: r.width,
      h: r.height,
      cx: r.x + r.width / 2,
      cy: r.y + r.height / 2,
    };
  });
  check(
    "panel is white with rounded corners + shadow",
    /255,\s*255,\s*255/.test(panelStyle.bg) && parseFloat(panelStyle.radius) >= 20 && panelStyle.shadow !== "none",
    panelStyle.radius
  );

  const centered = Math.abs(panelStyle.cx - 700) < 3 && Math.abs(panelStyle.cy - 450) < 3;
  check(
    "chat opens as a large centered modal",
    centered && panelStyle.w >= 640 && panelStyle.h >= 560,
    `${Math.round(panelStyle.w)}x${Math.round(panelStyle.h)} @ ${Math.round(panelStyle.cx)},${Math.round(panelStyle.cy)}`
  );

  const overlayBlur = await page.$eval(".sc-chat-overlay", (el) => {
    const cs = getComputedStyle(el);
    return cs.backdropFilter || cs.webkitBackdropFilter || "";
  });
  check("backdrop blur behind the modal", /blur\((?!0px)/.test(overlayBlur), overlayBlur);

  const headName = await page.$eval(".sc-chat-head-name", (el) => el.textContent.trim());
  const statusDot = await page.$eval(".sc-chat-status-dot", (el) => getComputedStyle(el).backgroundColor);
  check(
    "header reads 'Stea — AI Assistant' with a green dot",
    /Stea/.test(headName) && /AI assistant/i.test(headName) && /34,\s*197,\s*94/.test(statusDot),
    `${headName} | ${statusDot}`
  );

  await page.focus(".sc-chat-input");
  await new Promise((r) => setTimeout(r, 350));
  const inputFocus = await page.$eval(".sc-chat-input", (el) => {
    const cs = getComputedStyle(el);
    return { border: cs.borderColor, ring: cs.boxShadow };
  });
  check(
    "input focus ring uses the brand blue",
    /47,\s*123,\s*250/.test(inputFocus.border) && /47,\s*123,\s*250/.test(inputFocus.ring),
    `${inputFocus.border} | ${inputFocus.ring.slice(0, 34)}`
  );

  await page.waitForFunction(() => document.querySelectorAll(".sc-chat-msg").length >= 1, { timeout: 6000 });
  const welcome = await page.$eval(".sc-chat-msg-bot .sc-chat-msg-text", (el) => el.textContent);
  check("welcome message from bot", /Stea|steacode/i.test(welcome), welcome.slice(0, 50));

  // Dynamic trending prompts replace the static chips
  await page.waitForFunction(
    () => [...document.querySelectorAll(".sc-chat-chip")].some((c) => /Aurora|Pricing Tables/.test(c.textContent)),
    { timeout: 8000 }
  );
  const chipCount = await page.evaluate(() => document.querySelectorAll(".sc-chat-chip").length);
  check("dynamic trending prompts render", chipCount >= 3, `${chipCount} chips`);

  // Natural-language product search → product cards
  await askAndAwait("I need a pricing section for a SaaS", 3);
  const cardCount = await page.evaluate(() => document.querySelectorAll(".sc-chat-card").length);
  check("product cards returned for natural-language query", cardCount >= 3, `${cardCount} cards`);
  const firstTitle = await page.$eval(".sc-chat-card-title", (el) => el.textContent);
  check("card shows product title", /Pricing|Pricing Table/i.test(firstTitle), firstTitle);

  // Site FAQ should answer without hitting the catalog, with a typing
  // indicator (three bouncing dots) before the text lands.
  await page.type(".sc-chat-input", "How do I copy code?");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".sc-chat-typing", { timeout: 3000 });
  const dotCount = await page.evaluate(() => document.querySelectorAll(".sc-chat-typing span").length);
  check("typing indicator (3 dots) shows before reply", dotCount === 3, `${dotCount} dots`);
  await page.waitForFunction(() => !document.querySelector(".sc-chat-typing"), { timeout: 12000 });

  const faqReply = await page.evaluate(() => {
    const msgs = document.querySelectorAll(".sc-chat-msg-bot .sc-chat-msg-text");
    return msgs[msgs.length - 1].textContent;
  });
  check("answers 'how do I copy code'", /Get Code|sign in|email/i.test(faqReply), faqReply.slice(0, 60));

  // Chinese question → Chinese answer
  await askAndAwait("你好，怎么搜索产品？", 7);
  const zhReply = await page.evaluate(() => {
    const msgs = document.querySelectorAll(".sc-chat-msg-bot .sc-chat-msg-text");
    return msgs[msgs.length - 1].textContent;
  });
  check("replies in Chinese", /[\u4e00-\u9fff]/.test(zhReply), zhReply.slice(0, 40));

  // Clicking a product card deep-links to the product route
  await askAndAwait("pricing table", 9);
  const card = await page.$(".sc-chat-card");
  if (card) {
    await card.click();
    await new Promise((r) => setTimeout(r, 1200));
    check("product card deep-links", page.url().includes("/products/"), page.url().replace(BASE, ""));
  } else {
    check("product card deep-links", false, "no card rendered");
  }

  // Drag still works (assert movement, not an absolute position — the
  // bubble wanders around the viewport on its own).
  const bubble = await page.$(".sc-chat-bubble");
  const beforeX = await page.$eval(".sc-chat-bubble", (el) => parseInt(el.style.left, 10));
  const box = await bubble.boundingBox();
  await page.mouse.move(box.x + 30, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x - 180, box.y - 140, { steps: 8 });
  await page.mouse.up();
  await new Promise((r) => setTimeout(r, 500));
  const afterX = await page.$eval(".sc-chat-bubble", (el) => parseInt(el.style.left, 10));
  check("bubble is draggable", Math.abs(afterX - beforeX) > 60, `${beforeX}px → ${afterX}px`);

  // Modal closes on Escape and the bubble comes back
  await page.click(".sc-chat-bubble");
  await page.waitForSelector(".sc-chat-panel", { timeout: 5000 });
  await new Promise((r) => setTimeout(r, 500));
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".sc-chat-panel"), { timeout: 3000 });
  await new Promise((r) => setTimeout(r, 300));
  const bubbleBack = await page.$eval(".sc-chat-bubble", (el) => getComputedStyle(el).opacity);
  check("Escape closes the modal + bubble returns", bubbleBack === "1", `opacity ${bubbleBack}`);
} catch (err) {
  check("unexpected failure", false, String(err).slice(0, 300));
} finally {
  await browser.close();
}

const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
