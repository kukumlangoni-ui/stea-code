// Test only the tool pages and static assets. Block third-party traffic and API writes.
import { preview } from "vite";
import puppeteer from "puppeteer";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { load } from "cheerio";
import { toolPages } from "../src/pages/stea-code/tools/toolPages.js";

const target = process.argv[2];
if (target && !/^https:\/\/(?:steacode\.com|[a-z0-9-]+\.steacode\.pages\.dev)$/.test(target)) throw Error("Unsupported host");
const server = target ? null : await preview({ configFile:false, preview:{host:"127.0.0.1",port:4198} });
const origin = target || server.resolvedUrls.local[0].replace(/\/$/,"");
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({executablePath:existsSync(chrome) ? chrome : undefined});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", err => errors.push([err.name,err.stack?.replace(/\?[^\s)]+/g,"").slice(0,400)]));
  page.on("response", response => {
    const url = new URL(response.url());
    if (url.origin === origin && (response.request().isNavigationRequest() || response.status() >= 400))
      console.log(url.pathname, response.status(), response.headers()["content-type"]);
  });
  await page.setRequestInterception(true);
  page.on("request", req => {
    const url = new URL(req.url());
    // The live Firebase SDK requests analytics config during initialization.
    // Fulfil locally so the SDK can start without sending telemetry.
    if (url.origin === "https://firebase.googleapis.com" && url.pathname.endsWith("/webConfig")) {
      return req.respond({
        headers: { "access-control-allow-origin": origin, "access-control-allow-headers": "x-goog-api-key" },
        contentType: "application/json",
        body: JSON.stringify({ appId: "fixture", measurementId: "G-OFFLINE" })
      });
    }
    if (url.origin !== origin || req.method() !== "GET") return req.abort();
    if (url.pathname.startsWith("/api/")) return req.respond({contentType:"application/json",body:"{}"});
    return req.continue();
  });
  const sitemap = await page.goto(origin+"/sitemap.xml");
  const xml = await sitemap.text();
  for (const width of [1440,768,390]) {
    await page.setViewport({width,height:900});
    for (const tool of ["","gradient-generator","box-shadow-generator","json-formatter"]) {
      const path = "/tools" + (tool ? "/"+tool : "");
      const response = await page.goto(origin+path,{waitUntil:"domcontentloaded"});
      if (width === 1440) {
        const $ = load(await response.text());
        const canonical = "https://steacode.com"+path;
        assert.equal(response.status(),200);
        assert.equal($("title").text(),toolPages[path].title);
        assert.equal($("#root h1").text(),toolPages[path].heading);
        assert.equal($("#root li").length,3);
        assert.equal($("#root a[href]").length,3);
        assert.equal($('link[rel="canonical"]').length,1);
        assert.equal($('link[rel="canonical"]').attr("href"),canonical);
        assert.equal($('meta[property="og:url"]').attr("content"),canonical);
        assert.equal($('meta[name="twitter:title"]').attr("content"),toolPages[path].title);
        assert.equal(JSON.parse($("#seo-page-json-ld").text()).url,canonical);
        assert.equal(xml.split("<loc>"+canonical+"</loc>").length,2);
      }
      await page.waitForSelector(".sc-tool-title",{timeout:30000}).catch(async error => {
        console.error("Page state", errors, await page.evaluate(() => ({
          path:location.pathname, textLength:document.body.innerText.length,
          scripts:document.scripts.length, challenge:!!document.querySelector("#challenge-form")
        })));
        throw error;
      });
      assert.equal(new URL(page.url()).pathname,path);
      assert.deepEqual(await page.$$eval('link[rel="canonical"]',links=>links.map(el=>el.href)),["https://steacode.com"+path]);
      assert.equal(await page.title(),toolPages[path].title);
      if (!tool) assert.equal(await page.$$eval("a.sc-tool-card[href]", els => els.length),3);
      else if (tool === "json-formatter") {
        await page.click(".sc-tool-clear-btn");
        await page.type("textarea.sc-tool-textarea",'{"value":2}');
        await page.click(".sc-tool-action-btn.is-primary");
        assert.equal(await page.$eval(".sc-tool-textarea",el=>el.value),JSON.stringify({value:2},null,2));
        await page.type(".sc-tool-textarea","!");
        await page.click(".sc-tool-actions-left button:last-child");
        await page.waitForSelector(".sc-tool-feedback.is-error",{timeout:3000});
      } else {
        const output = () => page.$eval(".sc-tool-code-snippet",el=>el.textContent);
        const before = await output();
        if (tool==="gradient-generator") await page.click(".sc-tool-dir-btn:not(.is-active)");
        else {
          await page.focus('input[type="range"]');
          await page.keyboard.press("ArrowRight");
        }
        assert.notEqual(await output(),before);
        const field = ".sc-tool-hex-input";
        await page.$eval(field,el=>{el.focus();el.select();});
        await page.keyboard.type("invalid-color");
        await page.waitForSelector(".sc-tool-code-box [role=alert]",{timeout:3000});
        assert.equal(await output(),"");
        assert.equal(await page.$eval(".sc-tool-copy-btn",el=>el.disabled),true);
        await page.$eval(field,el=>{el.focus();el.select();});
        await page.keyboard.type("#112233");
        assert.ok((await output()).length>10);
        assert.equal(await page.$eval(".sc-tool-copy-btn",el=>el.disabled),false);
      }
      const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      console.log(width,path,"overflow",overflow);
      assert.ok(overflow<=1);
      assert.deepEqual(errors,[]);
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
