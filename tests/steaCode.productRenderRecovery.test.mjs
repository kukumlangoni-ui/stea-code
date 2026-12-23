import test from 'node:test';
import assert from 'node:assert/strict';
import { capturePublicProductSnapshot, createProductSnapshotReader, classifyProductFailure } from '../src/utils/publicProductSnapshot.js';

const fixture = (marked = true) => ({
  documentElement: { hasAttribute: key => marked && key === 'data-steacode-product' },
  querySelector: selector => selector === "#root > main > h1" ? {textContent: "Venom Button"} : selector === "#root > main > p" ? {textContent: "A public <button> demo."} : null,
  querySelectorAll: () => []
});
test('captures only public text from a confirmed exact product shell', () => {
  assert.deepEqual(capturePublicProductSnapshot(fixture(), '/products/venom-button-2'), {
    path: '/products/venom-button-2', name: 'Venom Button', description: 'A public <button> demo.'
  });
  assert.equal(capturePublicProductSnapshot(fixture(false), '/products/venom-button-2'), null);
  assert.equal(capturePublicProductSnapshot(fixture(), '/tools'), null);
  assert.equal(capturePublicProductSnapshot(fixture(), '/products/foo/bar'), null);
});
test('never reuses a snapshot after leaving its original route', () => {
  const read = createProductSnapshotReader(capturePublicProductSnapshot(fixture(), '/products/venom-button-2'));
  assert.equal(read('/products/venom-button-2').name, 'Venom Button');
  assert.equal(read('/products/other'), null);
  assert.equal(read('/products/venom-button-2'), null);
});
test('distinguishes a valid JSON product 404 from routing and transient failures', () => {
  assert.equal(classifyProductFailure({status:404,code:'REQUEST_FAILED'}), 'missing');
  for(const error of [new TypeError('Failed to fetch'), {status:404,code:'INVALID_RESPONSE_TYPE'}, {status:404,code:'MALFORMED_JSON'}, {status:503}, {status:403}, {status:429}]) {
    assert.equal(classifyProductFailure(error), 'unavailable');
  }
});

test('captures approved demo and actual guide text without copying URLs or DOM markup', () => {
  const base = fixture();
  const doc = {
    ...base,
    querySelector: selector => selector === "#root [data-product-demo]" ? {src: "https://untrusted.invalid"} : base.querySelector(selector),
    querySelectorAll: selector => selector.includes("guide") ? [{textContent: "Use the real demo."}] : [],
  };
  assert.deepEqual(capturePublicProductSnapshot(doc, "/products/venom-button-2"), {
    path: "/products/venom-button-2", name: "Venom Button", description: "A public <button> demo.",
    demo: true, guide: ["Use the real demo."]
  });
  assert.equal(capturePublicProductSnapshot(doc, "/products/other").demo, undefined);
});
