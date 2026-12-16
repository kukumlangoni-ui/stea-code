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
      const expected = toolPages[path];
      const relatedPaths = Object.keys(toolPages).filter(href => href !== path);
      const examples = expected.example ? [expected.example.code, expected.example.result].filter(Boolean) : [];
      if (width === 1440) {
        const $ = load(await response.text());
        const canonical = "https://steacode.com"+path;
        assert.equal(response.status(),200);
        assert.equal($("title").length, 1);
        assert.equal($("head > title").text(), expected.title);
        assert.equal($("#root h1").text(),toolPages[path].heading);
        assert.equal($("#root li").length,3);
        assert.deepEqual($('#root nav[aria-label="Related developer tools"] a[href]').map((_, el) => $(el).attr("href")).get(), relatedPaths);
        assert.deepEqual($("#root code").map((_, el) => $(el).text()).get(), examples);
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
      const lowContrast = await page.evaluate(() => {
        const rgb = color => color.match(/[\d.]+/g).map(Number);
        const luminance = ([r,g,b]) => [r,g,b].reduce((sum, channel, i) => {
          const s = channel / 255;
          return sum + [0.2126, 0.7152, 0.0722][i] *
            (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
        }, 0);
        const selectors = ".sc-market-brand, .sc-market-nav a, .sc-tool-back-link, .sc-market-footer strong, .sc-market-footer a, .sc-tool-title, .sc-tool-sub, .sc-tool-guide, .sc-tool-guide a, .sc-tool-card-title, .sc-tool-card-desc, .sc-tool-label, .sc-tool-hex-input, .sc-tool-code-snippet, .sc-tool-textarea";
        return [...document.querySelectorAll(selectors)].filter(el => {
          const fg = luminance(rgb(getComputedStyle(el).color));
          let backdrop = [255, 255, 255];
          const layers = [];
          for (let layer = el; layer; layer = layer.parentElement) {
            layers.unshift(rgb(getComputedStyle(layer).backgroundColor));
          }
          for (const [r,g,b,a = 1] of layers) {
            backdrop = [r,g,b].map((c,i) => c * a + backdrop[i] * (1-a));
          }
          const bg = luminance(backdrop);
          return (Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05) < 4.5;
        }).map(el => el.className || el.textContent);
      });
      assert.deepEqual(lowContrast, [], "Tool page text must meet 4.5:1 contrast");
      assert.equal(new URL(page.url()).pathname,path);
      assert.deepEqual(await page.$$eval('link[rel="canonical"]',links=>links.map(el=>el.href)),["https://steacode.com"+path]);
      assert.deepEqual(await page.$$eval("title", titles => titles.map(title => [title.parentElement.tagName, title.textContent])), [["HEAD", expected.title]]);
      assert.deepEqual(await page.$$eval('.sc-tool-guide nav[aria-label="Related developer tools"] a[href]', links => links.map(link => link.getAttribute("href"))), relatedPaths);
      assert.deepEqual(await page.$$eval(".sc-tool-guide code", codes => codes.map(code => code.textContent)), examples);
      if (!tool) {
        assert.equal(await page.$$eval("a.sc-tool-card[href]", els => els.length),3);
        assert.ok(await page.$$eval(".sc-tool-card-preview", els => els.every(el => /gradient/.test(getComputedStyle(el).backgroundImage))));
      }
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
        const visual = () => tool === "gradient-generator"
          ? page.$eval(".sc-tool-preview-box", el => getComputedStyle(el).backgroundImage)
          : page.$eval(".sc-tool-shadow-target-card", el => getComputedStyle(el).boxShadow);
        const beforeVisual = await visual();
        assert.match(beforeVisual, tool === "gradient-generator" ? /gradient/ : /px/);
        if (tool==="gradient-generator") await page.click(".sc-tool-dir-btn:not(.is-active)");
        else {
          await page.focus('input[type="range"]');
          await page.keyboard.press("ArrowRight");
        }
        assert.notEqual(await output(),before);
        await page.waitForFunction((kind, before) => {
          const gradient = kind === "gradient-generator";
          const el = document.querySelector(gradient ? ".sc-tool-preview-box" : ".sc-tool-shadow-target-card");
          const style = getComputedStyle(el);
          return (gradient ? style.backgroundImage : style.boxShadow) !== before;
        }, {timeout: 3000}, tool, beforeVisual);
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
