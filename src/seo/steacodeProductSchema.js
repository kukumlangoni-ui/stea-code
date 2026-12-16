const SITE = 'https://steacode.com';

/** Keep edge HTML and hydrated markup in agreement without guessing prices. */
export function steacodeProductSchema(product, { name, description, canonical, image }) {
  const page = { '@type': 'WebPage', '@id': canonical, url: canonical, name, description };
  const breadcrumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'STEACODE', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name, item: canonical },
    ],
  };
  const { price, currency, pricingType } = product;
  // Some records say free but retain a nonzero legacy price. That is not
  // enough evidence to advertise either a free or paid Offer in search.
  const explicitZero = (typeof price === 'number' && price === 0)
    || (typeof price === 'string' && /^0(?:\.0+)?$/.test(price.trim()));
  const knownCurrency = typeof currency === 'string' && /^[A-Z]{3}$/.test(currency);
  const knownFree = explicitZero && (!pricingType || pricingType === 'free') && knownCurrency;
  const graph = [page, breadcrumbs];
  if (knownFree) {
    const itemId = canonical + '#product';
    page.mainEntity = { '@id': itemId };
    graph.push({
      '@type': 'Product', '@id': itemId, name, description, image: [image],
      category: product.category || 'Web Components',
      brand: { '@type': 'Brand', name: 'STEA Code' },
      offers: { '@type': 'Offer', url: canonical, price: '0', priceCurrency: currency },
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
