import test from 'node:test';
import assert from 'node:assert/strict';
import { getSteaCodeProductGuide } from '../src/data/stea-code/productGuides.js';

test('pilot pages have unique steps and direct internal related links', () => {
  for (const slug of ['clean-sign-up-form', 'liquid-glow-button', 'file-upload-dropzone']) {
    const guide = getSteaCodeProductGuide(slug);
    assert.equal(new Set(guide.steps).size, 3);
    assert.equal(new Set(guide.related.map(([href]) => href)).size, 2);
    for (const [href] of guide.related) {
      assert.match(href, /^\/(?:products|tools)\/[a-z\d-]+$/);
      assert.notEqual(href, `/products/${slug}`);
    }
  }
});
test('unverified products and prototype keys have no pilot metadata', () => {
  for (const slug of ['bento-grid-designer-portfolio', 'newsletter-subscribe-form', 'venom-button-2', 'constructor', '__proto__', null]) {
    assert.equal(getSteaCodeProductGuide(slug), null);
  }
});
