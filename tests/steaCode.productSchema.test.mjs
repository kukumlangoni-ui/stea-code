import test from 'node:test';
import assert from 'node:assert/strict';
import { steacodeProductSchema } from '../src/seo/steacodeProductSchema.js';

const canonical = 'https://steacode.com/products/example';
const metadata = { name: 'Example', description: 'A UI component.', canonical, image: 'https://steacode.com/stea-code-logo.png' };
const graph = (p) => steacodeProductSchema(p, metadata)['@graph'];

test('a verified zero price yields one Product and one real free Offer', () => {
  const nodes = graph({ pricingType: 'free', price: 0, currency: 'USD' });
  assert.deepEqual(nodes.map((n) => n['@type']), ['WebPage', 'BreadcrumbList', 'Product']);
  assert.deepEqual(nodes[2].offers, { '@type': 'Offer', url: canonical, price: '0', priceCurrency: 'USD' });
  assert.equal(nodes[0].mainEntity['@id'], nodes[2]['@id']);
});

test('missing or contradictory prices never synthesize an offer or rating', () => {
  for (const product of [
    { pricingType: 'free', price: 1, currency: 'USD' },
    { pricingType: 'free', price: '', currency: 'USD' },
    { pricingType: 'free', price: null, currency: 'USD' },
    { pricingType: 'free', price: 0 },
    { pricingType: 'paid', price: 0, currency: 'USD' },
  ]) assert.deepEqual(graph(product).map((n) => n['@type']), ['WebPage', 'BreadcrumbList']);
});

test('breadcrumb ends at the published canonical', () => {
  assert.deepEqual(graph({})[1].itemListElement.map((item) => item.item), ['https://steacode.com/', canonical]);
});
