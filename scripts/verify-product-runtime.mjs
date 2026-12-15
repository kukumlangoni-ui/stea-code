// Exercise the bundled Pages handler in the Worker runtime, with no real network.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import test from "node:test";
const requireWorker = createRequire(new URL("../workers/stea-api/package.json", import.meta.url));
const { Miniflare, convertV4MiniflareOptions, Response: LocalResponse } = requireWorker("miniflare");
test("Pages runtime validates public metadata without following redirects", async t => {
  const code = readFileSync(new URL("../functions/products/[slug].js",import.meta.url),"utf8");
  const shell = readFileSync(new URL("../index.html", import.meta.url),"utf8");
  const product = { status:"published", slug:"sample", titleEn:"Example", shortDescriptionEn:"Read the example", price:0 };
  const requests = [];
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules:true, compatibilityDate:"2024-09-01",
    script:code + `
      export default {fetch(request) {
        const params = {slug:new URL(request.url).pathname.split("/").pop()};
        const env = {ASSETS:{fetch:()=>new Response(${JSON.stringify(shell)}, {headers:{"Content-Type":"text/html"}})}};
        return onRequestGet({request,params,env});
      }};`,
    outboundService: req => {
      requests.push([req.method,req.url,req.headers.get("cookie"),req.headers.get("authorization")]);
      if(req.url.endsWith("/redirect")) return LocalResponse.redirect("https://other.invalid/",302);
      if(req.url.endsWith("/missing")) return LocalResponse.json({error:"Product not found"},{status:404});
      if(req.url.endsWith("/unavailable")) return new LocalResponse("offline",{status:502});
      if(req.url.endsWith("/draft")) return LocalResponse.json({product:{...product,status:"draft"}});
      return LocalResponse.json({product});
    }
  }));
  t.after(()=>mf.dispose());
  for(const [slug,status] of Object.entries({sample:200,missing:404,draft:404,unavailable:503,redirect:503})) {
    const response=await mf.dispatchFetch("https://test.pages.dev/products/"+slug+"?private=true",{
      headers:{cookie:"fixture=1",authorization:"Bearer fixture"}
    });
    assert.equal(response.status,status,slug);
    assert.equal(response.headers.get("x-robots-tag"),"noindex");
    assert.deepEqual(requests.splice(0),[["GET","https://stea-api.kukumlangoni.workers.dev/api/stea-code/products/"+slug,null,null]]);
    const body=await response.text();
    if(status===200) {
      assert.match(body,/<h1>Example<\/h1>/);
      assert.equal((body.match(/<link rel="canonical" href=/g)||[]).length,1);
    } else assert.doesNotMatch(body,/Example/);
  }
});
