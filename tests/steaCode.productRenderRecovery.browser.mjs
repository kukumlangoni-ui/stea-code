// Local-only deterministic regression. Never contacts production, and all
// engagement/access requests receive fixture responses.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { renderPublicProductShell } from '../functions/products/[slug].js';
import { publicProductDetails } from '../src/seo/publicProductDetails.js';
const dist = path.resolve('dist');
const shell = fs.readFileSync(path.join(dist,'index.html'),'utf8');
const products = [
  {id:'fixture-venom',slug:'fixture-venom',titleEn:'Venom Button Fixture',shortDescriptionEn:'Published button description',status:'published',category:'Buttons',tab:'components',homepageVisible:true,pricingType:'free',price:0,currency:'USD',hasSource:false},
  {id:'fixture-text',slug:'fixture-text',titleEn:'Text Effect Fixture',shortDescriptionEn:'Published text description',status:'published',category:'Text',tab:'components',homepageVisible:true,pricingType:'free',price:0,currency:'USD',hasSource:false},
  {id:'fixture-paid',slug:'fixture-paid',titleEn:'Paid Fixture',shortDescriptionEn:'Published paid listing description',status:'published',category:'Cards',tab:'components',homepageVisible:true,pricingType:'premium',price:2,currency:'USD',hasSource:true},
  {id:'fixture-pilot',slug:'venom-button-2',titleEn:'Venom Button',shortDescriptionEn:'A glossy black pill that hunts for your cursor.',status:'published',category:'Buttons',tab:'components',pricingType:'free'},
];
let mode = 'blocked';
const json = (res,status,data)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data));};
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'); const p=u.pathname;
  if(p.startsWith('/api/')) {
    if(p==='/api/stea-code/catalog') return json(res,200,{products:[],total:0,globalTotal:0,hasMore:false});
    if(p==='/api/auth/me') return json(res,200,{user:null,authenticated:false});
    const m=p.match(/^\/api\/stea-code\/products\/([^/]+)$/);
    if(m){const product=products.find(x=>x.slug===m[1]);if(!product)return json(res,404,{error:'Product not found'});if(mode==='missing')return json(res,404,{error:'Product not found'});if(mode==='blocked')return req.socket.destroy();if(mode==='unavailable')return json(res,503,{error:'temporary outage'});if(mode==='wrong-type'){res.writeHead(404,{'content-type':'text/html'});return res.end('<html>routing error</html>');}return json(res,200,{product});}
    if(p.endsWith('/access'))return json(res,200,{hasAccess:false,canCopy:false,canDownload:false});
    if(p.endsWith('/preview'))return json(res,200,{preview:{enabled:true,runtime:'html',fullDocument:'<!doctype html><button>Fixture preview</button>'}});
    return json(res,200,{ok:true,posts:[],items:[]});
  }
  const product = products.find(x=>p===`/products/${x.slug}`);
  if(product){const html=shell.replace('<html lang="en">','<html lang="en" data-steacode-product="true">').replace(/<title>[^<]*<\/title>/,`<title>${product.titleEn} — steacode</title>`).replace('<div id="root"></div>',`<div id="root">${renderPublicProductShell({name:product.titleEn,description:product.shortDescriptionEn},publicProductDetails(product,product.slug))}</div>`);res.writeHead(200,{'content-type':'text/html','X-Robots-Tag':'noindex'});return res.end(html);}
  if(p==='/products/edge-missing'){res.writeHead(404,{'content-type':'text/html','X-Robots-Tag':'noindex'});return res.end('<h1>Component not found</h1>');}
  if(p==='/products/edge-unavailable'){res.writeHead(503,{'content-type':'text/html','X-Robots-Tag':'noindex','Retry-After':'60'});return res.end('<h1>Component temporarily unavailable</h1>');}
  const f=path.resolve(dist,'.'+p);if(f.startsWith(dist+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()){res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});return res.end(fs.readFileSync(f));}
  res.writeHead(200,{'content-type':'text/html'});res.end(shell);
});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${srv.address().port}`;
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
  const page=await browser.newPage();await page.setViewport({width:390,height:844});await page.setRequestInterception(true);
  page.on('request',r=>{if(r.url().startsWith(origin+'/')||r.url().startsWith('data:')||r.url().startsWith('blob:'))r.continue();else r.abort();});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [index,kind] of ['blocked','unavailable','wrong-type'].entries()){
    mode=kind;const product=products[index];const r=await page.goto(`${origin}/products/${product.slug}`,{waitUntil:'domcontentloaded'});assert.equal(r.status(),200);assert.equal(r.headers()['x-robots-tag'],'noindex');
    await page.waitForFunction(()=>document.body.innerText.includes('The interactive preview could not load'),{timeout:25000});
    assert.equal(await page.$eval('main h1',x=>x.textContent),product.titleEn);assert.ok((await page.$eval('main',x=>x.innerText)).includes(product.shortDescriptionEn));assert.equal(await page.title(),`${product.titleEn} — steacode`);assert.equal(await page.$$('main button').then(x=>x.length),1);console.log('PASS',kind,product.slug,'public content survives');
  }
  mode='ok';await page.click('main button');await page.waitForFunction(()=>!document.body.innerText.includes('The interactive preview could not load')&&document.body.innerText.includes('Paid Fixture'),{timeout:20000});console.log('PASS successful retry restores actual product detail');
  // SPA navigation invalidates the original edge snapshot; Back does not
  // accidentally re-use the metadata from the first visit.
  mode='unavailable';await page.goto(`${origin}/products/fixture-text`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.innerText.includes('The interactive preview could not load'),{timeout:20000});
  await page.click('main a[href="/"]');await page.waitForFunction(()=>location.pathname==='/'&&!document.body.innerText.includes('The interactive preview could not load'),{timeout:20000});
  await page.goBack();await page.waitForFunction(()=>document.body.innerText.includes('The interactive preview could not load'),{timeout:20000});
  assert.equal(await page.$eval('main h1',x=>x.textContent),'Component temporarily unavailable');
  console.log('PASS SPA Back never reuses old initial snapshot');
  mode='missing';await page.goto(`${origin}/products/fixture-venom`,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.innerText.includes('404'),{timeout:20000});console.log('PASS confirmed JSON 404');
  for(const [slug,status] of [['edge-missing',404],['edge-unavailable',503]]){const r=await page.goto(`${origin}/products/${slug}`);assert.equal(r.status(),status);assert.equal(r.headers()['x-robots-tag'],'noindex');console.log('PASS edge fixture',status);}
  mode='blocked';
  const pilot = await page.goto(`${origin}/products/venom-button-2`,{waitUntil:'domcontentloaded'});
  assert.equal(pilot.status(),200);
  await page.waitForFunction(()=>document.body.innerText.includes('The interactive preview could not load'),{timeout:20000});
  await page.waitForFunction(()=>{const img=document.querySelector('main img[src="/product-preview/venom-button.webp"]');return img?.complete && img.naturalWidth===720;},{timeout:15000});
  assert.ok(await page.$eval('main', el => el.innerText.includes('How the effect works') && el.innerText.includes('stretch, detach')));
  assert.equal(await page.$eval('main a[href="/hero-live/venom-button"]', el=>el.textContent),'Try the interactive demo');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  console.log('PASS actual demo frame and verified guide survive blocked API on mobile');
  assert.deepEqual(errors,[]);
}finally{await browser.close();srv.close();}
