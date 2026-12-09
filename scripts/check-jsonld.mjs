// Checks every JSON-LD block in the built site (dist/). Plain Node, no dependencies.
// Run from the repo root after `npm run build`: node scripts/check-jsonld.mjs
// Prints one line per failure as "<file>: <problem>", then a summary; exits 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const failures = [];
let fileCount = 0;
let blockCount = 0;

const fail = (file, problem) => failures.push(`${file}: ${problem}`);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const nonEmpty = (v) => typeof v === 'string' && v.trim() !== '';
const isAbsUrl = (v) => typeof v === 'string' && /^https:\/\/\S+$/.test(v);

function htmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(p));
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const LD_RE = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

function checkListItems(file, label, items, fields) {
  if (!Array.isArray(items) || items.length === 0) {
    fail(file, `${label}: itemListElement missing or empty`);
    return;
  }
  items.forEach((it, i) => {
    if (!isObj(it) || it['@type'] !== 'ListItem') fail(file, `${label}: item ${i + 1} is not a ListItem`);
    if (!isObj(it)) return;
    if (it.position !== i + 1) fail(file, `${label}: item ${i + 1} has position ${JSON.stringify(it.position)}, expected ${i + 1}`);
    for (const f of fields) {
      if (f === 'item' || f === 'url') {
        if (!isAbsUrl(it[f])) fail(file, `${label}: item ${i + 1} ${f} is not an absolute https URL`);
      } else if (!nonEmpty(it[f])) fail(file, `${label}: item ${i + 1} has no ${f}`);
    }
  });
}

/** Checks one node by its @type. Returns the types seen. */
function checkNode(file, node, where) {
  if (!isObj(node)) {
    fail(file, `${where}: not an object`);
    return [];
  }
  const types = [].concat(node['@type'] ?? []);
  if (types.length === 0) {
    fail(file, `${where}: no @type`);
    return [];
  }
  for (const t of types) {
    const label = `${where} ${t}`;
    if (t === 'SoftwareApplication') {
      for (const f of ['name', 'applicationCategory', 'description']) {
        if (!nonEmpty(node[f])) fail(file, `${label}: no ${f}`);
      }
      if (!isAbsUrl(node.url)) fail(file, `${label}: url missing or not absolute`);
    } else if (t === 'BreadcrumbList') {
      checkListItems(file, label, node.itemListElement, ['name', 'item']);
    } else if (t === 'CollectionPage') {
      if (!nonEmpty(node.name)) fail(file, `${label}: no name`);
      if (!isAbsUrl(node.url)) fail(file, `${label}: url missing or not absolute`);
      checkListItems(file, label, node.mainEntity?.itemListElement, ['url', 'name']);
    }
  }
  return types;
}

/** Number of entries in the embedded PROJECTS_QUERY result, or 0. */
function embeddedProjectCount(html) {
  const m = html.match(/<script[^>]*id=["']__SANITY_DATA__["'][^>]*>([\s\S]*?)<\/script>/);
  if (!m) return 0;
  try {
    const data = JSON.parse(m[1]);
    for (const [key, value] of Object.entries(data)) {
      if (key.startsWith('*[_type == "project"]') && Array.isArray(value)) return value.length;
    }
  } catch {
    return 0;
  }
  return 0;
}

if (!fs.existsSync(distDir)) {
  console.log('dist: missing, run npm run build first');
  console.log('0 files, 0 blocks, 1 failures');
  process.exit(1);
}

let projectPagesWithApp = 0;

for (const abs of htmlFiles(distDir)) {
  fileCount++;
  const file = path.relative(process.cwd(), abs);
  const rel = path.relative(distDir, abs).split(path.sep).join('/');
  const html = fs.readFileSync(abs, 'utf8');
  const blocks = [...html.matchAll(LD_RE)].map((m) => m[1]);
  blockCount += blocks.length;
  const typesOnPage = [];

  blocks.forEach((raw, b) => {
    const where = `block ${b + 1}`;
    if (/10\+\s*years|ten years/i.test(raw)) fail(file, `${where}: contains an old years claim`);
    let data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      fail(file, `${where}: does not parse (${e.message})`);
      return;
    }
    if (!isObj(data)) {
      fail(file, `${where}: not a single object`);
      return;
    }
    if (data['@context'] !== 'https://schema.org') fail(file, `${where}: @context is not https://schema.org`);
    if (Array.isArray(data['@graph'])) {
      if (data['@graph'].length === 0) fail(file, `${where}: empty @graph`);
      data['@graph'].forEach((node, i) => typesOnPage.push(...checkNode(file, node, `${where} @graph[${i}]`)));
    } else {
      typesOnPage.push(...checkNode(file, data, where));
    }
  });

  if (rel === 'index.html' && blocks.length === 0) fail(file, 'home page has no JSON-LD block');
  if (rel === 'projects/index.html' && !typesOnPage.includes('CollectionPage') && embeddedProjectCount(html) > 0) {
    fail(file, 'no CollectionPage although the projects list is not empty');
  }
  if (/^project\/[^/]+\/index\.html$/.test(rel) && typesOnPage.includes('SoftwareApplication')) projectPagesWithApp++;
}

if (projectPagesWithApp === 0) fail('dist/project', 'no project page has a SoftwareApplication');

for (const line of failures) console.log(line);
console.log(`${fileCount} files, ${blockCount} blocks, ${failures.length} failures`);
process.exit(failures.length > 0 ? 1 : 0);
