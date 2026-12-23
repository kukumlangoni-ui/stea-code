import test from 'node:test';
import assert from 'node:assert/strict';
import { publicProductDetails } from '../src/seo/publicProductDetails.js';
import { buildProductArticle } from '../src/services/productArticle.js';
test('pilot uses verified public demo and real guide, not generic React or licence claims', () => {
  const product = {slug:"venom-button-2",titleEn:"Venom Button",category:"Buttons",shortDescriptionEn:"Real description",preview:{fullDocument:"PRIVATE"},aiPrompt:"PRIVATE",frameworks:[]};
  const details=publicProductDetails(product,product.slug);
  assert.equal(details.demo,true);
  assert.equal(details.category,"Buttons");
  assert.equal(details.description,"Real description");
  assert.equal(details.guide.length,3);
  assert.deepEqual(buildProductArticle(product).paragraphs,details.guide);
  assert.doesNotMatch(JSON.stringify(details), /PRIVATE|Tailwind|commercial use/i);
});
test('unknown products do not get fabricated guides, frameworks or demo URLs',()=>{
  const details=publicProductDetails({slug:"unknown",titleEn:"Other",shortDescriptionEn:"Original",frameworks:["HTML"," CSS "]}, "unknown");
  assert.deepEqual(details,{description:"Original",category:"",frameworks:["HTML","CSS"],guide:[],demo:false});
});
test('no pilot demo if the published identity does not match',()=>{
  assert.equal(publicProductDetails({slug:"mismatch",titleEn:"Other"},"venom-button-2").demo,false);
});
test('raw shell has real demo link, picture and guide; escapes public markup',async()=>{
  const {renderPublicProductShell}=await import('../functions/products/[slug].js');
  const html=renderPublicProductShell({name:"<script>bad</script>",description:"short"},{description:"<img onerror=bad>",category:"Buttons",frameworks:["HTML"],demo:true,guide:["Actual instruction"]});
  assert.match(html,/&lt;script&gt;bad/);
  assert.match(html,/&lt;img onerror=bad&gt;/);
  assert.match(html,/\/product-preview\/venom-button.webp/);
  assert.match(html,/\/hero-live\/venom-button/);
  assert.match(html,/Actual instruction/);
});
