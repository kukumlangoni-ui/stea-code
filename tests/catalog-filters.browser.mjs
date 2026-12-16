import assert from "node:assert/strict";
import puppeteer from "puppeteer";
import { preview } from "vite";
import { SUBCATEGORIES } from "../src/data/stea-code/tabs.js";

const hosted = process.argv[2];
if (hosted && !/^https:\/\/[a-z0-9-]+\.steacode\.pages\.dev$/.test(hosted)) throw Error("Use an isolated Pages preview");
const server = hosted ? null : await preview({ configFile: false, preview: { host: "127.0.0.1", port: 4197 } });
const origin = hosted || server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--no-sandbox", ...(hosted && process.env.HTTPS_PROXY ? ["--proxy-server=" + process.env.HTTPS_PROXY] : [])],
});
const catList = '[aria-label="Product categories"]';
const subList = '[aria-label="Subcategories"]';
const select = (page, list, value) => page.waitForFunction((list, value) =>
  document.querySelector(list + ' [aria-selected="true"]')?.textContent.trim() === value,
{ timeout: 35000 }, list, value);
const click = (page, list, value) => page.evaluate((list, value) =>
  [...document.querySelectorAll(list + " button")].find((button) => button.textContent.trim() === value).click(),
list, value);
try {
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    const url = new URL(request.url());
    return (url.origin === origin || ["data:", "blob:", "about:"].includes(url.protocol)) && request.method() === "GET"
      ? request.continue() : request.abort();
  });
  await page.evaluateOnNewDocument((a, b) => {
    const observe = new MutationObserver(() => {
      const selected = (list) => document.querySelector(list + ' [aria-selected="true"]')?.textContent.trim();
      const cat = selected(a);
      if (cat) {
        document.documentElement.dataset.firstCatalogFilters = JSON.stringify([cat, selected(b) || null]);
        observe.disconnect();
      }
    });
    observe.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
  }, catList, subList);

  const goto = (path) => page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 50000 });
  const cold = async (path, cat, sub = null) => {
    const response = await goto(path);
    assert.equal(response.status(), 200);
    await page.waitForFunction(() => document.documentElement.dataset.firstCatalogFilters);
    assert.deepEqual(await page.evaluate(() => JSON.parse(document.documentElement.dataset.firstCatalogFilters)), [cat, sub], path);
  };
  for (const [cat, children] of Object.entries(SUBCATEGORIES)) {
    for (const sub of children) {
      const params = new URLSearchParams({ category: cat, sub });
      await cold("/kits?" + params, cat, sub);
    }
    console.log("All cold kit links:", cat, children.join(", "));
  }
  await cold("/kits?category=Websites&sub=invalid", "Websites", "All");
  await cold("/kits?category=invalid&sub=Dashboards&tab=constructor", "All");
  await cold("/components?category=Buttons&sub=Mobile", "Buttons");
  await cold("/templates?category=Hero%20Sections", "Hero Sections");
  await cold("/?tab=library&category=Ebooks", "Ebooks");

  await cold("/kits?category=Websites&sub=Dashboards", "Websites", "Dashboards");
  await page.reload({ waitUntil: "domcontentloaded" });
  await select(page, subList, "Dashboards");
  await click(page, subList, "Portfolios");
  await select(page, subList, "Portfolios");
  assert.equal(new URL(page.url()).searchParams.get("sub"), "Portfolios");
  await click(page, catList, "Apps");
  await select(page, subList, "All");
  await click(page, subList, "Mobile");
  await select(page, subList, "Mobile");
  await page.goBack();
  await select(page, subList, "All");
  await page.goBack();
  await select(page, catList, "Websites");
  await select(page, subList, "Portfolios");
  await page.goForward();
  await select(page, catList, "Apps");
  await page.goForward();
  await select(page, subList, "Mobile");
  console.log("Refresh, cross-parent Back/Forward and nested clicks passed");

  await page.evaluate(() => [...document.querySelectorAll("#trending .sc-tabs button")]
    .find((button) => button.textContent.trim() === "Library").click());
  await page.waitForFunction(() => location.pathname === "/" && new URL(location.href).searchParams.get("tab") === "library");
  await select(page, catList, "All");

  const iconList = '[aria-label="Icon categories"]';
  const selectedIcon = (value) => page.waitForFunction((list, value) =>
    document.querySelector(list + ' [aria-selected="true"]')?.firstChild.textContent.trim() === value,
  {}, iconList, value);
  await goto("/icons?iconCategory=Arrows&iconSearch=left&tab=kits");
  await selectedIcon("Arrows");
  await page.waitForFunction(() => document.querySelector('[aria-label="Search icons"]')?.value === "left");
  await page.evaluate((list) => [...document.querySelectorAll(list + " button")]
    .find((button) => button.firstChild.textContent.trim() === "Code").click(), iconList);
  await selectedIcon("Code");
  assert.equal(new URL(page.url()).searchParams.get("iconCategory"), "Code");
  await page.goBack();
  await selectedIcon("Arrows");
  await page.goForward();
  await selectedIcon("Code");
  await goto("/icons?iconCategory=invalid");
  await selectedIcon("All");
  if (hosted) assert.equal(await page.$eval('link[rel="canonical"]', (el) => el.href), "https://steacode.com/icons");
  console.log("Icons restores search without changing its canonical");
} finally {
  await browser.close();
  await server?.httpServer.close();
}
