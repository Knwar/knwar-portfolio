// Build step: turn the Vite client build into static HTML for every public route.
//
//   npm run build  =  vite build            (client bundle -> dist/)
//                  +  vite build --ssr ...  (server bundle -> .ssr/)
//                  +  node scripts/prerender.mjs  (this file)
//
// It fetches all content from Sanity, renders each route with React on the
// server, and writes dist/<route>/index.html (plus dist/404.html and
// dist/sitemap.xml). The browser bundle then hydrates the page.
//
// If Sanity cannot be reached the build FAILS with a clear message (so a
// half-empty site is never deployed over a good one). Set
// PRERENDER_ALLOW_FALLBACK=1 to instead emit only the pages that need no CMS
// content (/, /about, /projects, /logs shells) and a static-only sitemap.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const ssrDir = path.join(root, '.ssr');
const SITE = 'https://knwar.com';
const allowFallback = process.env.PRERENDER_ALLOW_FALLBACK === '1';

const templatePath = path.join(distDir, 'index.html');
if (!fs.existsSync(templatePath)) {
  console.error('[prerender] dist/index.html not found. Run "vite build" first.');
  process.exit(1);
}
const template = fs.readFileSync(templatePath, 'utf8');

const entry = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
const { client, queries, queryKeyFor, seedStore, resetStore, renderRoute } = entry;

// ---------------------------------------------------------------- content
const STATIC_ROUTES = [
  { url: '/', priority: '1.0', changefreq: 'weekly' },
  { url: '/projects', priority: '0.9', changefreq: 'weekly' },
  { url: '/logs', priority: '0.8', changefreq: 'weekly' },
  { url: '/about', priority: '0.8', changefreq: 'monthly' },
];

const cache = {}; // query key -> result, everything the pages may need
async function fetchInto(query, params) {
  const result = await client.fetch(query, params ?? {});
  cache[queryKeyFor(query, params)] = result;
  return result;
}

async function inChunks(items, size, fn) {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(fn));
  }
}

const routes = []; // { url, sitemap?: {lastmod, priority, changefreq} }
const sitemapEntries = [];

try {
  const projects = (await fetchInto(queries.PROJECTS_QUERY)) ?? [];
  const posts = (await fetchInto(queries.POSTS_QUERY)) ?? [];

  await inChunks(projects, 6, async (p) => {
    if (!p.slug) return;
    await fetchInto(queries.PROJECT_BY_SLUG_QUERY, { slug: p.slug });
    await fetchInto(queries.PROJECT_LEGAL_QUERY, { slug: p.slug });
  });
  await inChunks(posts, 6, async (p) => {
    if (!p.slug) return;
    await fetchInto(queries.POST_BY_SLUG_QUERY, { slug: p.slug });
  });

  for (const s of STATIC_ROUTES) routes.push({ url: s.url });
  for (const p of projects) {
    if (!p.slug) continue;
    routes.push({ url: `/project/${p.slug}` });
    sitemapEntries.push({ url: `/project/${p.slug}`, lastmod: p.publishedAt, changefreq: 'monthly', priority: '0.7' });
    // Legal pages only exist when the document has content (mirrors ProjectLegalPage).
    const legal = cache[queryKeyFor(queries.PROJECT_LEGAL_QUERY, { slug: p.slug })];
    if (legal?.privacyPolicy?.length) routes.push({ url: `/project/${p.slug}/privacy-policy` });
    if (legal?.termsOfUse?.length) routes.push({ url: `/project/${p.slug}/terms-of-use` });
  }
  for (const p of posts) {
    if (!p.slug) continue;
    routes.push({ url: `/log/${p.slug}` });
    sitemapEntries.push({ url: `/log/${p.slug}`, lastmod: p.publishedAt, changefreq: 'monthly', priority: '0.6' });
  }
} catch (err) {
  const msg = err?.message ?? String(err);
  if (!allowFallback) {
    console.error(
      '\n[prerender] FAILED: could not fetch content from Sanity (project 67a7lkqn, dataset "production").\n' +
        `            ${msg}\n` +
        '            Nothing was published. Check network access / Sanity status and re-run the build,\n' +
        '            or set PRERENDER_ALLOW_FALLBACK=1 to build only the CMS-free pages.\n',
    );
    process.exit(1);
  }
  console.warn(`[prerender] WARNING: Sanity unreachable (${msg}). Falling back to CMS-free pages only.`);
  routes.length = 0;
  sitemapEntries.length = 0;
  for (const k of Object.keys(cache)) delete cache[k];
  for (const s of STATIC_ROUTES) routes.push({ url: s.url });
}

// ---------------------------------------------------------------- html
// Remove the placeholder SEO tags from index.html; each page gets its own.
const SEO_TAG_PATTERNS = [
  /[ \t]*<title>[\s\S]*?<\/title>\s*\n?/g,
  /[ \t]*<meta\s+name="(?:description|robots|twitter:[^"]*)"[^>]*>\s*\n?/g,
  /[ \t]*<meta\s+property="og:[^"]*"[^>]*>\s*\n?/g,
  /[ \t]*<link\s+rel="canonical"[^>]*>\s*\n?/g,
];
let base = template;
for (const re of SEO_TAG_PATTERNS) base = base.replace(re, '');

const jsonForHtml = (obj) =>
  JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

function buildPage({ html, head, data }, urlPath) {
  const dataTag = Object.keys(data).length
    ? `<script type="application/json" id="__SANITY_DATA__">${jsonForHtml(data)}</script>\n    `
    : '';
  let out = base.replace('</head>', `    ${head}\n  </head>`);
  const rootRe = /<div id="root"><\/div>/;
  if (!rootRe.test(out)) throw new Error('index.html must contain <div id="root"></div>');
  out = out.replace(rootRe, () => `<div id="root" data-prerendered-path="${urlPath}">${html}</div>\n    ${dataTag}`.trimEnd());
  return out;
}

function writeRoute(urlPath, content) {
  const file = urlPath === '/' ? path.join(distDir, 'index.html') : path.join(distDir, urlPath, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

resetStore();
seedStore(cache);

let count = 0;
for (const { url } of routes) {
  const page = await renderRoute(url);
  if (!page.head) throw new Error(`[prerender] ${url} rendered without SEO tags`);
  writeRoute(url, buildPage(page, url));
  count++;
}

// Fallback for addresses that were not prerendered (e.g. content published after
// the last build). Rendered from the 404 route; the browser bundle re-renders
// from scratch there, so a brand-new valid page still works.
{
  const page = await renderRoute('/__not-found__');
  fs.writeFileSync(path.join(distDir, '404.html'), buildPage(page, '/__not-found__'));
}

// ---------------------------------------------------------------- sitemap
const day = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
const today = new Date().toISOString().slice(0, 10);
const entries = [
  ...STATIC_ROUTES.map((s) => ({ ...s, lastmod: today })),
  ...sitemapEntries,
];
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  entries
    .map(
      (e) =>
        `  <url>\n    <loc>${SITE}${e.url === '/' ? '/' : e.url}</loc>\n    <lastmod>${day(e.lastmod)}</lastmod>\n` +
        `    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
    )
    .join('\n') +
  '\n</urlset>\n';
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap);

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`[prerender] wrote ${count} pages + 404.html + sitemap.xml (${entries.length} URLs)`);
for (const r of routes) console.log(`            ${r.url}`);
