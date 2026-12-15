const fs = require('fs');

const SITE = 'https://steacode.com';
// Overridable so the fallback path can be exercised locally:
//   SITEMAP_CATALOG_URL=https://127.0.0.1:9/x node generate-sitemap.cjs
const CATALOG_URL = process.env.SITEMAP_CATALOG_URL || `${SITE}/api/stea-code/catalog?limit=1000`;
const TIMEOUT_MS = 120000;

function writeSitemap(xml) {
  fs.writeFileSync('public/sitemap.xml', xml);
}

async function fetchProducts() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(CATALOG_URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.products)) throw new Error('Invalid catalog response');
    const slugs = [...new Set(data.products
      .filter((product) => product && !product.deleted_at && product.status === 'published')
      .map((product) => product.slug)
      .filter((slug) => typeof slug === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,190}$/.test(slug)))];
    if (!slugs.length) throw new Error('Catalog contains no usable product URLs');
    return slugs;
  } finally {
    clearTimeout(timer);
  }
}

async function generateSitemap() {
  let products = [];

  try {
    console.log('Fetching products from API...');
    products = await fetchProducts();
  } catch (error) {
    // Never silently ship a 1-URL sitemap. If the fetch fails:
    //  - keep an existing healthy sitemap (>1 URLs) and continue the build;
    //  - otherwise fail loudly so a broken sitemap can never deploy.
    console.error(`Sitemap fetch error: ${error.message}`, error.cause ?? '');
    try {
      const existing = fs.readFileSync('public/sitemap.xml', 'utf8');
      const count = (existing.match(/<url>/g) || []).length;
      if (count > 1) {
        console.warn(`⚠️  Keeping existing sitemap (${count} URLs) and continuing the build.`);
        return;
      }
    } catch {}
    console.error('❌ No healthy sitemap available — failing the build instead of shipping a homepage-only fallback.');
    process.exit(1);
  }

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  xml += `  <url>\n    <loc>${SITE}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;

  products.forEach((slug) => {
    xml += `  <url>\n`;
    xml += `    <loc>${SITE}/products/${slug}</loc>\n`;
    xml += `    <changefreq>weekly</changefreq>\n`;
    xml += `    <priority>0.8</priority>\n`;
    xml += `  </url>\n`;
  });

  xml += `</urlset>`;

  writeSitemap(xml);
  console.log(`✅ Sitemap generated successfully with ${products.length + 1} URLs!`);
}

generateSitemap();
