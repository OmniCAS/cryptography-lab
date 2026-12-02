// Content and output checks: every article and algorithm page is on the knowledge map exactly once,
// every algorithm page is complete, every link leads somewhere, no page carries a chapter number,
// formulas keep no TeX, the Python tests pass, and dist/ holds only the site.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {build} from './build.mjs';
import {needLabels, quantumLabels} from '../web/book.js';
import {METHODS} from '../web/lab.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const {data} = await build();
const articleIds = data.articles.map(article => article.id), guideIds = data.guides.map(guide => guide.id);
assert.equal(new Set([...articleIds, ...guideIds]).size, articleIds.length + guideIds.length, 'duplicate page ids');
for (const article of data.articles) {
  assert.ok(article.id && article.title && article.short && article.summary && article.reviewedAt, `${article.id}: missing title, short name, summary or date`);
  assert.equal(new Set(article.toc.map(item => item.id)).size, article.toc.length, `${article.id}: duplicate headings`);
}

// The map: every page is placed exactly once, in its own domain; each domain asks a question.
const placed = data.handbook.chapters.flatMap(domain => domain.items);
assert.equal(new Set(placed).size, placed.length, 'map: a page appears twice');
for (const id of [...articleIds, ...guideIds]) assert.ok(placed.includes(id), `map: ${id} is not on the map`);
for (const ref of placed) assert.ok(articleIds.includes(ref) || guideIds.includes(ref), `map: unknown page ${ref}`);
for (const domain of data.handbook.chapters) {
  assert.ok(domain.id && domain.title && domain.question && domain.items.length, `map: domain ${domain.id} needs a title, a question and pages`);
  for (const ref of domain.items) { const guide = data.guides.find(item => item.id === ref); if (guide) assert.equal(guide.chapter, domain.id, `${ref}: placed in ${domain.id} but says ${guide.chapter}`); }
}

// Algorithm pages: every section is there; the example has steps; code, lab and needs exist.
const labIds = METHODS.map(method => method.id);
for (const guide of data.guides) {
  assert.ok(guide.title, `${guide.id}: title`);
  for (const key of ['intuition', 'pseudocode', 'inputConditions', 'security', 'correctness', 'complexityNote', 'reviewedAt'])
    assert.ok(typeof guide[key] === 'string' && guide[key].length > 8, `${guide.id}: ${key}`);
  assert.ok(guide.math.length >= 2 && guide.steps.length >= 3 && guide.attacks.length >= 1 && guide.pitfalls.length >= 1 && guide.sourceUrls.length >= 1, `${guide.id}: sections`);
  assert.ok(guide.example.walkthrough.length >= 3 && guide.example.result && guide.example.verification, `${guide.id}: example`);
  assert.ok(guide.needs.length && guide.needs.every(need => need in needLabels), `${guide.id}: needs`);
  assert.ok(guide.quantum in quantumLabels, `${guide.id}: quantum`);
  assert.ok(labIds.includes(guide.lab), `${guide.id}: no lab ${guide.lab}`);
  for (const file of guide.code) assert.ok(data.code.includes(file), `${guide.id}: no source file ${file}`);
  for (const ref of guide.relatedIds) assert.ok(guideIds.includes(ref), `${guide.id}: unknown related ${ref}`);
  if (guide.article) assert.ok(articleIds.includes(guide.article), `${guide.id}: unknown article ${guide.article}`);
  for (const href of guide.sourceUrls) assert.match(href, /^https:\/\//, `${guide.id}: ${href}`);
}
for (const method of METHODS) assert.ok(guideIds.includes(method.guide), `lab ${method.id}: unknown page ${method.guide}`);
assert.deepEqual(data.needs.needs.map(item => item.id).sort(), Object.keys(needLabels).sort(), 'needs table covers every need');

// Links inside the site lead to a page that exists; links out are http(s).
export const routeExists = href => {
  const [route, query = ''] = href.replace(/^#/, '').split('?'), [, head, id] = route.split('/'), params = new URLSearchParams(query);
  if (['map', 'choose', 'lab', 'code', 'search'].includes(head) && !id) return true;
  if (head === 'domain') return data.handbook.chapters.some(domain => domain.id === id);
  if (head === 'algorithm') return guideIds.includes(id);
  if (head === 'read') { const target = data.articles.find(article => article.id === id), section = params.get('section'); return Boolean(target) && (!section || target.toc.some(item => item.id === section)); }
  return route === '/' || route === '';
};
for (const article of data.articles) for (const match of article.html.matchAll(/href="([^"]+)"/g)) {
  const href = match[1].replaceAll('&amp;', '&');
  if (href.startsWith('#/')) assert.ok(routeExists(href), `${article.id}: no such page ${href}`);
  else assert.ok(/^https?:\/\//.test(href), `${article.id}: unresolved link ${href}`);
}
for (const match of JSON.stringify([data.home, data.needs, data.guides]).matchAll(/#\/[A-Za-z0-9/_?=-]*/g)) assert.ok(routeExists(match[0]), `no such page ${match[0]}`);

// A knowledge base has no chapter numbers, in the text or in the links.
const everything = JSON.stringify([data.home, data.handbook, data.guides, data.needs]) + data.articles.map(article => article.html.replace(/<a\b[^>]*href="https:[^"]*"[^>]*>[\s\S]*?<\/a>/g, '')).join('');
const stray = everything.match(/第 ?\d+(?:[–、-]\d+)? ?章/);
assert.ok(!stray, `chapter number "${stray?.[0]}"; refer to pages by name`);

// Formulas are plain text; a TeX command the renderer does not know would show up literally.
for (const article of data.articles) for (const match of article.html.matchAll(/<span class="math(?:-display)?">([\s\S]*?)<\/span>/g)) {
  const left = match[1].replace(/<[^>]+>/g, '').match(/\\[A-Za-z]+/);
  assert.ok(!left, `${article.id}: formula keeps the TeX command ${left?.[0]}`);
}
assert.ok(!/\\[A-Za-z]+/.test(JSON.stringify(data.guides).replace(/\\[nu"]/g, '')), 'a TeX command in the algorithm pages');

// The output is the site and nothing else.
assert.ok(!/\/Users\/|\/home\/|file:\/\//.test(JSON.stringify(data)), 'private filesystem path in the site data');
async function* walk(dir) { for (const entry of await fs.readdir(dir, {withFileTypes: true})) { const p = path.join(dir, entry.name); if (entry.isDirectory()) yield* walk(p); else yield p; } }
for await (const file of walk('dist')) {
  assert.ok(!/(?:^|\/)(?:playground|node_modules|\.git|__pycache__)(?:\/|$)|\.env|\.pyc$/.test(file), `forbidden output ${file}`);
  assert.ok(path.extname(file) !== '.html' || file === 'dist/index.html', `unexpected HTML ${file}`);
}
for (const file of ['web/app.js', 'web/book.js', 'web/lab.js', 'web/lab-core.js', 'web/lib.js', 'scripts/build.mjs', 'scripts/dev.mjs']) execFileSync(process.execPath, ['--check', file]);
execFileSync('python3', ['-m', 'unittest', 'discover', '-q', '-s', 'tests'], {stdio: 'pipe', env: {...process.env, PYTHONDONTWRITEBYTECODE: '1'}});
console.log(`Checks passed: ${data.guides.length} algorithm pages, ${data.articles.length} articles in ${data.handbook.chapters.length} domains; ${METHODS.length} lab methods; Python tests pass.`);
