// Production build required for local use. Pass an exact Pages preview URL for hosted tests.
import assert from "node:assert/strict";
import puppeteer from "puppeteer";
import { preview } from "vite";
import { load } from "cheerio";

const hosted = process.argv[2];
if (hosted && !/^https:\/\/[a-z0-9-]+\.steacode\.pages\.dev$/.test(hosted)) throw Error("Use an isolated Pages preview");
const server = hosted ? null : await preview({ configFile: false, preview: { host: "127.0.0.1", port: 4198 } });
const origin = hosted || server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--no-sandbox", ...(hosted && process.env.HTTPS_PROXY ? ["--proxy-server=" + process.env.HTTPS_PROXY] : [])],
});
const selector = '[aria-label="Product categories"]';
try {
  for (const category of ["Hero Sections", "Pricing Tables"]) {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const url = new URL(request.url());
      // Keep this test read-only and independent of unrelated third-party services.
      return (url.origin === origin || ["data:", "blob:", "about:"].includes(url.protocol)) && request.method() === "GET"
        ? request.continue() : request.abort();
    });
    await page.evaluateOnNewDocument((selector) => {
      const observer = new MutationObserver(() => {
        const selected = document.querySelector(selector + ' [aria-selected="true"]');
        if (selected) {
          document.documentElement.dataset.firstCatalogSelection = selected.textContent.trim();
          observer.disconnect();
        }
      });
      observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
    }, selector);
    const query = "?category=" + encodeURIComponent(category);
    const canonical = "https://steacode.com/templates" + query;
    const response = await page.goto(origin + "/templates" + query, { waitUntil: "domcontentloaded", timeout: 45000 });
    assert.equal(response.status(), 200);
    if (hosted) {
      const $ = load(await response.text());
      assert.match(response.headers()["x-robots-tag"], /noindex/);
      assert.equal($('link[rel="canonical"]').attr("href"), canonical);
      assert.equal($('#root a[href^="/products/"]').length, 2);
    }
    await page.waitForFunction(() => document.documentElement.dataset.firstCatalogSelection, { timeout: 35000 });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.firstCatalogSelection), category);
    if (hosted) {
      await page.waitForFunction((url) => document.querySelector('link[rel="canonical"]').href === url, {}, canonical);
      assert.equal(await page.$eval('meta[name="robots"]', (meta) => meta.content), "noindex,nofollow");
    }
    await page.evaluate((selector) => [...document.querySelectorAll(selector + " button")]
      .find((button) => button.textContent.trim() === "Landing Pages").click(), selector);
    await page.waitForFunction((selector) => document.querySelector(selector + ' [aria-selected="true"]')
      ?.textContent.trim() === "Landing Pages" && new URL(location.href).searchParams.get("category") === "Landing Pages", {}, selector);
    if (hosted) {
      await page.waitForFunction(() => document.querySelector('link[rel="canonical"]').href === "https://steacode.com/templates");
    }
    console.log(category + ": correct first DOM selection; filter navigation passed");
    await page.close();
  }
} finally {
  await browser.close();
  await server?.httpServer.close();
}
