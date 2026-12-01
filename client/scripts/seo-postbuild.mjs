import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(CLIENT_DIR, 'dist');

// Load client/.env into process.env (only for keys not already set in shell env)
function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv(path.join(CLIENT_DIR, '.env'));

const { PUBLIC_ROUTES_SEO } = await import('../src/config/routesSeo.js');
const { SITE_CONFIG, GA_MEASUREMENT_ID, GSC_VERIFICATION } = await import(
  '../src/config/site.js'
);

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildOrgJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.companyName,
    url: SITE_CONFIG.siteUrl,
    description: SITE_CONFIG.description,
    logo: `${SITE_CONFIG.siteUrl}${SITE_CONFIG.ogImagePath}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE_CONFIG.contact.address.street,
      addressLocality: SITE_CONFIG.contact.address.city,
      addressRegion: SITE_CONFIG.contact.address.state,
      postalCode: SITE_CONFIG.contact.address.postalCode,
      addressCountry: SITE_CONFIG.contact.address.country,
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: SITE_CONFIG.contact.phone,
        email: SITE_CONFIG.contact.email,
        contactType: 'sales',
        areaServed: 'IN',
        availableLanguage: ['English'],
      },
    ],
    sameAs: SITE_CONFIG.socialLinks.map((item) => item.href),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

function buildHeadTags({ title, description, canonical, noindex = false, includeJsonLd = false }) {
  const fullTitle = `${title} | ${SITE_CONFIG.companyName}`;
  const ogImage = `${SITE_CONFIG.siteUrl}${SITE_CONFIG.ogImagePath}`;

  const lines = [
    `<title>${escapeAttr(fullTitle)}</title>`,
    `<meta name="description" content="${escapeAttr(description)}" />`,
    noindex
      ? '<meta name="robots" content="noindex, nofollow" />'
      : '<meta name="robots" content="index, follow" />',
  ];

  if (!noindex && GSC_VERIFICATION) {
    lines.push(`<meta name="google-site-verification" content="${escapeAttr(GSC_VERIFICATION)}" />`);
  }

  if (!noindex && canonical) {
    lines.push(`<link rel="canonical" href="${escapeAttr(canonical)}" />`);
  }

  lines.push(
    `<meta property="og:title" content="${escapeAttr(fullTitle)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escapeAttr(SITE_CONFIG.companyName)}" />`
  );

  if (!noindex && canonical) {
    lines.push(`<meta property="og:url" content="${escapeAttr(canonical)}" />`);
  }
  if (!noindex) {
    lines.push(
      `<meta property="og:image" content="${escapeAttr(ogImage)}" />`,
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />'
    );
  }

  lines.push(
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeAttr(fullTitle)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`
  );
  if (!noindex) {
    lines.push(`<meta name="twitter:image" content="${escapeAttr(ogImage)}" />`);
  }

  if (includeJsonLd) {
    lines.push(buildOrgJsonLd());
  }

  if (GA_MEASUREMENT_ID) {
    lines.push(
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
        GA_MEASUREMENT_ID
      )}"></script>`,
      `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escapeAttr(
        GA_MEASUREMENT_ID
      )}');</script>`
    );
  }

  return lines.join('\n    ');
}

function injectHead(templateHtml, headTags) {
  const cleaned = templateHtml
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+name=["']description["'][^>]*>\s*/i, '');
  return cleaned.replace('</head>', `    ${headTags}\n  </head>`);
}

function main() {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Build output not found at ${templatePath}. Run "vite build" first.`);
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  const siteUrl = SITE_CONFIG.siteUrl;
  const generatedFiles = [];

  // 1. Write static HTML shells with route-specific head metadata for public routes
  for (const route of PUBLIC_ROUTES_SEO) {
    const canonical = `${siteUrl}${route.path === '/' ? '/' : route.path}`;
    const headTags = buildHeadTags({
      title: route.title,
      description: route.description,
      canonical,
      noindex: false,
      includeJsonLd: route.path === '/',
    });
    const html = injectHead(templateHtml, headTags);

    const outPath =
      route.path === '/'
        ? templatePath
        : path.join(DIST_DIR, route.path.replace(/^\//, ''), 'index.html');

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf8');
    generatedFiles.push(path.relative(CLIENT_DIR, outPath));
  }

  // 2. Write noindex HTML shells for portal entry roots
  for (const portal of [
    { path: '/employee', title: 'Employee Portal' },
    { path: '/admin', title: 'Admin Portal' },
  ]) {
    const headTags = buildHeadTags({
      title: portal.title,
      description: `${portal.title} for ${SITE_CONFIG.companyName}.`,
      noindex: true,
    });
    const outPath = path.join(DIST_DIR, portal.path.replace(/^\//, ''), 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, injectHead(templateHtml, headTags), 'utf8');
    generatedFiles.push(path.relative(CLIENT_DIR, outPath));
  }

  // 3. Write dist/sitemap.xml (public routes only)
  const today = new Date().toISOString().slice(0, 10);
  const urlEntries = PUBLIC_ROUTES_SEO.map((route) => {
    const loc = `${siteUrl}${route.path === '/' ? '/' : route.path}`;
    return [
      '  <url>',
      `    <loc>${escapeAttr(loc)}</loc>`,
      `    <lastmod>${today}</lastmod>`,
      `    <changefreq>${route.changefreq}</changefreq>`,
      `    <priority>${route.priority}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlEntries,
    '</urlset>',
    '',
  ].join('\n');

  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  fs.writeFileSync(sitemapPath, sitemapXml, 'utf8');
  generatedFiles.push(path.relative(CLIENT_DIR, sitemapPath));

  // 4. Write dist/robots.txt
  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /employee',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');

  const robotsPath = path.join(DIST_DIR, 'robots.txt');
  fs.writeFileSync(robotsPath, robotsTxt, 'utf8');
  generatedFiles.push(path.relative(CLIENT_DIR, robotsPath));

  // 5. Copy client/vercel.json into dist/vercel.json if present
  const vercelSrc = path.join(CLIENT_DIR, 'vercel.json');
  if (fs.existsSync(vercelSrc)) {
    const vercelDest = path.join(DIST_DIR, 'vercel.json');
    fs.copyFileSync(vercelSrc, vercelDest);
    generatedFiles.push(path.relative(CLIENT_DIR, vercelDest));
  }

  console.log(`SEO post-build complete (SITE_URL=${siteUrl}):`);
  for (const file of generatedFiles) {
    console.log(`  - ${file}`);
  }
}

main();
