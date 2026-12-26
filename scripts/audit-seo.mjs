import fs from 'node:fs';

const pages = [
  'index.html',
  'services/website-design-development.html',
  'services/3d-website-development.html',
  'services/ecommerce-development.html',
  'services/digital-marketing-seo.html',
  'services/ai-solutions.html',
  'services/custom-software-development.html',
  'work/namo-hotels-travels.html',
];

const titles = new Set();
const descs = new Set();
const canonicals = new Set();
const issues = [];

for (const p of pages) {
  const html = fs.readFileSync(p, 'utf8');
  const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1];
  const desc = (html.match(/<meta[\s\S]*?name="description"[\s\S]*?content="([^"]+)"/) || [])[1];
  const canonical = (html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/) || [])[1];
  const h1Count = (html.match(/<h1\b/g) || []).length;
  const imgTags = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const missingAlt = imgTags.filter((t) => !/\balt=/.test(t)).length;

  const jlds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const schemaTypes = [];
  for (const m of jlds) {
    try {
      const parsed = JSON.parse(m[1]);
      for (const node of parsed['@graph'] || [parsed]) {
        schemaTypes.push(node['@type']);
      }
    } catch (err) {
      issues.push(`${p}: invalid JSON-LD (${err.message})`);
    }
  }

  if (!title || titles.has(title)) issues.push(`${p}: missing/duplicate title`);
  titles.add(title);
  if (!desc || descs.has(desc)) issues.push(`${p}: missing/duplicate description`);
  descs.add(desc);
  if (!canonical || !canonical.startsWith('https://nexox.in/')) {
    issues.push(`${p}: bad canonical ${canonical}`);
  }
  canonicals.add(canonical);
  if (h1Count !== 1) issues.push(`${p}: h1 count=${h1Count}`);
  if (missingAlt > 0) issues.push(`${p}: ${missingAlt} image(s) missing alt`);

  for (const forbidden of ['aggregateRating', 'reviewCount', 'hreflang', 'namo-hotels-suite.jpg']) {
    if (html.includes(forbidden)) issues.push(`${p}: unexpected token ${forbidden}`);
  }

  console.log(`${p} | h1=${h1Count} | schemas=${schemaTypes.join(',')} | canonical=${canonical}`);
}

// Verify sitemap matches exact canonical set
const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const c of canonicals) {
  if (!locs.includes(c)) issues.push(`sitemap missing canonical ${c}`);
}
const adminHtml = fs.readFileSync('admin.html', 'utf8');
if (!adminHtml.includes('noindex, nofollow')) issues.push('admin.html missing noindex, nofollow');
if (sitemap.includes('admin.html')) issues.push('admin.html leaked into sitemap.xml');

const robots = fs.readFileSync('public/robots.txt', 'utf8');
if (!robots.includes('Sitemap: https://nexox.in/sitemap.xml')) {
  issues.push('robots.txt missing sitemap URL');
}

console.log(
  JSON.stringify(
    {
      pagesAudited: pages.length,
      uniqueTitles: titles.size,
      uniqueDescriptions: descs.size,
      sitemapUrls: locs.length,
      adminNoindex: adminHtml.includes('noindex, nofollow'),
      adminExcludedFromSitemap: !sitemap.includes('admin.html'),
      issues,
    },
    null,
    2
  )
);

if (issues.length) process.exit(1);

