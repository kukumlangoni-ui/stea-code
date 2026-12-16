import { onRequest, readPilot } from '../src/data/stea-code/blogPreviewPilot.js';

import assert from 'node:assert/strict';
const r=(p,m='GET',host='audit.steacode.pages.dev')=>new Request('https://'+host+p,{method:m,headers:{cookie:'never',authorization:'never'}});
const p='/api/blog/glassmorphism-button';let calls=[];
const binding={fetch(url,o){calls.push([url,o]);return Response.json({post:{slug:'glassmorphism-button',title:'Title',excerpt:'Excerpt',content:'<p>Actual</p>'}})}};
assert.equal((await readPilot(r(p),binding)).status,200);
assert.equal(calls[0][0],'https://steacode.com'+p);
assert.deepEqual(calls[0][1].headers,{accept:'application/json'});
assert.equal(calls[0][1].redirect,'manual');
assert.equal((await readPilot(r(p,'POST'),binding)).status,405);
assert.equal(calls.length,1);
assert.equal((await readPilot(r(p),{fetch:()=>new Response('<html>',{headers:{'content-type':'text/html'}})})).status,503);
assert.equal((await readPilot(r(p),{fetch:()=>Response.json({}, {status:404})})).status,404);
assert.ok((await readPilot(r(p,'GET','steacode.com'),binding)).passthrough);
console.log('Route contract checks passed.');

const apiReply=await onRequest({request:r(p),env:{PUBLIC_CATALOG_API:binding}});
assert.deepEqual(Object.keys((await apiReply.json()).post).sort(),["content","excerpt","slug","title"]);
for(const ASSETS of [undefined,{fetch:async()=>{throw new Error("unavailable");}},
 {fetch:async()=>Response.json({bad:"type"})}]) {
 const failed=await onRequest({request:r("/blog/glassmorphism-button"),env:{PUBLIC_CATALOG_API:binding,ASSETS}});
 assert.equal(failed.status,503);
 assert.equal(failed.headers.get("retry-after"),"60");
}
globalThis.HTMLRewriter=class {
 on(){return this;}
 transform(shell){return shell;}
};
const shellHeaders={"Content-Type":"text/html","Content-Security-Policy":"default-src 'self'","Referrer-Policy":"strict-origin","Content-Length":"3",ETag:"stale","Cache-Control":"public","X-Robots-Tag":"index"};
const shell=await onRequest({request:r("/blog/glassmorphism-button"),env:{PUBLIC_CATALOG_API:binding,ASSETS:{fetch:async()=>new Response("raw",{headers:shellHeaders})}}});
assert.equal(shell.status,200);
assert.equal(shell.headers.get("content-security-policy"),"default-src 'self'");
assert.equal(shell.headers.get("referrer-policy"),"strict-origin");
assert.equal(shell.headers.get("etag"),null);
assert.equal(shell.headers.get("content-length"),null);
assert.equal(shell.headers.get("cache-control"),"no-store");
assert.equal(shell.headers.get("x-robots-tag"),"noindex, nofollow");
console.log("Response projection and shell contract assertions passed.");
