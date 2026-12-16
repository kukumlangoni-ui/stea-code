import { readPilot } from '../src/data/stea-code/blogPreviewPilot.js';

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
