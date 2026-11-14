/* ======================================================================
 * Intent-dictionary tests for the Stea brain — no browser, no network.
 *
 * The brain module is pure ESM, so we import it directly and assert the
 * decision the assistant makes for each query:
 *   - common site questions are answered from the dictionary
 *   - the catalog search is NEVER called for those questions
 *   - genuine product requests still reach the search
 *
 * Run: node scripts/verify-chatbot-brain.mjs   (npm run test:chatbot:brain)
 * =================================================================== */
import { resolveChat, getSuggestions, getWelcome, autocorrect } from "../src/services/steaChatbotBrain.js";

const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} — ${name}${extra ? ` (${extra})` : ""}`);
};

const FIXTURE = [{
  id: "p1", slug: "aurora-button", title: "Aurora Button", category: "Buttons",
  tab: "components", likes: 10, views: 20, thumb: "", thumbFull: "",
}];

let searchCalls = [];
const deps = {
  search: async (q) => {
    searchCalls.push(q);
    return FIXTURE;
  },
};

async function ask(query, locale = "en") {
  searchCalls = [];
  return resolveChat(query, locale, deps);
}

const brief = (a) => String(a?.text || "").replace(/\s+/g, " ").slice(0, 60);

/* ---------------- 1. the four required dictionary answers ---------------- */

let a = await ask("Is everything free?");
check(
  "'Is everything free?' → dictionary answer, no search",
  /100%\s*free/i.test(a.text) && !a.products && searchCalls.length === 0,
  brief(a)
);

a = await ask("Who made SteaCode?");
check(
  "'Who made SteaCode?' → Isaya Hans Masika, no search",
  /Isaya Hans Masika/.test(a.text) && searchCalls.length === 0,
  brief(a)
);

a = await ask("How do I get the code?");
check(
  "'How do I get the code?' → Copy Source Code steps, no search",
  /Copy Source Code/i.test(a.text) && searchCalls.length === 0,
  brief(a)
);

a = await ask("What is SteaCode?");
check(
  "'What is SteaCode?' → marketplace + 387+, no search",
  /387\+?/.test(a.text) && /marketplace/i.test(a.text) && searchCalls.length === 0,
  brief(a)
);

/* ---------------- 2. paraphrases of the same questions ---------------- */

const freeVariants = [
  "is it free",
  "are these free?",
  "do I have to pay for this",
  "any cost?",
  "is there a fee",
  "is everything really free",
];
for (const q of freeVariants) {
  const r = await ask(q);
  check(
    `free paraphrase "${q}"`,
    /100%\s*free/i.test(r.text) && !r.products && searchCalls.length === 0,
    brief(r)
  );
}

const zh = await ask("都免费吗？", "zhCN");
check("Chinese free question", /100% 免费/.test(zh.text) && searchCalls.length === 0, brief(zh));

const authorVariant = await ask("who built this site?");
check(
  "author paraphrase 'who built this site?'",
  /Isaya Hans Masika/.test(authorVariant.text) && searchCalls.length === 0,
  brief(authorVariant)
);

const costQ = await ask("how much does it cost?");
check(
  "'how much does it cost?' → free answer, no search",
  /free/i.test(costQ.text) && !costQ.products && searchCalls.length === 0,
  brief(costQ)
);

/* ---------------- 3. genuine product requests still search -------------- */

const productQueries = [
  "Show me buttons",
  "show me free buttons",
  "I need a pricing section for a SaaS",
  "find me a dark navbar",
  "pricing",
];
for (const q of productQueries) {
  const r = await ask(q);
  check(
    `product request "${q}" → catalog search`,
    searchCalls.length === 1 && Array.isArray(r.products) && r.products.length === 1,
    `${searchCalls.length} search call(s)`
  );
}

/* ---------------- 4. navigation still wins over search ------------------ */

const nav = await ask("open kits");
check(
  "navigation 'open kits' → action, no search",
  Array.isArray(nav.actions) && nav.actions[0]?.type === "tab" && searchCalls.length === 0,
  brief(nav)
);

/* ---------------- 5. answers must NEVER be "[object Object]" ----------- */
/* Regression: navAnswer()/topicAnswer() used to leak bilingual
 * {en, zhCN} objects as text, which rendered as "[object Object]". */

const emptyDeps = { search: async () => [] };
const failDeps = {
  search: async () => { throw new Error("network down"); },
};

const pf = await resolveChat("i need portfolio", "en", emptyDeps);
check(
  "'i need portfolio' (no hits) → Templates → Portfolios action",
  Array.isArray(pf.actions)
    && pf.actions[0]?.type === "tab"
    && pf.actions[0]?.tab === "layouts"
    && pf.actions[0]?.category === "Portfolios"
    && typeof pf.text === "string",
  brief(pf)
);

const pfFail = await resolveChat("i need portfolio", "en", failDeps);
check(
  "'i need portfolio' (search throws) → still a topic action, string text",
  Array.isArray(pfFail.actions) && pfFail.actions[0]?.tab === "layouts" && typeof pfFail.text === "string",
  brief(pfFail)
);

const navTpl = await resolveChat("open templates", "en", emptyDeps);
check(
  "'open templates' → string text + working tab action",
  typeof navTpl.text === "string" && navTpl.text.length > 0 && navTpl.actions?.[0]?.tab === "layouts",
  brief(navTpl)
);

/* ---------------- 6. site buttons / links knowledge -------------------- */

const sm = await ask("what buttons does this site have?");
check(
  "'what buttons does this site have?' → site map, no search",
  /map of steacode|Tab bar/i.test(sm.text) && searchCalls.length === 0,
  brief(sm)
);

const gcb = await ask("where is the Get Code button?");
check(
  "'where is the Get Code button?' → Copy Source Code steps, no search",
  /Copy Source Code/i.test(gcb.text) && searchCalls.length === 0,
  brief(gcb)
);

/* ---------------- 7. typo autocorrect ------------------- */
/* "navigtion" must be corrected to "navigation" before matching AND
 * before the catalog search — no more fallback dead-ends on typos. */

searchCalls = [];
const typo = await resolveChat("show me navigtion", "en", deps);
check(
  "typo 'show me navigtion' → corrected query hits the catalog",
  searchCalls.length === 1 && searchCalls[0] === "show me navigation" && Array.isArray(typo.products),
  JSON.stringify(searchCalls)
);

searchCalls = [];
const typoBare = await resolveChat("navigtion", "en", deps);
check(
  "bare typo 'navigtion' → searched as 'navigation'",
  searchCalls.length === 1 && searchCalls[0] === "navigation" && typoBare.products?.length === 1,
  JSON.stringify(searchCalls)
);

const ac = autocorrect("where are the templetes");
check("autocorrect fixes 'templetes' → 'templates'", ac.text === "where are the templates" && ac.fixed, ac.text);

/* ---------------- 8. starter questions & follow-ups ------------------- */

check("10 starter questions on first open", getSuggestions("en").length === 10);
check(
  "welcome + starters never mention purchases",
  !/purchas/i.test(getWelcome("en")) && !/purchas/i.test(getSuggestions("en").join(" ")),
  getWelcome("en").slice(0, 50)
);

const kits = await ask("What are kits?");
check(
  "'What are kits?' → kits answer, no search",
  /kits/i.test(kits.text) && searchCalls.length === 0,
  brief(kits)
);

const wTemplates = await ask("where are the templates?");
check(
  "'where are the templates?' → Templates tab action, no search",
  Array.isArray(wTemplates.actions) && wTemplates.actions[0]?.tab === "layouts" && searchCalls.length === 0,
  brief(wTemplates)
);

const freeAns = await ask("Is everything free?");
check(
  "answers carry 5 follow-up question chips",
  Array.isArray(freeAns.chips) && freeAns.chips.length >= 5,
  JSON.stringify(freeAns.chips)
);

const navAns = await ask("open kits");
check("nav answers carry 5 follow-up chips", Array.isArray(navAns.chips) && navAns.chips.length >= 5);

const prodAns = await ask("show me buttons");
check(
  "product answers topped up to 5 chips (category + follow-ups)",
  Array.isArray(prodAns.chips) && prodAns.chips.length >= 5,
  JSON.stringify(prodAns.chips)
);

const purAns = await ask("my purchases");
check(
  "'my purchases' → free-centric answer, no purchase advertising",
  /100% free|free/i.test(purAns.text),
  brief(purAns)
);

const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
